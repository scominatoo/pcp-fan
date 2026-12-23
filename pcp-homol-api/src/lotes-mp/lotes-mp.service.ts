import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Nrmp, Prisma } from '@prisma/client';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import {
  AtualizarLoteMpDto,
  CriarLoteMpDto,
  EmissaoLotesQueryDto,
  ListarLotesQueryDto,
  MovimentoLoteDto,
  RelatorioMovimentosQueryDto,
} from './dto/lote-mp.dto';

const codigoMp = (l?: string | null, n?: number | null, i?: number | null) =>
  l ? `${l}${String(n ?? 0).padStart(2, '0')}${String(i ?? 0).padStart(5, '0')}` : null;
const norm = (v: string | null | undefined) => (v ?? '').trim().toUpperCase();
/** No PCPA73I migrado a letra tem 2 posições ("S "); no PCPA76I vem sem o espaço ("S"). */
const letraLote = (v: string | null | undefined) => norm(v).padEnd(2, ' ');
const numero = (v: Prisma.Decimal | null | undefined) => (v == null ? null : Number(v));

/** Código do lote como o legado mostra: "S-000123-AB". */
export const codigoLote = (l: { letra: string; numero: number; letra2: string }) =>
  `${l.letra.trim()}-${String(l.numero).padStart(6, '0')}${l.letra2.trim() ? `-${l.letra2.trim()}` : ''}`;

/**
 * Lotes de MP/componente — NRMP.
 * PC1073: cadastro do lote (entrada com fornecedor, nota, corrida). Não mexe no estoque da MP
 * (o REWRITE da MP está comentado no fonte).
 * PC1076: baixa (B) e retorno (R) por lote em PCPA76I; esses sim mexem no estoque da MP e nas
 * datas de última saída/entrada. O estoque pode ficar negativo, como no legado (MP-QUANTIDADE é S9).
 */
@Injectable()
export class LotesMpService {
  constructor(private readonly prisma: PrismaService) {}

  private chaveMov(l: Pick<Nrmp, 'letra' | 'numero' | 'letra2'>) {
    return { loteLetra: norm(l.letra), loteNumero: l.numero, loteLetra2: norm(l.letra2) };
  }

  /**
   * Movimentos que são deste lote: mesma chave E mesma MP. Códigos de lote foram reaproveitados no
   * legado (ex.: C-000016 de 2016 tem baixas de 1999 de outra MP, de um C-000016 antigo já excluído).
   */
  private movsDoLote(l: Pick<Nrmp, 'letra' | 'numero' | 'letra2' | 'classeLetra' | 'classeNumero' | 'itemCodigo'>) {
    return { ...this.chaveMov(l), classeLetra: l.classeLetra ?? '', classeNumero: l.classeNumero ?? 0, itemCodigo: l.itemCodigo ?? 0 };
  }

  async findAll(q: ListarLotesQueryDto) {
    if (q.mp) return this.lotesDaMp(q);
    const { page, limit, skip, take } = paginateParams(q);
    const s = q.search?.trim();
    let where: Prisma.NrmpWhereInput = {};
    if (s) {
      const m = /^([A-Za-z0-9]{1,2})[-\s]?0*(\d{1,6})(?:[-\s]?([A-Za-z0-9]{1,2}))?$/.exec(s);
      const mp = /^([A-Za-z])(\d{2})(\d{5})$/.exec(s);
      const or: Prisma.NrmpWhereInput[] = [
        { corrida: { contains: s, mode: 'insensitive' } },
        { ofCodigo: { contains: s, mode: 'insensitive' } },
      ];
      if (m) or.push({ letra: letraLote(m[1]), numero: Number(m[2]) });
      if (mp) or.push({ classeLetra: mp[1].toUpperCase(), classeNumero: Number(mp[2]), itemCodigo: Number(mp[3]) });
      if (/^\d+$/.test(s)) or.push({ nota: Number(s) }, { numero: Number(s) });
      where = { OR: or };
    }
    const [rows, total] = await Promise.all([
      this.prisma.nrmp.findMany({ where, skip, take, orderBy: [{ dataEntrada: { sort: 'desc', nulls: 'last' } }, { id: 'desc' }] }),
      this.prisma.nrmp.count({ where }),
    ]);
    return paginated(await this.resumir(rows), total, page, limit);
  }

  /**
   * PC1085 — consulta de MP por lote: todos os lotes da MP (mais recentes primeiro); com `comSaldo`,
   * só os que ainda têm saldo (opção 1 "em aberto"). O saldo é o mesmo da ficha do lote.
   */
  private async lotesDaMp(q: ListarLotesQueryDto) {
    const { page, limit, skip, take } = paginateParams(q);
    const [, l, n, i] = /^([A-Za-z])(\d{2})(\d{5})$/.exec(q.mp!)!;
    const rows = await this.prisma.nrmp.findMany({
      where: { classeLetra: l.toUpperCase(), classeNumero: Number(n), itemCodigo: Number(i) },
      orderBy: [{ dataEntrada: { sort: 'desc', nulls: 'last' } }, { id: 'desc' }],
    });
    let itens = await this.resumir(rows);
    if (q.comSaldo) itens = itens.filter((x) => (x.saldo ?? 0) > 0);
    return {
      ...paginated(itens.slice(skip, skip + take), itens.length, page, limit),
      saldoTotal: Math.round(itens.reduce((t, x) => t + (x.saldo ?? 0), 0) * 1000) / 1000,
    };
  }

  /** PC1077 — fichas NRMP (nota de recebimento) de uma faixa de lotes da mesma letra. */
  async emissao(q: EmissaoLotesQueryDto) {
    const ler = (v: string) => {
      const [, letra, num] = /^([A-Za-z0-9]{1,2}?)-?(\d{1,6})$/.exec(v.trim())!;
      return { letra: letraLote(letra), numero: Number(num) };
    };
    const de = ler(q.de);
    const ate = ler(q.ate);
    if (de.letra !== ate.letra) throw new BadRequestException('Os dois lotes têm de ser da mesma letra');
    if (ate.numero < de.numero) throw new BadRequestException('O lote final é menor que o inicial');
    if (ate.numero - de.numero > 200) throw new BadRequestException('No máximo 200 lotes por emissão');
    const rows = await this.prisma.nrmp.findMany({
      where: { letra: de.letra, numero: { gte: de.numero, lte: ate.numero } },
      orderBy: [{ numero: 'asc' }, { letra2: 'asc' }],
    });
    return this.resumir(rows);
  }

  /** Dados de exibição: MP, fornecedor e saldo do lote (qtde − baixas + retornos). */
  private async resumir(rows: Nrmp[]) {
    if (!rows.length) return [];
    const [mps, fornecedores, movs] = await Promise.all([
      this.prisma.materiaPrima.findMany({
        where: { OR: rows.filter((r) => r.classeLetra).map((r) => ({ classeLetra: r.classeLetra!, classeNumero: r.classeNumero ?? 0, itemCodigo: r.itemCodigo ?? 0 })) },
        select: { id: true, classeLetra: true, classeNumero: true, itemCodigo: true, descricao: true, unidade: true },
      }),
      this.prisma.fornecedor.findMany({
        where: { codigo: { in: [...new Set(rows.map((r) => r.fornecedorCodigo).filter((c): c is number => !!c))] } },
        select: { id: true, codigo: true, empresa: true },
      }),
      this.prisma.movimentoMateriaPrima.groupBy({
        by: ['loteLetra', 'loteNumero', 'loteLetra2', 'tipo'],
        where: { OR: rows.map((r) => this.movsDoLote(r)) },
        _sum: { quantidade: true },
      }),
    ]);
    return rows.map((r) => {
      const mp = mps.find((m) => m.classeLetra === r.classeLetra && m.classeNumero === (r.classeNumero ?? 0) && m.itemCodigo === (r.itemCodigo ?? 0));
      const forn = fornecedores.find((f) => f.codigo === r.fornecedorCodigo);
      const soma = (tipo: string) =>
        Number(
          movs.find((x) => norm(x.loteLetra) === norm(r.letra) && x.loteNumero === r.numero && norm(x.loteLetra2) === norm(r.letra2) && x.tipo === tipo)
            ?._sum.quantidade ?? 0,
        );
      const baixado = soma('B');
      const retornado = soma('R');
      const qtde = numero(r.quantidade);
      return {
        id: r.id,
        codigo: codigoLote(r),
        letra: r.letra.trim(),
        numero: r.numero,
        letra2: r.letra2.trim(),
        dataEntrada: r.dataEntrada,
        fornecedorCodigo: r.fornecedorCodigo,
        fornecedorId: forn?.id ?? null,
        fornecedorNome: forn?.empresa?.trim() ?? null,
        nota: r.nota,
        serie: r.serie?.trim() || null,
        corrida: r.corrida?.trim() || null,
        materiaPrimaCodigo: codigoMp(r.classeLetra, r.classeNumero, r.itemCodigo),
        materiaPrimaId: mp?.id ?? null,
        materiaPrimaDescricao: mp?.descricao ?? null,
        unidade: mp?.unidade ?? null,
        quantidade: qtde,
        ofCodigo: r.ofCodigo?.trim() || null,
        baixado,
        retornado,
        saldo: qtde == null ? null : Math.round((qtde - baixado + retornado) * 1000) / 1000,
      };
    });
  }

  private async carregar(id: number) {
    const l = await this.prisma.nrmp.findUnique({ where: { id } });
    if (!l) throw new NotFoundException(`Lote ${id} não encontrado`);
    return l;
  }

  async findOne(id: number) {
    const l = await this.carregar(id);
    const [resumo] = await this.resumir([l]);
    const [movs, deOutroLote] = await Promise.all([
      this.prisma.movimentoMateriaPrima.findMany({
        where: this.movsDoLote(l),
        orderBy: [{ indice: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.movimentoMateriaPrima.count({ where: { ...this.chaveMov(l), NOT: this.movsDoLote(l) } }),
    ]);
    return {
      ...resumo,
      /** Movimentos antigos com o mesmo código de lote, mas de outra MP (código reaproveitado). */
      movimentosDeOutroLote: deOutroLote,
      movimentos: movs.map((m) => ({
        id: m.id,
        indice: m.indice,
        tipo: m.tipo,
        data: m.dataMovimento,
        quantidade: Number(m.quantidade),
        documento: m.nota || null,
        origem: m.origem,
      })),
    };
  }

  /** BUSCA-NUMERO-NRMP: último número da letra + 1. */
  async proximoNumero(letra: string) {
    const l = norm(letra);
    const ultimo = await this.prisma.nrmp.aggregate({ where: { letra: letraLote(l) }, _max: { numero: true } });
    return { letra: l, numero: (ultimo._max.numero ?? 0) + 1 };
  }

  private async validar(dto: AtualizarLoteMpDto) {
    const data: Prisma.NrmpUncheckedUpdateInput = {};
    if (dto.fornecedorCodigo !== undefined) {
      const f = await this.prisma.fornecedor.findFirst({ where: { codigo: dto.fornecedorCodigo } });
      if (!f) throw new BadRequestException(`Fornecedor ${dto.fornecedorCodigo} não cadastrado`);
      data.fornecedorCodigo = dto.fornecedorCodigo;
    }
    if (dto.classeLetra !== undefined || dto.classeNumero !== undefined || dto.itemCodigo !== undefined) {
      if (dto.classeLetra === undefined || dto.classeNumero === undefined || dto.itemCodigo === undefined) {
        throw new BadRequestException('Informe a MP completa (classe letra, classe número e item)');
      }
      const mp = await this.prisma.materiaPrima.findFirst({
        where: { classeLetra: dto.classeLetra.toUpperCase(), classeNumero: dto.classeNumero, itemCodigo: dto.itemCodigo },
      });
      if (!mp) throw new BadRequestException(`MP ${codigoMp(dto.classeLetra.toUpperCase(), dto.classeNumero, dto.itemCodigo)} não cadastrada`);
      Object.assign(data, { classeLetra: mp.classeLetra, classeNumero: mp.classeNumero, itemCodigo: mp.itemCodigo, materiaPrimaId: mp.id });
    }
    if (dto.nota !== undefined) data.nota = dto.nota;
    if (dto.serie !== undefined) data.serie = dto.serie?.trim() || null;
    if (dto.dataEntrada !== undefined) data.dataEntrada = new Date(dto.dataEntrada.slice(0, 10));
    if (dto.corrida !== undefined) data.corrida = dto.corrida?.trim() || null;
    if (dto.quantidade !== undefined) data.quantidade = dto.quantidade;
    if (dto.ofCodigo !== undefined) data.ofCodigo = dto.ofCodigo?.trim() || null;
    return data;
  }

  async create(dto: CriarLoteMpDto) {
    const letra = letraLote(dto.letra);
    const letra2 = norm(dto.letra2);
    const num = dto.numero ?? (await this.proximoNumero(letra)).numero;
    const existe = await this.prisma.nrmp.findUnique({ where: { letra_numero_letra2: { letra, numero: num, letra2 } } });
    if (existe) throw new ConflictException(`Lote ${codigoLote({ letra, numero: num, letra2 })} já cadastrado`);
    const campos = await this.validar(dto);
    const criado = await this.prisma.nrmp.create({
      data: { ...(campos as Prisma.NrmpUncheckedCreateInput), letra, numero: num, letra2 },
    });
    return this.findOne(criado.id);
  }

  async update(id: number, dto: AtualizarLoteMpDto) {
    await this.carregar(id);
    await this.prisma.nrmp.update({ where: { id }, data: await this.validar(dto) });
    return this.findOne(id);
  }

  /** O PC1073 excluía sem conferir; aqui recusa lote com baixa/retorno (o histórico ficaria sem lote). */
  async remove(id: number) {
    const l = await this.carregar(id);
    const movs = await this.prisma.movimentoMateriaPrima.count({ where: this.movsDoLote(l) });
    if (movs) {
      throw new BadRequestException(`Lote ${codigoLote(l)} tem ${movs} movimento(s) de baixa/retorno; não pode ser excluído`);
    }
    await this.prisma.nrmp.delete({ where: { id } });
    return { ok: true };
  }

  /**
   * PC1076 BAIXA: índice = último do lote + 1; MP é a do lote; B tira do estoque da MP e grava a
   * data de última saída, R devolve e grava a data de última entrada.
   */
  async movimentar(id: number, dto: MovimentoLoteDto) {
    const l = await this.carregar(id);
    if (!l.classeLetra) throw new BadRequestException(`Lote ${codigoLote(l)} sem MP cadastrada`);
    const mp = await this.prisma.materiaPrima.findFirst({
      where: { classeLetra: l.classeLetra, classeNumero: l.classeNumero ?? 0, itemCodigo: l.itemCodigo ?? 0 },
    });
    const dataMov = new Date(dto.data.slice(0, 10));
    try {
      await this.prisma.$transaction(async (tx) => {
        const ultimo = await tx.movimentoMateriaPrima.aggregate({ where: this.chaveMov(l), _max: { indice: true } });
        await tx.movimentoMateriaPrima.create({
          data: {
            ...this.chaveMov(l),
            indice: (ultimo._max.indice ?? 0) + 1,
            tipo: dto.tipo,
            dataMovimento: dataMov,
            nota: dto.documento ?? 0,
            materiaPrimaId: mp?.id ?? null,
            classeLetra: l.classeLetra!,
            classeNumero: l.classeNumero ?? 0,
            itemCodigo: l.itemCodigo ?? 0,
            quantidade: dto.quantidade,
            origem: 'PC1076',
          },
        });
        if (mp) {
          await tx.materiaPrima.update({
            where: { id: mp.id },
            data:
              dto.tipo === 'B'
                ? { quantidade: { decrement: dto.quantidade }, dataUltimaSaida: dataMov }
                : { quantidade: { increment: dto.quantidade }, dataUltimaEntrada: dataMov },
          });
        }
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Movimento repetido no mesmo instante; confira e tente de novo');
      }
      throw e;
    }
    return this.findOne(id);
  }

  /** PC1076 RELATORIO: saídas ou retornos por período. */
  async relatorioMovimentos(q: RelatorioMovimentosQueryDto) {
    const mp = q.mp ? /^([A-Za-z])(\d{2})(\d{5})$/.exec(q.mp) : null;
    const where: Prisma.MovimentoMateriaPrimaWhereInput = {
      loteNumero: { gt: 0 },
      ...(mp ? { classeLetra: mp[1].toUpperCase(), classeNumero: Number(mp[2]), itemCodigo: Number(mp[3]) } : {}),
      ...(q.tipo ? { tipo: q.tipo } : {}),
      ...(q.inicio || q.fim
        ? { dataMovimento: { ...(q.inicio ? { gte: new Date(q.inicio.slice(0, 10)) } : {}), ...(q.fim ? { lte: new Date(q.fim.slice(0, 10)) } : {}) } }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.movimentoMateriaPrima.findMany({
        where,
        orderBy: [{ dataMovimento: 'desc' }, { id: 'desc' }],
        take: q.limit ?? 500,
        include: { materiaPrima: { select: { id: true, descricao: true, unidade: true } } },
      }),
      this.prisma.movimentoMateriaPrima.aggregate({ where, _count: true, _sum: { quantidade: true } }),
    ]);
    const lotes = await this.prisma.nrmp.findMany({
      where: { OR: [...new Map(rows.map((r) => [`${r.loteLetra}|${r.loteNumero}|${r.loteLetra2}`, { letra: letraLote(r.loteLetra), numero: r.loteNumero, letra2: norm(r.loteLetra2) }])).values()] },
      select: { id: true, letra: true, numero: true, letra2: true, corrida: true, classeLetra: true, classeNumero: true, itemCodigo: true },
    });
    return {
      total: total._count,
      quantidadeTotal: Number(total._sum.quantidade ?? 0),
      itens: rows.map((r) => {
        const lote = lotes.find((x) => norm(x.letra) === norm(r.loteLetra) && x.numero === r.loteNumero && norm(x.letra2) === norm(r.loteLetra2));
        // Código reaproveitado (lote de outra MP): não liga o movimento ao lote atual
        const mesmoLote = lote && lote.classeLetra === r.classeLetra && lote.classeNumero === r.classeNumero && lote.itemCodigo === r.itemCodigo;
        return {
          id: r.id,
          lote: codigoLote({ letra: r.loteLetra, numero: r.loteNumero, letra2: r.loteLetra2 }),
          loteId: mesmoLote ? lote.id : null,
          corrida: mesmoLote ? lote.corrida?.trim() || null : null,
          indice: r.indice,
          tipo: r.tipo,
          data: r.dataMovimento,
          documento: r.nota || null,
          materiaPrimaCodigo: codigoMp(r.classeLetra, r.classeNumero, r.itemCodigo),
          materiaPrimaId: r.materiaPrima?.id ?? null,
          materiaPrimaDescricao: r.materiaPrima?.descricao ?? null,
          unidade: r.materiaPrima?.unidade ?? null,
          quantidade: Number(r.quantidade),
        };
      }),
    };
  }
}
