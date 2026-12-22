-- CreateTable
CREATE TABLE "DesenhoClienteProduto" (
    "id" SERIAL NOT NULL,
    "codDesCliente" VARCHAR(15),
    "grupo" INTEGER,
    "classif" INTEGER,
    "item" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DesenhoClienteProduto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocalCadastro" (
    "id" SERIAL NOT NULL,
    "codigo" INTEGER,
    "descLocal" VARCHAR(20),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LocalCadastro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NaturezaOperacao" (
    "id" SERIAL NOT NULL,
    "codigo" INTEGER,
    "descNatoper" VARCHAR(20),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NaturezaOperacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Duplicata" (
    "id" SERIAL NOT NULL,
    "cliforDupl" VARCHAR(1),
    "codclidp" INTEGER,
    "nduplic" INTEGER,
    "desduplic" VARCHAR(2),
    "anoDupl" INTEGER,
    "mesDupl" INTEGER,
    "diaDupl" INTEGER,
    "valorDupl" DECIMAL(14,2),
    "anoVenc" INTEGER,
    "mesVenc" INTEGER,
    "diaVenc" INTEGER,
    "locobrDupl" INTEGER,
    "numcobDupl" VARCHAR(15),
    "flagCrUrv" INTEGER,
    "anoPag" INTEGER,
    "mesPag" INTEGER,
    "diaPag" INTEGER,
    "jurosDupl" DECIMAL(14,2),
    "descDupl" DECIMAL(14,2),
    "saldoDupl" DECIMAL(14,2),
    "flag" VARCHAR(3),
    "lDuplic" VARCHAR(1),
    "contNumcob" VARCHAR(5),
    "qtdeDup" VARCHAR(1),
    "flagMaquina" VARCHAR(3),
    "natoprDupl" INTEGER,
    "observacao" VARCHAR(10),
    "valorPago" DECIMAL(14,2),
    "lflag" VARCHAR(1),
    "duplPed" INTEGER,
    "duplNota" INTEGER,
    "observacao2" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Duplicata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Beneficiamento" (
    "id" SERIAL NOT NULL,
    "grupo" INTEGER,
    "classif" INTEGER,
    "item" INTEGER,
    "codigo" INTEGER,
    "descricao" VARCHAR(45),
    "descricao2" VARCHAR(45),
    "descricao3" VARCHAR(45),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Beneficiamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialCadastro" (
    "id" SERIAL NOT NULL,
    "classeL" VARCHAR(1),
    "classeN" INTEGER,
    "iten" INTEGER,
    "descricao" VARCHAR(40),
    "descricao1C" VARCHAR(60),
    "descricao2C" VARCHAR(75),
    "descricao3C" VARCHAR(75),
    "descricao4C" VARCHAR(75),
    "unidade" VARCHAR(3),
    "espessura" DECIMAL(5,2),
    "comprimento" INTEGER,
    "qualidade" VARCHAR(10),
    "dureza" VARCHAR(10),
    "pesoBruto" DECIMAL(7,3),
    "largura" DECIMAL(8,3),
    "espesMa" DECIMAL(3,2),
    "espesMe" DECIMAL(3,2),
    "largMa" DECIMAL(3,2),
    "largMe" DECIMAL(3,2),
    "tolCompMax" DECIMAL(4,2),
    "tolCompMin" DECIMAL(4,2),
    "roloDExt" DECIMAL(7,2),
    "roloDInt" DECIMAL(7,2),
    "roloPeso" DECIMAL(6,2),
    "aspecto" VARCHAR(10),
    "cor" VARCHAR(10),
    "densidade" VARCHAR(10),
    "ph" VARCHAR(10),
    "ptoCromado" VARCHAR(10),
    "concDureza" VARCHAR(10),
    "teorPrata" VARCHAR(10),
    "acidesTotal" VARCHAR(10),
    "acidesLivre" VARCHAR(10),
    "acidesForf" VARCHAR(10),
    "cbe" VARCHAR(10),
    "cloroLivre" VARCHAR(10),
    "ferro" VARCHAR(10),
    "chumbo" VARCHAR(10),
    "dioxidoEnx" VARCHAR(10),
    "insoluveis" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialCadastro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemessaItau" (
    "id" SERIAL NOT NULL,
    "codItau" INTEGER,
    "agencia" INTEGER,
    "dacAgencia" INTEGER,
    "conta" INTEGER,
    "dacConta" INTEGER,
    "identCarteira" INTEGER,
    "codCarteira" VARCHAR(1),
    "instrucao1" INTEGER,
    "instrucao2" INTEGER,
    "mensagem" VARCHAR(30),
    "valorAtraso" DECIMAL(11,2),
    "descontoDia" DECIMAL(11,2),
    "diaDesconto" INTEGER,
    "mesDesconto" INTEGER,
    "anoDesconto" INTEGER,
    "valorDesconto" DECIMAL(11,2),
    "qtdeDias" INTEGER,
    "fatura" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RemessaItau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaDuplicataItau" (
    "id" SERIAL NOT NULL,
    "codcliEnt" INTEGER,
    "nduplicEnt" INTEGER,
    "desduplicEnt" VARCHAR(2),
    "flagEnt" VARCHAR(3),
    "codIdentifEnt" VARCHAR(1),
    "especieEnt" INTEGER,
    "especie" VARCHAR(20),
    "ocorrenciaEnt" INTEGER,
    "ocorrencia" VARCHAR(20),
    "bancoCobrancaEnt" INTEGER,
    "agenciaDeposEnt" INTEGER,
    "valorAtrasoEnt" DECIMAL(11,2),
    "descontoDiaEnt" DECIMAL(11,2),
    "diaDescontoEnt" INTEGER,
    "mesDescontoEnt" INTEGER,
    "anoDescontoEnt" INTEGER,
    "valorDescontoEnt" DECIMAL(11,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaDuplicataItau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArquivoRemessaItau" (
    "id" SERIAL NOT NULL,
    "mesArq" INTEGER,
    "diaArq" INTEGER,
    "sequenciaArq" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArquivoRemessaItau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemessaBradesco" (
    "id" SERIAL NOT NULL,
    "codBradesco" INTEGER,
    "codEmpresa1" BIGINT,
    "codEmpresa2" BIGINT,
    "codAgencia" INTEGER,
    "codADigito" INTEGER,
    "codRazao" INTEGER,
    "codConta" INTEGER,
    "codCDigito" INTEGER,
    "enderecamento" INTEGER,
    "instrucao1" INTEGER,
    "instrucao2" INTEGER,
    "qtdeDias" INTEGER,
    "valorAtraso" DECIMAL(11,2),
    "diaDesconto" INTEGER,
    "mesDesconto" INTEGER,
    "anoDesconto" INTEGER,
    "valorDesconto" DECIMAL(11,2),
    "valorIof" DECIMAL(11,2),
    "qtdeAbatimento" DECIMAL(11,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RemessaBradesco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaDuplicataBradesco" (
    "id" SERIAL NOT NULL,
    "codcliEnt" INTEGER,
    "nduplicEnt" INTEGER,
    "desduplicEnt" VARCHAR(2),
    "flagEnt" VARCHAR(3),
    "codAceite" VARCHAR(1),
    "especieEnt" INTEGER,
    "especie" VARCHAR(20),
    "ocorrenciaEnt" INTEGER,
    "ocorrencia" VARCHAR(20),
    "valorIofEnt" DECIMAL(11,2),
    "valorAtrasoEnt" DECIMAL(11,2),
    "descontoDiaEnt" DECIMAL(11,2),
    "diaDescontoEnt" INTEGER,
    "mesDescontoEnt" INTEGER,
    "anoDescontoEnt" INTEGER,
    "valorDescontoEnt" DECIMAL(11,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaDuplicataBradesco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuplicataBanco" (
    "id" SERIAL NOT NULL,
    "cliforDuplBanco" VARCHAR(1),
    "codclidpBanco" INTEGER,
    "nduplicBanco" INTEGER,
    "desduplicBanco" VARCHAR(2),
    "numeroBanco" BIGINT,
    "digitoBanco" VARCHAR(1),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DuplicataBanco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemessaBradesco2" (
    "id" SERIAL NOT NULL,
    "codBradesco" INTEGER,
    "codEmpresa1" BIGINT,
    "codEmpresa2" BIGINT,
    "codAgencia" INTEGER,
    "codADigito" INTEGER,
    "codRazao" INTEGER,
    "codConta" INTEGER,
    "codCDigito" INTEGER,
    "enderecamento" INTEGER,
    "instrucao1" INTEGER,
    "instrucao2" INTEGER,
    "qtdeDias" INTEGER,
    "valorAtraso" DECIMAL(11,2),
    "diaDesconto" INTEGER,
    "mesDesconto" INTEGER,
    "anoDesconto" INTEGER,
    "valorDesconto" DECIMAL(11,2),
    "valorIof" DECIMAL(11,2),
    "qtdeAbatimento" DECIMAL(11,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RemessaBradesco2_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaDuplicataBradesco2" (
    "id" SERIAL NOT NULL,
    "codcliEnt" INTEGER,
    "nduplicEnt" INTEGER,
    "desduplicEnt" VARCHAR(2),
    "flagEnt" VARCHAR(3),
    "codAceite" VARCHAR(1),
    "especieEnt" INTEGER,
    "especie" VARCHAR(20),
    "ocorrenciaEnt" INTEGER,
    "ocorrencia" VARCHAR(20),
    "valorIofEnt" DECIMAL(11,2),
    "valorAtrasoEnt" DECIMAL(11,2),
    "descontoDiaEnt" DECIMAL(11,2),
    "diaDescontoEnt" INTEGER,
    "mesDescontoEnt" INTEGER,
    "anoDescontoEnt" INTEGER,
    "valorDescontoEnt" DECIMAL(11,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaDuplicataBradesco2_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArquivoRemessaBradesco2" (
    "id" SERIAL NOT NULL,
    "mesArq" INTEGER,
    "diaArq" INTEGER,
    "sequenciaArq" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArquivoRemessaBradesco2_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SequenciaTransmissaoBradesco2" (
    "id" SERIAL NOT NULL,
    "sequenciaTransmissao" INTEGER,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SequenciaTransmissaoBradesco2_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoAuxiliar" (
    "id" SERIAL NOT NULL,
    "auxPedido" INTEGER,
    "auxItens" VARCHAR(192),
    "etiqItens" VARCHAR(96),
    "tabPedidoCli" VARCHAR(360),
    "anoEmissao" INTEGER,
    "mesEmissao" INTEGER,
    "diaEmissao" INTEGER,
    "anoLiberado" INTEGER,
    "mesLiberado" INTEGER,
    "diaLiberado" INTEGER,
    "anoEmitido" INTEGER,
    "mesEmitido" INTEGER,
    "diaEmitido" INTEGER,
    "nfEmitido" INTEGER,
    "f" VARCHAR(11),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoAuxiliar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoAuxiliarProduto" (
    "id" SERIAL NOT NULL,
    "codPedido" INTEGER,
    "grupo1" INTEGER,
    "classif1" INTEGER,
    "item1" INTEGER,
    "qtde" DECIMAL(8,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoAuxiliarProduto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CancelamentoNotaFiscal" (
    "id" SERIAL NOT NULL,
    "canChave" INTEGER,
    "f" VARCHAR(23),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CancelamentoNotaFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensagemNotaFiscal" (
    "id" SERIAL NOT NULL,
    "codMens" INTEGER,
    "textoMens" JSONB,
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MensagemNotaFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaEstoque" (
    "id" SERIAL NOT NULL,
    "anoMovimento" INTEGER,
    "mesMovimento" INTEGER,
    "diaMovimento" INTEGER,
    "codigo" VARCHAR(15),
    "quantidade" DECIMAL(9,3),
    "qtdeEmEstoque" DECIMAL(9,3),
    "valorEstoque" DECIMAL(14,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaEstoque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaidaEstoque" (
    "id" SERIAL NOT NULL,
    "anoMovimento" INTEGER,
    "mesMovimento" INTEGER,
    "diaMovimento" INTEGER,
    "produto" VARCHAR(15),
    "quantidade" DECIMAL(9,3),
    "qtdeEmEstoque" DECIMAL(9,3),
    "valorEstoque" DECIMAL(14,2),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SaidaEstoque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassificacaoFiscal" (
    "id" SERIAL NOT NULL,
    "itemFiscal" INTEGER,
    "descricaoFiscal" VARCHAR(10),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassificacaoFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaldoControle" (
    "id" SERIAL NOT NULL,
    "codigoSaldo" VARCHAR(1),
    "folhaIpi" INTEGER,
    "credorIpi" DECIMAL(13,2),
    "credorIcm" DECIMAL(13,2),
    "folhaIcm" INTEGER,
    "branco" VARCHAR(13),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SaldoControle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusFerramenta" (
    "id" SERIAL NOT NULL,
    "fabr" VARCHAR(1),
    "num" VARCHAR(15),
    "matr" INTEGER,
    "seq" INTEGER,
    "status" VARCHAR(2),
    "ano" INTEGER,
    "mes" INTEGER,
    "dia" INTEGER,
    "hr" INTEGER,
    "mn" INTEGER,
    "sg" INTEGER,
    "obs" VARCHAR(50),
    "op" INTEGER,
    "pecas" INTEGER,
    "f" VARCHAR(30),
    "posicaoLegado" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatusFerramenta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DesenhoClienteProduto_codDesCliente_grupo_classif_item_idx" ON "DesenhoClienteProduto"("codDesCliente", "grupo", "classif", "item");

-- CreateIndex
CREATE INDEX "LocalCadastro_codigo_idx" ON "LocalCadastro"("codigo");

-- CreateIndex
CREATE INDEX "NaturezaOperacao_codigo_idx" ON "NaturezaOperacao"("codigo");

-- CreateIndex
CREATE INDEX "Duplicata_cliforDupl_codclidp_nduplic_desduplic_idx" ON "Duplicata"("cliforDupl", "codclidp", "nduplic", "desduplic");

-- CreateIndex
CREATE INDEX "Beneficiamento_grupo_classif_item_codigo_idx" ON "Beneficiamento"("grupo", "classif", "item", "codigo");

-- CreateIndex
CREATE INDEX "MaterialCadastro_classeL_classeN_iten_idx" ON "MaterialCadastro"("classeL", "classeN", "iten");

-- CreateIndex
CREATE INDEX "RemessaItau_codItau_idx" ON "RemessaItau"("codItau");

-- CreateIndex
CREATE INDEX "EntradaDuplicataItau_codcliEnt_nduplicEnt_desduplicEnt_idx" ON "EntradaDuplicataItau"("codcliEnt", "nduplicEnt", "desduplicEnt");

-- CreateIndex
CREATE INDEX "ArquivoRemessaItau_mesArq_diaArq_idx" ON "ArquivoRemessaItau"("mesArq", "diaArq");

-- CreateIndex
CREATE INDEX "RemessaBradesco_codBradesco_idx" ON "RemessaBradesco"("codBradesco");

-- CreateIndex
CREATE INDEX "EntradaDuplicataBradesco_codcliEnt_nduplicEnt_desduplicEnt_idx" ON "EntradaDuplicataBradesco"("codcliEnt", "nduplicEnt", "desduplicEnt");

-- CreateIndex
CREATE INDEX "DuplicataBanco_cliforDuplBanco_codclidpBanco_nduplicBanco_d_idx" ON "DuplicataBanco"("cliforDuplBanco", "codclidpBanco", "nduplicBanco", "desduplicBanco");

-- CreateIndex
CREATE INDEX "RemessaBradesco2_codBradesco_idx" ON "RemessaBradesco2"("codBradesco");

-- CreateIndex
CREATE INDEX "EntradaDuplicataBradesco2_codcliEnt_nduplicEnt_desduplicEnt_idx" ON "EntradaDuplicataBradesco2"("codcliEnt", "nduplicEnt", "desduplicEnt");

-- CreateIndex
CREATE INDEX "ArquivoRemessaBradesco2_mesArq_diaArq_idx" ON "ArquivoRemessaBradesco2"("mesArq", "diaArq");

-- CreateIndex
CREATE INDEX "SequenciaTransmissaoBradesco2_sequenciaTransmissao_idx" ON "SequenciaTransmissaoBradesco2"("sequenciaTransmissao");

-- CreateIndex
CREATE INDEX "PedidoAuxiliar_auxPedido_idx" ON "PedidoAuxiliar"("auxPedido");

-- CreateIndex
CREATE INDEX "PedidoAuxiliarProduto_codPedido_grupo1_classif1_item1_idx" ON "PedidoAuxiliarProduto"("codPedido", "grupo1", "classif1", "item1");

-- CreateIndex
CREATE INDEX "CancelamentoNotaFiscal_canChave_idx" ON "CancelamentoNotaFiscal"("canChave");

-- CreateIndex
CREATE INDEX "MensagemNotaFiscal_codMens_idx" ON "MensagemNotaFiscal"("codMens");

-- CreateIndex
CREATE INDEX "EntradaEstoque_anoMovimento_mesMovimento_diaMovimento_codig_idx" ON "EntradaEstoque"("anoMovimento", "mesMovimento", "diaMovimento", "codigo");

-- CreateIndex
CREATE INDEX "SaidaEstoque_anoMovimento_mesMovimento_diaMovimento_produto_idx" ON "SaidaEstoque"("anoMovimento", "mesMovimento", "diaMovimento", "produto");

-- CreateIndex
CREATE INDEX "ClassificacaoFiscal_itemFiscal_idx" ON "ClassificacaoFiscal"("itemFiscal");

-- CreateIndex
CREATE INDEX "SaldoControle_codigoSaldo_idx" ON "SaldoControle"("codigoSaldo");

-- CreateIndex
CREATE INDEX "StatusFerramenta_fabr_num_matr_seq_idx" ON "StatusFerramenta"("fabr", "num", "matr", "seq");
