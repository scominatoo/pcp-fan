import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  listarEquipamentos,
  listarGruposEquipamento,
  type HorarioDia,
} from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarNumero } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** TAB-HOR-TRAB OCCURS 7 — a ocorrência 1 é segunda (sexta sai mais cedo nos dados). */
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const hm = (h?: string, m?: string) => (h ? `${h.padStart(2, '0')}:${(m ?? '0').padStart(2, '0')}` : null);

function turnoDoDia(d: HorarioDia) {
  const t1 = hm(d.hrEnt, d.mnEnt) && hm(d.hrSai, d.mnSai) ? `${hm(d.hrEnt, d.mnEnt)}–${hm(d.hrSai, d.mnSai)}` : null;
  const t2 = hm(d.hrEnt1, d.mnEnt1) && hm(d.hrSai1, d.mnSai1) ? `${hm(d.hrEnt1, d.mnEnt1)}–${hm(d.hrSai1, d.mnSai1)}` : null;
  return [t1, t2].filter(Boolean).join(' / ');
}

/** Agrupa dias seguidos com o mesmo horário: "Seg–Qui 07:00–11:30 / 12:30–17:30 · Sex …" */
export function resumirHorario(dias: HorarioDia[] | null) {
  if (!dias?.length) return '—';
  const partes: { de: number; ate: number; turno: string }[] = [];
  for (const d of dias) {
    const turno = turnoDoDia(d);
    if (!turno) continue;
    const i = d.ocorrencia - 1;
    const ult = partes[partes.length - 1];
    if (ult && ult.turno === turno && ult.ate === i - 1) ult.ate = i;
    else partes.push({ de: i, ate: i, turno });
  }
  return (
    partes
      .map((p) => `${DIAS[p.de]}${p.ate > p.de ? `–${DIAS[p.ate]}` : ''} ${p.turno}`)
      .join(' · ') || '—'
  );
}

/** Equipamentos (PCPA64I / PC1064). */
export function EquipamentosPage() {
  const { can } = useAuth();
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('equipamentos', listarEquipamentos);
  const { data: grupos } = useQuery({ queryKey: ['equipamento-grupos'], queryFn: listarGruposEquipamento });
  const nomeGrupo = (g: number) => grupos?.find((x) => x.eqptoCodigo === g)?.eqptoDescricao ?? '';

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Equipamentos"
        subtitle="Máquinas da fábrica, com custos e horário de trabalho (PC1064). Os grupos ficam em Grupos de equipamento (PC1065)."
        actions={
          <>
            <Link to="/equipamentos/grupos" className="btn">
              Grupos de equipamento
            </Link>
            {can('equipamentos.criar') && (
              <Link to="/equipamentos/novo" className="btn btn-primary">
                Novo equipamento
              </Link>
            )}
          </>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Descrição ou modelo…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} equipamentos</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Modelo / marca</th>
                    <th className="num">Ano</th>
                    <th>Capacidade</th>
                    <th className="num">Qtde.</th>
                    <th className="num">Custo/h</th>
                    <th>Horário de trabalho</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((e) => (
                    <tr key={e.id}>
                      <td title={nomeGrupo(e.grupoCodigo)}>
                        {e.grupoCodigo}
                        {nomeGrupo(e.grupoCodigo) && <div className="meta">{nomeGrupo(e.grupoCodigo)}</div>}
                      </td>
                      <td className="mono">
                        <Link to={`/equipamentos/${e.id}`} className="link">
                          {e.codigo}
                        </Link>
                      </td>
                      <td>{e.descricao ?? '—'}</td>
                      <td>{[e.modelo, e.marca].filter(Boolean).join(' / ') || '—'}</td>
                      <td className="num">{e.ano ?? '—'}</td>
                      <td>{e.capacidade ?? '—'}</td>
                      <td className="num">{e.quantidade ?? '—'}</td>
                      <td className="num" title={`M: ${formatarNumero(e.custoM, 2)} · S: ${formatarNumero(e.custoS, 2)}`}>
                        {formatarNumero(e.custoHora, 2)}
                      </td>
                      <td>{resumirHorario(e.horarioTrabalho)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}
