import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarMateriaPrima,
  excluirMateriaPrima,
  listarPecasDaMateriaPrima,
  criarMateriaPrima,
  type MateriaPrimaInput,
  obterMateriaPrima,
} from '../../api/materia-prima';
import type { MateriaPrima } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { formatarData, formatarNumero, numero, texto } from '../../lib/formatar';

/** Campos numéricos editáveis — mantidos como texto no estado para o input aceitar vazio. */
const CAMPOS_NUMERICOS = [
  'espessura',
  'espessuraTolMais',
  'espessuraTolMenos',
  'largura',
  'larguraTolMais',
  'larguraTolMenos',
  'comprimento',
  'comprimentoTolMax',
  'comprimentoTolMin',
  'qtdeRolos',
  'pesoBruto',
  'roloDiametroExterno',
  'roloDiametroInterno',
  'roloPeso',
  'estoqueMin',
  'estoqueMax',
  'previsao',
  'precoCompra',
  'ipi',
] as const;

const CAMPOS_TEXTO = [
  'unidade',
  'qualidade',
  'dureza',
  'classeFiscal',
  'descricaoCompl1',
  'descricaoCompl2',
  'desenhoCliente',
] as const;

type CampoNumerico = (typeof CAMPOS_NUMERICOS)[number];
type CampoTexto = (typeof CAMPOS_TEXTO)[number];
type Valores = Record<CampoNumerico | CampoTexto, string>;

const VAZIO = Object.fromEntries(
  [...CAMPOS_NUMERICOS, ...CAMPOS_TEXTO].map((c) => [c, '']),
) as Valores;

function valoresDe(mp: MateriaPrima): Valores {
  const v = { ...VAZIO };
  for (const c of [...CAMPOS_NUMERICOS, ...CAMPOS_TEXTO]) {
    const atual = mp[c];
    v[c] = atual == null ? '' : String(atual);
  }
  return v;
}

export function MateriaPrimaFormPage() {
  const { id } = useParams();
  const isNovo = id === 'novo';
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'materia_prima.criar' : 'materia_prima.editar');
  const mpId = isNovo ? null : Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [classeLetra, setClasseLetra] = useState('I');
  const [classeNumero, setClasseNumero] = useState(1);
  const [itemCodigo, setItemCodigo] = useState(1);
  const [descricao, setDescricao] = useState('');
  const [valores, setValores] = useState<Valores>(VAZIO);

  const { data: mp } = useQuery({
    queryKey: ['materia-prima-item', mpId],
    queryFn: () => obterMateriaPrima(mpId!),
    enabled: mpId != null && !Number.isNaN(mpId),
  });

  useEffect(() => {
    if (mp) {
      setClasseLetra(mp.classeLetra);
      setClasseNumero(mp.classeNumero);
      setItemCodigo(mp.itemCodigo);
      setDescricao(mp.descricao);
      setValores(valoresDe(mp));
    }
  }, [mp]);

  const set = (campo: keyof Valores) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  const salvar = useMutation({
    mutationFn: async () => {
      const payload: MateriaPrimaInput = { classeLetra, classeNumero, itemCodigo, descricao };
      // Na edição, campo apagado vai como null (limpa no banco); na criação, vazio é omitido
      for (const c of CAMPOS_NUMERICOS) {
        const n = numero(valores[c]);
        if (n !== null || !isNovo) payload[c] = n;
      }
      for (const c of CAMPOS_TEXTO) {
        const t = texto(valores[c]);
        if (t !== null || !isNovo) payload[c] = t;
      }
      if (isNovo) return criarMateriaPrima(payload);
      return atualizarMateriaPrima(mpId!, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materia-prima'] });
      queryClient.invalidateQueries({ queryKey: ['materia-prima-item', mpId] });
      navigate('/materia-prima');
    },
  });

  const excluir = useMutation({
    mutationFn: () => excluirMateriaPrima(mpId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materia-prima'] });
      queryClient.removeQueries({ queryKey: ['materia-prima-item', mpId] });
      navigate('/materia-prima');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    salvar.mutate();
  }

  /** Input numérico com casas decimais do PIC legado. */
  const campoNumero = (campo: CampoNumerico, rotulo: string, casas: number, max: number) => (
    <label>
      {rotulo}
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step={casas ? 1 / 10 ** casas : 1}
        value={valores[campo]}
        onChange={set(campo)}
      />
    </label>
  );

  const campoTexto = (campo: CampoTexto, rotulo: string, maxLength: number) => (
    <label>
      {rotulo}
      <input type="text" maxLength={maxLength} value={valores[campo]} onChange={set(campo)} />
    </label>
  );

  return (
    <section className="card">
      <div className="toolbar">
        <h2>{isNovo ? 'Nova matéria-prima' : `Editar ${mp?.codigo ?? ''}`}</h2>
        <Link to="/materia-prima" className="link">
          Voltar
        </Link>
      </div>

      {mp && <InformacoesLegado mp={mp} />}
      {mp && <PecasQueUsam mpId={mp.id} />}

      <form className="form" onSubmit={onSubmit}>
        <h3>Identificação</h3>
        <div className="form-row">
          <label>
            Classe (letra)
            <input
              type="text"
              maxLength={1}
              value={classeLetra}
              onChange={(e) => setClasseLetra(e.target.value.toUpperCase())}
              disabled={!isNovo}
              required
            />
          </label>
          <label>
            Classe (nº)
            <input
              type="number"
              min={0}
              max={99}
              value={classeNumero}
              onChange={(e) => setClasseNumero(Number(e.target.value))}
              disabled={!isNovo}
              required
            />
          </label>
          <label>
            Item
            <input
              type="number"
              min={1}
              max={99999}
              value={itemCodigo}
              onChange={(e) => setItemCodigo(Number(e.target.value))}
              disabled={!isNovo}
              required
            />
          </label>
        </div>

        <label>
          Descrição *
          <input
            type="text"
            maxLength={40}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            required
          />
        </label>

        <div className="form-row">
          {campoTexto('unidade', 'Unidade', 3)}
          {campoTexto('qualidade', 'Qualidade', 10)}
          {campoTexto('dureza', 'Dureza', 10)}
        </div>

        <h3>Dimensões e tolerâncias</h3>
        <div className="form-row">
          {campoNumero('espessura', 'Espessura (mm)', 2, 999.99)}
          {campoNumero('espessuraTolMais', 'Tol. espessura +', 2, 9.99)}
          {campoNumero('espessuraTolMenos', 'Tol. espessura −', 2, 9.99)}
        </div>
        <div className="form-row">
          {campoNumero('largura', 'Largura (mm)', 3, 99999.999)}
          {campoNumero('larguraTolMais', 'Tol. largura +', 2, 9.99)}
          {campoNumero('larguraTolMenos', 'Tol. largura −', 2, 9.99)}
        </div>
        <div className="form-row">
          {campoNumero('comprimento', 'Comprimento (mm)', 0, 99999)}
          {campoNumero('comprimentoTolMax', 'Tol. comprimento máx.', 2, 99.99)}
          {campoNumero('comprimentoTolMin', 'Tol. comprimento mín.', 2, 99.99)}
        </div>

        <h3>Rolo</h3>
        <div className="form-row">
          {campoNumero('qtdeRolos', 'Qtde. de rolos', 0, 99)}
          {campoNumero('pesoBruto', 'Peso bruto', 3, 9999.999)}
          {campoNumero('roloPeso', 'Peso do rolo', 2, 9999.99)}
        </div>
        <div className="form-row">
          {campoNumero('roloDiametroExterno', 'Diâmetro externo', 2, 99999.99)}
          {campoNumero('roloDiametroInterno', 'Diâmetro interno', 2, 99999.99)}
        </div>

        <h3>Estoque</h3>
        <div className="form-row">
          {campoNumero('estoqueMin', 'Estoque mínimo', 2, 999999.99)}
          {campoNumero('estoqueMax', 'Estoque máximo', 2, 999999.99)}
          {campoNumero('previsao', 'Previsão', 0, 99999)}
        </div>

        <h3>Compras e fiscal</h3>
        <div className="form-row">
          {campoNumero('precoCompra', 'Preço de compra', 3, 9999999.999)}
          {campoNumero('ipi', 'IPI (%)', 2, 99.99)}
          {campoTexto('classeFiscal', 'Classe fiscal', 2)}
        </div>

        <h3>Textos complementares</h3>
        {campoTexto('descricaoCompl1', 'Descrição complementar 1', 60)}
        {campoTexto('descricaoCompl2', 'Descrição complementar 2', 75)}
        {campoTexto('desenhoCliente', 'Desenho do cliente', 15)}

        {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}

        <div className="form-actions">
          {podeSalvar && (
            <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </button>
          )}
          {!isNovo && can('materia_prima.excluir') && (
            <ConfirmarExclusao
              pergunta="Excluir esta matéria-prima?"
              pendente={excluir.isPending}
              onConfirmar={() => excluir.mutate()}
            />
          )}
        </div>
        {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
      </form>
    </section>
  );
}

/** Dados que vêm do sistema antigo e não são editados aqui (mudam por movimentação). */
function InformacoesLegado({ mp }: { mp: MateriaPrima }) {
  const qtd = mp.quantidade == null ? null : Number(mp.quantidade);
  return (
    <dl className="detail-grid compact">
      <dt>Estoque atual</dt>
      <dd className={qtd != null && qtd < 0 ? 'erro' : undefined}>
        {formatarNumero(mp.quantidade, 2)} {mp.unidade ?? ''}
      </dd>
      <dt>Última entrada</dt>
      <dd>{formatarData(mp.dataUltimaEntrada)}</dd>
      <dt>Última saída</dt>
      <dd>{formatarData(mp.dataUltimaSaida)}</dd>
      {mp.fornecedoresCodigos.length > 0 && (
        <>
          <dt>Fornecedores</dt>
          <dd className="mono">{mp.fornecedoresCodigos.join(', ')}</dd>
        </>
      )}
      {mp.descricoesExtras.length > 0 && (
        <>
          <dt>Descrições extras</dt>
          <dd>
            {mp.descricoesExtras.map((d, i) => (
              <div key={i}>{d}</div>
            ))}
          </dd>
        </>
      )}
      {mp.embalagens.length > 0 && (
        <>
          <dt>Embalagem</dt>
          <dd>
            {mp.embalagens.map((d, i) => (
              <div key={i}>{d}</div>
            ))}
          </dd>
        </>
      )}
      {mp.pecasLegado.length > 0 && (
        <>
          <dt>Peças (cadastro da MP)</dt>
          <dd className="mono">
            {mp.pecasLegado
              .map(
                (p) =>
                  `${String(p.grupo).padStart(3, '0')}-${String(p.classificacao).padStart(2, '0')}-${String(p.item).padStart(5, '0')}`,
              )
              .join(', ')}
          </dd>
        </>
      )}
    </dl>
  );
}

/** PC1103 ao contrário: desenhos (peças) ligados à MP no PCPA103I. */
function PecasQueUsam({ mpId }: { mpId: number }) {
  const { data } = useQuery({ queryKey: ['mp-pecas', mpId], queryFn: () => listarPecasDaMateriaPrima(mpId) });
  if (!data || data.length === 0) return null;
  return (
    <p className="meta">
      Usada nas peças:{' '}
      {data.map((p, i) => (
        <span key={p.desenho}>
          {i > 0 && ', '}
          {p.desenhoId ? (
            <Link to={`/desenhos-cliente/${p.desenhoId}`} className="link mono">
              {p.desenho}
            </Link>
          ) : (
            <span className="mono">{p.desenho}</span>
          )}
        </span>
      ))}
    </p>
  );
}
