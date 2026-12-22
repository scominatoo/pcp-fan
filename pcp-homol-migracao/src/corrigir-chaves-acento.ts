/**
 * Corrige CHAVES/códigos gravados com acento corrompido pela leitura antiga em Latin-1.
 *
 * Os .DAT são CP850. Lidos como Latin-1, letras como "ç" (0x87) viraram caracteres de
 * controle invisíveis (U+0080–U+009F): "26300320-Alça" ficou "26300320-Al\u0087a".
 * Para campos comuns basta re-rodar a migração; para colunas que são CHAVE (ou
 * referência textual a uma chave) re-migrar criaria um registro duplicado — por isso
 * esta correção renomeia o valor no lugar.
 *
 * Só toca valores que contêm U+0080–U+009F (nunca digitados por usuário) e aplica
 * cp850(latin1(valor)), que recupera exatamente os bytes originais.
 *
 * Uso: npm run corrigir:chaves-acento [-- --aplicar]   (sem --aplicar = só simula)
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import * as iconv from 'iconv-lite';
import { PrismaClient } from '@prisma/client';

config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const APLICAR = process.argv.includes('--aplicar');

const COLUNAS: { tabela: string; coluna: string }[] = [
  { tabela: 'DesenhoCliente', coluna: 'desenhoCliente' },
  { tabela: 'Ferramenta', coluna: 'numero' },
  // ProcessoProdutivo.produtoCodigo fica de fora: os 152 valores com U+0080–U+009F são lixo
  // binário (sem produto, sem operações) vindo da leitura desalinhada — ver docs/21.
  { tabela: 'OrdemProducao', coluna: 'produtoCodigo' },
  { tabela: 'OrdemProducaoOperacao', coluna: 'ferramentaNumero' },
  { tabela: 'MateriaPrimaPeca', coluna: 'produtoCodigo' },
];

const C1 = /[\u0080-\u009f]/;

export function corrigirTextoCp850(valor: string): string {
  return iconv.decode(Buffer.from(valor, 'latin1'), 'cp850');
}

async function main() {
  console.log(APLICAR ? 'Modo: APLICAR' : 'Modo: simulação (use -- --aplicar para gravar)');
  let total = 0;
  let conflitos = 0;

  for (const { tabela, coluna } of COLUNAS) {
    const linhas = await prisma.$queryRawUnsafe<{ id: number; v: string }[]>(
      `select id, "${coluna}" as v from "${tabela}" where "${coluna}" ~ '[\\u0080-\\u009f]'`,
    );
    let ok = 0;
    for (const { id, v } of linhas) {
      if (!C1.test(v)) continue;
      const novo = corrigirTextoCp850(v);
      try {
        if (APLICAR) {
          await prisma.$executeRawUnsafe(`update "${tabela}" set "${coluna}" = $1 where id = $2`, novo, id);
        }
        ok++;
      } catch (e) {
        conflitos++;
        console.warn(`  ⚠ ${tabela}.${coluna} id=${id}: "${novo}" não aplicado (${(e as Error).message.split('\n').pop()})`);
      }
    }
    total += ok;
    const exemplo = linhas[0] ? ` — ex.: ${JSON.stringify(linhas[0].v)} → "${corrigirTextoCp850(linhas[0].v)}"` : '';
    console.log(`  ${tabela}.${coluna}: ${ok}/${linhas.length}${exemplo}`);
  }

  console.log(`✓ ${total} valores ${APLICAR ? 'corrigidos' : 'a corrigir'}, ${conflitos} conflitos`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
