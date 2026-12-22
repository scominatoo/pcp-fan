import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  atualizarGrupoEquipamento,
  criarGrupoEquipamento,
  excluirGrupoEquipamento,
  listarGruposEquipamento,
  type EquipamentoGrupo,
} from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';

/** Grupos de equipamento (PC1065 / PCPA65I). */
export function GruposEquipamentoPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const grupos = useQuery({ queryKey: ['equipamento-grupos'], queryFn: listarGruposEquipamento });
  const [codigo, setCodigo] = useState('');
  const [descricao, setDescricao] = useState('');
  const atualizarLista = () => {
    queryClient.invalidateQueries({ queryKey: ['equipamento-grupos'] });
    queryClient.invalidateQueries({ queryKey: ['ferramenta-opcoes'] });
    queryClient.invalidateQueries({ queryKey: ['processo-opcoes'] });
  };

  const criar = useMutation({
    mutationFn: () => criarGrupoEquipamento({ codigo: Number(codigo), descricao: descricao.trim() || null }),
    onSuccess: () => {
      setCodigo('');
      setDescricao('');
      atualizarLista();
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    criar.mutate();
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Grupos de equipamento"
        subtitle="Grupos usados nos equipamentos, nas seções, nas ferramentas e no roteiro do processo (PC1065)."
        actions={
          <Link to="/equipamentos" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {can('equipamentos.criar') && (
          <form className="search-form" onSubmit={onSubmit}>
            <input type="number" min={1} max={99} placeholder="Código" value={codigo} onChange={(e) => setCodigo(e.target.value)} required />
            <input type="text" maxLength={25} placeholder="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            <button type="submit" className="btn btn-primary" disabled={criar.isPending}>
              Incluir grupo
            </button>
          </form>
        )}
        {criar.isError && <p className="erro">{(criar.error as Error).message}</p>}

        {grupos.isLoading && <p>Carregando...</p>}
        {grupos.isError && <p className="erro">{(grupos.error as Error).message}</p>}
        {grupos.data && (
          <>
            <p className="meta">{grupos.data.length} grupos</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {grupos.data.map((g) => (
                    <LinhaGrupo key={g.eqptoCodigo} grupo={g} onMudou={atualizarLista} />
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

function LinhaGrupo({ grupo, onMudou }: { grupo: EquipamentoGrupo; onMudou: () => void }) {
  const { can } = useAuth();
  const original = grupo.eqptoDescricao?.trim() ?? '';
  const [descricao, setDescricao] = useState(original);
  const salvar = useMutation({
    mutationFn: () => atualizarGrupoEquipamento(grupo.eqptoCodigo, descricao.trim() || null),
    onSuccess: onMudou,
  });
  const excluir = useMutation({ mutationFn: () => excluirGrupoEquipamento(grupo.eqptoCodigo), onSuccess: onMudou });
  const erro = (salvar.error ?? excluir.error) as Error | null;

  return (
    <tr>
      <td className="mono">{grupo.eqptoCodigo}</td>
      <td>
        {can('equipamentos.editar') ? (
          <input type="text" maxLength={25} value={descricao} onChange={(e) => setDescricao(e.target.value)} aria-label={`Descrição do grupo ${grupo.eqptoCodigo}`} />
        ) : (
          original || '—'
        )}
        {erro && <div className="erro">{erro.message}</div>}
      </td>
      <td className="linha-acoes">
        {can('equipamentos.editar') && descricao.trim() !== original && (
          <button type="button" className="btn btn-sm btn-primary" disabled={salvar.isPending} onClick={() => salvar.mutate()}>
            Salvar
          </button>
        )}{' '}
        {can('equipamentos.excluir') && (
          <ConfirmarExclusao pergunta={`Excluir o grupo ${grupo.eqptoCodigo}?`} pendente={excluir.isPending} onConfirmar={() => excluir.mutate()} />
        )}
      </td>
    </tr>
  );
}
