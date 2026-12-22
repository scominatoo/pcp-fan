import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Compras migradas do PCP antigo — SOMENTE CONSULTA.
 *   Pedidos de compra de MP: PCPA41I (PC1041)
 *   Fornecedores: PCPA05I (PC1005) · Transportadoras: PCPA17I
 */
@Injectable()
export class ComprasService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- pedidos

  async listarPedidos(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const where = this.buscaPedido(query.search);
    const [rows, total] = await Promise.all([
      this.prisma.pedidoCompra.findMany({
        where,
        skip,
        take,
        orderBy: [{ dataPedido: { sort: 'desc', nulls: 'last' } }, { codigo: 'desc' }],
        select: {
          id: true,
          codigo: true,
          dataPedido: true,
          dataEntrega: true,
          codFornecedor: true,
          nomeFornecedor: true,
          ordemProducaoCodigo: true,
          cancela: true,
          liberacao: true,
          itens: true,
        },
      }),
      this.prisma.pedidoCompra.count({ where }),
    ]);
    return paginated(
      rows.map(({ itens, ...p }) => ({
        ...p,
        qtdeItens: Array.isArray(itens) ? itens.length : 0,
      })),
      total,
      page,
      limit,
    );
  }

  async obterPedido(id: number) {
    const pedido = await this.prisma.pedidoCompra.findUnique({ where: { id } });
    if (!pedido) throw new NotFoundException(`Pedido ${id} não encontrado`);

    const [fornecedor, transportadora, versoesAnteriores] = await Promise.all([
      pedido.codFornecedor
        ? this.prisma.fornecedor.findFirst({ where: { codigo: pedido.codFornecedor } })
        : null,
      pedido.transportadoraCodigo
        ? this.prisma.transportadora.findFirst({ where: { codigo: pedido.transportadoraCodigo } })
        : null,
      // O legado reaproveitava o número do pedido: as versões antigas ficaram no histórico
      this.prisma.legadoRegistro.findMany({
        where: { arquivo: 'PCPA41I.DAT', situacao: 'SOBRESCRITO', chave: `${pedido.codigo}|` },
        orderBy: { posicao: 'asc' },
        select: { id: true, posicao: true, dados: true },
      }),
    ]);

    return {
      ...pedido,
      fornecedor,
      transportadora,
      versoesAnteriores: versoesAnteriores.map((v) => resumoPedidoLegado(v.id, v.dados)),
    };
  }

  private buscaPedido(search?: string): Prisma.PedidoCompraWhereInput {
    const term = search?.trim();
    if (!term) return {};
    if (/^\d+$/.test(term)) {
      const n = Number(term);
      return {
        OR: [{ codigo: n }, { ordemProducaoCodigo: n }, { codFornecedor: n }, { pedidoFornecedor: n }],
      };
    }
    return {
      OR: [
        { nomeFornecedor: { contains: term, mode: 'insensitive' } },
        { localEntrega: { contains: term, mode: 'insensitive' } },
      ],
    };
  }

  // ---------------------------------------------------------------- fornecedores

  async listarFornecedores(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const term = query.search?.trim();
    const where: Prisma.FornecedorWhereInput = term
      ? {
          OR: [
            ...(/^\d+$/.test(term) ? [{ codigo: Number(term) }] : []),
            { empresa: { contains: term, mode: 'insensitive' } },
            { sufixo: { contains: term, mode: 'insensitive' } },
            { cgc: { contains: term, mode: 'insensitive' } },
            { cidade: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.prisma.fornecedor.findMany({ where, skip, take, orderBy: { codigo: 'asc' } }),
      this.prisma.fornecedor.count({ where }),
    ]);
    return paginated(rows, total, page, limit);
  }

  async obterFornecedor(id: number) {
    const fornecedor = await this.prisma.fornecedor.findUnique({ where: { id } });
    if (!fornecedor) throw new NotFoundException(`Fornecedor ${id} não encontrado`);
    // Obs.: o PCP antigo não gravava o fornecedor no pedido de compra (PD-COD-FOR vazio em 100%)
    return fornecedor;
  }

  // ---------------------------------------------------------------- transportadoras

  async listarTransportadoras(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const term = query.search?.trim();
    const where: Prisma.TransportadoraWhereInput = term
      ? {
          OR: [
            ...(/^\d+$/.test(term) ? [{ codigo: Number(term) }] : []),
            { empresa: { contains: term, mode: 'insensitive' } },
            { cidade: { contains: term, mode: 'insensitive' } },
            { cgc: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.prisma.transportadora.findMany({ where, skip, take, orderBy: { codigo: 'asc' } }),
      this.prisma.transportadora.count({ where }),
    ]);
    return paginated(rows, total, page, limit);
  }
}

/** Resumo de uma versão sobrescrita do pedido (JSON decodificado pelo FD PC1041). */
function resumoPedidoLegado(id: number, dados: Prisma.JsonValue) {
  const d = (dados ?? {}) as Record<string, unknown>;
  const data =
    d.anoPedido && d.mesPedido && d.diaPedido
      ? `${d.anoPedido}-${String(d.mesPedido).padStart(2, '0')}-${String(d.diaPedido).padStart(2, '0')}`
      : null;
  const itens = Array.isArray(d.pdTabComplemetar)
    ? (d.pdTabComplemetar as (Record<string, unknown> | null)[])
        .filter((i): i is Record<string, unknown> => !!i && !!(i.pdGrupoL || i.pdItem))
        .map((i) => ({
          materiaPrima: `${i.pdGrupoL ?? ''}${String(i.pdGrupoN ?? '').padStart(2, '0')}${String(i.pdItem ?? '').padStart(5, '0')}`,
          descricao: (i.pdDescricaoOp as string) ?? null,
          quantidade: (i.pdQuantid as string) ?? null,
          preco: (i.pdPreco as string) ?? null,
        }))
    : [];
  return {
    id,
    dataPedido: data,
    codFornecedor: d.pdCodFor ? Number(d.pdCodFor) : null,
    nomeFornecedor: (d.pdNome as string) ?? null,
    ordemProducaoCodigo: d.pdOp ? Number(d.pdOp) : null,
    itens,
  };
}
