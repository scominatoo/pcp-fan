import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { listarMateriaPrima } from '../../api/materia-prima';
import {
  atualizarProcesso,
  buscarFerramentas,
  criarProcesso,
  obterProcesso,
  opcoesProcesso,
  type ProcessoDetalhe,
  type ProcessoPayload,
} from '../../api/processos';
import { PageHeader } from '../../components/PageHeader';

const MAX_MPS = 10;
const MAX_OPERACOES = 25;
const MAX_EQUIPAMENTOS = 5;

type MpForm = { key: number; codigo: string; descricao: string | null; peso: string };
type OpForm = {
  key: number;
  id?: number;
  descricao: string;
  observacao1: string;
  fabrica: string;
  numero: string;
  matricula: string;
  ferramentaDescricao: string | null;
  equipamentos: string[];
};

let seq = 0;
const novaChave = () => ++seq;

const opVazia = (): OpForm => ({
  key: novaChave(),
  descricao: '',
  observacao1: '',
  fabrica: '',
  numero: '',
  matricula: '',
  ferramentaDescricao: null,
  equipamentos: [],
});

/** Código no formato do cadastro de MP: letra + classe (2) + item (5), ex.: P3500041. */
function lerCodigoMp(codigo: string) {
  const m = /^([A-Za-z])\s*(\d{1,2})\s*(\d{1,5})$/.exec(codigo.trim());
  if (!m) return null;
  return { classeLetra: m[1].toUpperCase(), classeNumero: Number(m[2]), itemCodigo: Number(m[3]) };
}

const formatarMp = (l: string, n: number, i: number) =>
  `${l}${String(n).padStart(2, '0')}${String(i).padStart(5, '0')}`;

function doProcesso(p: ProcessoDetalhe): { mps: MpForm[]; ops: OpForm[] } {
  return {
    mps: p.itensMp.map((m) => ({
      key: novaChave(),
      codigo: formatarMp(m.classeLetra, m.classeNumero, m.itemCodigo),
      descricao: m.descricao ?? null,
      peso: m.peso == null ? '' : String(m.peso),
    })),
    ops: p.operacoes.map((o) => ({
      key: novaChave(),
      id: o.id,
      descricao: o.descricao ?? '',
      observacao1: o.observacao1 ?? '',
      fabrica: o.ferramenta?.fabrica ?? '',
      numero: o.ferramenta?.numero ?? '',
      matricula: o.ferramenta ? String(o.ferramenta.matricula) : '',
      ferramentaDescricao: o.ferramenta?.descricao ?? null,
      equipamentos: o.equipamentos.map((e) => String(e.codigo)),
    })),
  };
}

/**
 * Cadastro de processo (PC1070): MPs do desenho e roteiro de operações.
 * A ordem da lista é o número da operação — incluir no meio ou remover renumera, como no legado.
 */
export function ProcessoFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const processoId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [desenho, setDesenho] = useState('');
  const [mps, setMps] = useState<MpForm[]>([]);
  const [ops, setOps] = useState<OpForm[]>(() => [opVazia()]);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const processo = useQuery({
    queryKey: ['processo', processoId],
    queryFn: () => obterProcesso(processoId),
    enabled: !isNovo && Number.isFinite(processoId),
  });
  const opcoes = useQuery({ queryKey: ['processo-opcoes'], queryFn: opcoesProcesso, staleTime: 300_000 });

  // Preenche uma vez só: um refetch (ex.: foco na janela) não pode apagar o que está sendo digitado.
  const [carregado, setCarregado] = useState(false);
  useEffect(() => {
    if (processo.data && !carregado) {
      setCarregado(true);
      const { mps: m, ops: o } = doProcesso(processo.data);
      setMps(m);
      setOps(o.length ? o : [opVazia()]);
    }
  }, [processo.data, carregado]);

  const salvar = useMutation({
    mutationFn: (payload: ProcessoPayload) =>
      isNovo ? criarProcesso({ ...payload, desenho }) : atualizarProcesso(processoId, payload),
    onSuccess: (salvo) => {
      queryClient.invalidateQueries({ queryKey: ['processos'] });
      queryClient.setQueryData(['processo', salvo.id], salvo);
      navigate(`/processos/${salvo.id}`);
    },
  });

  function montarPayload(): ProcessoPayload | string {
    const materiasPrimas: ProcessoPayload['materiasPrimas'] = [];
    for (const [i, m] of mps.entries()) {
      if (!m.codigo.trim()) continue;
      const cod = lerCodigoMp(m.codigo);
      if (!cod) return `MP ${i + 1}: código inválido (use letra + classe + item, ex.: P3500041)`;
      const peso = m.peso.trim() === '' ? null : Number(m.peso.replace(',', '.'));
      if (peso != null && (!Number.isFinite(peso) || peso < 0)) return `MP ${i + 1}: peso inválido`;
      materiasPrimas.push({ ...cod, peso });
    }
    const operacoes: ProcessoPayload['operacoes'] = [];
    for (const [i, o] of ops.entries()) {
      if (!o.descricao.trim()) return `Operação ${i + 1}: informe a descrição`;
      const temFerramenta = o.numero.trim() !== '';
      operacoes.push({
        id: o.id,
        descricao: o.descricao.trim(),
        observacao1: o.observacao1.trim() || null,
        ferramenta: temFerramenta
          ? { fabrica: o.fabrica.trim().toUpperCase(), numero: o.numero.trim(), matricula: Number(o.matricula || 0) }
          : null,
        equipamentos: o.equipamentos.filter((e) => e !== '').map(Number),
      });
    }
    return { materiasPrimas, operacoes };
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = montarPayload();
    if (typeof payload === 'string') {
      setErroLocal(payload);
      return;
    }
    setErroLocal(null);
    salvar.mutate(payload);
  }

  const alterarOp = (key: number, patch: Partial<OpForm>) =>
    setOps((lista) => lista.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  const moverOp = (idx: number, delta: number) =>
    setOps((lista) => {
      const nova = [...lista];
      const [item] = nova.splice(idx, 1);
      nova.splice(idx + delta, 0, item);
      return nova;
    });
  const inserirOp = (idx: number) =>
    setOps((lista) => [...lista.slice(0, idx + 1), opVazia(), ...lista.slice(idx + 1)]);
  const removerOp = (key: number) => setOps((lista) => lista.filter((o) => o.key !== key));

  const alterarMp = (key: number, patch: Partial<MpForm>) =>
    setMps((lista) => lista.map((m) => (m.key === key ? { ...m, ...patch } : m)));

  const titulo = isNovo ? 'Novo processo' : `Alterar processo ${processo.data?.produtoCodigo ?? ''}`;

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={titulo}
        subtitle="Matérias-primas e roteiro de operações do desenho (PC1070)"
        actions={
          <Link to={isNovo ? '/processos' : `/processos/${processoId}`} className="link">
            Voltar
          </Link>
        }
      />

      <section className="card">
        {processo.isLoading && <p>Carregando...</p>}
        {processo.isError && <p className="erro">{(processo.error as Error).message}</p>}

        <form className="form form-largo" onSubmit={onSubmit}>
          {isNovo ? (
            <label>
              Desenho do cliente *
              <input
                type="text"
                maxLength={15}
                value={desenho}
                onChange={(e) => setDesenho(e.target.value)}
                required
              />
              <span className="muted">
                Precisa estar cadastrado em{' '}
                <Link to="/desenhos-cliente/novo" className="link">
                  Desenhos do cliente
                </Link>
                .
              </span>
            </label>
          ) : (
            <p className="meta">
              Desenho: <strong className="mono">{processo.data?.produtoCodigo}</strong>
              {processo.data?.produto?.descricao ? ` · ${processo.data.produto.descricao}` : ''}
            </p>
          )}

          <h3>Matérias-primas</h3>
          <p className="muted">
            Até {MAX_MPS}. Peso bruto por peça. Cada MP entra também na relação peça × MP.
          </p>
          {mps.map((m, i) => (
            <LinhaMp
              key={m.key}
              indice={i}
              mp={m}
              onChange={(patch) => alterarMp(m.key, patch)}
              onRemover={() => setMps((lista) => lista.filter((x) => x.key !== m.key))}
            />
          ))}
          {mps.length < MAX_MPS && (
            <div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setMps((l) => [...l, { key: novaChave(), codigo: '', descricao: null, peso: '' }])}
              >
                Adicionar MP
              </button>
            </div>
          )}

          <h3>Operações</h3>
          <p className="muted">
            A ordem da lista é o número da operação. OPs já abertas não mudam: guardam o roteiro da
            abertura.
          </p>
          {ops.map((o, i) => (
            <CartaoOperacao
              key={o.key}
              numero={i + 1}
              op={o}
              total={ops.length}
              grupos={opcoes.data?.gruposEquipamento ?? []}
              podeInserir={ops.length < MAX_OPERACOES}
              onChange={(patch) => alterarOp(o.key, patch)}
              onMover={(delta) => moverOp(i, delta)}
              onInserir={() => inserirOp(i)}
              onRemover={() => removerOp(o.key)}
            />
          ))}
          {ops.length === 0 && (
            <div>
              <button type="button" className="btn btn-sm" onClick={() => setOps([opVazia()])}>
                Adicionar operação
              </button>
            </div>
          )}

          {(erroLocal || salvar.isError) && (
            <p className="erro">{erroLocal ?? (salvar.error as Error).message}</p>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

function LinhaMp({
  indice,
  mp,
  onChange,
  onRemover,
}: {
  indice: number;
  mp: MpForm;
  onChange: (patch: Partial<MpForm>) => void;
  onRemover: () => void;
}) {
  const termo = mp.codigo.trim();
  const busca = useQuery({
    queryKey: ['mp-busca', termo],
    queryFn: () => listarMateriaPrima({ search: termo, limit: 10 }),
    enabled: termo.length >= 2,
    staleTime: 60_000,
  });
  const lista = `mp-opcoes-${indice}`;
  const achada = busca.data?.data.find((m) => m.codigo === termo.toUpperCase());

  return (
    <div className="form-row linha-mp">
      <label>
        MP {indice + 1}
        <input
          type="text"
          list={lista}
          maxLength={8}
          value={mp.codigo}
          placeholder="P3500041"
          onChange={(e) => onChange({ codigo: e.target.value.toUpperCase(), descricao: null })}
        />
        <datalist id={lista}>
          {busca.data?.data.map((m) => (
            <option key={m.id} value={m.codigo}>
              {m.descricao}
            </option>
          ))}
        </datalist>
        <span className="muted">{achada?.descricao ?? mp.descricao ?? ' '}</span>
      </label>
      <label>
        Peso por peça
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={999.99999999}
          step={0.00000001}
          value={mp.peso}
          onChange={(e) => onChange({ peso: e.target.value })}
        />
      </label>
      <div className="linha-acoes">
        <button type="button" className="btn btn-sm" onClick={onRemover}>
          Remover
        </button>
      </div>
    </div>
  );
}

function CartaoOperacao({
  numero,
  op,
  total,
  grupos,
  podeInserir,
  onChange,
  onMover,
  onInserir,
  onRemover,
}: {
  numero: number;
  op: OpForm;
  total: number;
  grupos: Array<{ codigo: number; descricao: string | null }>;
  podeInserir: boolean;
  onChange: (patch: Partial<OpForm>) => void;
  onMover: (delta: number) => void;
  onInserir: () => void;
  onRemover: () => void;
}) {
  const [buscando, setBuscando] = useState(false);
  const termo = op.numero.trim();
  const ferramentas = useQuery({
    queryKey: ['ferramenta-busca', termo],
    queryFn: () => buscarFerramentas(termo),
    enabled: buscando && termo.length >= 2,
    staleTime: 60_000,
  });
  const temFerramenta = termo !== '';
  const equipamentos = [...op.equipamentos];
  while (equipamentos.length < MAX_EQUIPAMENTOS) equipamentos.push('');

  return (
    <fieldset className="cartao-operacao">
      <legend>
        Operação {numero}
        {!op.id && <span className="muted"> · nova</span>}
      </legend>

      <div className="form-row">
        <label>
          Descrição *
          <input
            type="text"
            maxLength={60}
            value={op.descricao}
            onChange={(e) => onChange({ descricao: e.target.value })}
            required
          />
        </label>
      </div>
      <label>
        Observação
        <input
          type="text"
          maxLength={65}
          value={op.observacao1}
          onChange={(e) => onChange({ observacao1: e.target.value })}
        />
      </label>

      <div className="form-row">
        <label>
          Fábrica
          <input
            type="text"
            maxLength={1}
            value={op.fabrica}
            onChange={(e) => onChange({ fabrica: e.target.value.toUpperCase(), ferramentaDescricao: null })}
          />
        </label>
        <label>
          Ferramenta (número)
          <input
            type="text"
            maxLength={15}
            value={op.numero}
            onFocus={() => setBuscando(true)}
            onChange={(e) => {
              setBuscando(true);
              onChange({ numero: e.target.value, ferramentaDescricao: null });
            }}
          />
        </label>
        <label>
          Matrícula
          <input
            type="number"
            min={0}
            max={99}
            value={op.matricula}
            onChange={(e) => onChange({ matricula: e.target.value, ferramentaDescricao: null })}
          />
        </label>
      </div>
      {op.ferramentaDescricao && <p className="muted">{op.ferramentaDescricao}</p>}
      {buscando && ferramentas.data && ferramentas.data.length > 0 && (
        <ul className="sugestoes" aria-label="Ferramentas encontradas">
          {ferramentas.data.map((f) => (
            <li key={`${f.fabrica}|${f.numero}|${f.matricula}`}>
              <button
                type="button"
                onClick={() => {
                  setBuscando(false);
                  onChange({
                    fabrica: f.fabrica,
                    numero: f.numero,
                    matricula: String(f.matricula),
                    ferramentaDescricao: f.descricao,
                  });
                }}
              >
                <span className="mono">
                  {f.fabrica} {f.numero} {String(f.matricula).padStart(2, '0')}
                </span>{' '}
                {f.descricao ?? ''}
                {f.equipamentos.length > 0 && (
                  <span className="muted"> · equip. {f.equipamentos.join(', ')}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="form-row">
        {equipamentos.map((valor, i) => (
          <label key={i}>
            Equipamento {i + 1}
            <select
              value={valor}
              disabled={!temFerramenta}
              onChange={(e) => {
                const lista = [...equipamentos];
                lista[i] = e.target.value;
                // Mantém a ordem sem buracos: o 1º é o que precisa constar na ferramenta.
                onChange({ equipamentos: lista.filter((v) => v !== '') });
              }}
            >
              <option value="">—</option>
              {grupos.map((g) => (
                <option key={g.codigo} value={String(g.codigo)}>
                  {g.codigo} {g.descricao ?? ''}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!temFerramenta && <p className="muted">Sem ferramenta não há equipamento (nem seção).</p>}

      <div className="form-actions">
        <button type="button" className="btn btn-sm" disabled={numero === 1} onClick={() => onMover(-1)}>
          Subir
        </button>
        <button type="button" className="btn btn-sm" disabled={numero === total} onClick={() => onMover(1)}>
          Descer
        </button>
        <button type="button" className="btn btn-sm" disabled={!podeInserir} onClick={onInserir}>
          Inserir operação abaixo
        </button>
        <button type="button" className="btn btn-sm btn-danger" onClick={onRemover}>
          Remover operação
        </button>
      </div>
    </fieldset>
  );
}
