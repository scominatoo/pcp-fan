import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { obterFornecedor } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';

const v = (x: string | number | null | undefined) => (x == null || x === '' ? '—' : String(x));
const cep = (a: number | null, b: number | null) =>
  a ? `${String(a).padStart(5, '0')}-${String(b ?? 0).padStart(3, '0')}` : '—';

/** Detalhe somente leitura de um fornecedor (PCPA05I). */
export function FornecedorDetailPage() {
  const { id } = useParams();
  const fornecedorId = Number(id);
  const { data: f, isLoading, isError, error } = useQuery({
    queryKey: ['fornecedor', fornecedorId],
    queryFn: () => obterFornecedor(fornecedorId),
    enabled: Number.isFinite(fornecedorId) && fornecedorId > 0,
  });

  if (isLoading) return <p>Carregando fornecedor…</p>;
  if (isError || !f) return <p className="erro">{(error as Error)?.message ?? 'Fornecedor não encontrado'}</p>;

  const telefones = [f.fone1, f.fone2, f.fone3, f.fone4, f.fone5].filter(Boolean).join(' · ');

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title={[f.empresa, f.sufixo].filter(Boolean).join(' — ') || `Fornecedor ${f.codigo}`}
        subtitle={`Código ${v(f.codigo)} · origem PCPA05I`}
        actions={
          <Link to="/compras/fornecedores" className="link">
            Voltar à lista
          </Link>
        }
      />
      <section className="card">
        <h2>Dados cadastrais</h2>
        <dl className="detail-grid">
          <dt>Código</dt>
          <dd className="mono">{v(f.codigo)}</dd>
          <dt>CNPJ / CGC</dt>
          <dd className="mono">{v(f.cgc)}</dd>
          <dt>Inscrição estadual</dt>
          <dd className="mono">{v(f.inscr)}</dd>
        </dl>
      </section>
      <section className="card">
        <h2>Endereço e contato</h2>
        <dl className="detail-grid">
          <dt>Endereço</dt>
          <dd>{v(f.endereco)}</dd>
          <dt>Bairro</dt>
          <dd>{v(f.bairro)}</dd>
          <dt>Cidade / UF</dt>
          <dd>{[f.cidade, f.estado].filter(Boolean).join(' / ') || '—'}</dd>
          <dt>CEP</dt>
          <dd className="mono">{cep(f.cep1, f.cep2)}</dd>
          <dt>Cobrança</dt>
          <dd>{v(f.cobrcf)}</dd>
          <dt>DDI / DDD</dt>
          <dd>{[f.ddi, f.ddd].filter(Boolean).join(' / ') || '—'}</dd>
          <dt>Telefones</dt>
          <dd>{telefones || '—'}</dd>
          <dt>Fax / telex</dt>
          <dd>{[f.fax, f.telex].filter(Boolean).join(' / ') || '—'}</dd>
          <dt>Contatos</dt>
          <dd>{[f.contato1, f.contato2, f.contato3].filter(Boolean).join(' · ') || '—'}</dd>
        </dl>
      </section>
    </>
  );
}
