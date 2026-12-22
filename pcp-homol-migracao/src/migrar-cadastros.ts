/**
 * Script de migração — cadastros mestres (produtos e matéria-prima)
 *
 * Lê arquivos .DAT indexados do Micro Focus com passo físico calibrado.
 * Não usar lerRegistrosFixos() — arquivos INDEXED têm overhead por registro.
 *
 * Uso:
 *   cd tools/migracao
 *   npm run migrar:cadastros
 *
 * Requer: PostgreSQL rodando + prisma migrate já executado na API (pcp-homol-api)
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { caminhoLegado, parseRegistro } from './parse-dat';
import { LAYOUT_PCPA18I } from './layouts/pcpa18i';
import { LAYOUT_PCPA19I } from './layouts/pcpa19i';
import { LAYOUT_PCPA20I } from './layouts/pcpa20i';
import { LAYOUT_PCPA22I } from './layouts/pcpa22i';
import {
  INDEXED_PCPA18I,
  INDEXED_PCPA19I,
  INDEXED_PCPA20I,
  INDEXED_PCPA22I,
  lerRegistrosIndexados,
} from './ler-indexed-dat';
import { lerRegistrosMicroFocus } from './micro-focus';
import {
  dataCobol,
  decimalCobol,
  extrairFornecedoresMp,
  extrairPecasMp,
  inteiroCobol,
  sanitizarTexto,
} from './migracao-utils';

config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function migrarGrupos() {
  const caminho = caminhoLegado('PCPA19I.DAT');
  const registros = lerRegistrosIndexados(caminho, INDEXED_PCPA19I);

  let ok = 0;
  let erros = 0;

  for (const buf of registros) {
    const r = parseRegistro(buf, LAYOUT_PCPA19I);
    const codigo = r.codigo as number;
    if (codigo === 0) continue;

    try {
      await prisma.produtoGrupo.upsert({
        where: { codigo },
        create: {
          codigo,
          descricao: String(r.descricao),
          explosao: String(r.explosao) || null,
        },
        update: {
          descricao: String(r.descricao),
          explosao: String(r.explosao) || null,
        },
      });
      ok++;
    } catch (e) {
      erros++;
      if (erros <= 3) console.error('Erro grupo:', r, e);
    }
  }

  await prisma.migracaoLog.create({
    data: {
      arquivoOrigem: 'PCPA19I.DAT',
      registrosLidos: registros.length,
      registrosOk: ok,
      registrosErro: erros,
    },
  });

  console.log(`✓ Grupos: ${ok} gravados, ${erros} erros (${registros.length} lidos)`);
}

async function migrarClassificacoes() {
  const caminho = caminhoLegado('PCPA20I.DAT');
  const registros = lerRegistrosIndexados(caminho, INDEXED_PCPA20I);

  let ok = 0;
  let erros = 0;

  for (const buf of registros) {
    const r = parseRegistro(buf, LAYOUT_PCPA20I);
    const codigo = r.codigo as number;
    if (codigo === 0) continue;

    try {
      await prisma.produtoClassificacao.upsert({
        where: { codigo },
        create: {
          codigo,
          descricao: String(r.descricao),
        },
        update: {
          descricao: String(r.descricao),
        },
      });
      ok++;
    } catch (e) {
      erros++;
      if (erros <= 3) console.error('Erro classificação:', r, e);
    }
  }

  await prisma.migracaoLog.create({
    data: {
      arquivoOrigem: 'PCPA20I.DAT',
      registrosLidos: registros.length,
      registrosOk: ok,
      registrosErro: erros,
    },
  });

  console.log(
    `✓ Classificações: ${ok} gravadas, ${erros} erros (${registros.length} lidos)`,
  );
}

/** Campos de REG-PRODUTOS (PCPA18I) que têm coluna no banco — create e update. */
function dadosProduto(r: Record<string, string | number>) {
  const texto = (v: unknown) => sanitizarTexto(String(v ?? '')) || null;
  return {
    descricao: sanitizarTexto(String(r.descricao)),
    unidade: texto(r.unidade),
    precoCusto: decimalCobol(r.precoCusto, 2),
    precoVenda: decimalCobol(r.precoVenda, 2),
    peso: decimalCobol(r.peso, 3),
    estoqueMin: decimalCobol(r.estoqueMin, 3),
    estoqueMax: decimalCobol(r.estoqueMax, 3),
    quantidadeEstoque: decimalCobol(r.quantidade, 3),
    desenhoSparta: texto(r.desenhoSparta),
    desenhoCliente: texto(r.desenhoCliente),
    planejamento: texto(r.planejamento),
    pesoBruto: decimalCobol(r.pesoBruto, 3),
  };
}

async function migrarProdutos() {
  const caminho = caminhoLegado('PCPA18I.DAT');
  const registros = lerRegistrosIndexados(caminho, INDEXED_PCPA18I);

  let ok = 0;
  let erros = 0;
  let ignorados = 0;

  for (const buf of registros) {
    const r = parseRegistro(buf, LAYOUT_PCPA18I);
    const grupo = r.grupo as number;
    const classificacao = r.classificacao as number;
    const item = r.item as number;

    if (grupo === 0 && item === 0) {
      ignorados++;
      continue;
    }

    try {
      await prisma.produto.upsert({
        where: {
          grupoCodigo_classificacaoCodigo_itemCodigo: {
            grupoCodigo: grupo,
            classificacaoCodigo: classificacao,
            itemCodigo: item,
          },
        },
        create: {
          grupoCodigo: grupo,
          classificacaoCodigo: classificacao,
          itemCodigo: item,
          ...dadosProduto(r),
        },
        update: dadosProduto(r),
      });
      ok++;
    } catch (e) {
      erros++;
      if (erros <= 5) console.error('Erro produto:', r, e);
    }
  }

  await prisma.migracaoLog.create({
    data: {
      arquivoOrigem: 'PCPA18I.DAT',
      registrosLidos: registros.length,
      registrosOk: ok,
      registrosErro: erros,
      mensagem: `${ignorados} slots vazios ignorados`,
    },
  });

  console.log(
    `✓ Produtos: ${ok} gravados, ${erros} erros, ${ignorados} vazios (${registros.length} lidos)`,
  );
}

/**
 * Todos os campos de REG-PRIMA (PCPA22I) que têm coluna no banco.
 * Usado no create e no update — antes o update só regravava 4 campos e
 * espessura/largura/comprimento/estoque nunca eram gravados.
 */
function dadosMateriaPrima(r: Record<string, string | number>) {
  const texto = (v: unknown) => sanitizarTexto(String(v ?? '')) || null;
  return {
    descricao: sanitizarTexto(String(r.descricao)),
    unidade: texto(r.unidade),
    espessura: decimalCobol(r.espessura, 2),
    previsao: (r.previsao as number) || null,
    comprimento: (r.comprimento as number) || null,
    qualidade: texto(r.qualidade),
    dureza: texto(r.dureza),
    quantidade: decimalCobol(r.quantidade, 2),
    estoqueMin: decimalCobol(r.estoqueMin, 2),
    estoqueMax: decimalCobol(r.estoqueMax, 2),
    dataUltimaEntrada: dataCobol(r.anoEnt as number, r.mesEnt as number, r.diaEnt as number),
    dataUltimaSaida: dataCobol(r.anoSai as number, r.mesSai as number, r.diaSai as number),
    pecasLegado: extrairPecasMp(r.pecasOcorrencias) ?? Prisma.DbNull,
    fornecedoresCodigos: extrairFornecedoresMp(r.fornecedores),
    qtdeRolos: inteiroCobol(r.qtdeRolos),
    pesoBruto: decimalCobol(r.pesoBruto, 3),
    largura: decimalCobol(r.largura, 3),
    espessuraTolMais: decimalCobol(r.espesMa, 2),
    espessuraTolMenos: decimalCobol(r.espesMe, 2),
    larguraTolMais: decimalCobol(r.largMa, 2),
    larguraTolMenos: decimalCobol(r.largMe, 2),
    ipi: decimalCobol(r.ipi, 2),
    classeFiscal: texto(r.classeFiscal),
  };
}

async function migrarMateriaPrima() {
  const caminho = caminhoLegado('PCPA22I.DAT');
  const registros = lerRegistrosIndexados(caminho, INDEXED_PCPA22I);

  let ok = 0;
  let erros = 0;
  let ignorados = 0;

  for (const buf of registros) {
    const r = parseRegistro(buf, LAYOUT_PCPA22I);
    const classeLetra = String(r.classeLetra);
    const classeNumero = r.classeNumero as number;
    const item = r.item as number;

    if (!classeLetra.trim() && item === 0) {
      ignorados++;
      continue;
    }

    const dados = dadosMateriaPrima(r);

    try {
      await prisma.materiaPrima.upsert({
        where: {
          classeLetra_classeNumero_itemCodigo: {
            classeLetra: classeLetra || ' ',
            classeNumero,
            itemCodigo: item,
          },
        },
        create: {
          classeLetra: classeLetra || ' ',
          classeNumero,
          itemCodigo: item,
          ...dados,
        },
        update: dados,
      });
      ok++;
    } catch (e) {
      erros++;
      if (erros <= 5) console.error('Erro MP:', r, e);
    }
  }

  await prisma.migracaoLog.create({
    data: {
      arquivoOrigem: 'PCPA22I.DAT',
      registrosLidos: registros.length,
      registrosOk: ok,
      registrosErro: erros,
      mensagem: `${ignorados} slots vazios ignorados`,
    },
  });

  console.log(
    `✓ Matéria-prima: ${ok} gravados, ${erros} erros, ${ignorados} vazios (${registros.length} lidos)`,
  );
}

/**
 * Remove grupos/classificações que a leitura antiga (passo fixo) importou de
 * registros EXCLUÍDOS no legado. Só apaga códigos que:
 *   - estão marcados como excluídos no .DAT e não têm registro ativo, e
 *   - não são usados por nenhum produto.
 * Registros criados no sistema novo (que não existem no legado) não são tocados.
 */
async function removerExcluidosNoLegado() {
  const codigosExcluidos = (arquivo: string, layout: typeof LAYOUT_PCPA19I) => {
    const mf = lerRegistrosMicroFocus(caminhoLegado(arquivo));
    const ativos = new Set(mf.ativos.map((r) => parseRegistro(r.dados, layout).codigo as number));
    return [
      ...new Set(
        mf.excluidos
          .map((r) => parseRegistro(r.dados, layout).codigo as number)
          .filter((c) => c && !ativos.has(c)),
      ),
    ];
  };

  const grupos = codigosExcluidos('PCPA19I.DAT', LAYOUT_PCPA19I);
  const gruposEmUso = new Set(
    (await prisma.produto.findMany({ where: { grupoCodigo: { in: grupos } }, select: { grupoCodigo: true }, distinct: ['grupoCodigo'] })).map((p) => p.grupoCodigo),
  );
  const g = await prisma.produtoGrupo.deleteMany({
    where: { codigo: { in: grupos.filter((c) => !gruposEmUso.has(c)) } },
  });

  const classifs = codigosExcluidos('PCPA20I.DAT', LAYOUT_PCPA20I);
  const classifsEmUso = new Set(
    (await prisma.produto.findMany({ where: { classificacaoCodigo: { in: classifs } }, select: { classificacaoCodigo: true }, distinct: ['classificacaoCodigo'] })).map((p) => p.classificacaoCodigo),
  );
  const c = await prisma.produtoClassificacao.deleteMany({
    where: { codigo: { in: classifs.filter((x) => !classifsEmUso.has(x)) } },
  });

  console.log(
    `✓ Excluídos no legado removidos: ${g.count} grupos, ${c.count} classificações` +
      ` (mantidos por uso em produto: ${gruposEmUso.size} grupos, ${classifsEmUso.size} classificações)`,
  );
}

async function main() {
  console.log('Origem dos dados:', process.env.LEGACY_DATA_PATH);
  console.log('Modo: leitura estrutural Micro Focus (só registros ativos)');
  console.log('---');

  await migrarGrupos();
  await migrarClassificacoes();
  await migrarProdutos();
  await migrarMateriaPrima();
  await removerExcluidosNoLegado();

  console.log('---');
  console.log('Migração de cadastros concluída.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
