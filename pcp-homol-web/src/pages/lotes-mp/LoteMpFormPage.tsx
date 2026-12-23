import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  atualizarLoteMp,
  criarLoteMp,
  excluirLoteMp,
  movimentarLoteMp,
  obterLoteMp,
  proximoNumeroLote,
  type LoteMpDetalhe,
  type LoteMpInput,
} from '../../api/lotes-mp';
import { listarMateriaPrima } from '../../api/materia-prima';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function lerCodigoMp(codigo: string) {
  const m = /^([A-Za-z])\s*(\d{1,2})\s*(\d{1,5})$/.exec(codigo.trim());
  return m ? { classeLetra: m[1].toUpperCase(), classeNumero: Number(m[2]), itemCodigo: Number(m[3]) } : null;
}

/** Cadastro do lote NRMP (PC1073) e baixa/retorno por lote (PC1076). */
export function LoteMpFormPage() {
  const { id } = useParams();
  const isNovo = !id;
  const loteId = Number(id);
  const { can } = useAuth();
  const podeSalvar = can(isNovo ? 'lotes_mp.criar' : 'lotes_mp.editar');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [letra, setLetra] = useState('');
  const [numero, setNumero] = useState('');
  const [letra2, setLetra2] = useState('');
  const [v, setV] = useState({ fornecedor: '', nota: '', serie: '', data: hoje(), corrida: '', mp: '', quantidade: '', of: '' });
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);

  const lote = useQuery({ queryKey: ['lote-mp', loteId], queryFn: () => obterLoteMp(loteId), enabled: !isNovo && Number.isFinite(loteId) });
  const termoMp = v.mp.trim();
  const buscaMp = useQuery({
    queryKey: ['mp-busca', termoMp],
    queryFn: () => listarMateriaPrima({ search: termoMp, limit: 10 }),
    enabled: podeSalvar && termoMp.length >= 2,
    staleTime: 60_000,
  });

  useEffect(() => {
    const l = lote.data;
    if (!l || carregado) return;
    setCarregado(true);
    setLetra(l.letra);
    setNumero(String(l.numero));
    setLetra2(l.letra2);
    setV({
      fornecedor: l.fornecedorCodigo ? String(l.fornecedorCodigo) : '',
      nota: l.nota ? String(l.nota) : '',
      serie: l.serie ?? '',
      data: l.dataEntrada?.slice(0, 10) ?? '',
      corrida: l.corrida ?? '',
      mp: l.materiaPrimaCodigo ?? '',
      quantidade: l.quantidade != null ? String(l.quantidade) : '',
      of: l.ofCodigo ?? '',
    });
  }, [lote.data, carregado]);

  const sugerirNumero = async () => {
    if (!isNovo || !letra.trim()) return;
    try {
      setNumero(String((await proximoNumeroLote(letra.trim())).numero));
    } catch {
      /* sem permissão ou letra inválida: o usuário digita */
    }
  };

  const salvar = useMutation({
    mutationFn: (payload: LoteMpInput) => (isNovo ? criarLoteMp(payload) : atualizarLoteMp(loteId, payload)),
    onSuccess: (salvo) => {
      queryClient.invalidateQueries({ queryKey: ['lotes-mp'] });
      queryClient.setQueryData(['lote-mp', salvo.id], salvo);
      navigate(`/lotes-mp/${salvo.id}`);
    },
  });
  const excluir = useMutation({
    mutationFn: () => excluirLoteMp(loteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lotes-mp'] });
      navigate('/lotes-mp');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const mp = lerCodigoMp(v.mp);
    if (!mp) {
      setErroLocal('MP: use letra + classe + item, ex.: P4500387');
      return;
    }
    setErroLocal(null);
    const payload: LoteMpInput = {
      fornecedorCodigo: Number(v.fornecedor),
      nota: Number(v.nota),
      serie: v.serie.trim() || null,
      dataEntrada: v.data,
      corrida: v.corrida.trim() || null,
      ...mp,
      quantidade: Number(v.quantidade.replace(',', '.')),
      ofCodigo: v.of.trim() || null,
    };
    if (isNovo) Object.assign(payload, { letra: letra.trim(), numero: numero ? Number(numero) : undefined, letra2: letra2.trim() });
    salvar.mutate(payload);
  }

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const l = lote.data;
  const mpAchada = buscaMp.data?.data.find((m) => m.codigo === termoMp.toUpperCase());

  return (
    <>
      <PageHeader
        eyebrow="Almoxarifado"
        title={isNovo ? 'Novo lote de MP' : l ? `Lote ${l.codigo}` : 'Lote de MP'}
        subtitle={l?.materiaPrimaDescricao ?? 'Cadastro NRMP (PC1073)'}
        actions={
          <>
            {l && (
              <Link to={`/lotes-mp/emissao?de=${l.letra}-${l.numero}&ate=${l.letra}-${l.numero}`} className="btn">
                Imprimir ficha NRMP
              </Link>
            )}
            <Link to="/lotes-mp" className="link">
              Voltar
            </Link>
          </>
        }
      />
      <section className="card">
        {lote.isLoading && <p>Carregando...</p>}
        {lote.isError && <p className="erro">{(lote.error as Error).message}</p>}

        <form className="form form-largo" onSubmit={onSubmit}>
          <fieldset disabled={!podeSalvar} className="sem-borda">
            <div className="form-row">
              <label>
                Letra *
                <input type="text" maxLength={2} value={letra} onChange={(e) => setLetra(e.target.value.toUpperCase())} onBlur={sugerirNumero} disabled={!isNovo} required />
              </label>
              <label>
                Número
                <input type="number" min={1} max={999999} value={numero} onChange={(e) => setNumero(e.target.value)} disabled={!isNovo} />
                {isNovo && <span className="muted">em branco = próximo livre da letra</span>}
              </label>
              <label>
                Letra 2
                <input type="text" maxLength={2} value={letra2} onChange={(e) => setLetra2(e.target.value.toUpperCase())} disabled={!isNovo} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Fornecedor (código) *
                <input type="number" min={1} max={99999} value={v.fornecedor} onChange={set('fornecedor')} required />
                {l?.fornecedorNome && <span className="muted">{l.fornecedorNome}</span>}
              </label>
              <label>
                Nota *
                <input type="number" min={1} max={99999999} value={v.nota} onChange={set('nota')} required />
              </label>
              <label>
                Série
                <input type="text" maxLength={2} value={v.serie} onChange={set('serie')} />
              </label>
              <label>
                Data de entrada *
                <input type="date" value={v.data} onChange={set('data')} required />
              </label>
            </div>
            <div className="form-row">
              <label>
                MP *
                <input type="text" list="lote-mp-lista" maxLength={8} placeholder="P4500387" value={v.mp} onChange={(e) => setV((x) => ({ ...x, mp: e.target.value.toUpperCase() }))} required />
                <datalist id="lote-mp-lista">
                  {buscaMp.data?.data.map((m) => (
                    <option key={m.id} value={m.codigo}>
                      {m.descricao}
                    </option>
                  ))}
                </datalist>
                <span className="muted">{mpAchada?.descricao ?? l?.materiaPrimaDescricao ?? ' '}</span>
              </label>
              <label>
                Quantidade *
                <input type="number" min={0.001} max={999999.999} step="0.001" value={v.quantidade} onChange={set('quantidade')} required />
              </label>
              <label>
                Corrida
                <input type="text" maxLength={10} value={v.corrida} onChange={set('corrida')} />
              </label>
              <label>
                OF
                <input type="text" maxLength={15} value={v.of} onChange={set('of')} />
              </label>
            </div>
          </fieldset>

          {(erroLocal || salvar.isError) && <p className="erro">{erroLocal ?? (salvar.error as Error).message}</p>}
          <div className="form-actions">
            {podeSalvar && (
              <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            )}
            {!isNovo && can('lotes_mp.excluir') && (
              <ConfirmarExclusao pergunta="Excluir este lote?" pendente={excluir.isPending} onConfirmar={() => excluir.mutate()} />
            )}
          </div>
          {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
        </form>

        {l && <MovimentosDoLote lote={l} podeMovimentar={can('lotes_mp.movimentar')} />}
      </section>
    </>
  );
}

function MovimentosDoLote({ lote, podeMovimentar }: { lote: LoteMpDetalhe; podeMovimentar: boolean }) {
  const queryClient = useQueryClient();
  const [tipo, setTipo] = useState<'B' | 'R'>('B');
  const [data, setData] = useState(hoje());
  const [quantidade, setQuantidade] = useState('');
  const [documento, setDocumento] = useState('');

  const mov = useMutation({
    mutationFn: () =>
      movimentarLoteMp(lote.id, {
        tipo,
        data,
        quantidade: Number(quantidade.replace(',', '.')),
        documento: documento ? Number(documento) : null,
      }),
    onSuccess: (salvo) => {
      queryClient.setQueryData(['lote-mp', lote.id], salvo);
      queryClient.invalidateQueries({ queryKey: ['lotes-mp'] });
      queryClient.invalidateQueries({ queryKey: ['lotes-mp-movimentos'] });
      setQuantidade('');
      setDocumento('');
    },
  });
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mov.mutate();
  }

  return (
    <>
      <h3>Baixa e retorno (PC1076)</h3>
      <p className="meta">
        Entrada {formatarNumero(lote.quantidade, 3)} · baixado {formatarNumero(lote.baixado, 2)} · retornado{' '}
        {formatarNumero(lote.retornado, 2)} · <strong>saldo {formatarNumero(lote.saldo, 3)}</strong> {lote.unidade ?? ''}
      </p>
      {lote.movimentosDeOutroLote > 0 && (
        <p className="muted">
          Há {lote.movimentosDeOutroLote} movimento(s) antigo(s) com este mesmo código, mas de outra MP: o código foi reaproveitado
          no sistema antigo. Eles não entram no saldo deste lote.
        </p>
      )}
      {podeMovimentar && (
        <form className="search-form" onSubmit={onSubmit}>
          <select value={tipo} onChange={(e) => setTipo(e.target.value as 'B' | 'R')} aria-label="Tipo">
            <option value="B">Baixa (saída)</option>
            <option value="R">Retorno</option>
          </select>
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} required aria-label="Data" />
          <input type="number" min={0.01} step="0.01" placeholder="Quantidade" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} required aria-label="Quantidade" />
          <input type="number" min={0} max={99999999} placeholder="Documento" value={documento} onChange={(e) => setDocumento(e.target.value)} aria-label="Documento" />
          <button type="submit" className="btn btn-primary" disabled={mov.isPending}>
            {mov.isPending ? 'Gravando...' : tipo === 'B' ? 'Registrar baixa' : 'Registrar retorno'}
          </button>
        </form>
      )}
      {podeMovimentar && (
        <p className="muted">A baixa tira a quantidade do estoque da MP e o retorno devolve, como no sistema antigo (o estoque pode ficar negativo).</p>
      )}
      {mov.isError && <p className="erro">{(mov.error as Error).message}</p>}
      {lote.movimentos.length === 0 ? (
        <p className="muted">Nenhuma baixa ou retorno.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">Nº</th>
                <th>Tipo</th>
                <th>Data</th>
                <th className="num">Quantidade</th>
                <th>Documento</th>
              </tr>
            </thead>
            <tbody>
              {lote.movimentos.map((m) => (
                <tr key={m.id}>
                  <td className="num mono">{m.indice}</td>
                  <td>{m.tipo === 'B' ? 'Baixa' : 'Retorno'}</td>
                  <td>{formatarData(m.data)}</td>
                  <td className="num">{formatarNumero(m.quantidade, 2)}</td>
                  <td className="mono">{m.documento ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
