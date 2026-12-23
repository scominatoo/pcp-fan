import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { PERMISSOES_RELATORIOS, permissaoRelatorio } from './auth/permissoes';
import { RequireAuth } from './components/RequireAuth';
import {
  RequireFormPermission,
  RequirePermission,
} from './components/RequirePermission';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MateriaPrimaFormPage } from './pages/materia-prima/MateriaPrimaFormPage';
import { MateriaPrimaPage } from './pages/materia-prima/MateriaPrimaPage';
import { OrdemProducaoDetailPage } from './pages/ordens-producao/OrdemProducaoDetailPage';
import { OrdemProducaoEmissaoPage } from './pages/ordens-producao/OrdemProducaoEmissaoPage';
import { OrdemProducaoFormPage } from './pages/ordens-producao/OrdemProducaoFormPage';
import { OrdensProducaoPage } from './pages/ordens-producao/OrdensProducaoPage';
import { ProgramacaoDetailPage } from './pages/programacao/ProgramacaoDetailPage';
import { ProgramacaoFormPage } from './pages/programacao/ProgramacaoFormPage';
import { ProgramacaoPage } from './pages/programacao/ProgramacaoPage';
import { EtiquetasGmPage } from './pages/relatorios/EtiquetasGmPage';
import { RelatorioPage } from './pages/relatorios/RelatorioPage';
import { RelatorioTabelaPage } from './pages/relatorios/RelatorioTabelaPage';
import { RELATORIO_TABELA_POR_SLUG } from './pages/relatorios/relatoriosTabela';
import { RelatoriosHubPage } from './pages/relatorios/RelatoriosHubPage';
import { ProcessoDetailPage } from './pages/processos/ProcessoDetailPage';
import { ProcessoFormPage } from './pages/processos/ProcessoFormPage';
import { FerramentaFormPage } from './pages/ferramentas/FerramentaFormPage';
import { FerramentasPage } from './pages/ferramentas/FerramentasPage';
import { ConsultaMpPorLotePage } from './pages/lotes-mp/ConsultaMpPorLotePage';
import { EmissaoNrmpPage } from './pages/lotes-mp/EmissaoNrmpPage';
import { LoteMpFormPage } from './pages/lotes-mp/LoteMpFormPage';
import { LotesMpPage } from './pages/lotes-mp/LotesMpPage';
import { MovimentosLotePage } from './pages/lotes-mp/MovimentosLotePage';
import { RelatorioStatusPage } from './pages/ferramentas/RelatorioStatusPage';
import { ProcessosPage } from './pages/processos/ProcessosPage';
import { ProdutoFormPage } from './pages/produtos/ProdutoFormPage';
import { ProdutosPage } from './pages/produtos/ProdutosPage';
import { ClienteDetailPage } from './pages/clientes/ClienteDetailPage';
import { ClientesPage } from './pages/clientes/ClientesPage';
import { DesenhosClientePage } from './pages/cadastros-apoio/DesenhosClientePage';
import { DesenhoClienteFormPage } from './pages/cadastros-apoio/DesenhoClienteFormPage';
import { EquipamentosPage } from './pages/cadastros-apoio/EquipamentosPage';
import { SecoesPage } from './pages/cadastros-apoio/SecoesPage';
import { EquipamentoFormPage } from './pages/cadastros-apoio/EquipamentoFormPage';
import { GruposEquipamentoPage } from './pages/cadastros-apoio/GruposEquipamentoPage';
import { SecaoFormPage } from './pages/cadastros-apoio/SecaoFormPage';
import { ZerarEstoquePage } from './pages/cadastros-apoio/ZerarEstoquePage';
import { EntradasMpPage } from './pages/compras/EntradasMpPage';
import { FornecedorDetailPage } from './pages/compras/FornecedorDetailPage';
import { FornecedoresPage } from './pages/compras/FornecedoresPage';
import { PedidoCompraDetailPage } from './pages/compras/PedidoCompraDetailPage';
import { PedidosCompraPage } from './pages/compras/PedidosCompraPage';
import { RequisicoesCompraPage } from './pages/compras/RequisicoesCompraPage';
import { TransportadorasPage } from './pages/compras/TransportadorasPage';
import { LegadoPage } from './pages/legado/LegadoPage';
import { TrocarSenhaPage } from './pages/TrocarSenhaPage';
import { UsuarioFormPage } from './pages/usuarios/UsuarioFormPage';
import { UsuariosPage } from './pages/usuarios/UsuariosPage';

/** Cada relatório tem a sua permissão. */
function RelatorioRoute() {
  const { tipo } = useParams();
  return (
    <RequirePermission perm={permissaoRelatorio(tipo ?? '')}>
      {tipo === 'etiquetas-gm' ? (
        <EtiquetasGmPage />
      ) : RELATORIO_TABELA_POR_SLUG.has(tipo ?? '') ? (
        <RelatorioTabelaPage key={tipo} def={RELATORIO_TABELA_POR_SLUG.get(tipo ?? '')!} />
      ) : (
        <RelatorioPage />
      )}
    </RequirePermission>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="produtos" element={<RequirePermission perm="produtos.ver"><ProdutosPage /></RequirePermission>} />
              <Route path="produtos/:id" element={<RequireFormPermission modulo="produtos"><ProdutoFormPage /></RequireFormPermission>} />
              <Route path="processos" element={<RequirePermission perm="processos.ver"><ProcessosPage /></RequirePermission>} />
              <Route path="ferramentas" element={<RequirePermission perm="ferramentas.ver"><FerramentasPage /></RequirePermission>} />
              <Route path="lotes-mp" element={<RequirePermission perm="lotes_mp.ver"><LotesMpPage /></RequirePermission>} />
              <Route path="lotes-mp/novo" element={<RequirePermission perm="lotes_mp.criar"><LoteMpFormPage /></RequirePermission>} />
              <Route path="lotes-mp/movimentos" element={<RequirePermission perm="lotes_mp.ver"><MovimentosLotePage /></RequirePermission>} />
              <Route path="lotes-mp/por-mp" element={<RequirePermission perm="lotes_mp.ver"><ConsultaMpPorLotePage /></RequirePermission>} />
              <Route path="lotes-mp/emissao" element={<RequirePermission perm="lotes_mp.ver"><EmissaoNrmpPage /></RequirePermission>} />
              <Route path="lotes-mp/:id" element={<RequirePermission perm="lotes_mp.ver"><LoteMpFormPage /></RequirePermission>} />
              <Route path="ferramentas/status" element={<RequirePermission perm="ferramentas.ver"><RelatorioStatusPage /></RequirePermission>} />
              <Route path="ferramentas/novo" element={<RequirePermission perm="ferramentas.criar"><FerramentaFormPage /></RequirePermission>} />
              <Route path="ferramentas/:id" element={<RequirePermission perm="ferramentas.ver"><FerramentaFormPage /></RequirePermission>} />
              <Route path="processos/novo" element={<RequirePermission perm="processos.criar"><ProcessoFormPage /></RequirePermission>} />
              <Route path="processos/:id" element={<RequirePermission perm="processos.ver"><ProcessoDetailPage /></RequirePermission>} />
              <Route path="processos/:id/editar" element={<RequirePermission perm="processos.editar"><ProcessoFormPage /></RequirePermission>} />
              <Route path="materia-prima" element={<RequirePermission perm="materia_prima.ver"><MateriaPrimaPage /></RequirePermission>} />
              <Route path="materia-prima/:id" element={<RequireFormPermission modulo="materia_prima"><MateriaPrimaFormPage /></RequireFormPermission>} />
              <Route path="clientes" element={<RequirePermission perm="clientes.ver"><ClientesPage /></RequirePermission>} />
              <Route path="clientes/:id" element={<RequirePermission perm="clientes.ver"><ClienteDetailPage /></RequirePermission>} />
              <Route path="desenhos-cliente" element={<RequirePermission perm={['desenhos_cliente.ver', 'clientes.ver']}><DesenhosClientePage /></RequirePermission>} />
              <Route path="desenhos-cliente/zerar-estoque" element={<RequirePermission perm="desenhos_cliente.zerar_estoque"><ZerarEstoquePage /></RequirePermission>} />
              <Route path="desenhos-cliente/novo" element={<RequirePermission perm="desenhos_cliente.criar"><DesenhoClienteFormPage /></RequirePermission>} />
              <Route path="desenhos-cliente/:id" element={<RequirePermission perm={['desenhos_cliente.ver', 'clientes.ver']}><DesenhoClienteFormPage /></RequirePermission>} />
              <Route path="equipamentos" element={<RequirePermission perm="equipamentos.ver"><EquipamentosPage /></RequirePermission>} />
              <Route path="equipamentos/novo" element={<RequirePermission perm="equipamentos.criar"><EquipamentoFormPage /></RequirePermission>} />
              <Route path="equipamentos/grupos" element={<RequirePermission perm={['equipamentos.ver', 'secoes.ver']}><GruposEquipamentoPage /></RequirePermission>} />
              <Route path="equipamentos/:id" element={<RequirePermission perm="equipamentos.ver"><EquipamentoFormPage /></RequirePermission>} />
              <Route path="secoes" element={<RequirePermission perm="secoes.ver"><SecoesPage /></RequirePermission>} />
              <Route path="secoes/novo" element={<RequirePermission perm="secoes.criar"><SecaoFormPage /></RequirePermission>} />
              <Route path="secoes/:id" element={<RequirePermission perm="secoes.ver"><SecaoFormPage /></RequirePermission>} />
              <Route path="compras/pedidos" element={<RequirePermission perm="compras.ver"><PedidosCompraPage /></RequirePermission>} />
              <Route path="compras/pedidos/:id" element={<RequirePermission perm="compras.ver"><PedidoCompraDetailPage /></RequirePermission>} />
              <Route path="compras/requisicoes" element={<RequirePermission perm="compras.ver"><RequisicoesCompraPage /></RequirePermission>} />
              <Route path="compras/entradas-mp" element={<RequirePermission perm="compras.ver"><EntradasMpPage /></RequirePermission>} />
              <Route path="compras/fornecedores" element={<RequirePermission perm="compras.ver"><FornecedoresPage /></RequirePermission>} />
              <Route path="compras/fornecedores/:id" element={<RequirePermission perm="compras.ver"><FornecedorDetailPage /></RequirePermission>} />
              <Route path="compras/transportadoras" element={<RequirePermission perm="compras.ver"><TransportadorasPage /></RequirePermission>} />
              <Route path="legado" element={<RequirePermission perm="legado.ver"><LegadoPage /></RequirePermission>} />
              <Route path="ordens-producao" element={<RequirePermission perm="ordens_producao.ver"><OrdensProducaoPage /></RequirePermission>} />
              <Route
                path="ordens-producao/novo"
                element={<RequirePermission perm="ordens_producao.criar"><OrdemProducaoFormPage /></RequirePermission>}
              />
              <Route
                path="ordens-producao/:id/emissao"
                element={<RequirePermission perm="ordens_producao.imprimir"><OrdemProducaoEmissaoPage /></RequirePermission>}
              />
              <Route
                path="ordens-producao/:id"
                element={<RequirePermission perm="ordens_producao.ver"><OrdemProducaoDetailPage /></RequirePermission>}
              />
              <Route path="programacao" element={<RequirePermission perm="programacao.ver"><ProgramacaoPage /></RequirePermission>} />
              <Route path="programacao/novo" element={<RequirePermission perm="programacao.criar"><ProgramacaoFormPage /></RequirePermission>} />
              <Route path="programacao/:id" element={<RequirePermission perm="programacao.ver"><ProgramacaoDetailPage /></RequirePermission>} />
              <Route path="relatorios" element={<RequirePermission perm={PERMISSOES_RELATORIOS}><RelatoriosHubPage /></RequirePermission>} />
              <Route path="relatorios/:tipo" element={<RelatorioRoute />} />
              <Route
                path="usuarios"
                element={
                  <RequirePermission perm="usuarios.gerenciar">
                    <UsuariosPage />
                  </RequirePermission>
                }
              />
              <Route
                path="usuarios/:id"
                element={
                  <RequirePermission perm="usuarios.gerenciar">
                    <UsuarioFormPage />
                  </RequirePermission>
                }
              />
              <Route path="trocar-senha" element={<TrocarSenhaPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
