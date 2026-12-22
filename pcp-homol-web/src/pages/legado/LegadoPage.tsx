import { useQuery } from '@tanstack/react-query';
import { FormEvent, Fragment, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  listarArquivosLegado,
  listarRegistrosLegado,
  type RegistroLegado,
  type SituacaoLegado,
} from '../../api/legado';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';

const SITUACOES: { valor: SituacaoLegado | ''; rotulo: string }[] = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'ATIVO', rotulo: 'Vigentes' },
  { valor: 'SOBRESCRITO', rotulo: 'Sobrescritos' },
  { valor: 'ORFAO', rotulo: 'Órfãos' },
];

const BADGE: Record<SituacaoLegado, { classe: string; rotulo: string; titulo: string }> = {
  ATIVO: { classe: 'badge-success', rotulo: 'Vigente', titulo: 'Registro vigente no sistema antigo' },
  SOBRESCRITO: {
    classe: 'badge-warning',
    rotulo: 'Sobrescrito',
    titulo: 'Cópia antiga que o sistema antigo já tinha substituído (ex.: número de pedido reaproveitado)',
  },
  ORFAO: { classe: 'badge-neutral', rotulo: 'Órfão', titulo: 'A OP a que o registro pertence já não existia no sistema antigo' },
};

/**
 * Histórico completo do sistema antigo: cada registro de cada arquivo .DAT, como estava.
 * Somente consulta — cobre também o que ainda não tem tela própria.
 */
export function LegadoPage() {
  const [params, setParams] = useSearchParams();
  const arquivo = params.get('arquivo');

  return arquivo ? (
    <RegistrosArquivo arquivo={arquivo} voltar={() => setParams({})} />
  ) : (
    <ListaArquivos abrir={(a) => setParams({ arquivo: a })} />
  );
}

function ListaArquivos({ abrir }: { abrir: (arquivo: string) => void }) {
  const [filtro, setFiltro] = useState('');
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['legado-arquivos'],
    queryFn: listarArquivosLegado,
  });
  const termo = filtro.trim().toLowerCase();
  const lista = (data ?? []).filter(
    (a) => !termo || a.arquivo.toLowerCase().includes(termo) || a.descricao.toLowerCase().includes(termo),
  );
  const total = (data ?? []).reduce((s, a) => s + a.ativos + a.sobrescritos + a.orfaos, 0);

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Histórico do sistema antigo"
        subtitle="Todos os registros de todos os arquivos do PCP antigo, exatamente como estavam. Somente consulta."
      />
      <section className="card">
        <form className="search-form" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search"
            placeholder="Filtrar por arquivo ou descrição…"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
        </form>
        {isLoading && <p>Carregando...</p>}
        {isError && <p className="erro">{(error as Error).message}</p>}
        {data && (
          <>
            <p className="meta">
              {data.length} arquivos · {total.toLocaleString('pt-BR')} registros
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Arquivo</th>
                    <th>Conteúdo</th>
                    <th>Tabela no sistema novo</th>
                    <th className="num">Vigentes</th>
                    <th className="num">Sobrescritos</th>
                    <th className="num">Órfãos</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((a) => (
                    <tr key={a.arquivo}>
                      <td className="mono">{a.arquivo}</td>
                      <td>{a.descricao}</td>
                      <td className="mono">{a.tabela ?? '—'}</td>
                      <td className="num">{a.ativos.toLocaleString('pt-BR')}</td>
                      <td className="num">{a.sobrescritos ? a.sobrescritos.toLocaleString('pt-BR') : '—'}</td>
                      <td className="num">{a.orfaos ? a.orfaos.toLocaleString('pt-BR') : '—'}</td>
                      <td>
                        <button type="button" className="link" onClick={() => abrir(a.arquivo)}>
                          Consultar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function RegistrosArquivo({ arquivo, voltar }: { arquivo: string; voltar: () => void }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<SituacaoLegado | ''>('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['legado-registros', arquivo, situacao, busca, page],
    queryFn: () =>
      listarRegistrosLegado({
        arquivo,
        situacao: situacao || undefined,
        search: busca || undefined,
        page,
        limit: 25,
      }),
  });

  function aplicarBusca(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setBusca(search.trim());
  }

  return (
    <>
      <PageHeader
        eyebrow="Histórico do sistema antigo"
        title={data?.arquivo.descricao ?? arquivo}
        subtitle={`${arquivo}${data?.arquivo.tabela ? ` · tabela ${data.arquivo.tabela}` : ''}`}
        actions={
          <button type="button" className="link" onClick={voltar}>
            Voltar aos arquivos
          </button>
        }
      />
      <section className="card">
        <div className="tabs">
          {SITUACOES.map((s) => (
            <button
              key={s.valor}
              type="button"
              className={`tab${situacao === s.valor ? ' tab--active' : ''}`}
              onClick={() => {
                setSituacao(s.valor);
                setPage(1);
              }}
            >
              {s.rotulo}
            </button>
          ))}
        </div>
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Buscar na chave ou em qualquer campo (código, descrição, OP…)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn">
            Buscar
          </button>
        </form>

        {isLoading && <p>Carregando...</p>}
        {isError && <p className="erro">{(error as Error).message}</p>}

        {data && (
          <>
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} registros</p>
            {data.data.length === 0 ? (
              <p className="muted">Nenhum registro encontrado.</p>
            ) : (
              <div className="legado-registros">
                {data.data.map((r) => (
                  <Registro key={r.id} registro={r} />
                ))}
              </div>
            )}
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}

/** Nome camelCase do FD → rótulo legível (pdCodPedido → "pd cod pedido"). */
const rotulo = (k: string) => k.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

function Registro({ registro }: { registro: RegistroLegado }) {
  const badge = BADGE[registro.situacao];
  const campos = Object.entries(registro.dados);
  return (
    <details className="legado-registro">
      <summary>
        <span className="mono">{registro.chave.replace(/\|+$/, '').replace(/\|/g, ' · ') || '(sem chave)'}</span>
        <span className={`badge ${badge.classe}`} title={badge.titulo}>
          {badge.rotulo}
        </span>
        <span className="meta">{resumo(campos)}</span>
      </summary>
      <dl className="detail-grid compact">
        {campos.map(([k, v]) => (
          <Fragment key={k}>
            <dt>{rotulo(k)}</dt>
            <dd className="mono">
              {typeof v === 'object' && v !== null ? <pre>{JSON.stringify(v, null, 1)}</pre> : String(v)}
            </dd>
          </Fragment>
        ))}
      </dl>
    </details>
  );
}

/** Primeiros textos do registro, para identificar sem abrir. */
function resumo(campos: [string, unknown][]) {
  return campos
    .filter(([, v]) => typeof v === 'string' && /[A-Za-zÀ-ú]{3}/.test(v))
    .slice(0, 3)
    .map(([, v]) => v as string)
    .join(' · ');
}
