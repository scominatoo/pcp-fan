import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { emissaoLotesMp, type LoteMp } from '../../api/lotes-mp';
import { formatarData, formatarNumero } from '../../lib/formatar';

const linhas = (n: number) => Array.from({ length: n }, (_, i) => <div key={i} className="nrmp-linha" />);

function Ficha({ l }: { l: LoteMp }) {
  return (
    <article className="emissao-doc nrmp-ficha">
      <header className="nrmp-cabecalho">
        <div>
          <strong>INDÚSTRIA METALÚRGICA FANANDRI LTDA</strong>
          <div>Nota de recebimento de matéria-prima</div>
        </div>
        <div className="nrmp-codigo mono">{l.codigo}</div>
      </header>

      <div className="nrmp-grade">
        <div className="nrmp-campo nrmp-largo">
          <span>Fornecedor</span>
          {l.fornecedorCodigo ?? ''} {l.fornecedorNome ?? ''}
        </div>
        <div className="nrmp-campo">
          <span>NF</span>
          {l.nota ?? ''}
          {l.serie ? `/${l.serie}` : ''}
        </div>
        <div className="nrmp-campo">
          <span>Data</span>
          {formatarData(l.dataEntrada)}
        </div>
        <div className="nrmp-campo">
          <span>Corrida</span>
          {l.corrida ?? ''}
        </div>
        <div className="nrmp-campo">
          <span>Quantidade</span>
          {formatarNumero(l.quantidade, 3)} {l.unidade ?? ''}
        </div>
        <div className="nrmp-campo">
          <span>Peso líquido</span>
        </div>
        <div className="nrmp-campo">
          <span>Destino / Cód.</span>
          {l.ofCodigo ?? ''}
        </div>
        <div className="nrmp-campo nrmp-largo">
          <span>Material</span>
          <span className="mono">{l.materiaPrimaCodigo}</span> {l.materiaPrimaDescricao ?? ''}
        </div>
        <div className="nrmp-campo">
          <span>Perfil</span>
        </div>
        <div className="nrmp-campo">
          <span>Bitola</span>
        </div>
      </div>

      <div className="nrmp-duas">
        <section>
          <h3>Laboratório</h3>
          <p className="nrmp-sub">Análise química</p>
          {['% Carbono', '% Enxofre', 'Teste fagulha', 'Espectrômetro'].map((t) => (
            <div key={t} className="nrmp-item">
              ( ) {t}: <span className="nrmp-linha-inline" />
            </div>
          ))}
          {linhas(3)}
          <p className="nrmp-sub">Ensaios físicos e metalográficos</p>
          {['Dureza HRb', 'Dureza HRb', 'Dureza HB', 'Resistência à tração (kg/mm²)', 'Estrutura', 'Descarbonetação', 'Magna flux', 'Trincas'].map((t, i) => (
            <div key={i} className="nrmp-item">
              {t}: <span className="nrmp-linha-inline" />
            </div>
          ))}
          <div className="nrmp-visto">Data ___/___/_____ Visto ____________</div>
        </section>
        <section>
          <h3>Dimensional</h3>
          <p className="nrmp-sub">Anotações gerais sobre aspecto e dimensões</p>
          {linhas(14)}
          <div className="nrmp-visto">Data ___/___/_____ Visto ____________</div>
        </section>
      </div>

      <section className="nrmp-liberacao">
        <h3>Liberação para uso</h3>
        <div>Posição: ________________________________</div>
        <div className="nrmp-duas">
          <div className="nrmp-visto">Laboratório — Data ___/___/_____ Visto ____________</div>
          <div className="nrmp-visto">Dimensional — Data ___/___/_____ Visto ____________</div>
        </div>
      </section>

      <footer className="nrmp-rodape">
        <div className="nrmp-codigo mono">NRMP: {l.codigo}</div>
        <div>MATERIAL AGUARDANDO LIBERAÇÃO PARA USO</div>
        <div>UTILIZAR SOMENTE SE AUTORIZADO</div>
      </footer>
    </article>
  );
}

/** PC1077 — emissão das fichas NRMP (nota de recebimento de MP) de uma faixa de lotes. */
export function EmissaoNrmpPage() {
  const [params, setParams] = useSearchParams();
  const [de, setDe] = useState(params.get('de') ?? '');
  const [ate, setAte] = useState(params.get('ate') ?? '');
  const deAplicado = params.get('de');
  const ateAplicado = params.get('ate');

  const fichas = useQuery({
    queryKey: ['lotes-mp-emissao', deAplicado, ateAplicado],
    queryFn: () => emissaoLotesMp(deAplicado!, ateAplicado!),
    enabled: !!deAplicado && !!ateAplicado,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setParams({ de: de.trim().toUpperCase(), ate: (ate.trim() || de.trim()).toUpperCase() });
  }

  return (
    <div className="emissao-wrap">
      <div className="emissao-toolbar no-print">
        <Link to="/lotes-mp" className="link">
          Voltar aos lotes
        </Link>
        <form className="search-form" onSubmit={onSubmit}>
          <input type="text" placeholder="Lote inicial (S-120)" value={de} onChange={(e) => setDe(e.target.value)} required aria-label="Lote inicial" />
          <input type="text" placeholder="Lote final (S-130)" value={ate} onChange={(e) => setAte(e.target.value)} aria-label="Lote final" />
          <button type="submit" className="btn">
            Gerar
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!fichas.data?.length}>
            Imprimir
          </button>
        </form>
      </div>
      {fichas.isLoading && <p>Carregando...</p>}
      {fichas.isError && <p className="erro">{(fichas.error as Error).message}</p>}
      {fichas.data?.length === 0 && <p className="muted">Nenhum lote nessa faixa.</p>}
      {fichas.data && fichas.data.length > 0 && <p className="meta no-print">{fichas.data.length} ficha(s) — uma por página.</p>}
      {fichas.data?.map((l) => <Ficha key={l.id} l={l} />)}
    </div>
  );
}
