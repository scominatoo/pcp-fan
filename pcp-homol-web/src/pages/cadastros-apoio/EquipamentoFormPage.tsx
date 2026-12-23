import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarEquipamento,
  criarEquipamento,
  excluirEquipamento,
  listarGruposEquipamento,
  obterEquipamento,
  type EquipamentoInput,
  type HorarioDia,
  type HorarioDiaInput,
} from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';
import { formatarNumero } from '../../lib/formatar';

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const TURNOS = ['entrada', 'saida', 'entrada1', 'saida1'] as const;
type Turno = (typeof TURNOS)[number];
type LinhaHorario = Record<Turno, string>;

const TEXTOS = ['descricao', 'modelo', 'marca', 'capacidade'] as const;
const NUMEROS = ['ano', 'quantidade', 'custoHora'] as const;
type Campo = (typeof TEXTOS)[number] | (typeof NUMEROS)[number];

const vazio = (): LinhaHorario => ({ entrada: '', saida: '', entrada1: '', saida1: '' });
const hhmm = (h?: string, m?: string) => (h ? `${h.padStart(2, '0')}:${(m ?? '0').padStart(2, '0')}` : '');

function lerHorario(dias: HorarioDia[] | null): LinhaHorario[] {
  const linhas = DIAS.map(vazio);
  for (const d of dias ?? []) {
    const l = linhas[d.ocorrencia - 1];
    if (!l) continue;
    l.entrada = hhmm(d.hrEnt, d.mnEnt);
    l.saida = hhmm(d.hrSai, d.mnSai);
    l.entrada1 = hhmm(d.hrEnt1, d.mnEnt1);
    l.saida1 = hhmm(d.hrSai1, d.mnSai1);
  }
  return linhas;
}

/** Cadastro de equipamento (PC1064). */
export function EquipamentoFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const equipamentoId = Number(id);
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'equipamentos.criar' : 'equipamentos.editar');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [grupo, setGrupo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [valores, setValores] = useState<Record<Campo, string>>({
    descricao: '',
    modelo: '',
    marca: '',
    capacidade: '',
    ano: '',
    quantidade: '',
    custoHora: '',
  });
  const [horario, setHorario] = useState<LinhaHorario[]>(() => DIAS.map(vazio));
  const [carregado, setCarregado] = useState(false);

  const equipamento = useQuery({
    queryKey: ['equipamento', equipamentoId],
    queryFn: () => obterEquipamento(equipamentoId),
    enabled: !isNovo && Number.isFinite(equipamentoId),
  });
  const grupos = useQuery({ queryKey: ['equipamento-grupos'], queryFn: listarGruposEquipamento });

  useEffect(() => {
    const e = equipamento.data;
    if (!e || carregado) return;
    setCarregado(true);
    setGrupo(String(e.grupoCodigo));
    setCodigo(String(e.codigo));
    setValores({
      descricao: e.descricao ?? '',
      modelo: e.modelo ?? '',
      marca: e.marca ?? '',
      capacidade: e.capacidade ?? '',
      ano: e.ano == null ? '' : String(e.ano),
      quantidade: e.quantidade == null ? '' : String(e.quantidade),
      custoHora: e.custoHora == null ? '' : String(Number(e.custoHora)),
    });
    setHorario(lerHorario(e.horarioTrabalho));
  }, [equipamento.data, carregado]);

  const salvar = useMutation({
    mutationFn: (payload: EquipamentoInput) =>
      isNovo ? criarEquipamento(payload) : atualizarEquipamento(equipamentoId, payload),
    onSuccess: (salvo) => {
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] });
      queryClient.setQueryData(['equipamento', salvo.id], salvo);
      navigate('/equipamentos');
    },
  });
  const excluir = useMutation({
    mutationFn: () => excluirEquipamento(equipamentoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] });
      navigate('/equipamentos');
    },
  });

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const num = (c: (typeof NUMEROS)[number]) => (valores[c] === '' ? null : Number(valores[c].replace(',', '.')));
    const horarioTrabalho: HorarioDiaInput[] = [];
    horario.forEach((l, i) => {
      const dia: HorarioDiaInput = { dia: i + 1 };
      for (const t of TURNOS) if (l[t]) dia[t] = l[t];
      if (Object.keys(dia).length > 1) horarioTrabalho.push(dia);
    });
    const payload: EquipamentoInput = {
      descricao: valores.descricao.trim() || null,
      modelo: valores.modelo.trim() || null,
      marca: valores.marca.trim() || null,
      capacidade: valores.capacidade.trim() || null,
      ano: num('ano'),
      quantidade: num('quantidade'),
      custoHora: num('custoHora'),
      horarioTrabalho,
    };
    if (isNovo) Object.assign(payload, { grupoCodigo: Number(grupo), codigo: Number(codigo) });
    salvar.mutate(payload);
  }

  const set = (c: Campo) => (e: { target: { value: string } }) => setValores((v) => ({ ...v, [c]: e.target.value }));
  const setTurno = (dia: number, t: Turno) => (e: { target: { value: string } }) =>
    setHorario((h) => h.map((l, i) => (i === dia ? { ...l, [t]: e.target.value } : l)));
  const copiarSegunda = () => setHorario((h) => h.map((l, i) => (i >= 1 && i <= 4 ? { ...h[0] } : l)));

  const e = equipamento.data;
  const custoH = valores.custoHora === '' ? null : Number(valores.custoHora.replace(',', '.'));
  const titulo = isNovo ? 'Novo equipamento' : e ? `Equipamento ${e.grupoCodigo}-${e.codigo}` : 'Equipamento';

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={titulo}
        subtitle={e?.descricao ?? 'Cadastro de equipamento (PC1064)'}
        actions={
          <Link to="/equipamentos" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {equipamento.isLoading && <p>Carregando...</p>}
        {equipamento.isError && <p className="erro">{(equipamento.error as Error).message}</p>}

        <form className="form form-largo" onSubmit={onSubmit}>
          <fieldset disabled={!podeSalvar} className="sem-borda">
            <div className="form-row">
              <label>
                Grupo *
                <select value={grupo} onChange={(ev) => setGrupo(ev.target.value)} disabled={!isNovo} required>
                  <option value="">—</option>
                  {grupos.data?.map((g) => (
                    <option key={g.eqptoCodigo} value={String(g.eqptoCodigo)}>
                      {g.eqptoCodigo} {g.eqptoDescricao ?? ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Código *
                <input type="number" min={1} max={9999} value={codigo} onChange={(ev) => setCodigo(ev.target.value)} disabled={!isNovo} required />
              </label>
              <label>
                Descrição
                <input type="text" maxLength={30} value={valores.descricao} onChange={set('descricao')} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Modelo
                <input type="text" maxLength={20} value={valores.modelo} onChange={set('modelo')} />
              </label>
              <label>
                Marca
                <input type="text" maxLength={20} value={valores.marca} onChange={set('marca')} />
              </label>
              <label>
                Capacidade
                <input type="text" maxLength={20} value={valores.capacidade} onChange={set('capacidade')} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Ano (2 dígitos)
                <input type="number" min={0} max={99} value={valores.ano} onChange={set('ano')} />
              </label>
              <label>
                Quantidade
                <input type="number" min={0} max={99} value={valores.quantidade} onChange={set('quantidade')} />
              </label>
              <label>
                Custo por hora
                <input type="number" min={0} max={999999.99} step="0.01" value={valores.custoHora} onChange={set('custoHora')} />
                <span className="muted">
                  {custoH != null && Number.isFinite(custoH)
                    ? `por minuto ${formatarNumero(Math.floor((custoH / 60) * 100) / 100, 2)} · por segundo ${formatarNumero(Math.floor((custoH / 3600) * 100) / 100, 2)}`
                    : 'minuto e segundo são calculados'}
                </span>
              </label>
            </div>

            <h3>Horário de trabalho</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Dia</th>
                    <th>Entrada</th>
                    <th>Saída</th>
                    <th>Entrada (2º turno)</th>
                    <th>Saída (2º turno)</th>
                  </tr>
                </thead>
                <tbody>
                  {horario.map((l, i) => (
                    <tr key={DIAS[i]}>
                      <td>{DIAS[i]}</td>
                      {TURNOS.map((t) => (
                        <td key={t}>
                          <input type="time" value={l[t]} onChange={setTurno(i, t)} aria-label={`${DIAS[i]} ${t}`} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {podeSalvar && (
              <div>
                <button type="button" className="btn btn-sm" onClick={copiarSegunda}>
                  Copiar segunda para terça a sexta
                </button>
              </div>
            )}
          </fieldset>

          {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}
          <div className="form-actions">
            {podeSalvar && (
              <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            )}
            {!isNovo && can('equipamentos.excluir') && (
              <ConfirmarExclusao pergunta="Excluir este equipamento?" pendente={excluir.isPending} onConfirmar={() => excluir.mutate()} />
            )}
          </div>
          {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
        </form>
      </section>
    </>
  );
}
