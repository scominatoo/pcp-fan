/**
 * Catálogo de permissões do sistema (fonte única).
 * O front busca esta lista em GET /api/usuarios/permissoes-catalogo
 * para montar a matriz de permissões.
 */

export type AcaoPermissao = {
  /** Chave gravada no usuário, ex.: "produtos.editar" */
  chave: string;
  rotulo: string;
  /** Ações CRUD aparecem como colunas; as demais como linhas extras. */
  tipo: 'crud' | 'especial';
};

export type ModuloPermissao = {
  modulo: string;
  rotulo: string;
  grupo: string;
  acoes: AcaoPermissao[];
};

const CRUD_ROTULOS = {
  ver: 'Ver',
  criar: 'Criar',
  editar: 'Editar',
  excluir: 'Excluir',
} as const;

function crud(
  modulo: string,
  acoes: (keyof typeof CRUD_ROTULOS)[] = ['ver', 'criar', 'editar', 'excluir'],
): AcaoPermissao[] {
  return acoes.map((a) => ({
    chave: `${modulo}.${a}`,
    rotulo: CRUD_ROTULOS[a],
    tipo: 'crud',
  }));
}

function especial(modulo: string, acao: string, rotulo: string): AcaoPermissao {
  return { chave: `${modulo}.${acao}`, rotulo, tipo: 'especial' };
}

export const CATALOGO_PERMISSOES: ModuloPermissao[] = [
  { modulo: 'produtos', rotulo: 'Produtos', grupo: 'Cadastros', acoes: crud('produtos') },
  { modulo: 'processos', rotulo: 'Processos', grupo: 'Cadastros', acoes: crud('processos') },
  { modulo: 'ferramentas', rotulo: 'Ferramentas', grupo: 'Cadastros', acoes: crud('ferramentas') },
  {
    modulo: 'materia_prima',
    rotulo: 'Matéria-prima',
    grupo: 'Cadastros',
    acoes: crud('materia_prima'),
  },
  { modulo: 'clientes', rotulo: 'Clientes', grupo: 'Cadastros', acoes: crud('clientes', ['ver']) },
  {
    modulo: 'desenhos_cliente',
    rotulo: 'Desenhos do cliente',
    grupo: 'Cadastros',
    acoes: [
      ...crud('desenhos_cliente'),
      especial('desenhos_cliente', 'zerar_estoque', 'Zerar estoque de todos os desenhos (PC1055)'),
    ],
  },
  {
    modulo: 'equipamentos',
    rotulo: 'Equipamentos',
    grupo: 'Cadastros',
    acoes: crud('equipamentos'),
  },
  { modulo: 'secoes', rotulo: 'Seções', grupo: 'Cadastros', acoes: crud('secoes') },
  {
    modulo: 'lotes_mp',
    rotulo: 'Lotes de MP (NRMP)',
    grupo: 'Almoxarifado',
    acoes: [...crud('lotes_mp'), especial('lotes_mp', 'movimentar', 'Baixa/retorno de MP por lote (PC1076)')],
  },
  {
    modulo: 'compras',
    rotulo: 'Compras (pedidos, fornecedores, transportadoras)',
    grupo: 'Compras',
    acoes: crud('compras', ['ver']),
  },
  {
    modulo: 'ordens_producao',
    rotulo: 'Ordens de produção',
    grupo: 'Produção',
    acoes: [
      ...crud('ordens_producao'),
      especial('ordens_producao', 'baixar_operacao', 'Baixar operação'),
      especial('ordens_producao', 'baixar_mp', 'Baixar matéria-prima'),
      especial('ordens_producao', 'encerrar', 'Encerrar OP'),
      especial('ordens_producao', 'imprimir', 'Imprimir / emitir OP'),
    ],
  },
  {
    modulo: 'programacao',
    rotulo: 'Programação',
    grupo: 'Produção',
    acoes: [
      ...crud('programacao'),
      especial('programacao', 'registrar_entrega', 'Registrar entrega'),
    ],
  },
  {
    modulo: 'relatorios',
    rotulo: 'Relatórios',
    grupo: 'Análise',
    acoes: [
      especial('relatorios', 'op_abertas', 'OPs abertas'),
      especial('relatorios', 'op_baixadas', 'OPs baixadas'),
      especial('relatorios', 'producao_setor', 'Produção por setor'),
      especial('relatorios', 'mp_estoque_critico', 'MP em estoque crítico'),
      especial('relatorios', 'programacao_sintetico', 'Programação sintético'),
      especial('relatorios', 'mp_compras', 'MP para compras (PC1079)'),
      especial('relatorios', 'desenhos_min_max', 'Estoque mín./máx. dos desenhos (PC1056)'),
      especial('relatorios', 'desenhos_estoque', 'Posição do estoque (PC1081)'),
      especial('relatorios', 'op_por_desenho', 'OP por desenho do cliente (PC1146)'),
      especial('relatorios', 'op_necessidade_mp', 'Posição da OP / MP necessária (PC1171)'),
      especial('relatorios', 'compras_mp_programacao', 'Compras de MP pela programação (PC1105)'),
      especial('relatorios', 'etiquetas_gm', 'Etiquetas de caçambas GM (PC1096)'),
      especial('relatorios', 'entradas_mp', 'Entradas de MP — histórico (PC1039)'),
      especial('relatorios', 'mapa_compras', 'Mapa de compras — histórico (PC1121)'),
      especial('relatorios', 'mp_ultima_compra', 'Última compra de MP — histórico (PC1134)'),
      especial('relatorios', 'posicao_compras', 'Posição de compras — histórico (PC1123)'),
      especial('relatorios', 'cotacao_compra', 'Cotação para compra — histórico (PC1037)'),
      especial('relatorios', 'requisicao_estoque', 'Requisição de estoque de MP — histórico (PC1088)'),
      especial('relatorios', 'entradas_estoque', 'Entradas de estoque — histórico (PC1083)'),
      especial('relatorios', 'saidas_estoque', 'Saídas de estoque — histórico (PC1084)'),
    ],
  },
  {
    modulo: 'legado',
    rotulo: 'Histórico do sistema antigo',
    grupo: 'Administração',
    acoes: crud('legado', ['ver']),
  },
  {
    modulo: 'usuarios',
    rotulo: 'Usuários',
    grupo: 'Administração',
    acoes: [especial('usuarios', 'gerenciar', 'Gerenciar usuários e permissões')],
  },
];

export const TODAS_PERMISSOES: string[] = CATALOGO_PERMISSOES.flatMap((m) =>
  m.acoes.map((a) => a.chave),
);

export const PERMISSAO_GERENCIAR_USUARIOS = 'usuarios.gerenciar';
