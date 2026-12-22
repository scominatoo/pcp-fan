/**
 * Arquivos do PCP antigo que não tinham migração própria (inventário de 22/12/2026,
 * ver docs/22-conferencia-achados.md). Cada um vira uma tabela tipada gerada do FD.
 *
 * `programa`: programa do PCP cujo FD é a referência (o gerador confere o tamanho).
 */
export type ArquivoNovo = {
  arquivo: string;
  modelo: string;
  descricao: string;
  programa: string;
};

export const ARQUIVOS_NOVOS: ArquivoNovo[] = [
  { arquivo: 'PCPA05I.DAT', modelo: 'Fornecedor', descricao: 'Cadastro de fornecedores', programa: 'PC1005' },
  { arquivo: 'PCPA15I.DAT', modelo: 'IcmsEstado', descricao: 'Alíquota de ICMS por estado', programa: 'PC1004' },
  { arquivo: 'PCPA17I.DAT', modelo: 'Transportadora', descricao: 'Cadastro de transportadoras', programa: 'PC1004' },
  { arquivo: 'PCPA18M.DAT', modelo: 'ProdutoCadastroLancamento', descricao: 'Lançamentos do cadastro de produtos', programa: 'PC1018' },
  { arquivo: 'PCPA19II.DAT', modelo: 'ProdutoGrupoAuxiliar', descricao: 'Complemento do grupo de produto', programa: 'PC1019' },
  { arquivo: 'PCPA23I.DAT', modelo: 'PedidoPlanejamento', descricao: 'Pedidos para valorização do planejamento', programa: 'PC1025' },
  { arquivo: 'PCPA33I.DAT', modelo: 'ClasseMateriaPrima', descricao: 'Classes de matéria-prima', programa: 'PC1033' },
  { arquivo: 'PCPA34I.DAT', modelo: 'RequisicaoCompra', descricao: 'Requisição de compras de MP', programa: 'PC1034' },
  { arquivo: 'PCPA34II.DAT', modelo: 'RequisicaoCompraItem', descricao: 'Itens em aberto da requisição de compras', programa: 'PC1034' },
  { arquivo: 'PCPA34M.DAT', modelo: 'RequisicaoCompraMensagem', descricao: 'Mensagens da requisição de compras', programa: 'PC1034' },
  { arquivo: 'PCPA34A.DAT', modelo: 'RequisicaoCompraAberta', descricao: 'Requisições de compra em aberto por data', programa: 'PC1034' },
  { arquivo: 'IND-COMP.DAT', modelo: 'RequisicaoCompraIndice', descricao: 'Numeração da requisição de compras', programa: 'PC1034' },
  { arquivo: 'PCPA50I.DAT', modelo: 'AtrasoProgramacao', descricao: 'Atrasos da programação (acerto mensal)', programa: 'PC1050' },
  { arquivo: 'PCPA53I.DAT', modelo: 'EntradaMpPedido', descricao: 'Movimento de entrada de MP — pedidos', programa: 'PC1038' },
  { arquivo: 'PCPA53II.DAT', modelo: 'EntradaMpItemAberto', descricao: 'Movimento de entrada de MP — itens em aberto', programa: 'PC1038' },
  { arquivo: 'PCPA53A.DAT', modelo: 'EntradaMpAberto', descricao: 'Movimento de entrada de MP — em aberto por data', programa: 'PC1038' },
  { arquivo: 'PCPA65I.DAT', modelo: 'EquipamentoGrupo', descricao: 'Grupos de equipamento', programa: 'PC1065' },
  { arquivo: 'PCPA86I.DAT', modelo: 'RequisicaoEstoque', descricao: 'Requisição de estoque de MP', programa: 'PC1086' },
  { arquivo: 'PCPA94I.DAT', modelo: 'AlmoxarifadoFerramenta', descricao: 'Almoxarifado de ferramentas', programa: 'PC1094' },
  { arquivo: 'PCPA102I.DAT', modelo: 'FerramentaPeca', descricao: 'Ferramentas × peças', programa: 'PC1070' },
  { arquivo: 'PCPA113I.DAT', modelo: 'LocalEntrega', descricao: 'Locais de entrega', programa: 'PC1113' },
  { arquivo: 'CONT_OP5.DAT', modelo: 'OpControleProduto', descricao: 'Controle de OP por produto (emissão)', programa: 'PC1028' },
  { arquivo: 'ABERTO.DAT', modelo: 'OpAbertaProduto', descricao: 'OPs em aberto por produto', programa: 'PC1028' },
  { arquivo: 'DEL70XI.DAT', modelo: 'ProcessoOperacaoExcluida', descricao: 'Operações de processo excluídas (log)', programa: 'PC1070' },
  // Achados pela conferência de completude (seção 6): arquivos com dados citados pelos PC1*.COB,
  // a maioria do módulo financeiro/fiscal do mesmo sistema (últimas gravações até 2015)
  { arquivo: 'DES-CLI.DAT', modelo: 'DesenhoClienteProduto', descricao: 'Desenho do cliente × produto (até 1998)', programa: 'PC1023C' },
  { arquivo: 'PCPA02I.DAT', modelo: 'LocalCadastro', descricao: 'Locais (PC1002)', programa: 'PC1002' },
  { arquivo: 'PCPA03I.DAT', modelo: 'NaturezaOperacao', descricao: 'Naturezas de operação', programa: 'PC1003' },
  { arquivo: 'PCPA06I.DAT', modelo: 'Duplicata', descricao: 'Duplicatas a receber/pagar (até 2015)', programa: 'PC1006' },
  { arquivo: 'PCPA07I.DAT', modelo: 'Beneficiamento', descricao: 'Beneficiamento', programa: 'PC1007' },
  { arquivo: 'PCPA107I.DAT', modelo: 'MaterialCadastro', descricao: 'Cadastro de material (PC1054)', programa: 'PC1054' },
  { arquivo: 'PCPA136I.DAT', modelo: 'RemessaItau', descricao: 'Parâmetros de cobrança Itaú', programa: 'PC1136' },
  { arquivo: 'PCPA137I.DAT', modelo: 'EntradaDuplicataItau', descricao: 'Duplicatas enviadas ao Itaú', programa: 'PC1137' },
  { arquivo: 'PCPA138I.DAT', modelo: 'ArquivoRemessaItau', descricao: 'Arquivos de remessa Itaú', programa: 'PC1138' },
  { arquivo: 'PCPA140I.DAT', modelo: 'RemessaBradesco', descricao: 'Parâmetros de cobrança Bradesco', programa: 'PC1140' },
  { arquivo: 'PCPA141I.DAT', modelo: 'EntradaDuplicataBradesco', descricao: 'Duplicatas enviadas ao Bradesco', programa: 'PC1141' },
  { arquivo: 'PCPA142B.DAT', modelo: 'DuplicataBanco', descricao: 'Duplicatas × banco', programa: 'PC1142' },
  { arquivo: 'PCPA148I.DAT', modelo: 'RemessaBradesco2', descricao: 'Parâmetros de cobrança Bradesco (2013)', programa: 'PC1148' },
  { arquivo: 'PCPA149I.DAT', modelo: 'EntradaDuplicataBradesco2', descricao: 'Duplicatas enviadas ao Bradesco (2013–2015)', programa: 'PC1149' },
  { arquivo: 'PCPA150I.DAT', modelo: 'ArquivoRemessaBradesco2', descricao: 'Arquivos de remessa Bradesco (2013–2015)', programa: 'PC1142' },
  { arquivo: 'PCPA150N.DAT', modelo: 'SequenciaTransmissaoBradesco2', descricao: 'Sequência de transmissão Bradesco', programa: 'PC1142' },
  { arquivo: 'PCPA23II.DAT', modelo: 'PedidoAuxiliar', descricao: 'Pedido auxiliar (1998)', programa: 'PC1012' },
  { arquivo: 'PCPA23X.DAT', modelo: 'PedidoAuxiliarProduto', descricao: 'Produtos do pedido auxiliar (1998)', programa: 'PC1012' },
  { arquivo: 'PCPA49I.DAT', modelo: 'CancelamentoNotaFiscal', descricao: 'Cancelamentos (PC1049)', programa: 'PC1049' },
  { arquivo: 'PCPA60I.DAT', modelo: 'MensagemNotaFiscal', descricao: 'Mensagens de nota fiscal', programa: 'PC1021' },
  { arquivo: 'PCPA61I.DAT', modelo: 'EntradaEstoque', descricao: 'Entradas de estoque (1999)', programa: 'PC1061' },
  { arquivo: 'PCPA80I.DAT', modelo: 'SaidaEstoque', descricao: 'Saídas de estoque (1999)', programa: 'PC1080' },
  { arquivo: 'PCPA99I.DAT', modelo: 'ClassificacaoFiscal', descricao: 'Classificação fiscal', programa: 'PC1021' },
  { arquivo: 'SALDO.DAT', modelo: 'SaldoControle', descricao: 'Saldos de IPI/ICMS (1998)', programa: 'PC1046' },
  { arquivo: 'STATUS.DAT', modelo: 'StatusFerramenta', descricao: 'Status de ferramenta (2005)', programa: 'PC1131' },
];
