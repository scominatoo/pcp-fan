import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarDesenhoCliente,
  criarDesenhoCliente,
  excluirDesenhoCliente,
  obterDesenhoCliente,
  type DesenhoClienteInput,
} from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';
import { MpsDaPeca } from './MpsDaPeca';

const CAMPOS_TEXTO = ['sufixo', 'descricao', 'unidade', 'amostra'] as const;
const CAMPOS_NUMERO = ['qtdeEstoque', 'qtdeMinEstoque', 'qtdeMaxEstoque'] as const;
const CAMPOS_DATA = ['dataUltimaEntrada', 'dataUltimaSaida', 'dataAmostra'] as const;
type Campo = (typeof CAMPOS_TEXTO)[number] | (typeof CAMPOS_NUMERO)[number] | (typeof CAMPOS_DATA)[number];

const vazio = (): Record<Campo, string> =>
  Object.fromEntries([...CAMPOS_TEXTO, ...CAMPOS_NUMERO, ...CAMPOS_DATA].map((c) => [c, ''])) as Record<
    Campo,
    string
  >;

/** Cadastro de desenho do cliente (PC1106 / PCPA106I). */
export function DesenhoClienteFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const desenhoId = Number(id);
  const { can } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const podeSalvar = can(isNovo ? 'desenhos_cliente.criar' : 'desenhos_cliente.editar');

  const [codigo, setCodigo] = useState('');
  const [valores, setValores] = useState(vazio);
  const [carregado, setCarregado] = useState(false);

  const desenho = useQuery({
    queryKey: ['desenho-cliente', desenhoId],
    queryFn: () => obterDesenhoCliente(desenhoId),
    enabled: !isNovo && Number.isFinite(desenhoId),
  });

  useEffect(() => {
    const d = desenho.data;
    if (!d || carregado) return;
    setCarregado(true);
    setCodigo(d.desenhoCliente);
    const v = vazio();
    for (const c of CAMPOS_TEXTO) v[c] = d[c] ?? '';
    for (const c of CAMPOS_NUMERO) v[c] = d[c] == null ? '' : String(Number(d[c]));
    for (const c of CAMPOS_DATA) v[c] = d[c]?.slice(0, 10) ?? '';
    setValores(v);
  }, [desenho.data, carregado]);

  const set = (campo: Campo) => (e: { target: { value: string } }) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  const salvar = useMutation({
    mutationFn: () => {
      const payload: DesenhoClienteInput = {};
      for (const c of CAMPOS_TEXTO) payload[c] = valores[c].trim() || null;
      for (const c of CAMPOS_NUMERO) payload[c] = valores[c] === '' ? null : Number(valores[c]);
      for (const c of CAMPOS_DATA) payload[c] = valores[c] || null;
      return isNovo
        ? criarDesenhoCliente({ ...payload, desenhoCliente: codigo.trim() })
        : atualizarDesenhoCliente(desenhoId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['desenhos-cliente'] });
      queryClient.invalidateQueries({ queryKey: ['desenho-cliente', desenhoId] });
      navigate('/desenhos-cliente');
    },
  });

  const excluir = useMutation({
    mutationFn: () => excluirDesenhoCliente(desenhoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['desenhos-cliente'] });
      navigate('/desenhos-cliente');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    salvar.mutate();
  }

  const numero = (campo: (typeof CAMPOS_NUMERO)[number], rotulo: string, negativo = false) => (
    <label>
      {rotulo}
      <input
        type="number"
        inputMode="decimal"
        step={0.001}
        min={negativo ? -999999.999 : 0}
        max={999999.999}
        value={valores[campo]}
        onChange={set(campo)}
      />
    </label>
  );
  const dataCampo = (campo: (typeof CAMPOS_DATA)[number], rotulo: string) => (
    <label>
      {rotulo}
      <input type="date" value={valores[campo]} onChange={set(campo)} />
    </label>
  );

  const semAmostra = !valores.amostra.trim();

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={isNovo ? 'Novo desenho do cliente' : `Desenho ${codigo}`}
        subtitle="Desenho, estoque e amostra (PC1106)"
        actions={
          <Link to="/desenhos-cliente" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {desenho.isLoading && <p>Carregando...</p>}
        {desenho.isError && <p className="erro">{(desenho.error as Error).message}</p>}

        <form className="form" onSubmit={onSubmit}>
          <div className="form-row">
            <label>
              Desenho do cliente *
              <input
                type="text"
                maxLength={15}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                disabled={!isNovo}
                required
              />
            </label>
            <label>
              Sufixo
              <input type="text" maxLength={20} value={valores.sufixo} onChange={set('sufixo')} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Descrição
              <input type="text" maxLength={40} value={valores.descricao} onChange={set('descricao')} />
            </label>
            <label>
              Unidade
              <input type="text" maxLength={3} value={valores.unidade} onChange={set('unidade')} />
            </label>
          </div>

          <h3>Estoque</h3>
          <div className="form-row">
            {numero('qtdeMinEstoque', 'Mínimo')}
            {numero('qtdeMaxEstoque', 'Máximo')}
            {numero('qtdeEstoque', 'Em estoque', true)}
          </div>
          <div className="form-row">
            {dataCampo('dataUltimaEntrada', 'Última entrada')}
            {dataCampo('dataUltimaSaida', 'Última saída')}
          </div>

          <h3>Amostra</h3>
          <div className="form-row">
            <label>
              Amostra
              <input type="text" maxLength={8} value={valores.amostra} onChange={set('amostra')} />
            </label>
            {dataCampo('dataAmostra', 'Data da amostra')}
          </div>
          {semAmostra && (
            <p className="muted">Sem amostra preenchida o sistema não abre OP deste desenho.</p>
          )}

          {!isNovo && desenho.data && (
            <p className="meta">
              Processo:{' '}
              {desenho.data.processoId ? (
                <Link to={`/processos/${desenho.data.processoId}`} className="link">
                  ver roteiro
                </Link>
              ) : (
                <>
                  nenhum
                  {can('processos.criar') && (
                    <>
                      {' · '}
                      <Link to="/processos/novo" className="link">
                        cadastrar processo
                      </Link>
                    </>
                  )}
                </>
              )}
            </p>
          )}

          {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}
          <div className="form-actions">
            {podeSalvar && (
              <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            )}
            {!isNovo && can('desenhos_cliente.excluir') && (
              <ConfirmarExclusao
                pergunta="Excluir este desenho?"
                pendente={excluir.isPending}
                onConfirmar={() => excluir.mutate()}
              />
            )}
          </div>
          {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
        </form>
      </section>
      {!isNovo && desenho.data && <MpsDaPeca desenhoId={desenhoId} podeEditar={can('desenhos_cliente.editar')} />}
    </>
  );
}
