import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Ferramenta, Prisma, StatusFerramenta } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RelatorioStatusQueryDto, SalvarStatusFerramentaDto, STATUS_FERRAMENTA } from './dto/status-ferramenta.dto';

const pad = (n: number | null | undefined, w = 2) => String(n ?? 0).padStart(w, '0');
const limpo = (v: string | null | undefined) => v?.trim() ?? '';

/**
 * Status de ferramentas — STATUS.DAT (PC1131).
 * Layout migrado: um registro de controle (chave em branco, SF-NUM2 = último nº de ordem, em `pecas`),
 * os lançamentos (SF-SEQ > 0, nº de ordem global) e, por ferramenta, o registro SF-SEQ = 0 com o status
 * atual (ATUALIZA-STATUS grava ali o status do último lançamento salvo). Zeros migraram como null.
 */
@Injectable()
export class StatusFerramentaService {
  constructor(private readonly prisma: PrismaService) {}

  private chave(f: Ferramenta) {
    return { fabr: f.fabrica.trim(), num: f.numero.trim(), matr: f.matricula };
  }

  /** Registros da ferramenta (fabr/num com espaços do COBOL; matrícula 0 migrou como null). */
  private async registros(f: Ferramenta, db: Prisma.TransactionClient = this.prisma) {
    const k = this.chave(f);
    const rows = await db.statusFerramenta.findMany({
      where: { fabr: { startsWith: k.fabr }, num: { startsWith: k.num } },
      orderBy: [{ seq: 'asc' }, { id: 'asc' }],
    });
    return rows.filter((r) => limpo(r.fabr) === k.fabr && limpo(r.num) === k.num && (r.matr ?? 0) === k.matr);
  }

  private async carregarFerramenta(id: number) {
    const f = await this.prisma.ferramenta.findUnique({ where: { id } });
    if (!f) throw new NotFoundException(`Ferramenta ${id} não encontrada`);
    return f;
  }

  private async serializar(rows: StatusFerramenta[]) {
    const ops = [...new Set(rows.map((r) => r.op).filter((o): o is number => !!o))];
    const opsDb = ops.length
      ? await this.prisma.ordemProducao.findMany({ where: { codigo: { in: ops } }, select: { id: true, codigo: true, produtoCodigo: true } })
      : [];
    const porOp = new Map(opsDb.map((o) => [o.codigo, o]));
    return rows.map((r) => {
      const status = limpo(r.status);
      const op = r.op ? porOp.get(r.op) : undefined;
      return {
        id: r.id,
        ordem: r.seq ?? 0,
        status,
        statusRotulo: STATUS_FERRAMENTA[status as keyof typeof STATUS_FERRAMENTA] ?? null,
        data: r.ano ? `${pad(r.ano, 4)}-${pad(r.mes)}-${pad(r.dia)}` : null,
        hora: r.ano || r.hr || r.mn || r.sg ? `${pad(r.hr)}:${pad(r.mn)}:${pad(r.sg)}` : null,
        observacao: limpo(r.obs) || null,
        op: r.op || null,
        opId: op?.id ?? null,
        desenho: op?.produtoCodigo.trim() ?? null,
        pecas: r.op ? (r.pecas ?? 0) : null,
      };
    });
  }

  /** Consulta (PC1131 CONSULTA): status atual e lançamentos, opcionalmente num período. */
  async listar(id: number, inicio?: string, fim?: string) {
    const f = await this.carregarFerramenta(id);
    const rows = await this.registros(f);
    const atual = rows.find((r) => !r.seq);
    const lanc = rows.filter((r) => r.seq && this.noPeriodo(r, inicio, fim));
    const status = limpo(atual?.status);
    return {
      atual: atual ? { status, statusRotulo: STATUS_FERRAMENTA[status as keyof typeof STATUS_FERRAMENTA] ?? null } : null,
      lancamentos: (await this.serializar(lanc)).reverse(),
    };
  }

  private noPeriodo(r: StatusFerramenta, inicio?: string, fim?: string) {
    if (!inicio && !fim) return true;
    if (!r.ano) return false;
    const d = `${pad(r.ano, 4)}-${pad(r.mes)}-${pad(r.dia)}`;
    return (!inicio || d >= inicio.slice(0, 10)) && (!fim || d <= fim.slice(0, 10));
  }

  private async validar(dto: SalvarStatusFerramentaDto) {
    const [a, m, d] = dto.data.slice(0, 10).split('-').map(Number);
    const dt = new Date(Date.UTC(a, m - 1, d));
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) throw new BadRequestException('Data inválida');
    const [hr, mn, sg = 0] = dto.hora.split(':').map(Number);
    if (dto.pecas && !dto.op) {
      // INCLUSAO20: peças sem OP volta para pedir a OP
      throw new BadRequestException('Informe a OP para lançar peças');
    }
    if (dto.op) {
      const op = await this.prisma.ordemProducao.findUnique({ where: { codigo: dto.op }, select: { id: true } });
      if (!op) throw new BadRequestException(`OP ${dto.op} não encontrada`);
    }
    return {
      status: dto.status,
      ano: a,
      mes: m,
      dia: d,
      hr,
      mn,
      sg,
      obs: dto.observacao?.trim() || null,
      op: dto.op || null,
      pecas: dto.op ? (dto.pecas ?? 0) : null,
    };
  }

  /** ATUALIZA-STATUS: o registro SF-SEQ = 0 da ferramenta recebe o status do lançamento salvo. */
  private async atualizarStatusAtual(tx: Prisma.TransactionClient, f: Ferramenta, status: string) {
    const k = this.chave(f);
    const atual = (await this.registros(f, tx)).find((r) => !r.seq);
    if (atual) await tx.statusFerramenta.update({ where: { id: atual.id }, data: { status } });
    else await tx.statusFerramenta.create({ data: { ...k, seq: 0, status } });
  }

  /** Inclusão (PC1131 INCLUSAO): nº de ordem = contador geral + 1. */
  async incluir(id: number, dto: SalvarStatusFerramentaDto) {
    const f = await this.carregarFerramenta(id);
    const campos = await this.validar(dto);
    await this.prisma.$transaction(async (tx) => {
      const controle = await tx.statusFerramenta.findFirst({
        where: { OR: [{ fabr: null }, { fabr: '' }, { fabr: ' ' }], num: null },
        orderBy: { id: 'asc' },
      });
      const maior = await tx.statusFerramenta.aggregate({ _max: { seq: true } });
      const seq = Math.max(controle?.pecas ?? 0, maior._max.seq ?? 0) + 1;
      if (controle) await tx.statusFerramenta.update({ where: { id: controle.id }, data: { pecas: seq } });
      else await tx.statusFerramenta.create({ data: { pecas: seq } });
      await tx.statusFerramenta.create({ data: { ...this.chave(f), seq, ...campos } });
      await this.atualizarStatusAtual(tx, f, campos.status);
    });
    return this.listar(id);
  }

  /** Alteração (PC1131 ALTERACAO) de um lançamento da ferramenta. */
  async alterar(id: number, statusId: number, dto: SalvarStatusFerramentaDto) {
    const f = await this.carregarFerramenta(id);
    const alvo = (await this.registros(f)).find((r) => r.id === statusId && r.seq);
    if (!alvo) throw new NotFoundException(`Lançamento ${statusId} não é desta ferramenta`);
    const campos = await this.validar(dto);
    await this.prisma.$transaction(async (tx) => {
      await tx.statusFerramenta.update({ where: { id: statusId }, data: campos });
      await this.atualizarStatusAtual(tx, f, campos.status);
    });
    return this.listar(id);
  }

  /** Relatório (PC1131 RELATORIO): lançamentos do período, por ferramenta, opcionalmente de uma fábrica. */
  async relatorio(q: RelatorioStatusQueryDto) {
    const fab = q.fabrica?.trim().toUpperCase();
    const rows = await this.prisma.statusFerramenta.findMany({
      where: { seq: { gt: 0 }, ...(fab ? { fabr: { startsWith: fab } } : {}) },
      orderBy: [{ fabr: 'asc' }, { num: 'asc' }, { matr: 'asc' }, { seq: 'asc' }],
    });
    const noPeriodo = rows.filter((r) => this.noPeriodo(r, q.inicio, q.fim));
    const ferramentas = await this.prisma.ferramenta.findMany({
      where: { OR: [...new Set(noPeriodo.map((r) => `${limpo(r.fabr)}|${limpo(r.num)}`))].map((s) => {
        const [fabrica, numero] = s.split('|');
        return { fabrica, numero };
      }) },
      select: { id: true, fabrica: true, numero: true, matricula: true, descricao: true },
    });
    const achar = (r: StatusFerramenta) =>
      ferramentas.find((x) => x.fabrica.trim() === limpo(r.fabr) && x.numero.trim() === limpo(r.num) && x.matricula === (r.matr ?? 0));
    const linhas = await this.serializar(noPeriodo);
    return linhas.map((l, i) => {
      const r = noPeriodo[i];
      const fer = achar(r);
      return {
        ...l,
        ferramenta: { fabrica: limpo(r.fabr), numero: limpo(r.num), matricula: r.matr ?? 0, id: fer?.id ?? null, descricao: fer?.descricao ?? null },
      };
    });
  }
}
