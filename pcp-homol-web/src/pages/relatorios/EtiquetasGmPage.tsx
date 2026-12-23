import { useQuery } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { obterClientePorCodigo } from '../../api/clientes';
import { listarProdutos } from '../../api/produtos';
import type { Produto } from '../../api/types';
import { PageHeader } from '../../components/PageHeader';

type Campos = {
  referencia: string;
  container: string;
  gross: string;
  material: string;
  planta: string;
  delivery: string;
  eng: string;
  lote: string;
  mfg: string;
  parts: string;
};

const LIMITES: Record<keyof Campos, number> = {
  referencia: 10,
  container: 10,
  gross: 10,
  material: 10,
  planta: 2,
  delivery: 10,
  eng: 5,
  lote: 5,
  mfg: 5,
  parts: 5,
};

const ROTULOS: Record<keyof Campos, string> = {
  referencia: 'Reference',
  container: 'Container type',
  gross: 'Gross weight',
  material: 'Material handling code',
  planta: 'Planta (PLT)',
  delivery: 'Dock / STK (delivery)',
  eng: 'Eng. specs date',
  lote: 'Lote nº',
  mfg: 'MFG date',
  parts: 'Parts good up to',
};

/** ZPL não aceita ^ e ~ dentro do texto; o legado também não tinha acento na etiqueta. */
const limpar = (v: string | null | undefined, max: number) =>
  (v ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\^~]/g, ' ')
    .slice(0, max);

/** Código de barras EAN-13: os dígitos do desenho, alinhados à direita com zeros (como o PC1096). */
export function codigoBarrasDesenho(desenho: string) {
  return desenho.replace(/\D/g, '').slice(-13).padStart(13, '0');
}

/**
 * Quantidade por etiqueta: uma por embalagem cheia (CI-QTDE-EMB-INT) e mais uma com o resto.
 * Sem embalagem cadastrada, ou quantidade menor que a embalagem, sai uma etiqueta só.
 */
export function quantidadesPorEtiqueta(total: number, embalagem: number | null) {
  if (!embalagem || total <= embalagem) return [total];
  const cheias = Math.floor(total / embalagem);
  const resto = total - cheias * embalagem;
  return [...Array(cheias).fill(embalagem), ...(resto ? [resto] : [])];
}

/** Uma etiqueta no layout do PC1096 (Zebra, 640 pontos de altura). */
function etiquetaZpl(cliente: string, p: Produto, qtde: number, c: Campos) {
  const f = (k: keyof Campos) => limpar(c[k], LIMITES[k]);
  return [
    '^XA^MD20^LL640^LH1,1',
    '^FO24,24^ADN,9,5^FD TO:^FS',
    `^FO24,40^ADN,18,10^FD ${limpar(cliente, 40)}^FS`,
    '^FO24,80^ADN,9,5^FD FROM:^FS',
    '^FO24,96^ADN,36,20^FD FANANDRI^FS',
    '^FO24,160^ADN,9,5^FD PART NAME^FS',
    `^FO24,176^ADN,36,20^FD ${limpar(p.descricao, 40)}^FS`,
    '^FO24,240^ADN,9,5^FD PART NUMBER^FS',
    `^FO24,256^ADN,44,23^FD ${limpar(p.desenhoCliente, 15)}^FS`,
    `^FO48,360^BY3,,60^BEN,60,Y,N^FD${codigoBarrasDesenho(p.desenhoCliente ?? '')}^FS`,
    '^FO24,480^ADN,9,5^FD QUANTITY                              REFERENCE^FS',
    `^FO24,496^ADN,36,20^FD ${qtde.toLocaleString('pt-BR')}^FS`,
    `^FO320,496^ADN,36,20^FD ${f('referencia')}^FS`,
    '^FO24,560^ADN,9,5^FD CONTAINER TYPE          GROSS WEIGHT^FS',
    `^FO24,576^ADN,36,20^FD ${f('container')}^FS`,
    `^FO320,576^ADN,36,20^FD ${f('gross')}^FS`,
    '^FO24,640^ADN,9,5^FD MATERIAL HANDLING CODE  PLT-DOCK-STK^FS',
    `^FO24,656^ADN,18,10^FD ${f('material')}^FS`,
    `^FO320,656^ADN,18,10^FD ${f('planta')} ${f('delivery')}^FS`,
    '^FO24,704^ADN,9,5^FD ENG.SPECS DATE   LOTE NO:                     MFG.DATE:    PARTS GOOD UP TO^FS',
    `^FO24,720^ADN,12,6^FD ${f('eng')}  ${f('lote')}^FS`,
    `^FO320,720^ADN,12,6^FD ${f('mfg')}  ${f('parts')}^FS`,
    '^XZ',
  ].join('\n');
}

/** PC1096 — emissão de etiquetas de código de barras das caçambas GM (arquivo ZPL para a Zebra). */
export function EtiquetasGmPage() {
  const [codigoCliente, setCodigoCliente] = useState('');
  const [desenho, setDesenho] = useState('');
  const [busca, setBusca] = useState<{ cliente: number; desenho: string } | null>(null);
  const [produtoId, setProdutoId] = useState<number | null>(null);
  const [quantidade, setQuantidade] = useState('');
  const [campos, setCampos] = useState<Campos>({
    referencia: '',
    container: '',
    gross: '',
    material: '',
    planta: '',
    delivery: '',
    eng: '',
    lote: '',
    mfg: '',
    parts: '',
  });
  const [gerado, setGerado] = useState<string | null>(null);

  const cliente = useQuery({
    queryKey: ['cliente-codigo', busca?.cliente],
    queryFn: () => obterClientePorCodigo(busca!.cliente),
    enabled: busca != null,
  });
  const produtos = useQuery({
    queryKey: ['produtos-desenho', busca?.desenho],
    queryFn: () => listarProdutos({ search: busca!.desenho, limit: 50 }),
    enabled: busca != null,
  });
  const candidatos = (produtos.data?.data ?? []).filter(
    (p) => (p.desenhoCliente ?? '').trim().toUpperCase() === busca?.desenho.toUpperCase(),
  );
  const produto = candidatos.find((p) => p.id === produtoId) ?? (candidatos.length === 1 ? candidatos[0] : undefined);

  // Como o legado: delivery e container vêm do cadastro do produto (CI-DELIVERY, CI-EQPTO)
  const produtoAtual = produto?.id;
  useEffect(() => {
    if (!produto) return;
    setCampos((c) => ({ ...c, delivery: produto.delivery?.trim() ?? '', container: produto.equipamento?.trim() ?? '' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produtoAtual]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    setGerado(null);
    setProdutoId(null);
    setBusca({ cliente: Number(codigoCliente), desenho: desenho.trim() });
  }

  function escolher(p: Produto) {
    setProdutoId(p.id);
  }

  const qtdes = produto && Number(quantidade) > 0 ? quantidadesPorEtiqueta(Number(quantidade), produto.qtdeEmbalagemInterna) : [];

  function gerar(e: FormEvent) {
    e.preventDefault();
    if (!produto || !cliente.data || !qtdes.length) return;
    const zpl = qtdes.map((q) => etiquetaZpl(cliente.data!.empresa, produto, q, campos)).join('\n');
    const url = URL.createObjectURL(new Blob([zpl], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `etiquetas-gm-${limpar(produto.desenhoCliente, 15).trim() || 'produto'}.zpl`;
    a.click();
    URL.revokeObjectURL(url);
    setGerado(`${qtdes.length} etiqueta(s) gerada(s).`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Relatório · PC1096"
        title="Etiquetas de caçambas GM"
        subtitle="Gera o arquivo ZPL das etiquetas de código de barras para a impressora Zebra."
        actions={
          <Link to="/relatorios" className="btn btn-sm">
            Voltar
          </Link>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={buscar}>
          <input type="number" min={1} placeholder="Código do cliente" value={codigoCliente} onChange={(e) => setCodigoCliente(e.target.value)} required aria-label="Código do cliente" />
          <input type="text" maxLength={15} placeholder="Desenho do cliente" value={desenho} onChange={(e) => setDesenho(e.target.value)} required aria-label="Desenho" />
          <button type="submit" className="btn">
            Buscar
          </button>
        </form>
        {cliente.isError && <p className="erro">Cliente: {(cliente.error as Error).message}</p>}
        {cliente.data && <p className="meta">Cliente: {cliente.data.empresa}</p>}
        {busca && produtos.isSuccess && candidatos.length === 0 && <p className="erro">Nenhum produto com o desenho {busca.desenho}.</p>}
        {candidatos.length > 1 && (
          <div className="form-row">
            {candidatos.map((p) => (
              <button key={p.id} type="button" className={`btn btn-sm${produto?.id === p.id ? ' btn-primary' : ''}`} onClick={() => escolher(p)}>
                {p.descricao}
              </button>
            ))}
          </div>
        )}

        {produto && cliente.data && (
          <form className="form form-largo" onSubmit={gerar}>
            <p className="meta">
              {produto.desenhoCliente} — {produto.descricao} · embalagem: {produto.qtdeEmbalagemInterna || 'não cadastrada'} · código de barras{' '}
              <span className="mono">{codigoBarrasDesenho(produto.desenhoCliente ?? '')}</span>
            </p>
            <div className="form-row">
              <label>
                Quantidade *
                <input type="number" min={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} required />
                {qtdes.length > 0 && (
                  <span className="muted">
                    {qtdes.length} etiqueta(s): {qtdes.map((q) => q.toLocaleString('pt-BR')).join(' + ')}
                  </span>
                )}
              </label>
              {(Object.keys(ROTULOS) as Array<keyof Campos>).map((k) => (
                <label key={k}>
                  {ROTULOS[k]}
                  <input type="text" maxLength={LIMITES[k]} value={campos[k]} onChange={(e) => setCampos((c) => ({ ...c, [k]: e.target.value }))} />
                </label>
              ))}
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={!qtdes.length}>
                Gerar arquivo das etiquetas
              </button>
            </div>
            {gerado && (
              <p className="muted">
                {gerado} Envie o arquivo .zpl para a impressora Zebra (no legado, o comando "GM" copiava o arquivo para a impressora).
              </p>
            )}
          </form>
        )}
      </section>
    </>
  );
}
