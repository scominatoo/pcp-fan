import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { excluirMpDoDesenho, incluirMpNoDesenho, listarMpsDoDesenho } from '../../api/cadastros-apoio';
import { listarMateriaPrima } from '../../api/materia-prima';

/**
 * PC1103 — matérias-primas da peça (PCPA103I). Entram como sugestão de requisição na emissão da OP.
 * O cadastro de processo também acrescenta aqui as MPs do roteiro.
 */
export function MpsDaPeca({ desenhoId, podeEditar }: { desenhoId: number; podeEditar: boolean }) {
  const queryClient = useQueryClient();
  const chave = ['desenho-mps', desenhoId];
  const [codigo, setCodigo] = useState('');
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const lista = useQuery({ queryKey: chave, queryFn: () => listarMpsDoDesenho(desenhoId) });
  const termo = codigo.trim();
  const busca = useQuery({
    queryKey: ['mp-busca', termo],
    queryFn: () => listarMateriaPrima({ search: termo, limit: 10 }),
    enabled: podeEditar && termo.length >= 2,
    staleTime: 60_000,
  });
  const achada = busca.data?.data.find((m) => m.codigo === termo.toUpperCase());

  const atualizar = (dados: Awaited<ReturnType<typeof listarMpsDoDesenho>>) => queryClient.setQueryData(chave, dados);
  const incluir = useMutation({
    mutationFn: (mp: { classeLetra: string; classeNumero: number; itemCodigo: number }) => incluirMpNoDesenho(desenhoId, mp),
    onSuccess: (dados) => {
      atualizar(dados);
      setCodigo('');
    },
  });
  const excluir = useMutation({
    mutationFn: (pecaId: number) => excluirMpDoDesenho(desenhoId, pecaId),
    onSuccess: atualizar,
  });

  function onIncluir(e: FormEvent) {
    e.preventDefault();
    const m = /^([A-Za-z])\s*(\d{1,2})\s*(\d{1,5})$/.exec(termo);
    if (!m) {
      setErroLocal('Código inválido (use letra + classe + item, ex.: P3500041)');
      return;
    }
    setErroLocal(null);
    incluir.mutate({ classeLetra: m[1].toUpperCase(), classeNumero: Number(m[2]), itemCodigo: Number(m[3]) });
  }

  const erro = erroLocal ?? ((incluir.error ?? excluir.error) as Error | null)?.message;

  return (
    <section className="card">
      <h3>Matérias-primas da peça</h3>
      <p className="muted">
        Relação peça × MP (PC1103). Aparece como sugestão de requisição na emissão da OP.
      </p>
      {lista.isLoading && <p>Carregando...</p>}
      {lista.data && lista.data.length === 0 && <p className="muted">Nenhuma MP ligada.</p>}
      {lista.data && lista.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Descrição</th>
                <th>Un.</th>
                {podeEditar && <th />}
              </tr>
            </thead>
            <tbody>
              {lista.data.map((m) => (
                <tr key={m.id}>
                  <td className="mono">
                    {m.materiaPrimaId ? (
                      <Link to={`/materia-prima/${m.materiaPrimaId}`} className="link">
                        {m.codigo}
                      </Link>
                    ) : (
                      m.codigo
                    )}
                  </td>
                  <td>{m.descricao ?? '—'}</td>
                  <td>{m.unidade ?? '—'}</td>
                  {podeEditar && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={excluir.isPending}
                        onClick={() => excluir.mutate(m.id)}
                      >
                        Remover
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {podeEditar && (
        <form className="search-form" onSubmit={onIncluir}>
          <input
            type="text"
            list="peca-mp-opcoes"
            maxLength={8}
            placeholder="MP (ex.: P3500041)"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            aria-label="Código da MP"
          />
          <datalist id="peca-mp-opcoes">
            {busca.data?.data.map((m) => (
              <option key={m.id} value={m.codigo}>
                {m.descricao}
              </option>
            ))}
          </datalist>
          <button type="submit" className="btn" disabled={incluir.isPending || !termo}>
            Incluir MP
          </button>
          {achada && <span className="muted">{achada.descricao}</span>}
        </form>
      )}
      {erro && <p className="erro">{erro}</p>}
    </section>
  );
}
