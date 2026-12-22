/**
 * Gera os modelos Prisma das tabelas novas a partir dos FDs COBOL (ARQUIVOS_NOVOS)
 * e o mapa coluna → campo usado por migrar-legado.ts.
 *
 * Saídas:
 *   prisma/legado-gerado.prisma        — colar/sincronizar no schema da API
 *   src/cobol/modelos-gerados.json     — mapa usado na carga
 *
 * Uso: npm run gerar:modelos-legado
 */

import * as fs from 'fs';
import { resolve } from 'path';
import { config } from 'dotenv';
import { caminhoLegado } from './parse-dat';
import { lerRegistrosMicroFocus } from './micro-focus';
import { acharFd, nomeCampo, type CampoFd, type Fd } from './cobol/fd';
import { ARQUIVOS_NOVOS } from './cobol/arquivos-novos';

config({ path: resolve(__dirname, '../.env') });

export type ColunaGerada = {
  coluna: string;
  /** 'campo' = elementar fora de OCCURS; 'json' = grupo OCCURS inteiro */
  tipo: 'campo' | 'json';
  /** caminho do campo (campo) ou nome do grupo OCCURS (json) */
  origem: string;
  prisma: string;
};

export type ModeloGerado = {
  arquivo: string;
  modelo: string;
  programa: string;
  tamanho: number;
  chave: string[];
  colunasChave: string[];
  colunas: ColunaGerada[];
};

const DIR_FONTES = () => resolve(process.env.LEGACY_DATA_PATH ?? '/Users/scominato/FANANDRI', 'FONTES');
const RESERVADOS = new Set(['id', 'createdAt', 'updatedAt', 'posicaoLegado']);

/** Prefixos comuns dos nomes (ex.: FOR-, PD-, C-) — removidos do nome da coluna. */
function prefixosComuns(campos: CampoFd[]): string[] {
  const cont = new Map<string, number>();
  for (const c of campos) {
    const p = c.nome.split('-')[0];
    if (c.nome.includes('-')) cont.set(p, (cont.get(p) ?? 0) + 1);
  }
  return [...cont.entries()]
    .filter(([, n]) => n >= Math.max(2, campos.length * 0.3))
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);
}

function tipoPrisma(c: CampoFd): string {
  if (c.tipo === 'texto') return `String?  @db.VarChar(${Math.max(1, c.tamanho)})`;
  if (c.decimais > 0) return `Decimal? @db.Decimal(${Math.max(c.digitos, c.decimais + 1)}, ${c.decimais})`;
  if (c.digitos <= 9) return 'Int?';
  return 'BigInt?';
}

export function gerarModelo(arquivo: string, modelo: string, programa: string): ModeloGerado & { fd: Fd } {
  const mf = lerRegistrosMicroFocus(caminhoLegado(arquivo));
  const tamanhos = new Map<number, number>();
  for (const r of mf.ativos.concat(mf.foraDoIndice, mf.excluidos)) tamanhos.set(r.tamanho, (tamanhos.get(r.tamanho) ?? 0) + 1);
  const tamanho = [...tamanhos.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!tamanho) throw new Error(`${arquivo}: sem registros para descobrir o tamanho`);
  const fd = acharFd(DIR_FONTES(), arquivo, tamanho, [programa]);
  if (!fd) throw new Error(`${arquivo}: FD de ${tamanho} bytes não encontrado nos fontes`);

  const uteis = fd.campos.filter((c) => !c.filler);
  const prefixos = prefixosComuns(uteis);
  const usados = new Set<string>();
  const unico = (base: string) => {
    // Prisma não aceita nome começando com dígito (ex.: COBOL "5-NIVEL")
    // "5ultima" → "ultima5"
    if (/^\d/.test(base)) base = base.replace(/^(\d+)(.*)$/, (_m, d: string, r: string) => (r ? r + d : `campo${d}`));
    let n = base || 'campo';
    if (RESERVADOS.has(n)) n = `${n}Legado`;
    let i = 2;
    while (usados.has(n)) n = `${base}${i++}`;
    usados.add(n);
    return n;
  };

  const colunas: ColunaGerada[] = [];
  const gruposVistos = new Set<string>();
  for (const c of uteis) {
    const iOccurs = c.caminho.indexOf('[');
    if (iOccurs < 0) {
      colunas.push({ coluna: unico(nomeCampo(c.nome, prefixos)), tipo: 'campo', origem: c.caminho, prisma: tipoPrisma(c) });
      continue;
    }
    // Primeiro ancestral com OCCURS → uma coluna JSON (array)
    const grupoCaminho = c.caminho.slice(0, iOccurs);
    if (gruposVistos.has(grupoCaminho)) continue;
    gruposVistos.add(grupoCaminho);
    const nomeGrupo = grupoCaminho.split('.').pop()!;
    colunas.push({ coluna: unico(nomeCampo(nomeGrupo, prefixos)), tipo: 'json', origem: grupoCaminho, prisma: 'Json?' });
  }

  const colunasChave = fd.chave
    .map((k) => colunas.find((c) => c.tipo === 'campo' && c.origem.split('.').pop() === k)?.coluna)
    .filter((c): c is string => !!c);

  return { arquivo, modelo, programa: fd.programa, tamanho, chave: fd.chave, colunasChave, colunas, fd };
}

function modeloPrisma(m: ModeloGerado, descricao: string): string {
  const largura = Math.max(...m.colunas.map((c) => c.coluna.length), 'posicaoLegado'.length) + 1;
  const pad = (s: string) => s.padEnd(largura);
  const linhas = [
    `/// ${descricao} — ${m.arquivo} (FD de ${m.programa}, ${m.tamanho} bytes). Gerado por gerar-modelos-legado.ts`,
    `model ${m.modelo} {`,
    `  ${pad('id')}Int      @id @default(autoincrement())`,
    ...m.colunas.map((c) => `  ${pad(c.coluna)}${c.prisma.padEnd(25)} // ${c.origem.split('.').pop()}${c.tipo === 'json' ? ' (OCCURS → array JSON)' : ''}`),
    `  /// Posição do registro no .DAT (rastreabilidade)`,
    `  ${pad('posicaoLegado')}Int?`,
    `  ${pad('createdAt')}DateTime @default(now())`,
    `  ${pad('updatedAt')}DateTime @updatedAt`,
  ];
  if (m.colunasChave.length) linhas.push('', `  @@index([${m.colunasChave.join(', ')}])`);
  linhas.push('}');
  return linhas.join('\n');
}

function main() {
  const modelos: ModeloGerado[] = [];
  const blocos: string[] = [
    '// ===========================================================================',
    '// Tabelas do PCP antigo geradas dos FDs COBOL — NÃO editar à mão.',
    '// Regenerar: pcp-homol-migracao → npm run gerar:modelos-legado',
    '// ===========================================================================',
  ];
  for (const a of ARQUIVOS_NOVOS) {
    const m = gerarModelo(a.arquivo, a.modelo, a.programa);
    const { fd: _fd, ...semFd } = m;
    modelos.push(semFd);
    blocos.push('', modeloPrisma(m, a.descricao));
    console.log(`  ${a.arquivo.padEnd(13)} → ${a.modelo.padEnd(26)} ${m.colunas.length} colunas (FD ${m.programa})`);
  }
  fs.writeFileSync(resolve(__dirname, '../prisma/legado-gerado.prisma'), blocos.join('\n') + '\n');
  fs.writeFileSync(resolve(__dirname, 'cobol/modelos-gerados.json'), JSON.stringify(modelos, null, 2) + '\n');
  console.log('✓ prisma/legado-gerado.prisma e src/cobol/modelos-gerados.json');
}

if (require.main === module) main();
