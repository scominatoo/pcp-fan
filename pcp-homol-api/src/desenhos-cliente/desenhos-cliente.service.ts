import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';

/** Desenhos do cliente migrados do PCPA106I (PC1106) — somente consulta. */
@Injectable()
export class DesenhosClienteService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const term = query.search?.trim();
    const where: Prisma.DesenhoClienteWhereInput = term
      ? {
          OR: [
            { desenhoCliente: { contains: term, mode: 'insensitive' } },
            { descricao: { contains: term, mode: 'insensitive' } },
            { sufixo: { contains: term, mode: 'insensitive' } },
            { amostra: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.prisma.desenhoCliente.findMany({ where, skip, take, orderBy: { desenhoCliente: 'asc' } }),
      this.prisma.desenhoCliente.count({ where }),
    ]);
    return paginated(rows, total, page, limit);
  }
}
