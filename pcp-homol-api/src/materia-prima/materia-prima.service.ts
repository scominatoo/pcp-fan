import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMateriaPrimaDto } from './dto/create-materia-prima.dto';
import { UpdateMateriaPrimaDto } from './dto/update-materia-prima.dto';
import { serializeMateriaPrima } from './materia-prima.serializer';

@Injectable()
export class MateriaPrimaService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const where = this.buildSearchWhere(query.search);

    const [rows, total] = await Promise.all([
      this.prisma.materiaPrima.findMany({
        where,
        skip,
        take,
        orderBy: [
          { classeLetra: 'asc' },
          { classeNumero: 'asc' },
          { itemCodigo: 'asc' },
        ],
      }),
      this.prisma.materiaPrima.count({ where }),
    ]);

    return paginated(
      rows.map(serializeMateriaPrima),
      total,
      page,
      limit,
    );
  }

  async pecas(id: number) {
    await this.findOne(id);
    const pecas = await this.prisma.materiaPrimaPeca.findMany({
      where: { materiaPrimaId: id },
      orderBy: { produtoCodigo: 'asc' },
      select: { produtoCodigo: true },
    });
    const desenhos = await this.prisma.desenhoCliente.findMany({
      where: { desenhoCliente: { in: pecas.map((p) => p.produtoCodigo) } },
      select: { id: true, desenhoCliente: true, descricao: true },
    });
    const porCodigo = new Map(desenhos.map((d) => [d.desenhoCliente, d]));
    return pecas.map((p) => ({
      desenho: p.produtoCodigo,
      desenhoId: porCodigo.get(p.produtoCodigo)?.id ?? null,
      descricao: porCodigo.get(p.produtoCodigo)?.descricao ?? null,
    }));
  }

  async findOne(id: number) {
    const mp = await this.prisma.materiaPrima.findUnique({ where: { id } });
    if (!mp) {
      throw new NotFoundException(`Matéria-prima ${id} não encontrada`);
    }
    return serializeMateriaPrima(mp);
  }

  async create(dto: CreateMateriaPrimaDto) {
    try {
      const mp = await this.prisma.materiaPrima.create({
        data: {
          ...dto,
          classeLetra: dto.classeLetra.toUpperCase(),
        },
      });
      return serializeMateriaPrima(mp);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Já existe matéria-prima com este código',
        );
      }
      throw e;
    }
  }

  async update(id: number, dto: UpdateMateriaPrimaDto) {
    await this.findOne(id);

    try {
      const mp = await this.prisma.materiaPrima.update({
        where: { id },
        data: {
          ...dto,
          classeLetra: dto.classeLetra?.toUpperCase(),
        },
      });
      return serializeMateriaPrima(mp);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Já existe matéria-prima com este código',
        );
      }
      throw e;
    }
  }

  /** Recusa se a MP tiver baixas, movimentos, requisições ou vínculo com peças. */
  async remove(id: number) {
    await this.findOne(id);
    const [baixas, movimentos, requisicoes, pecas] = await Promise.all([
      this.prisma.ordemProducaoBaixaMateriaPrima.count({ where: { materiaPrimaId: id } }),
      this.prisma.movimentoMateriaPrima.count({ where: { materiaPrimaId: id } }),
      this.prisma.requisicaoMaterial.count({ where: { materiaPrimaId: id } }),
      this.prisma.materiaPrimaPeca.count({ where: { materiaPrimaId: id } }),
    ]);
    const uso = [
      baixas && `${baixas} baixas em OP`,
      movimentos && `${movimentos} movimentos`,
      requisicoes && `${requisicoes} requisições`,
      pecas && `${pecas} vínculos peça × MP`,
    ].filter(Boolean);
    if (uso.length) {
      throw new BadRequestException(`Matéria-prima em uso (${uso.join(', ')}) não pode ser excluída`);
    }
    await this.prisma.materiaPrima.delete({ where: { id } });
    return { ok: true };
  }

  /**
   * Busca por código legado (ex.: "P4500160", "P45", "P", "p-45-160") ou por texto
   * em descrição, descrições complementares, qualidade e desenho do cliente.
   */
  private buildSearchWhere(search?: string): Prisma.MateriaPrimaWhereInput {
    const termo = search?.trim();
    if (!termo) return {};

    const texto = (campo: keyof Prisma.MateriaPrimaWhereInput) => ({
      [campo]: { contains: termo, mode: 'insensitive' as const },
    });
    const OR: Prisma.MateriaPrimaWhereInput[] = [
      texto('descricao'),
      texto('descricaoCompl1'),
      texto('descricaoCompl2'),
      texto('qualidade'),
      texto('desenhoCliente'),
    ];

    const codigo = parseCodigoMateriaPrima(termo);
    // "S" ou "P4" casariam com quase toda descrição — termo curto com cara de código busca só o código
    if (codigo && termo.replace(/[\s.\-/]/g, '').length < 4) return codigo;
    if (codigo) OR.unshift(codigo);

    return { OR };
  }
}

/**
 * Interpreta o termo como código de MP (letra + classe 2 dígitos + item 5 dígitos).
 * Aceita código parcial ("P", "P45", "P4500160") e separadores ("P-45-160", "P 45 160").
 * Retorna null se o termo não parece um código.
 */
export function parseCodigoMateriaPrima(
  termo: string,
): Prisma.MateriaPrimaWhereInput | null {
  const t = termo.trim().toUpperCase();

  // Com separadores: P-45-160 / P 45 160 / P.45.160
  const sep = t.match(/^([A-Z])[\s.\-/]*(\d{1,2})[\s.\-/]+(\d{1,5})$/);
  if (sep) {
    return {
      classeLetra: sep[1],
      classeNumero: Number(sep[2]),
      itemCodigo: Number(sep[3]),
    };
  }

  // Compacto: P, P4, P45, P45001, P4500160
  const m = t.match(/^([A-Z])(\d{0,7})$/);
  if (!m) return null;
  const [, letra, digitos] = m;
  if (digitos.length === 0) return { classeLetra: letra };
  if (digitos.length <= 2) {
    // "P4" pode ser classe 4 ou o começo de 40–49; tratamos como classe exata
    return { classeLetra: letra, classeNumero: Number(digitos) };
  }
  const classeNumero = Number(digitos.slice(0, 2));
  const itemTexto = digitos.slice(2);
  if (itemTexto.length === 5) {
    return { classeLetra: letra, classeNumero, itemCodigo: Number(itemTexto) };
  }
  // Item parcial (ex.: "P45001" → itens 00100–00199): faixa pelo prefixo
  const faltam = 5 - itemTexto.length;
  const min = Number(itemTexto) * 10 ** faltam;
  const max = min + 10 ** faltam - 1;
  return {
    classeLetra: letra,
    classeNumero,
    itemCodigo: { gte: min, lte: max },
  };
}
