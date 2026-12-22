import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { ARQUIVOS_LEGADO } from './legado-arquivos';
import { LegadoRegistrosQueryDto } from './legado.dto';

/**
 * Consulta do histórico completo do PCP antigo (LegadoRegistro) — SOMENTE LEITURA.
 * Cada registro de cada .DAT, decodificado pelo FD COBOL, em JSON.
 */
@Injectable()
export class LegadoService {
  constructor(private readonly prisma: PrismaService) {}

  async listarArquivos() {
    const contagens = await this.prisma.legadoRegistro.groupBy({
      by: ['arquivo', 'situacao'],
      _count: { _all: true },
    });
    const por = (arquivo: string, situacao: string) =>
      contagens.find((c) => c.arquivo === arquivo && c.situacao === situacao)?._count._all ?? 0;
    return ARQUIVOS_LEGADO.map((a) => ({
      ...a,
      ativos: por(a.arquivo, 'ATIVO'),
      sobrescritos: por(a.arquivo, 'SOBRESCRITO'),
      orfaos: por(a.arquivo, 'ORFAO'),
    }));
  }

  /** Busca: na chave (ex.: código) ou em qualquer valor do registro. */
  async listarRegistros(query: LegadoRegistrosQueryDto) {
    const arquivo = ARQUIVOS_LEGADO.find((a) => a.arquivo === query.arquivo.toUpperCase());
    if (!arquivo) throw new NotFoundException(`Arquivo ${query.arquivo} não existe no histórico`);
    const { page, limit, skip, take } = paginateParams(query);
    const termo = query.search?.trim();

    const filtros: Prisma.Sql[] = [Prisma.sql`arquivo = ${arquivo.arquivo}`];
    if (query.situacao) filtros.push(Prisma.sql`situacao = ${query.situacao}::"LegadoSituacao"`);
    if (termo) {
      const like = `%${termo.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
      filtros.push(Prisma.sql`(chave ILIKE ${like} OR dados::text ILIKE ${like})`);
    }
    const where = Prisma.join(filtros, ' AND ');

    const [rows, total] = await Promise.all([
      this.prisma.$queryRaw<
        { id: number; chave: string; situacao: string; posicao: number; dados: Prisma.JsonValue }[]
      >`SELECT id, chave, situacao::text, posicao, dados FROM "LegadoRegistro"
        WHERE ${where} ORDER BY posicao LIMIT ${take} OFFSET ${skip}`,
      this.prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int n FROM "LegadoRegistro" WHERE ${where}`,
    ]);
    return { arquivo, ...paginated(rows, total[0]?.n ?? 0, page, limit) };
  }
}
