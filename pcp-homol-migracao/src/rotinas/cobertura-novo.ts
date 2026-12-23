/**
 * Programa do legado → onde está no sistema novo (pcp-homol-web / pcp-homol-api).
 * Mantido à mão a partir de pcp-homol-web/src/App.tsx, dos controllers da API e do git log (22/12/2026).
 *
 * COMPLETO      faz o que o programa fazia (para consulta/relatório: existe consulta/relatório equivalente)
 * PARCIAL       existe, mas falta parte (ver `falta`)
 * SÓ CONSULTA   o legado gravava; no novo só dá para ver os dados migrados
 * SÓ HISTÓRICO  dados migrados, sem tela própria — só em /legado (Histórico do sistema antigo)
 * NÃO EXISTE    nada no novo (nem os dados têm tela)
 * SUBSTITUÍDO   não precisa de tela: o novo faz de outro jeito (ver `obs`)
 * INEXISTENTE   programa chamado pelo menu, mas sem fonte nem executável no legado
 */

export type Cobertura =
  | 'COMPLETO'
  | 'PARCIAL'
  | 'SÓ CONSULTA'
  | 'SÓ HISTÓRICO'
  | 'NÃO EXISTE'
  | 'SUBSTITUÍDO'
  | 'INEXISTENTE';

export type ItemCobertura = {
  cobertura: Cobertura;
  /** Rota(s) da web e/ou endpoint(s) */
  novo: string;
  falta?: string;
  obs?: string;
};

const C = (cobertura: Cobertura, novo: string, falta?: string, obs?: string): ItemCobertura => ({
  cobertura,
  novo,
  falta,
  obs,
});

export const COBERTURA: Record<string, ItemCobertura> = {
  // ---------------------------------------------------------------- Cadastros
  PC1018: C('COMPLETO', '/produtos, /produtos/:id', undefined, 'excluir recusa produto em uso (OP, processo, programação)'),
  PC1019: C('SÓ CONSULTA', '/produtos (filtro de grupo), GET /produtos/grupos', 'cadastrar/alterar grupos'),
  PC1020: C('SÓ CONSULTA', 'GET /produtos/classificacoes', 'cadastrar/alterar classificações'),
  PC1022: C('COMPLETO', '/materia-prima, /materia-prima/:id', undefined, 'excluir recusa MP com baixas, movimentos ou requisições'),
  PC1033: C('SÓ HISTÓRICO', '/legado (PCPA33I)', 'cadastro de classes de MP'),
  PC1064: C('COMPLETO', '/equipamentos, /equipamentos/novo, /equipamentos/:id', undefined, 'custo/min e /s calculados como no legado; exclusão recusa máquina com OP ou baixa; relatório impresso não'),
  PC1065: C('COMPLETO', '/equipamentos/grupos', undefined, 'exclusão recusa grupo usado em equipamento, seção, ferramenta ou processo'),
  PC1069: C('COMPLETO', '/secoes, /secoes/novo, /secoes/:id', undefined, 'grupos das máquinas precisam existir; código não muda; exclusão recusa seção com processo; relatório impresso não'),
  PC1070: C('COMPLETO', '/processos, /processos/novo, /processos/:id/editar', undefined, 'mesmas validações do legado (desenho, MP, ferramenta × equipamento, seção); relatório impresso do processo não'),
  PC1106: C('COMPLETO', '/desenhos-cliente, /desenhos-cliente/novo, /desenhos-cliente/:id', undefined, 'exclusão recusa desenho com processo ou OP; relatório impresso não'),
  PC1004: C('SÓ CONSULTA', '/clientes, /clientes/:id', 'incluir/alterar cliente'),
  PC1005: C('SÓ CONSULTA', '/compras/fornecedores', 'incluir/alterar fornecedor'),
  PC1113: C('SÓ HISTÓRICO', '/legado (PCPA113I)', 'cadastro de locais de entrega'),
  PC1104: C('NÃO EXISTE', '—', 'mensagens de clientes no planejamento (PCPA104I vazio)'),
  PC1128: C('COMPLETO', '/ferramentas, /ferramentas/novo, /ferramentas/:id, /ferramentas/status', undefined, 'cadastro (PC1129), consulta por fábrica/ficha (PC1130) e status (PC1131: lançar/alterar na ficha, relatório por período); exclusão recusa ferramenta usada em processo ou OP'),
  PC1094: C('SÓ HISTÓRICO', '/legado (PCPA94I)', 'almoxarifado de ferramentas'),
  PC1107: C('SÓ HISTÓRICO', '/legado (PCPA107I)', 'cadastro de materiais (qualidade)'),
  PC1007: C('SÓ HISTÓRICO', '/legado (PCPA07I)', 'cadastro de beneficiamento'),

  // ---------------------------------------------------------------- OP
  PC1028: C(
    'COMPLETO',
    '/ordens-producao, /ordens-producao/novo, /ordens-producao/:id (Alterar, Excluir, Encerrar OP)',
    undefined,
    'alerta de estoque de MP informativo no formulário e no detalhe da OP aberta (docs/12 §6)',
  ),
  PC1041: C(
    'COMPLETO',
    '/ordens-producao/:id/emissao (OP + requisição de material)',
    undefined,
    'a requisição de MP da OP é gravada em RequisicaoMaterial (numerada) e impressa com a OP desde 11/08/2026; as requisições antigas do legado (PCPA41I) ficam em /compras/pedidos',
  ),
  PC1132: C('COMPLETO', '/ordens-producao/:id (Baixar operação), POST /ordens-producao/:id/baixas/operacao', undefined, 'o relatório PC1101 chamado no fim da baixa não tem equivalente'),
  PC1109: C('COMPLETO', '/ordens-producao/:id (Baixar MP), POST /ordens-producao/:id/baixas-mp'),
  PC1076: C('COMPLETO', '/lotes-mp/:id (baixa/retorno), /lotes-mp/movimentos (relatório)', 'movimento de baixa/retorno de MP por lote NRMP (PCPA76I), com saldo do lote'),
  PC1073: C('COMPLETO', '/lotes-mp, /lotes-mp/novo, /lotes-mp/:id', 'cadastro de lote de MP/componente (NRMP) — entrada do lote com nota, corrida e fornecedor'),
  PC1077: C('COMPLETO', '/lotes-mp/emissao (ficha NRMP por faixa de lotes)', 'emissão (impressão) do lote NRMP'),
  PC1085: C('COMPLETO', '/lotes-mp/por-mp (lotes com saldo / baixas da MP)', 'consulta de MP por lote'),
  PC1078: C('COMPLETO', '/relatorios/op-abertas'),
  PC1078G: C('COMPLETO', '/relatorios/op-abertas', undefined, 'versão 2022 do relatório de OP em aberto; conferir colunas com o cliente'),
  PC1071: C('COMPLETO', '/relatorios/op-baixadas'),
  PC1135: C('COMPLETO', '/relatorios/producao-setor'),
  PC1112: C('COMPLETO', '/relatorios/producao-setor', undefined, 'mesma consulta do PC1135 no menu PROGRAMAÇÃO'),
  PC1171: C('COMPLETO', '/relatorios/op-necessidade-mp', 'posição da OP: desenho, baixa e MP necessária por faixa de OP'),
  PC1146: C('COMPLETO', '/relatorios/op-por-desenho', 'OPs abertas no período por desenho do cliente'),
  PC1102: C('COMPLETO', '/ferramentas/:id (seção Peças que usam esta ferramenta)', 'consulta ferramentas × peças'),
  PC1103: C('COMPLETO', '/desenhos-cliente/:id (Matérias-primas da peça); /materia-prima/:id (Usada nas peças)', undefined, 'também alimentado pelo cadastro de processo; usado na emissão da OP'),

  // ---------------------------------------------------------------- MP / almoxarifado / compras
  PC1038: C('SÓ CONSULTA', '/compras/entradas-mp', 'lançar entrada/saída de MP (atualiza estoque da MP e o pedido)'),
  PC1039: C('COMPLETO', '/relatorios/entradas-mp (histórico até 2016, pelos pedidos PCPA53I)', 'relatório de entradas de MP'),
  PC1059: C('COMPLETO', '/relatorios/mp-estoque-critico'),
  PC1034: C('SÓ CONSULTA', '/compras/requisicoes', 'incluir/alterar requisição de compra'),
  PC1037: C('COMPLETO', '/relatorios/cotacao-compra (histórico até 2010)', 'emissão da requisição/cotação de compra'),
  PC1037M: C('COMPLETO', '/relatorios/cotacao-compra (histórico até 2010)', 'emissão da requisição/cotação de compra (impressora matricial)'),
  PC1053: C('SÓ CONSULTA', '/compras/entradas-mp', 'incluir/alterar pedido de compra (PCPA53I)'),
  PC1054: C('NÃO EXISTE', '—', 'emissão do pedido de compra'),
  PC1079: C('COMPLETO', '/relatorios/mp-compras', 'relatório de MP para compras (abaixo do máximo)'),
  PC1108: C('NÃO EXISTE', '—', 'relatório de compras no período'),
  PC1111: C('NÃO EXISTE', '—', 'cotação de compras verbal'),
  PC1114: C('NÃO EXISTE', '—', 'emissão de requisição de compras (PCPA114I)'),
  PC1121: C('COMPLETO', '/relatorios/mapa-compras (histórico até 2016)', 'mapa de compras'),
  PC1123: C('COMPLETO', '/relatorios/posicao-compras (histórico até 2010)', 'posição de compras (itens das requisições de compra)'),
  PC1134: C('COMPLETO', '/relatorios/mp-ultima-compra (histórico até 2016)', 'última compra de MP'),
  PC1086: C('SÓ HISTÓRICO', '/legado (PCPA86I)', 'requisição de estoque de MP'),
  PC1088: C('COMPLETO', '/relatorios/requisicao-estoque (histórico: 1 registro vazio)', 'emissão da requisição de estoque de MP'),
  PC1105: C('COMPLETO', '/relatorios/compras-mp-programacao', 'relatório de compras de MP pela programação'),

  // ---------------------------------------------------------------- Programação
  PC1066: C(
    'COMPLETO',
    '/programacao, /programacao/novo, /programacao/:id (Registrar entrega, Alterar, Excluir)',
    undefined,
    'alterar: data, plano, qtde (não abaixo do entregue) e pedido (só sem entrega); produto e flag: excluir e incluir',
  ),
  PC1097: C('SUBSTITUÍDO', 'GET /programacao/resumo', undefined, 'saldo calculado a partir das programações e entregas, sem manutenção manual'),
  PC1067: C('COMPLETO', '/relatorios/programacao-sintetico'),
  PC1098: C('COMPLETO', '/relatorios/programacao-sintetico'),
  PC1068: C('COMPLETO', '/programacao (lista, resumo, atrasos)'),
  PC1095: C('COMPLETO', '/programacao (lista, resumo, atrasos)'),
  PC1089: C('PARCIAL', '/programacao', 'consulta planejamento × produção na mesma tela'),
  PC1025: C('NÃO EXISTE', '—', 'valorização do planejamento (R$)'),
  PC1050: C('NÃO EXISTE', '—', 'acerto de atraso / inicialização mensal (PCPA50I)'),
  PC1133: C('NÃO EXISTE', '—', 'gerador da programação mensal'),
  PC1133D: C('NÃO EXISTE', '—', 'gerador da programação diária'),
  PC1115: C('NÃO EXISTE', '—', 'devolução de entrega planejada (NF devolvida)'),
  PC1096: C('COMPLETO', '/relatorios/etiquetas-gm (arquivo ZPL para a Zebra)', 'etiquetas de caçambas GM'),
  PC1166: C('INEXISTENTE', '—', undefined, 'opção 141 do menu chama PC1166, que não tem .COB nem .EXE: a opção falhava no legado'),

  // ---------------------------------------------------------------- Estoque de produto acabado
  PC1061: C('SÓ HISTÓRICO', '/legado (PCPA61I)', 'entrada de estoque acabado'),
  PC1080: C('SÓ HISTÓRICO', '/legado (PCPA80I)', 'saída de estoque acabado'),
  PC1055: C('COMPLETO', '/desenhos-cliente/zerar-estoque', undefined, 'zera estoque e datas de última entrada/saída de todos os desenhos; permissão própria, prévia e planilha antes'),
  PC1040: C('NÃO EXISTE', '—', 'evolução de preços'),
  PC1042: C('NÃO EXISTE', '—', 'histórico de produtos'),
  PC1056: C('COMPLETO', '/relatorios/desenhos-min-max', 'posição do estoque mín./máx. dos desenhos'),
  PC1081: C('COMPLETO', '/relatorios/desenhos-estoque', 'relatório da posição de estoque'),
  PC1083: C('COMPLETO', '/relatorios/entradas-estoque (histórico até 1999)', 'relatório de entradas de estoque'),
  PC1084: C('COMPLETO', '/relatorios/saidas-estoque (histórico até 1999)', 'relatório de saídas de estoque'),
  PC1110: C('NÃO EXISTE', '—', 'relatório de inventário'),
  PC1036: C('NÃO EXISTE', '—', 'tabela/catálogo de vendas'),
  PC1036T: C('PARCIAL', '/produtos', 'consulta da tabela de vendas'),
};

export const FORA_DO_ESCOPO: ItemCobertura = C(
  'NÃO EXISTE',
  '—',
  undefined,
  'módulo fora do escopo do PCP (faturamento/fiscal/financeiro); dados em /legado quando o arquivo é do PCP',
);
