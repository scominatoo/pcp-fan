-- AlterTable
ALTER TABLE "Cliente" ADD COLUMN     "acumulado" DECIMAL(14,2),
ADD COLUMN     "cep2" VARCHAR(8),
ADD COLUMN     "cidade2" VARCHAR(20),
ADD COLUMN     "codigoSparta" INTEGER,
ADD COLUMN     "comissao" DECIMAL(4,2),
ADD COLUMN     "condicaoPagamento" INTEGER,
ADD COLUMN     "contato3" VARCHAR(14),
ADD COLUMN     "dataUltimaCompra" DATE,
ADD COLUMN     "ddi" INTEGER,
ADD COLUMN     "estado2" VARCHAR(2),
ADD COLUMN     "faturamento" DECIMAL(14,2),
ADD COLUMN     "telefone3" VARCHAR(9),
ADD COLUMN     "telefone4" VARCHAR(9),
ADD COLUMN     "telefone5" VARCHAR(9),
ADD COLUMN     "telex" VARCHAR(10),
ADD COLUMN     "transportadoraCodigo" INTEGER;

-- AlterTable
ALTER TABLE "DesenhoCliente" ADD COLUMN     "amostra" VARCHAR(8),
ADD COLUMN     "dataAmostra" DATE,
ADD COLUMN     "dataUltimaEntrada" DATE,
ADD COLUMN     "dataUltimaSaida" DATE,
ADD COLUMN     "qtdeMaxEstoque" DECIMAL(9,3),
ADD COLUMN     "qtdeMinEstoque" DECIMAL(9,3),
ADD COLUMN     "sufixo" VARCHAR(20);

-- AlterTable
ALTER TABLE "Equipamento" ADD COLUMN     "ano" INTEGER,
ADD COLUMN     "capacidade" VARCHAR(20),
ADD COLUMN     "custoHora" DECIMAL(8,2),
ADD COLUMN     "custoM" DECIMAL(8,2),
ADD COLUMN     "custoS" DECIMAL(8,2),
ADD COLUMN     "horarioTrabalho" JSONB,
ADD COLUMN     "quantidade" INTEGER;

-- AlterTable
ALTER TABLE "PedidoCompra" ADD COLUMN     "condicoes1" INTEGER,
ADD COLUMN     "condicoes2" INTEGER,
ADD COLUMN     "condicoes3" INTEGER,
ADD COLUMN     "desconto" DECIMAL(4,2),
ADD COLUMN     "despesasFinanceiras" DECIMAL(4,2),
ADD COLUMN     "frete" DECIMAL(8,2),
ADD COLUMN     "ipi" DECIMAL(4,2),
ADD COLUMN     "mensagemFlag" VARCHAR(1),
ADD COLUMN     "mensagens" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "notasFiscais" JSONB,
ADD COLUMN     "transportadoraCodigo" INTEGER;

-- AlterTable
ALTER TABLE "Produto" ADD COLUMN     "almoxarifado" VARCHAR(4),
ADD COLUMN     "classifAbc" VARCHAR(1),
ADD COLUMN     "classifAbc2" VARCHAR(1),
ADD COLUMN     "codigoFiscal" VARCHAR(1),
ADD COLUMN     "codigoTributario" VARCHAR(1),
ADD COLUMN     "dataUltimaEntrada" DATE,
ADD COLUMN     "dataUltimaSaida" DATE,
ADD COLUMN     "dataUltimoPreco" DATE,
ADD COLUMN     "delivery" VARCHAR(6),
ADD COLUMN     "descarga" VARCHAR(15),
ADD COLUMN     "embalagem" INTEGER,
ADD COLUMN     "equipamento" VARCHAR(6),
ADD COLUMN     "estoqueProcesso" DECIMAL(8,2),
ADD COLUMN     "ferramenta" VARCHAR(10),
ADD COLUMN     "percentualIpi" DECIMAL(4,1),
ADD COLUMN     "qtdeEmbalagemInterna" INTEGER,
ADD COLUMN     "usingLegado" VARCHAR(6),
ADD COLUMN     "valorEstoque" DECIMAL(14,2);

-- AlterTable
ALTER TABLE "SaldoPlanejamento" ADD COLUMN     "produtoClassificacaoCodigo" INTEGER,
ADD COLUMN     "produtoGrupoCodigo" INTEGER,
ADD COLUMN     "produtoItemCodigo" INTEGER;

-- AlterTable
ALTER TABLE "Secao" ADD COLUMN     "maquinas" JSONB;
