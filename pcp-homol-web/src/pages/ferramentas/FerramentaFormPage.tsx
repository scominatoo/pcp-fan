import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarFerramenta,
  criarFerramenta,
  excluirFerramenta,
  obterFerramenta,
  opcoesFerramenta,
  type FerramentaInput,
} from '../../api/ferramentas';
import { listarMateriaPrima } from '../../api/materia-prima';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';
import { formatarData } from '../../lib/formatar';
import { StatusFerramenta } from './StatusFerramenta';

const MAX_MPS = 10;
const MAX_EQUIPAMENTOS = 8;

const CAMPOS_TEXTO = ['sufixo', 'descricao', 'checkList'] as const;
const CAMPOS_NUMERO = ['cavidade', 'limiteAfiacao', 'plContNr'] as const;
type Campo = (typeof CAMPOS_TEXTO)[number] | (typeof CAMPOS_NUMERO)[number];

type MpLinha = { key: number; codigo: string; descricao: string | null };
let seq = 0;
const chave = () => ++seq;

function lerCodigoMp(codigo: string) {
  const m = /^([A-Za-z])\s*(\d{1,2})\s*(\d{1,5})$/.exec(codigo.trim());
  if (!m) return null;
  return { classeLetra: m[1].toUpperCase(), classeNumero: Number(m[2]), itemCodigo: Number(m[3]) };
}

/** Cadastro de ferramenta (PC1129) e ficha do relatório PC1130. */
export function FerramentaFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const ferramentaId = Number(id);
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'ferramentas.criar' : 'ferramentas.editar');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [fabrica, setFabrica] = useState('F');
  const [numero, setNumero] = useState('');
  const [matricula, setMatricula] = useState('0');
  const [valores, setValores] = useState<Record<Campo, string>>({
    sufixo: '',
    descricao: '',
    checkList: '',
    cavidade: '',
    limiteAfiacao: '',
    plContNr: '',
  });
  const [mps, setMps] = useState<MpLinha[]>([]);
  const [equipamentos, setEquipamentos] = useState<string[]>([]);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);

  const ferramenta = useQuery({
    queryKey: ['ferramenta', ferramentaId],
    queryFn: () => obterFerramenta(ferramentaId),
    enabled: !isNovo && Number.isFinite(ferramentaId),
  });
  const opcoes = useQuery({
    queryKey: ['ferramenta-opcoes'],
    queryFn: opcoesFerramenta,
    enabled: podeSalvar,
    staleTime: 300_000,
  });

  useEffect(() => {
    const f = ferramenta.data;
    if (!f || carregado) return;
    setCarregado(true);
    setFabrica(f.fabrica);
    setNumero(f.numero);
    setMatricula(String(f.matricula));
    setValores({
      sufixo: f.sufixo ?? '',
      descricao: f.descricao ?? '',
      checkList: f.checkList ?? '',
      cavidade: f.cavidade == null ? '' : String(f.cavidade),
      limiteAfiacao: f.limiteAfiacao == null ? '' : String(f.limiteAfiacao),
      plContNr: f.plContNr == null ? '' : String(f.plContNr),
    });
    setMps(f.materiasPrimas.map((m) => ({ key: chave(), codigo: m.codigo, descricao: m.descricao })));
    setEquipamentos(f.equipamentos.map((e) => String(e.codigo)));
  }, [ferramenta.data, carregado]);

  const salvar = useMutation({
    mutationFn: (payload: FerramentaInput) =>
      isNovo ? criarFerramenta(payload) : atualizarFerramenta(ferramentaId, payload),
    onSuccess: (salva) => {
      queryClient.invalidateQueries({ queryKey: ['ferramentas'] });
      queryClient.setQueryData(['ferramenta', salva.id], salva);
      navigate('/ferramentas');
    },
  });
  const excluir = useMutation({
    mutationFn: () => excluirFerramenta(ferramentaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ferramentas'] });
      navigate('/ferramentas');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const materiasPrimas: NonNullable<FerramentaInput['materiasPrimas']> = [];
    for (const [i, m] of mps.entries()) {
      if (!m.codigo.trim()) continue;
      const cod = lerCodigoMp(m.codigo);
      if (!cod) {
        setErroLocal(`MP ${i + 1}: código inválido (use letra + classe + item, ex.: P3500041)`);
        return;
      }
      materiasPrimas.push(cod);
    }
    setErroLocal(null);
    const num = (c: (typeof CAMPOS_NUMERO)[number]) => (valores[c] === '' ? null : Number(valores[c]));
    const payload: FerramentaInput = {
      sufixo: valores.sufixo.trim() || null,
      descricao: valores.descricao.trim() || null,
      checkList: valores.checkList.trim() || null,
      cavidade: num('cavidade'),
      limiteAfiacao: num('limiteAfiacao'),
      plContNr: num('plContNr'),
      materiasPrimas,
      equipamentos: equipamentos.filter((g) => g !== '').map(Number),
    };
    if (isNovo) {
      Object.assign(payload, { fabrica: fabrica.trim().toUpperCase(), numero: numero.trim(), matricula: Number(matricula || 0) });
    }
    salvar.mutate(payload);
  }

  const set = (c: Campo) => (e: { target: { value: string } }) => setValores((v) => ({ ...v, [c]: e.target.value }));
  const f = ferramenta.data;
  const slots = [...equipamentos];
  while (slots.length < MAX_EQUIPAMENTOS) slots.push('');
  const titulo = isNovo ? 'Nova ferramenta' : f ? `Ferramenta ${f.fabrica} ${f.numero} ${String(f.matricula).padStart(2, '0')}` : 'Ferramenta';

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={titulo}
        subtitle={f?.descricao ?? 'Cadastro de ferramenta (PC1129)'}
        actions={
          <Link to="/ferramentas" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {ferramenta.isLoading && <p>Carregando...</p>}
        {ferramenta.isError && <p className="erro">{(ferramenta.error as Error).message}</p>}

        <form className="form form-largo" onSubmit={onSubmit}>
          <fieldset disabled={!podeSalvar} className="sem-borda">
            <div className="form-row">
              <label>
                Fábrica *
                <input
                  type="text"
                  maxLength={1}
                  value={fabrica}
                  onChange={(e) => setFabrica(e.target.value.toUpperCase())}
                  disabled={!isNovo}
                  required
                />
                <span className="muted">F, D, S, *…</span>
              </label>
              <label>
                Número *
                <input type="text" maxLength={15} value={numero} onChange={(e) => setNumero(e.target.value)} disabled={!isNovo} required />
              </label>
              <label>
                Matrícula
                <input type="number" min={0} max={99} value={matricula} onChange={(e) => setMatricula(e.target.value)} disabled={!isNovo} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Descrição
                <input type="text" maxLength={30} value={valores.descricao} onChange={set('descricao')} />
              </label>
              <label>
                Sufixo
                <input type="text" maxLength={10} value={valores.sufixo} onChange={set('sufixo')} />
              </label>
              <label>
                Check-list
                <input type="text" maxLength={10} value={valores.checkList} onChange={set('checkList')} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Cavidades
                <input type="number" min={0} max={99} value={valores.cavidade} onChange={set('cavidade')} />
              </label>
              <label>
                Limite de afiação
                <input type="number" min={0} max={9999999} value={valores.limiteAfiacao} onChange={set('limiteAfiacao')} />
              </label>
              <label>
                Plano de controle nº
                <input type="number" min={0} max={99999999} value={valores.plContNr} onChange={set('plContNr')} />
              </label>
            </div>

            <h3>Matérias-primas</h3>
            {mps.length === 0 && <p className="muted">Nenhuma.</p>}
            {mps.map((m, i) => (
              <LinhaMp
                key={m.key}
                indice={i}
                linha={m}
                onChange={(codigo) => setMps((l) => l.map((x) => (x.key === m.key ? { ...x, codigo, descricao: null } : x)))}
                onRemover={() => setMps((l) => l.filter((x) => x.key !== m.key))}
              />
            ))}
            {podeSalvar && mps.length < MAX_MPS && (
              <div>
                <button type="button" className="btn btn-sm" onClick={() => setMps((l) => [...l, { key: chave(), codigo: '', descricao: null }])}>
                  Adicionar MP
                </button>
              </div>
            )}

            <h3>Equipamentos</h3>
            <p className="muted">
              Grupos em que a ferramenta trabalha. No processo, o 1º equipamento da operação precisa estar aqui.
            </p>
            <div className="form-row">
              {slots.map((valor, i) => (
                <label key={i}>
                  Grupo {i + 1}
                  <select
                    value={valor}
                    onChange={(e) => {
                      const lista = [...slots];
                      lista[i] = e.target.value;
                      setEquipamentos(lista.filter((v) => v !== ''));
                    }}
                  >
                    <option value="">—</option>
                    {(opcoes.data?.gruposEquipamento ?? f?.equipamentos ?? []).map((g) => (
                      <option key={g.codigo} value={String(g.codigo)}>
                        {g.codigo} {g.descricao ?? ''}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>

          {f && (
            <>
              <p className="meta">
                Golpes acumulados: {f.acumGolpes ?? '—'} · Início: {formatarData(f.dataInicio)} · Fim:{' '}
                {formatarData(f.dataFim)}
              </p>
              <h3>Peças que usam esta ferramenta (PC1102)</h3>
              {f.pecas.length === 0 ? (
                <p className="muted">Nenhuma peça usa esta ferramenta.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Desenho</th>
                        <th>Descrição</th>
                        <th>Operações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {f.pecas.map((p) => (
                        <tr key={p.desenho}>
                          <td className="mono">
                            {p.processoId ? (
                              <Link to={`/processos/${p.processoId}`} className="link">
                                {p.desenho}
                              </Link>
                            ) : (
                              p.desenho
                            )}
                          </td>
                          <td>{p.descricao ?? '—'}</td>
                          <td>
                            {p.operacoes.length ? p.operacoes.join(', ') : <span className="muted">só no cadastro antigo (sem processo)</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {(erroLocal || salvar.isError) && <p className="erro">{erroLocal ?? (salvar.error as Error).message}</p>}
          <div className="form-actions">
            {podeSalvar && (
              <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            )}
            {!isNovo && can('ferramentas.excluir') && (
              <ConfirmarExclusao pergunta="Excluir esta ferramenta?" pendente={excluir.isPending} onConfirmar={() => excluir.mutate()} />
            )}
          </div>
          {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
        </form>
        {!isNovo && Number.isFinite(ferramentaId) && (
          <StatusFerramenta ferramentaId={ferramentaId} podeEditar={can('ferramentas.editar')} />
        )}
      </section>
    </>
  );
}

function LinhaMp({
  indice,
  linha,
  onChange,
  onRemover,
}: {
  indice: number;
  linha: MpLinha;
  onChange: (codigo: string) => void;
  onRemover: () => void;
}) {
  const termo = linha.codigo.trim();
  const busca = useQuery({
    queryKey: ['mp-busca', termo],
    queryFn: () => listarMateriaPrima({ search: termo, limit: 10 }),
    enabled: termo.length >= 2,
    staleTime: 60_000,
  });
  const lista = `fer-mp-${indice}`;
  const achada = busca.data?.data.find((m) => m.codigo === termo.toUpperCase());
  return (
    <div className="form-row linha-mp">
      <label>
        MP {indice + 1}
        <input
          type="text"
          list={lista}
          maxLength={8}
          placeholder="P3500041"
          value={linha.codigo}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <datalist id={lista}>
          {busca.data?.data.map((m) => (
            <option key={m.id} value={m.codigo}>
              {m.descricao}
            </option>
          ))}
        </datalist>
      </label>
      <p className="muted linha-acoes">{achada?.descricao ?? linha.descricao ?? ' '}</p>
      <div className="linha-acoes">
        <button type="button" className="btn btn-sm" onClick={onRemover}>
          Remover
        </button>
      </div>
    </div>
  );
}
