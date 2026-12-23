import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarProduto,
  excluirProduto,
  criarProduto,
  listarClassificacoes,
  listarGrupos,
  obterProduto,
  type ProdutoInput,
} from '../../api/produtos';
import type { Produto } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { formatarData, formatarNumero, numero, texto } from '../../lib/formatar';

/** Campos numéricos editáveis — texto no estado para o input aceitar vazio. */
const CAMPOS_NUMERICOS = [
  'precoCusto',
  'precoVenda',
  'estoqueMin',
  'estoqueMax',
  'peso',
  'pesoBruto',
  'percentualIpi',
  'qtdeEmbalagemInterna',
  'embalagem',
] as const;

const CAMPOS_TEXTO = [
  'unidade',
  'planejamento',
  'desenhoSparta',
  'desenhoCliente',
  'codigoFiscal',
  'codigoTributario',
  'classifAbc',
  'classifAbc2',
  'descarga',
  'almoxarifado',
  'delivery',
  'usingLegado',
  'equipamento',
  'ferramenta',
] as const;

type CampoNumerico = (typeof CAMPOS_NUMERICOS)[number];
type CampoTexto = (typeof CAMPOS_TEXTO)[number];
type Valores = Record<CampoNumerico | CampoTexto, string>;

const VAZIO = Object.fromEntries(
  [...CAMPOS_NUMERICOS, ...CAMPOS_TEXTO].map((c) => [c, '']),
) as Valores;

function valoresDe(p: Produto): Valores {
  const v = { ...VAZIO };
  for (const c of [...CAMPOS_NUMERICOS, ...CAMPOS_TEXTO]) {
    const atual = p[c];
    v[c] = atual == null ? '' : String(atual);
  }
  return v;
}

export function ProdutoFormPage() {
  const { id } = useParams();
  const isNovo = id === 'novo';
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'produtos.criar' : 'produtos.editar');
  const produtoId = isNovo ? null : Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [grupoCodigo, setGrupoCodigo] = useState(1);
  const [classificacaoCodigo, setClassificacaoCodigo] = useState(1);
  const [itemCodigo, setItemCodigo] = useState(1);
  const [descricao, setDescricao] = useState('');
  const [valores, setValores] = useState<Valores>(VAZIO);

  const { data: produto } = useQuery({
    queryKey: ['produto', produtoId],
    queryFn: () => obterProduto(produtoId!),
    enabled: produtoId != null && !Number.isNaN(produtoId),
  });

  const { data: grupos } = useQuery({
    queryKey: ['produto-grupos'],
    queryFn: listarGrupos,
  });

  const { data: classificacoes } = useQuery({
    queryKey: ['produto-classificacoes'],
    queryFn: listarClassificacoes,
  });

  useEffect(() => {
    if (produto) {
      setGrupoCodigo(produto.grupoCodigo);
      setClassificacaoCodigo(produto.classificacaoCodigo);
      setItemCodigo(produto.itemCodigo);
      setDescricao(produto.descricao);
      setValores(valoresDe(produto));
    }
  }, [produto]);

  const set = (campo: keyof Valores) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  const salvar = useMutation({
    mutationFn: async () => {
      const payload: ProdutoInput = { grupoCodigo, classificacaoCodigo, itemCodigo, descricao };
      // Na edição, campo apagado vai como null (limpa no banco); na criação, vazio é omitido
      for (const c of CAMPOS_NUMERICOS) {
        const n = numero(valores[c]);
        if (n !== null || !isNovo) payload[c] = n;
      }
      for (const c of CAMPOS_TEXTO) {
        const t = texto(valores[c]);
        if (t !== null || !isNovo) payload[c] = t;
      }
      if (isNovo) return criarProduto(payload);
      return atualizarProduto(produtoId!, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['produto', produtoId] });
      navigate('/produtos');
    },
  });

  const excluir = useMutation({
    mutationFn: () => excluirProduto(produtoId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.removeQueries({ queryKey: ['produto', produtoId] });
      navigate('/produtos');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    salvar.mutate();
  }

  /** Input numérico com as casas decimais do PIC legado. */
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
        <h2>{isNovo ? 'Novo produto' : `Editar produto ${produto?.codigo ?? ''}`}</h2>
        <Link to="/produtos" className="link">
          Voltar
        </Link>
      </div>

      {produto && <InformacoesLegado produto={produto} />}

      <form className="form" onSubmit={onSubmit}>
        <h3>Identificação</h3>
        <div className="form-row">
          <label>
            Grupo
            <select
              value={grupoCodigo}
              onChange={(e) => setGrupoCodigo(Number(e.target.value))}
              disabled={!isNovo}
            >
              {grupos?.map((g) => (
                <option key={g.id} value={g.codigo}>
                  {g.codigo} — {g.descricao}
                </option>
              ))}
            </select>
          </label>
          <label>
            Classificação
            <select
              value={classificacaoCodigo}
              onChange={(e) => setClassificacaoCodigo(Number(e.target.value))}
              disabled={!isNovo}
            >
              {classificacoes?.map((c) => (
                <option key={c.id} value={c.codigo}>
                  {c.codigo} — {c.descricao}
                </option>
              ))}
            </select>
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
          {campoTexto('planejamento', 'Planejamento', 1)}
        </div>
        <div className="form-row">
          {campoTexto('desenhoSparta', 'Desenho Sparta', 15)}
          {campoTexto('desenhoCliente', 'Desenho cliente', 15)}
        </div>

        <h3>Preços e estoque</h3>
        <div className="form-row">
          {campoNumero('precoCusto', 'Preço de custo', 2, 99999999.99)}
          {campoNumero('precoVenda', 'Preço de venda', 2, 99999999.99)}
        </div>
        <div className="form-row">
          {campoNumero('estoqueMin', 'Estoque mínimo', 3, 999999.999)}
          {campoNumero('estoqueMax', 'Estoque máximo', 3, 999999.999)}
        </div>

        <h3>Peso e embalagem</h3>
        <div className="form-row">
          {campoNumero('peso', 'Peso líquido', 3, 9999.999)}
          {campoNumero('pesoBruto', 'Peso bruto', 3, 999.999)}
        </div>
        <div className="form-row">
          {campoNumero('qtdeEmbalagemInterna', 'Qtde. por embalagem interna', 0, 99999999)}
          {campoNumero('embalagem', 'Embalagem', 0, 999999)}
          {campoTexto('descarga', 'Descarga', 15)}
        </div>

        <h3>Fiscal e classificação</h3>
        <div className="form-row">
          {campoTexto('codigoFiscal', 'Código fiscal', 1)}
          {campoTexto('codigoTributario', 'Código tributário', 1)}
          {campoNumero('percentualIpi', 'IPI (%)', 1, 999.9)}
        </div>
        <div className="form-row">
          {campoTexto('classifAbc', 'Classificação ABC', 1)}
          {campoTexto('classifAbc2', 'Classificação ABC 2', 1)}
        </div>

        <h3>Produção</h3>
        <div className="form-row">
          {campoTexto('almoxarifado', 'Almoxarifado', 4)}
          {campoTexto('equipamento', 'Equipamento', 6)}
          {campoTexto('ferramenta', 'Ferramenta', 10)}
        </div>
        <div className="form-row">
          {campoTexto('delivery', 'Delivery', 6)}
          {campoTexto('usingLegado', 'Using', 6)}
        </div>

        {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}

        <div className="form-actions">
          {podeSalvar && (
            <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </button>
          )}
          {!isNovo && can('produtos.excluir') && (
            <ConfirmarExclusao
              pergunta="Excluir este produto?"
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

/** Dados do sistema antigo que não são editados aqui (mudam por movimentação). */
function InformacoesLegado({ produto }: { produto: Produto }) {
  const qtd = produto.quantidadeEstoque == null ? null : Number(produto.quantidadeEstoque);
  return (
    <dl className="detail-grid compact">
      <dt>Estoque atual</dt>
      <dd className={qtd != null && qtd < 0 ? 'erro' : undefined}>
        {formatarNumero(produto.quantidadeEstoque, 3)} {produto.unidade ?? ''}
      </dd>
      <dt>Estoque em processo</dt>
      <dd>{formatarNumero(produto.estoqueProcesso, 2)}</dd>
      <dt>Valor do estoque</dt>
      <dd>{formatarNumero(produto.valorEstoque, 2)}</dd>
      <dt>Última entrada</dt>
      <dd>{formatarData(produto.dataUltimaEntrada)}</dd>
      <dt>Última saída</dt>
      <dd>{formatarData(produto.dataUltimaSaida)}</dd>
      <dt>Último preço</dt>
      <dd>{formatarData(produto.dataUltimoPreco)}</dd>
    </dl>
  );
}
