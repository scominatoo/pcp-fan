import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarSecao,
  criarSecao,
  excluirSecao,
  listarGruposEquipamento,
  obterSecao,
  type SecaoInput,
} from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';

const MAX_MAQUINAS = 14;
type Maquina = { key: number; grupo: string; quantidade: string };
let seq = 0;
const chave = () => ++seq;

/** Cadastro de seção (PC1069) com as máquinas (grupo × quantidade). */
export function SecaoFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const secaoId = Number(id);
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'secoes.criar' : 'secoes.editar');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [codigo, setCodigo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [responsavel1, setResponsavel1] = useState('');
  const [responsavel2, setResponsavel2] = useState('');
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);

  const secao = useQuery({
    queryKey: ['secao', secaoId],
    queryFn: () => obterSecao(secaoId),
    enabled: !isNovo && Number.isFinite(secaoId),
  });
  const grupos = useQuery({ queryKey: ['equipamento-grupos'], queryFn: listarGruposEquipamento });

  useEffect(() => {
    const s = secao.data;
    if (!s || carregado) return;
    setCarregado(true);
    setCodigo(String(s.codigo));
    setDescricao(s.descricao ?? '');
    setResponsavel1(s.responsavel1 ?? '');
    setResponsavel2(s.responsavel2 ?? '');
    setMaquinas(
      (s.maquinas ?? [])
        .filter((m) => Number(m.grupoMaq ?? 0) > 0)
        .map((m) => ({ key: chave(), grupo: String(Number(m.grupoMaq)), quantidade: String(Number(m.qtdeMaq ?? 0)) })),
    );
  }, [secao.data, carregado]);

  const salvar = useMutation({
    mutationFn: (payload: SecaoInput) => (isNovo ? criarSecao(payload) : atualizarSecao(secaoId, payload)),
    onSuccess: (salva) => {
      queryClient.invalidateQueries({ queryKey: ['secoes'] });
      queryClient.setQueryData(['secao', salva.id], salva);
      navigate('/secoes');
    },
  });
  const excluir = useMutation({
    mutationFn: () => excluirSecao(secaoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['secoes'] });
      navigate('/secoes');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const lista = maquinas.filter((m) => m.grupo !== '');
    if (lista.some((m) => m.quantidade === '')) {
      setErroLocal('Informe a quantidade de cada máquina');
      return;
    }
    setErroLocal(null);
    const payload: SecaoInput = {
      descricao: descricao.trim() || null,
      responsavel1: responsavel1.trim() || null,
      responsavel2: responsavel2.trim() || null,
      maquinas: lista.map((m) => ({ grupo: Number(m.grupo), quantidade: Number(m.quantidade) })),
    };
    if (isNovo) payload.codigo = Number(codigo);
    salvar.mutate(payload);
  }

  const mudar = (key: number, campo: 'grupo' | 'quantidade', valor: string) =>
    setMaquinas((l) => l.map((m) => (m.key === key ? { ...m, [campo]: valor } : m)));
  const total = maquinas.reduce((t, m) => t + (Number(m.quantidade) || 0), 0);
  const s = secao.data;
  const titulo = isNovo ? 'Nova seção' : s ? `Seção ${s.codigo}` : 'Seção';

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={titulo}
        subtitle={s?.descricao ?? 'Cadastro de seção (PC1069)'}
        actions={
          <Link to="/secoes" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {secao.isLoading && <p>Carregando...</p>}
        {secao.isError && <p className="erro">{(secao.error as Error).message}</p>}

        <form className="form form-largo" onSubmit={onSubmit}>
          <fieldset disabled={!podeSalvar} className="sem-borda">
            <div className="form-row">
              <label>
                Código *
                <input type="number" min={1} max={999} value={codigo} onChange={(e) => setCodigo(e.target.value)} disabled={!isNovo} required />
              </label>
              <label>
                Descrição
                <input type="text" maxLength={40} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Responsável 1
                <input type="text" maxLength={30} value={responsavel1} onChange={(e) => setResponsavel1(e.target.value)} />
              </label>
              <label>
                Responsável 2
                <input type="text" maxLength={30} value={responsavel2} onChange={(e) => setResponsavel2(e.target.value)} />
              </label>
            </div>

            <h3>Máquinas</h3>
            <p className="muted">
              No cadastro de processo, a seção da operação é a primeira seção (pelo código) que tem o 1º equipamento da
              operação; os demais equipamentos precisam estar na mesma seção.
            </p>
            {maquinas.length === 0 && <p className="muted">Nenhuma.</p>}
            {maquinas.map((m, i) => (
              <div className="form-row linha-mp" key={m.key}>
                <label>
                  Grupo {i + 1}
                  <select value={m.grupo} onChange={(e) => mudar(m.key, 'grupo', e.target.value)}>
                    <option value="">—</option>
                    {grupos.data?.map((g) => (
                      <option key={g.eqptoCodigo} value={String(g.eqptoCodigo)}>
                        {g.eqptoCodigo} {g.eqptoDescricao ?? ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Quantidade
                  <input type="number" min={0} max={99} value={m.quantidade} onChange={(e) => mudar(m.key, 'quantidade', e.target.value)} />
                </label>
                <div className="linha-acoes">
                  <button type="button" className="btn btn-sm" onClick={() => setMaquinas((l) => l.filter((x) => x.key !== m.key))}>
                    Remover
                  </button>
                </div>
              </div>
            ))}
            {maquinas.length > 0 && <p className="meta">Total de máquinas: {total}</p>}
            {podeSalvar && maquinas.length < MAX_MAQUINAS && (
              <div>
                <button type="button" className="btn btn-sm" onClick={() => setMaquinas((l) => [...l, { key: chave(), grupo: '', quantidade: '1' }])}>
                  Adicionar máquina
                </button>
              </div>
            )}
          </fieldset>

          {(erroLocal || salvar.isError) && <p className="erro">{erroLocal ?? (salvar.error as Error).message}</p>}
          <div className="form-actions">
            {podeSalvar && (
              <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            )}
            {!isNovo && can('secoes.excluir') && (
              <ConfirmarExclusao pergunta="Excluir esta seção?" pendente={excluir.isPending} onConfirmar={() => excluir.mutate()} />
            )}
          </div>
          {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
        </form>
      </section>
    </>
  );
}
