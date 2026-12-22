-- CreateEnum
CREATE TYPE "LegadoSituacao" AS ENUM ('ATIVO', 'SOBRESCRITO', 'ORFAO');

-- CreateTable
CREATE TABLE "LegadoRegistro" (
    "id" SERIAL NOT NULL,
    "arquivo" VARCHAR(20) NOT NULL,
    "programa" VARCHAR(12) NOT NULL,
    "chave" VARCHAR(200) NOT NULL,
    "situacao" "LegadoSituacao" NOT NULL,
    "posicao" INTEGER NOT NULL,
    "dados" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LegadoRegistro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fornecedor" (
    "id" SERIAL NOT NULL,
    "codigo" INTEGER,
    "empresa" VARCHAR(40),
    "sufixo" VARCHAR(20),
    "endereco" VARCHAR(40),
    "cobrcf" VARCHAR(40),
    "cidade" VARCHAR(20),
    "estado" VARCHAR(2),
    "cep1" INTEGER,
    "cep2" INTEGER,
    "fone1" VARCHAR(9),
    "fone2" VARCHAR(9),
    "fone3" VARCHAR(9),
    "fone4" VARCHAR(9),
    "fone5" VARCHAR(9),
    "ddd" INTEGER,
    "inscr" VARCHAR(18),
    "cgc" VARCHAR(18),
    "contato1" VARCHAR(14),
    "contato2" VARCHAR(14),
    "contato3" VARCHAR(14),
    "ddi" INTEGER,
    "fax" VARCHAR(8),
    "telex" VARCHAR(10),
    "bairro" VARCHAR(20),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Fornecedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IcmsEstado" (
    "id" SERIAL NOT NULL,
    "estacm" VARCHAR(2),
    "porcentagem" DECIMAL(3,1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IcmsEstado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transportadora" (
    "id" SERIAL NOT NULL,
    "codigo" INTEGER,
    "empresa" VARCHAR(40),
    "endereco" VARCHAR(40),
    "cidade" VARCHAR(20),
    "estado" VARCHAR(2),
    "cep" INTEGER,
    "fone1" VARCHAR(8),
    "fone2" VARCHAR(8),
    "ddd" INTEGER,
    "cgc" VARCHAR(18),
    "inscricao" VARCHAR(18),
    "cep2" INTEGER,
    "bairro" VARCHAR(20),
    "tipo" VARCHAR(3),
    "sufixo" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transportadora_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProdutoCadastroLancamento" (
    "id" SERIAL NOT NULL,
    "lctoCad" INTEGER,
    "grupoCad" INTEGER,
    "classifCad" INTEGER,
    "itemCad" INTEGER,
    "quantidadeCad" DECIMAL(12,3),
    "anoCad" INTEGER,
    "mesCad" INTEGER,
    "diaCad" INTEGER,
    "flagCad" VARCHAR(3),
    "ultLcto" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProdutoCadastroLancamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProdutoGrupoAuxiliar" (
    "id" SERIAL NOT NULL,
    "codigoAux" INTEGER,
    "obs1" VARCHAR(50),
    "obs2" VARCHAR(50),
    "obs3" VARCHAR(50),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProdutoGrupoAuxiliar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoPlanejamento" (
    "id" SERIAL NOT NULL,
    "codPedido" INTEGER,
    "tabItens" VARCHAR(840),
    "comisR" DECIMAL(4,2),
    "frete" DECIMAL(8,3),
    "op" INTEGER,
    "totalFS" DECIMAL(8,3),
    "icm" INTEGER,
    "codCliente" INTEGER,
    "codTransp" INTEGER,
    "marca" VARCHAR(8),
    "numero" VARCHAR(8),
    "quantidade" VARCHAR(8),
    "especie" VARCHAR(8),
    "natoper" VARCHAR(4),
    "viatransp" VARCHAR(10),
    "condicoes1" INTEGER,
    "condicoes2" INTEGER,
    "condicoes3" INTEGER,
    "condicoes4" INTEGER,
    "condicoes5" INTEGER,
    "condicoes6" INTEGER,
    "locentr" VARCHAR(32),
    "flag" VARCHAR(1),
    "mensagem1" VARCHAR(20),
    "mensagem2" VARCHAR(20),
    "fiscal2" VARCHAR(4),
    "contabil" DECIMAL(16,2),
    "cancela" VARCHAR(3),
    "liberacao" VARCHAR(3),
    "desconto" DECIMAL(4,2),
    "consrev" VARCHAR(1),
    "branco" VARCHAR(3),
    "descarga" VARCHAR(15),
    "anoEmissao" INTEGER,
    "mesEmissao" INTEGER,
    "diaEmissao" INTEGER,
    "tpPedido" VARCHAR(3),
    "atualizacao" VARCHAR(10),
    "branco2" VARCHAR(2),
    "anoDolar" INTEGER,
    "mesDolar" INTEGER,
    "diaDolar" INTEGER,
    "nfEmitida" VARCHAR(3),
    "tipoFrete" VARCHAR(1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoPlanejamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClasseMateriaPrima" (
    "id" SERIAL NOT NULL,
    "letra" VARCHAR(1),
    "classe" INTEGER,
    "descricao" VARCHAR(40),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClasseMateriaPrima_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoCompra" (
    "id" SERIAL NOT NULL,
    "codPedido" INTEGER,
    "spaces" VARCHAR(5),
    "pedFor" INTEGER,
    "ipi" DECIMAL(4,2),
    "despfin" DECIMAL(4,2),
    "frete" DECIMAL(8,2),
    "codTransp" INTEGER,
    "condicoes1" INTEGER,
    "condicoes2" INTEGER,
    "condicoes3" INTEGER,
    "mensagem" VARCHAR(1),
    "flag" VARCHAR(1),
    "mensagem1" VARCHAR(62),
    "mensagem2" VARCHAR(18),
    "mensagem3" VARCHAR(78),
    "mensagem4" VARCHAR(2),
    "mensagem5" VARCHAR(78),
    "mensagem6" VARCHAR(2),
    "desconto" DECIMAL(4,2),
    "cancela" VARCHAR(3),
    "liberacao" VARCHAR(3),
    "locent" VARCHAR(25),
    "nome" VARCHAR(15),
    "codFor" INTEGER,
    "branco" VARCHAR(3),
    "dtLib" INTEGER,
    "dtReq" INTEGER,
    "anoPedido" INTEGER,
    "mesPedido" INTEGER,
    "diaPedido" INTEGER,
    "tabComplemetar" JSONB,
    "tabNfFornec" JSONB,
    "anoEntrega" INTEGER,
    "mesEntrega" INTEGER,
    "diaEntrega" INTEGER,
    "cliente" INTEGER,
    "depto" VARCHAR(10),
    "setor" VARCHAR(10),
    "condEnt" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoCompra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoCompraItem" (
    "id" SERIAL NOT NULL,
    "pdAbGrupoL" VARCHAR(1),
    "pdAbGrupoN" INTEGER,
    "abIten" INTEGER,
    "abPedido" INTEGER,
    "abIndice" INTEGER,
    "abQuantid" DECIMAL(9,3),
    "abFlag" VARCHAR(1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoCompraItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoCompraMensagem" (
    "id" SERIAL NOT NULL,
    "codPedidoM" INTEGER,
    "spacesM" VARCHAR(5),
    "mensagem7" VARCHAR(80),
    "mensagem8" VARCHAR(80),
    "mensagem9" VARCHAR(80),
    "mensagem10" VARCHAR(80),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoCompraMensagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoCompraAberta" (
    "id" SERIAL NOT NULL,
    "anoAberto" INTEGER,
    "mesAberto" INTEGER,
    "diaAberto" INTEGER,
    "pedidoAberto" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoCompraAberta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoCompraIndice" (
    "id" SERIAL NOT NULL,
    "windice" INTEGER,
    "flagInd" VARCHAR(3),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoCompraIndice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AtrasoProgramacao" (
    "id" SERIAL NOT NULL,
    "prgAno" INTEGER,
    "prgMes" INTEGER,
    "prgDia" INTEGER,
    "prgGrupo" INTEGER,
    "prgClassif" INTEGER,
    "prgItem" INTEGER,
    "prgPlano" VARCHAR(2),
    "prgSpaces" VARCHAR(3),
    "prgQtde" DECIMAL(15,3),
    "prgPedidoCli" VARCHAR(15),
    "flagMZ" VARCHAR(1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AtrasoProgramacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaMpPedido" (
    "id" SERIAL NOT NULL,
    "codPedido" INTEGER,
    "spaces" VARCHAR(5),
    "pedFor" INTEGER,
    "ipi" DECIMAL(4,2),
    "despfin" DECIMAL(4,2),
    "frete" DECIMAL(8,2),
    "codTransp" INTEGER,
    "condicoes1" INTEGER,
    "condicoes2" INTEGER,
    "condicoes3" INTEGER,
    "mensagem" VARCHAR(1),
    "flag" VARCHAR(1),
    "mensagem1" VARCHAR(40),
    "mensagem2" VARCHAR(40),
    "mensagem3" VARCHAR(40),
    "mensagem4" VARCHAR(40),
    "mensagem5" VARCHAR(40),
    "mensagem6" VARCHAR(40),
    "desconto" DECIMAL(4,2),
    "cancela" VARCHAR(3),
    "liberacao" VARCHAR(3),
    "locent" VARCHAR(25),
    "nome" VARCHAR(15),
    "codFor" INTEGER,
    "condEnt" INTEGER,
    "dtLib" INTEGER,
    "dtReq" INTEGER,
    "anoPedido" INTEGER,
    "mesPedido" INTEGER,
    "diaPedido" INTEGER,
    "tabComplemetar" JSONB,
    "tabNfFornec" JSONB,
    "dataEntrega" VARCHAR(8),
    "cliente" INTEGER,
    "branco" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaMpPedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaMpItemAberto" (
    "id" SERIAL NOT NULL,
    "pdAbGrupoL" VARCHAR(1),
    "pdAbGrupoN" INTEGER,
    "abIten" INTEGER,
    "abPedido" INTEGER,
    "abIndice" INTEGER,
    "abQuantid" DECIMAL(9,3),
    "abFlag" VARCHAR(1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaMpItemAberto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaMpAberto" (
    "id" SERIAL NOT NULL,
    "anoAberto" INTEGER,
    "mesAberto" INTEGER,
    "diaAberto" INTEGER,
    "pedidoAberto" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaMpAberto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquipamentoGrupo" (
    "id" SERIAL NOT NULL,
    "eqptoCodigo" INTEGER,
    "eqptoDescricao" VARCHAR(25),
    "f" VARCHAR(5),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EquipamentoGrupo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequisicaoEstoque" (
    "id" SERIAL NOT NULL,
    "codPedido" INTEGER,
    "spaces" VARCHAR(5),
    "pedFor" INTEGER,
    "ipi" DECIMAL(4,2),
    "despfin" DECIMAL(4,2),
    "frete" DECIMAL(8,2),
    "codTransp" INTEGER,
    "condicoes1" INTEGER,
    "condicoes2" INTEGER,
    "condicoes3" INTEGER,
    "mensagem" VARCHAR(1),
    "flag" VARCHAR(1),
    "mensagem1" VARCHAR(40),
    "mensagem2" VARCHAR(40),
    "mensagem3" VARCHAR(40),
    "mensagem4" VARCHAR(40),
    "mensagem5" VARCHAR(40),
    "mensagem6" VARCHAR(40),
    "desconto" DECIMAL(4,2),
    "cancela" VARCHAR(3),
    "liberacao" VARCHAR(3),
    "locent" VARCHAR(25),
    "nome" VARCHAR(15),
    "codFor" INTEGER,
    "condEnt" INTEGER,
    "dtLib" INTEGER,
    "dtReq" INTEGER,
    "anoPedido" INTEGER,
    "mesPedido" INTEGER,
    "diaPedido" INTEGER,
    "tabComplemetar" JSONB,
    "tabNfFornec" JSONB,
    "anoEntrega" INTEGER,
    "mesEntrega" INTEGER,
    "diaEntrega" INTEGER,
    "cliente" INTEGER,
    "depto" VARCHAR(10),
    "setor" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequisicaoEstoque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlmoxarifadoFerramenta" (
    "id" SERIAL NOT NULL,
    "cliente" INTEGER,
    "codigo" VARCHAR(20),
    "descricao" VARCHAR(40),
    "obs" VARCHAR(40),
    "box" VARCHAR(6),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlmoxarifadoFerramenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FerramentaPeca" (
    "id" SERIAL NOT NULL,
    "frFabr" VARCHAR(1),
    "frNum" VARCHAR(15),
    "frMatr" INTEGER,
    "produto" VARCHAR(15),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FerramentaPeca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocalEntrega" (
    "id" SERIAL NOT NULL,
    "codigo" VARCHAR(2),
    "codLocalCliente" VARCHAR(15),
    "descLocal" VARCHAR(40),
    "cliente" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LocalEntrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpControleProduto" (
    "id" SERIAL NOT NULL,
    "produto" VARCHAR(15),
    "op1" INTEGER,
    "op2" INTEGER,
    "op3" INTEGER,
    "op4" INTEGER,
    "op5" INTEGER,
    "ultima5" INTEGER,
    "ultima4" INTEGER,
    "ultima3" INTEGER,
    "ultima2" INTEGER,
    "ultima" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OpControleProduto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpAbertaProduto" (
    "id" SERIAL NOT NULL,
    "produto" VARCHAR(15),
    "op" INTEGER,
    "op2" INTEGER,
    "op3" INTEGER,
    "op4" INTEGER,
    "op5" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OpAbertaProduto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessoOperacaoExcluida" (
    "id" SERIAL NOT NULL,
    "opProd" VARCHAR(15),
    "opCod" INTEGER,
    "opDescricao" VARCHAR(60),
    "opObs1" VARCHAR(65),
    "opObs2" VARCHAR(35),
    "opPlano" VARCHAR(20),
    "opSecao" INTEGER,
    "opPpHr" INTEGER,
    "opPpMn" INTEGER,
    "opPpSg" INTEGER,
    "opPdHr" INTEGER,
    "opPdMn" INTEGER,
    "opPdSg" INTEGER,
    "opCacamba" VARCHAR(15),
    "opPecas" INTEGER,
    "opTab" JSONB,
    "opEqptoEsc" INTEGER,
    "f" VARCHAR(71),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcessoOperacaoExcluida_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LegadoRegistro_arquivo_chave_idx" ON "LegadoRegistro"("arquivo", "chave");

-- CreateIndex
CREATE INDEX "LegadoRegistro_arquivo_situacao_idx" ON "LegadoRegistro"("arquivo", "situacao");

-- CreateIndex
CREATE UNIQUE INDEX "LegadoRegistro_arquivo_posicao_key" ON "LegadoRegistro"("arquivo", "posicao");

-- CreateIndex
CREATE INDEX "Fornecedor_codigo_idx" ON "Fornecedor"("codigo");

-- CreateIndex
CREATE INDEX "IcmsEstado_estacm_idx" ON "IcmsEstado"("estacm");

-- CreateIndex
CREATE INDEX "Transportadora_codigo_idx" ON "Transportadora"("codigo");

-- CreateIndex
CREATE INDEX "ProdutoCadastroLancamento_lctoCad_idx" ON "ProdutoCadastroLancamento"("lctoCad");

-- CreateIndex
CREATE INDEX "ProdutoGrupoAuxiliar_codigoAux_idx" ON "ProdutoGrupoAuxiliar"("codigoAux");

-- CreateIndex
CREATE INDEX "PedidoPlanejamento_codPedido_idx" ON "PedidoPlanejamento"("codPedido");

-- CreateIndex
CREATE INDEX "ClasseMateriaPrima_letra_classe_idx" ON "ClasseMateriaPrima"("letra", "classe");

-- CreateIndex
CREATE INDEX "RequisicaoCompra_codPedido_spaces_idx" ON "RequisicaoCompra"("codPedido", "spaces");

-- CreateIndex
CREATE INDEX "RequisicaoCompraItem_pdAbGrupoL_pdAbGrupoN_abIten_abPedido__idx" ON "RequisicaoCompraItem"("pdAbGrupoL", "pdAbGrupoN", "abIten", "abPedido", "abIndice");

-- CreateIndex
CREATE INDEX "RequisicaoCompraMensagem_codPedidoM_spacesM_idx" ON "RequisicaoCompraMensagem"("codPedidoM", "spacesM");

-- CreateIndex
CREATE INDEX "RequisicaoCompraAberta_anoAberto_mesAberto_diaAberto_pedido_idx" ON "RequisicaoCompraAberta"("anoAberto", "mesAberto", "diaAberto", "pedidoAberto");

-- CreateIndex
CREATE INDEX "RequisicaoCompraIndice_windice_idx" ON "RequisicaoCompraIndice"("windice");

-- CreateIndex
CREATE INDEX "AtrasoProgramacao_prgAno_prgMes_prgDia_prgGrupo_prgClassif__idx" ON "AtrasoProgramacao"("prgAno", "prgMes", "prgDia", "prgGrupo", "prgClassif", "prgItem", "prgPlano", "prgSpaces");

-- CreateIndex
CREATE INDEX "EntradaMpPedido_codPedido_spaces_idx" ON "EntradaMpPedido"("codPedido", "spaces");

-- CreateIndex
CREATE INDEX "EntradaMpItemAberto_pdAbGrupoL_pdAbGrupoN_abIten_abPedido_a_idx" ON "EntradaMpItemAberto"("pdAbGrupoL", "pdAbGrupoN", "abIten", "abPedido", "abIndice");

-- CreateIndex
CREATE INDEX "EntradaMpAberto_anoAberto_mesAberto_diaAberto_pedidoAberto_idx" ON "EntradaMpAberto"("anoAberto", "mesAberto", "diaAberto", "pedidoAberto");

-- CreateIndex
CREATE INDEX "EquipamentoGrupo_eqptoCodigo_idx" ON "EquipamentoGrupo"("eqptoCodigo");

-- CreateIndex
CREATE INDEX "RequisicaoEstoque_codPedido_spaces_idx" ON "RequisicaoEstoque"("codPedido", "spaces");

-- CreateIndex
CREATE INDEX "AlmoxarifadoFerramenta_cliente_codigo_idx" ON "AlmoxarifadoFerramenta"("cliente", "codigo");

-- CreateIndex
CREATE INDEX "FerramentaPeca_frFabr_frNum_frMatr_produto_idx" ON "FerramentaPeca"("frFabr", "frNum", "frMatr", "produto");

-- CreateIndex
CREATE INDEX "LocalEntrega_codigo_idx" ON "LocalEntrega"("codigo");

-- CreateIndex
CREATE INDEX "OpControleProduto_produto_idx" ON "OpControleProduto"("produto");

-- CreateIndex
CREATE INDEX "OpAbertaProduto_produto_idx" ON "OpAbertaProduto"("produto");

-- CreateIndex
CREATE INDEX "ProcessoOperacaoExcluida_opProd_opCod_idx" ON "ProcessoOperacaoExcluida"("opProd", "opCod");
