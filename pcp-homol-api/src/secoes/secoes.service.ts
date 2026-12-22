import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSecaoDto } from './dto/create-secao.dto';
import { UpdateSecaoDto } from './dto/update-secao.dto';

@Injectable()
export class SecoesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const where = query.search?.trim()
      ? {
          OR: [
            {
              descricao: {
                contains: query.search.trim(),
                mode: 'insensitive' as const,
              },
            },
            {
              responsavel1: {
                contains: query.search.trim(),
                mode: 'insensitive' as const,
              },
            },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      this.prisma.secao.findMany({
        where,
        skip,
        take,
        orderBy: { codigo: 'asc' },
      }),
      this.prisma.secao.count({ where }),
    ]);

    return paginated(rows, total, page, limit);
  }

  async findOne(id: number) {
    const item = await this.prisma.secao.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Seção ${id} não encontrada`);
    }
    return item;
  }

  async create(dto: CreateSecaoDto) {
    const existente = await this.prisma.secao.findUnique({ where: { codigo: dto.codigo } });
    if (existente) {
      throw new ConflictException(`Seção ${dto.codigo} já cadastrada (id ${existente.id})`);
    }
    return this.prisma.secao.create({
      data: { codigo: dto.codigo, ...(await this.campos(dto)) },
    });
  }

  async update(id: number, dto: UpdateSecaoDto) {
    await this.findOne(id);
    return this.prisma.secao.update({ where: { id }, data: await this.campos(dto) });
  }

  /** Recusa se algum processo tem operação nesta seção (PROC-OP-SECAO). O PC1069 não conferia. */
  async remove(id: number) {
    const s = await this.findOne(id);
    const processos = await this.prisma.processoOperacao.findMany({
      where: { secaoCodigo: s.codigo },
      distinct: ['processoId'],
      select: { processoId: true },
    });
    if (processos.length) {
      throw new BadRequestException(
        `Seção ${s.codigo} é usada em ${processos.length} processo(s); não pode ser excluída`,
      );
    }
    await this.prisma.secao.delete({ where: { id } });
    return { ok: true };
  }

  private async campos(dto: UpdateSecaoDto): Promise<Omit<Prisma.SecaoCreateInput, 'codigo'>> {
    const data: Omit<Prisma.SecaoCreateInput, 'codigo'> = {};
    for (const c of ['descricao', 'responsavel1', 'responsavel2'] as const) {
      if (dto[c] !== undefined) data[c] = dto[c]?.trim() || null;
    }
    if (dto.maquinas !== undefined) {
      const grupos = [...new Set(dto.maquinas.map((m) => m.grupo))];
      const achados = await this.prisma.equipamentoGrupo.findMany({
        where: { eqptoCodigo: { in: grupos } },
        select: { eqptoCodigo: true },
      });
      const faltam = grupos.filter((g) => !achados.some((a) => a.eqptoCodigo === g));
      if (faltam.length) {
        // Mesma mensagem do PC1069 (CONFIRMA-EQTO).
        throw new BadRequestException(`Grupo de equipamento ${faltam.join(', ')} não cadastrado`);
      }
      // Formato migrado de MAQUINA OCCURS 14 (texto, sem EQTO-MAQ, que o PC1069 não usa mais).
      data.maquinas = dto.maquinas.length
        ? dto.maquinas.map((m, i) => ({
            ocorrencia: i + 1,
            grupoMaq: String(m.grupo),
            qtdeMaq: String(m.quantidade),
          }))
        : Prisma.DbNull;
    }
    return data;
  }
}
