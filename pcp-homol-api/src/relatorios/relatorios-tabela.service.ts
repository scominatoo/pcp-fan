import { BadRequestException, Injectable } from '@nestjs/common';
import { MateriaPrima, Prisma } from '@prisma/client';
import { pesoMpPorPeca } from '../ordens-producao/ordens-producao.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  RelatorioComprasHistoricoQueryDto,
  RelatorioComprasProgramacaoQueryDto,
  RelatorioCotacaoQueryDto,
  RelatorioEstoqueHistoricoQueryDto,
  RelatorioUltimaCompraQueryDto,
  RelatorioDesenhosEstoqueQueryDto,
  RelatorioDesenhosMinMaxQueryDto,
  RelatorioMpComprasQueryDto,
  RelatorioOpNecessidadeMpQueryDto,
  RelatorioOpPorDesenhoQueryDto,
} from './dto/relatorio-tabela.dto';

/** Coluna de um relatório em tabela — a tela monta a tabela a partir disto. */
export type Coluna = {
  campo: string;
  rotulo: string;
  tipo?: 'texto' | 'mono' | 'numero' | 'data';
  casas?: number;
  /** Link da célula: `${prefixo}${linha[campoId]}` quando linha[campoId] existe. */
  link?: { prefixo: string; campoId: string };
};

export type RelatorioTabela = {
  titulo: string;
  referencia: string;
  colunas: Coluna[];
  itens: Array<Record<string, unknown>>;
  totais?: Record<string, number>;
  aviso?: string;
};

const num = (v: Prisma.Decimal | number | null | undefined) => (v == null ? 0 : Number(v));
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const codigoMp = (l: string, n: number, i: number) => `${l}${String(n).padStart(2, '0')}${String(i).padStart(5, '0')}`;
const dia = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00.000Z`);
/** Fim do período: o dia inteiro conta (OP nova grava a abertura com hora). */
const diaSeguinte = (iso: string) => new Date(dia(iso).getTime() + 86_400_000);

type MpProcesso = { classeLetra: string; classeNumero: number; itemCodigo: number; peso: number | null };

/** As até 5 MPs do processo (PROCESSO-PRIMA 1–5), como o PC1105 e o PC1171 leem. */
function mpsDoProcesso(json: unknown): MpProcesso[] {
  if (!Array.isArray(json)) return [];
  return json
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({
      classeLetra: String(x.classeLetra ?? '').trim().toUpperCase(),
      classeNumero: Number(x.classeNumero ?? 0),
      itemCodigo: Number(x.itemCodigo ?? 0),
      peso: pesoMpPorPeca(x.peso),
    }))
    .filter((m) => /^[A-Z]$/.test(m.classeLetra) && m.itemCodigo > 0)
    .slice(0, 5);
}

/** Item da tabela PD-TAB-COMPLEMETAR (PCPA34I / PCPA53I / PCPA86I), já sem o marcador de fim "9 99 99999". */
type ItemCompra = { codigo: string; letra: string; numero: number; item: number; quantidade: number; preco: number | null; status: string | null };
function itensCompra(tab: unknown): ItemCompra[] {
  if (!Array.isArray(tab)) return [];
  return (tab as Array<Record<string, unknown> | null>)
    .filter((i): i is Record<string, unknown> => !!i && !!i.pdGrupoL && Number(i.pdItem ?? 0) > 0)
    .filter((i) => !(String(i.pdGrupoL) === '9' && Number(i.pdItem) === 99999))
    .map((i) => {
      const letra = String(i.pdGrupoL).trim().toUpperCase();
      const numero = Number(i.pdGrupoN ?? 0);
      const item = Number(i.pdItem ?? 0);
      return {
        codigo: codigoMp(letra, numero, item),
        letra,
        numero,
        item,
        quantidade: Number(i.pdQuantid ?? 0),
        preco: i.pdPreco != null ? Number(i.pdPreco) : null,
        status: (i.pdStatus as string | undefined)?.trim() || null,
      };
    });
}
const STATUS_ITEM: Record<string, string> = { A: 'Aberto', P: 'Parcial', B: 'Baixado', T: 'Baixado' };
const dataLegado = (a: number | null, m: number | null, d: number | null) =>
  a && m && d ? new Date(Date.UTC(a, m - 1, d)) : null;
const noPeriodo = (dt: Date | null, ini?: string, fim?: string) =>
  !!dt && (!ini || dt >= dia(ini)) && (!fim || dt < diaSeguinte(fim));
const avisoHistorico = (ultima: Date | null, arquivo: string) =>
  `Dados do sistema antigo (${arquivo}): ninguém grava mais este arquivo${ultima ? `; último registro em ${ultima.toISOString().slice(0, 10).split('-').reverse().join('/')}` : ''}.`;
const maxData = (ds: Array<Date | null>) => ds.reduce<Date | null>((m, d) => (d && (!m || d > m) ? d : m), null);

/**
 * Relatórios e consultas do legado aprovados na Etapa 0 (doc 24, item 3.1), no formato tabela.
 * As regras de cada um estão em docs/16 (engenharia reversa dos relatórios).
 */
@Injectable()
export class RelatoriosTabelaService {
  constructor(private readonly prisma: PrismaService) {}

  private async mapaMps() {
    const mps = await this.prisma.materiaPrima.findMany();
    return new Map(mps.map((m) => [codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo), m]));
  }

  private async descricoesDesenho(desenhos: string[]) {
    const rows = await this.prisma.desenhoCliente.findMany({
      where: { desenhoCliente: { in: [...new Set(desenhos.map((d) => d.trim()))] } },
      select: { desenhoCliente: true, descricao: true },
    });
    return new Map(rows.map((d) => [d.desenhoCliente.trim(), d.descricao?.trim() || null]));
  }

  /** PC1079 — MP para compras: estoque abaixo do máximo; comprar = máximo − estoque. */
  async mpCompras(q: RelatorioMpComprasQueryDto): Promise<RelatorioTabela> {
    const where: Prisma.MateriaPrimaWhereInput = {
      ...(q.classeLetra ? { classeLetra: q.classeLetra.toUpperCase() } : {}),
      ...(q.classeNumero != null ? { classeNumero: q.classeNumero } : {}),
    };
    const mps = await this.prisma.materiaPrima.findMany({
      where,
      orderBy: [{ classeLetra: 'asc' }, { classeNumero: 'asc' }, { itemCodigo: 'asc' }],
    });
    const itens = mps
      .filter((m) => num(m.quantidade) < num(m.estoqueMax))
      .map((m) => ({
        id: m.id,
        codigo: codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo),
        descricao: [m.descricao, m.descricaoCompl1, m.descricaoCompl2].map((d) => d?.trim()).filter(Boolean).join(' · '),
        unidade: m.unidade,
        estoque: num(m.quantidade),
        maximo: num(m.estoqueMax),
        comprar: r3(num(m.estoqueMax) - num(m.quantidade)),
      }));
    return {
      titulo: 'Relatório de MP para compras',
      referencia: 'PC1079',
      colunas: [
        { campo: 'codigo', rotulo: 'MP', tipo: 'mono', link: { prefixo: '/materia-prima/', campoId: 'id' } },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'estoque', rotulo: 'Estoque', tipo: 'numero', casas: 2 },
        { campo: 'maximo', rotulo: 'Estoque máx.', tipo: 'numero', casas: 2 },
        { campo: 'comprar', rotulo: 'Comprar', tipo: 'numero', casas: 2 },
      ],
      itens,
      totais: { comprar: r3(itens.reduce((t, i) => t + i.comprar, 0)) },
    };
  }

  /** PC1056 — posição do estoque mínimo/máximo dos desenhos (PCPA106I). */
  async desenhosMinMax(q: RelatorioDesenhosMinMaxQueryDto): Promise<RelatorioTabela> {
    const maximo = q.tipo === 'MX';
    const desenhos = await this.prisma.desenhoCliente.findMany({ orderBy: { desenhoCliente: 'asc' } });
    const itens = desenhos
      .filter((d) => num(d.qtdeEstoque) !== 0 || num(d.qtdeMinEstoque) !== 0 || num(d.qtdeMaxEstoque) !== 0)
      .map((d) => {
        const estoque = num(d.qtdeEstoque);
        const limite = num(maximo ? d.qtdeMaxEstoque : d.qtdeMinEstoque);
        return { id: d.id, desenho: d.desenhoCliente, descricao: d.descricao, estoque, limite, falta: r3(limite - estoque) };
      })
      // Legado: lista quando o estoque não passa do limite (IF estoque > limite pula)
      .filter((d) => d.estoque <= d.limite);
    return {
      titulo: `Posição do estoque ${maximo ? 'máximo' : 'mínimo'} dos desenhos`,
      referencia: 'PC1056',
      colunas: [
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono', link: { prefixo: '/desenhos-cliente/', campoId: 'id' } },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'estoque', rotulo: 'Estoque', tipo: 'numero', casas: 3 },
        { campo: 'limite', rotulo: maximo ? 'Estoque máx.' : 'Estoque mín.', tipo: 'numero', casas: 3 },
        { campo: 'falta', rotulo: 'Falta', tipo: 'numero', casas: 3 },
      ],
      itens,
      totais: {
        estoque: r3(itens.reduce((t, i) => t + i.estoque, 0)),
        falta: r3(itens.reduce((t, i) => t + i.falta, 0)),
      },
    };
  }

  /** PC1081 — relatório da posição do estoque dos desenhos (PCPA106I). */
  async desenhosEstoque(q: RelatorioDesenhosEstoqueQueryDto): Promise<RelatorioTabela> {
    const desenhos = await this.prisma.desenhoCliente.findMany({
      where: q.somenteComEstoque ? { qtdeEstoque: { not: 0 } } : {},
      orderBy: { desenhoCliente: 'asc' },
    });
    const itens = desenhos.map((d) => ({
      id: d.id,
      desenho: d.desenhoCliente,
      descricao: d.descricao,
      unidade: d.unidade,
      estoque: num(d.qtdeEstoque),
      ultimaEntrada: d.dataUltimaEntrada,
      ultimaSaida: d.dataUltimaSaida,
    }));
    return {
      titulo: 'Posição do estoque',
      referencia: 'PC1081',
      colunas: [
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono', link: { prefixo: '/desenhos-cliente/', campoId: 'id' } },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'estoque', rotulo: 'Estoque', tipo: 'numero', casas: 3 },
        { campo: 'ultimaEntrada', rotulo: 'Últ. entrada', tipo: 'data' },
        { campo: 'ultimaSaida', rotulo: 'Últ. saída', tipo: 'data' },
      ],
      itens,
      totais: { estoque: r3(itens.reduce((t, i) => t + i.estoque, 0)) },
    };
  }

  /** PC1146 — OPs abertas no período, por desenho do cliente (um desenho ou todos). */
  async opPorDesenho(q: RelatorioOpPorDesenhoQueryDto): Promise<RelatorioTabela> {
    if (q.dataFim < q.dataInicio) throw new BadRequestException('A data final é menor que a inicial');
    const desenho = q.desenho?.trim();
    const ops = await this.prisma.ordemProducao.findMany({
      where: {
        dataAbertura: { gte: dia(q.dataInicio), lt: diaSeguinte(q.dataFim) },
        ...(desenho ? { produtoCodigo: { equals: desenho, mode: 'insensitive' } } : {}),
      },
      orderBy: [{ produtoCodigo: 'asc' }, { codigo: 'asc' }],
      take: 5001,
      include: { baixaConsolidada: { select: { dataBaixa: true, pecasProduzidas: true } } },
    });
    const limitado = ops.length > 5000;
    const lista = ops.slice(0, 5000);
    const desc = await this.descricoesDesenho(lista.map((o) => o.produtoCodigo));
    const itens = lista.map((o) => ({
      id: o.id,
      desenho: o.produtoCodigo.trim(),
      descricao: desc.get(o.produtoCodigo.trim()) ?? null,
      op: o.codigo,
      data: o.dataAbertura,
      quantidade: o.quantidade,
      cliente: o.clienteNome?.trim() || null,
      situacao: o.baixada ? 'Encerrada' : o.baixadaProduto || o.baixadaMp ? 'Baixa parcial' : 'Aberta',
      dataBaixa: o.baixaConsolidada?.dataBaixa ?? null,
      produzidas: o.baixaConsolidada?.pecasProduzidas ?? null,
    }));
    return {
      titulo: 'Consulta da OP por desenho do cliente',
      referencia: 'PC1146',
      colunas: [
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono' },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'op', rotulo: 'OP', tipo: 'mono', link: { prefixo: '/ordens-producao/', campoId: 'id' } },
        { campo: 'data', rotulo: 'Abertura', tipo: 'data' },
        { campo: 'quantidade', rotulo: 'Qtde', tipo: 'numero' },
        { campo: 'cliente', rotulo: 'Cliente' },
        { campo: 'situacao', rotulo: 'Situação' },
        { campo: 'dataBaixa', rotulo: 'Baixa', tipo: 'data' },
        { campo: 'produzidas', rotulo: 'Produzidas', tipo: 'numero' },
      ],
      itens,
      totais: { quantidade: itens.reduce((t, i) => t + i.quantidade, 0) },
      aviso: limitado ? 'Mostrando as primeiras 5.000 OPs; reduza o período.' : undefined,
    };
  }

  /**
   * PC1171 — relatório da posição da OP: para cada OP da faixa, o desenho, a baixa e a MP
   * necessária (quantidade da OP × peso bruto de cada MP do processo).
   */
  async opNecessidadeMp(q: RelatorioOpNecessidadeMpQueryDto): Promise<RelatorioTabela> {
    if (q.opFim < q.opInicio) throw new BadRequestException('A OP final é menor que a inicial');
    if (q.opFim - q.opInicio > 2000) throw new BadRequestException('No máximo 2.000 OPs por relatório');
    const ops = await this.prisma.ordemProducao.findMany({
      where: { codigo: { gte: q.opInicio, lte: q.opFim } },
      orderBy: { codigo: 'asc' },
      include: { baixaConsolidada: { select: { dataBaixa: true } } },
    });
    const desenhos = [...new Set(ops.map((o) => o.produtoCodigo.trim()))];
    const [desc, processos, mps] = await Promise.all([
      this.descricoesDesenho(desenhos),
      this.prisma.processoProdutivo.findMany({
        where: { produtoCodigo: { in: desenhos } },
        select: { produtoCodigo: true, materiasPrimas: true },
      }),
      this.mapaMps(),
    ]);
    const procPorDesenho = new Map(processos.map((p) => [p.produtoCodigo.trim(), mpsDoProcesso(p.materiasPrimas)]));
    const itens: Array<Record<string, unknown>> = [];
    let totalPecas = 0;
    for (const o of ops) {
      totalPecas += o.quantidade;
      const base = {
        id: o.id,
        op: o.codigo,
        data: o.dataAbertura,
        cliente: o.clienteNome?.trim() || null,
        desenho: o.produtoCodigo.trim(),
        descricao: desc.get(o.produtoCodigo.trim()) ?? null,
        quantidade: o.quantidade,
        dataBaixa: o.baixaConsolidada?.dataBaixa ?? null,
      };
      const lista = procPorDesenho.get(base.desenho) ?? [];
      if (!lista.length) itens.push({ ...base, mp: null, mpDescricao: 'sem MP no processo', qtdeMp: null });
      lista.forEach((m, i) => {
        const cod = codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo);
        const mp: MateriaPrima | undefined = mps.get(cod);
        itens.push({
          ...(i === 0 ? base : { id: o.id, op: o.codigo }),
          mp: cod,
          mpDescricao: mp?.descricao ?? null,
          unidade: mp?.unidade ?? null,
          qtdeMp: m.peso == null ? null : r3(o.quantidade * m.peso),
        });
      });
    }
    return {
      titulo: 'Relatório da posição da OP',
      referencia: 'PC1171',
      colunas: [
        { campo: 'op', rotulo: 'OP', tipo: 'mono', link: { prefixo: '/ordens-producao/', campoId: 'id' } },
        { campo: 'data', rotulo: 'Abertura', tipo: 'data' },
        { campo: 'cliente', rotulo: 'Cliente' },
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono' },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'quantidade', rotulo: 'Qtde OP', tipo: 'numero' },
        { campo: 'dataBaixa', rotulo: 'Baixa', tipo: 'data' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono' },
        { campo: 'mpDescricao', rotulo: 'Descrição da MP' },
        { campo: 'qtdeMp', rotulo: 'Qtde MP', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
      ],
      itens,
      totais: { ops: ops.length, quantidade: totalPecas },
    };
  }

  /**
   * PC1105 — compras de MP pela programação: para cada produto com programação no período,
   * a produzir = programado − entregue; para cada MP do processo, necessidade = peso bruto ×
   * a produzir e comprar = necessidade − estoque da MP (zero se o estoque cobre). Como no legado,
   * cada linha compara com o estoque inteiro da MP (não desconta o que outra peça já usou).
   */
  async comprasMpProgramacao(q: RelatorioComprasProgramacaoQueryDto): Promise<RelatorioTabela> {
    if (q.dataFim < q.dataInicio) throw new BadRequestException('A data final é menor que a inicial');
    const fim = diaSeguinte(q.dataFim);
    const programacoes = await this.prisma.programacaoEntrega.findMany({
      where: {
        dataProgramacao: q.incluirAtrasos ? { lt: fim } : { gte: dia(q.dataInicio), lt: fim },
        ...(q.incluirAtrasos ? { OR: [{ dataProgramacao: { gte: dia(q.dataInicio) } }, { qtdeAProduzir: { gt: 0 } }] } : {}),
      },
      include: { produto: { include: { grupo: true } } },
    });
    const porProduto = new Map<string, { desenho: string; descricao: string | null; cliente: string | null; aProduzir: number }>();
    for (const p of programacoes) {
      const desenho = (p.produto?.desenhoCliente ?? p.desenhoCliente ?? '').trim();
      if (!desenho) continue;
      const atual = porProduto.get(desenho) ?? {
        desenho,
        descricao: p.produto?.descricao?.trim() ?? null,
        cliente: p.produto?.grupo?.descricao?.trim() ?? null,
        aProduzir: 0,
      };
      atual.aProduzir += Math.max(0, p.quantidade - p.qtdeEntregue);
      porProduto.set(desenho, atual);
    }
    const produtos = [...porProduto.values()].filter((p) => p.aProduzir > 0).sort((a, b) => a.desenho.localeCompare(b.desenho));
    const [processos, mps] = await Promise.all([
      this.prisma.processoProdutivo.findMany({
        where: { produtoCodigo: { in: produtos.map((p) => p.desenho) } },
        select: { produtoCodigo: true, materiasPrimas: true },
      }),
      this.mapaMps(),
    ]);
    const procPorDesenho = new Map(processos.map((p) => [p.produtoCodigo.trim(), mpsDoProcesso(p.materiasPrimas)]));
    const itens: Array<Record<string, unknown>> = [];
    let totalComprar = 0;
    for (const p of produtos) {
      const lista = procPorDesenho.get(p.desenho) ?? [];
      const base = { desenho: p.desenho, descricao: p.descricao, cliente: p.cliente, aProduzir: p.aProduzir };
      if (!lista.length) itens.push({ ...base, mpDescricao: 'sem processo / sem MP' });
      lista.forEach((m, i) => {
        const cod = codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo);
        const mp = mps.get(cod);
        const estoque = num(mp?.quantidade);
        const necessidade = m.peso == null ? null : r3(m.peso * p.aProduzir);
        const comprar = necessidade == null ? null : r3(Math.max(0, necessidade - estoque));
        totalComprar += comprar ?? 0;
        itens.push({
          ...(i === 0 ? base : { desenho: p.desenho }),
          mpId: mp?.id ?? null,
          mp: cod,
          mpDescricao: mp?.descricao ?? null,
          unidade: mp?.unidade ?? null,
          pesoBruto: m.peso,
          estoque,
          necessidade,
          comprar,
        });
      });
    }
    return {
      titulo: 'Compras de MP pela programação',
      referencia: 'PC1105',
      colunas: [
        { campo: 'cliente', rotulo: 'Cliente' },
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono' },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'aProduzir', rotulo: 'A produzir', tipo: 'numero' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono', link: { prefixo: '/materia-prima/', campoId: 'mpId' } },
        { campo: 'mpDescricao', rotulo: 'Descrição da MP' },
        { campo: 'pesoBruto', rotulo: 'Peso bruto', tipo: 'numero', casas: 6 },
        { campo: 'estoque', rotulo: 'Estoque MP', tipo: 'numero', casas: 2 },
        { campo: 'necessidade', rotulo: 'Necessidade', tipo: 'numero', casas: 3 },
        { campo: 'comprar', rotulo: 'Comprar', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
      ],
      itens,
      totais: { produtos: produtos.length, aProduzir: produtos.reduce((t, p) => t + p.aProduzir, 0), comprar: r3(totalComprar) },
    };
  }

  // ------------------------------------------------------------------ histórico (compras / estoque)

  private async fornecedoresPorCodigo(codigos: Array<number | null>) {
    const lista = [...new Set(codigos.filter((c): c is number => !!c))];
    const rows = lista.length
      ? await this.prisma.fornecedor.findMany({ where: { codigo: { in: lista } }, select: { codigo: true, empresa: true, sufixo: true } })
      : [];
    return new Map(rows.map((f) => [f.codigo, (f.sufixo?.trim() || f.empresa?.trim()) ?? null]));
  }

  /** Pedidos de entrada de MP (PCPA53I) com data, fornecedor e itens. */
  private async pedidosEntrada() {
    const rows = await this.prisma.entradaMpPedido.findMany({ where: { codPedido: { not: null } } });
    const forn = await this.fornecedoresPorCodigo(rows.map((r) => r.codFor));
    return rows.map((r) => ({
      r,
      data: dataLegado(r.anoPedido, r.mesPedido, r.diaPedido),
      fornecedor: r.codFor ? (forn.get(r.codFor) ?? String(r.codFor)) : null,
      itens: itensCompra(r.tabComplemetar),
    }));
  }

  /**
   * PC1039 — relatório de entradas de MP no período. O legado lia o movimento PCPA38I, que está vazio
   * desde 2009; aqui as entradas vêm dos pedidos de entrada de MP (PCPA53I), por data do pedido.
   */
  async entradasMp(q: RelatorioComprasHistoricoQueryDto): Promise<RelatorioTabela> {
    const [pedidos, mps] = await Promise.all([this.pedidosEntrada(), this.mapaMps()]);
    const itens = pedidos
      .filter((p) => noPeriodo(p.data, q.dataInicio, q.dataFim))
      .sort((a, b) => (a.data!.getTime() - b.data!.getTime()) || (a.r.codPedido! - b.r.codPedido!))
      .flatMap((p) =>
        p.itens
          .filter((i) => !q.mp || i.codigo === q.mp.toUpperCase())
          .map((i) => ({
            data: p.data,
            pedido: p.r.codPedido,
            fornecedor: p.fornecedor,
            mpId: mps.get(i.codigo)?.id ?? null,
            mp: i.codigo,
            mpDescricao: mps.get(i.codigo)?.descricao ?? null,
            unidade: mps.get(i.codigo)?.unidade ?? null,
            quantidade: i.quantidade,
            preco: i.preco,
            valor: i.preco == null ? null : Math.round(i.preco * i.quantidade * 100) / 100,
          })),
      );
    return {
      titulo: 'Relatório de entradas de MP',
      referencia: 'PC1039',
      colunas: [
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'pedido', rotulo: 'Pedido', tipo: 'mono' },
        { campo: 'fornecedor', rotulo: 'Fornecedor' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono', link: { prefixo: '/materia-prima/', campoId: 'mpId' } },
        { campo: 'mpDescricao', rotulo: 'Descrição' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'preco', rotulo: 'Preço unit.', tipo: 'numero', casas: 4 },
        { campo: 'valor', rotulo: 'Valor', tipo: 'numero', casas: 2 },
      ],
      itens,
      totais: { valor: Math.round(itens.reduce((t, i) => t + (i.valor ?? 0), 0) * 100) / 100 },
      aviso: avisoHistorico(maxData(pedidos.map((p) => p.data)), 'PCPA53I'),
    };
  }

  /** PC1121 — mapa de compras: itens dos pedidos de compra de MP (PCPA53I) no período, com a entrega. */
  async mapaCompras(q: RelatorioComprasHistoricoQueryDto): Promise<RelatorioTabela> {
    const [pedidos, mps] = await Promise.all([this.pedidosEntrada(), this.mapaMps()]);
    const itens = pedidos
      .filter((p) => noPeriodo(p.data, q.dataInicio, q.dataFim))
      .sort((a, b) => (a.fornecedor ?? '').localeCompare(b.fornecedor ?? '') || a.data!.getTime() - b.data!.getTime())
      .flatMap((p) =>
        p.itens
          .filter((i) => !q.mp || i.codigo === q.mp.toUpperCase())
          .map((i) => ({
            fornecedor: p.fornecedor,
            pedido: p.r.codPedido,
            data: p.data,
            mpId: mps.get(i.codigo)?.id ?? null,
            mp: i.codigo,
            mpDescricao: mps.get(i.codigo)?.descricao ?? null,
            quantidade: i.quantidade,
            unidade: mps.get(i.codigo)?.unidade ?? null,
            preco: i.preco,
            entrega: p.r.dataEntrega?.trim() || null,
            situacao: i.status ? (STATUS_ITEM[i.status] ?? i.status) : null,
          })),
      );
    return {
      titulo: 'Mapa de compras',
      referencia: 'PC1121',
      colunas: [
        { campo: 'fornecedor', rotulo: 'Fornecedor' },
        { campo: 'pedido', rotulo: 'Pedido', tipo: 'mono' },
        { campo: 'data', rotulo: 'Emissão', tipo: 'data' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono', link: { prefixo: '/materia-prima/', campoId: 'mpId' } },
        { campo: 'mpDescricao', rotulo: 'Matéria-prima' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'preco', rotulo: 'Preço unit.', tipo: 'numero', casas: 4 },
        { campo: 'entrega', rotulo: 'Entrega' },
        { campo: 'situacao', rotulo: 'Situação' },
      ],
      itens,
      aviso: avisoHistorico(maxData(pedidos.map((p) => p.data)), 'PCPA53I'),
    };
  }

  /** PC1134 — última compra da MP: pedidos de entrada (PCPA53I) com a MP, o mais recente primeiro. */
  async mpUltimaCompra(q: RelatorioUltimaCompraQueryDto): Promise<RelatorioTabela> {
    const mpCod = q.mp.toUpperCase();
    const [pedidos, mps] = await Promise.all([this.pedidosEntrada(), this.mapaMps()]);
    const mp = mps.get(mpCod);
    const itens = pedidos
      .flatMap((p) => p.itens.filter((i) => i.codigo === mpCod).map((i) => ({ p, i })))
      .sort((a, b) => (b.p.data?.getTime() ?? 0) - (a.p.data?.getTime() ?? 0))
      .map(({ p, i }, idx) => ({
        ultima: idx === 0 ? 'última' : null,
        data: p.data,
        pedido: p.r.codPedido,
        fornecedor: p.fornecedor,
        quantidade: i.quantidade,
        preco: i.preco,
      }));
    return {
      titulo: `Última compra de MP — ${mpCod}${mp ? ` ${mp.descricao}` : ''}`,
      referencia: 'PC1134',
      colunas: [
        { campo: 'ultima', rotulo: '' },
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'pedido', rotulo: 'Pedido', tipo: 'mono' },
        { campo: 'fornecedor', rotulo: 'Fornecedor' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'preco', rotulo: 'Preço unit.', tipo: 'numero', casas: 4 },
      ],
      itens,
      aviso: [mp ? null : `MP ${mpCod} não cadastrada.`, avisoHistorico(maxData(pedidos.map((p) => p.data)), 'PCPA53I')]
        .filter(Boolean)
        .join(' '),
    };
  }

  /** PC1123 — posição de compras: itens das requisições de compra (PCPA34I) no período, por data da requisição. */
  async posicaoCompras(q: RelatorioComprasHistoricoQueryDto): Promise<RelatorioTabela> {
    const [reqs, mps] = await Promise.all([
      this.prisma.requisicaoCompra.findMany({ where: { codPedido: { not: null } }, orderBy: { codPedido: 'asc' } }),
      this.mapaMps(),
    ]);
    const forn = await this.fornecedoresPorCodigo(reqs.map((r) => r.codFor));
    const comData = reqs.map((r) => ({ r, data: dataLegado(r.anoPedido, r.mesPedido, r.diaPedido) }));
    const itens = comData
      .filter((x) => noPeriodo(x.data, q.dataInicio, q.dataFim))
      .flatMap(({ r, data }) =>
        itensCompra(r.tabComplemetar)
          .filter((i) => !q.mp || i.codigo === q.mp.toUpperCase())
          .map((i) => ({
            requisicao: r.codPedido,
            data,
            requisitante: r.nome?.trim() || null,
            fornecedor: r.codFor ? (forn.get(r.codFor) ?? String(r.codFor)) : null,
            mpId: mps.get(i.codigo)?.id ?? null,
            mp: i.codigo,
            mpDescricao: mps.get(i.codigo)?.descricao ?? null,
            quantidade: i.quantidade,
            unidade: mps.get(i.codigo)?.unidade ?? null,
            situacao: r.cancela?.trim() === 'CAN' ? 'Cancelada' : i.status ? (STATUS_ITEM[i.status] ?? i.status) : 'Aberto',
          })),
      );
    return {
      titulo: 'Posição de compras',
      referencia: 'PC1123',
      colunas: [
        { campo: 'requisicao', rotulo: 'Requisição', tipo: 'mono' },
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'requisitante', rotulo: 'Requisitante' },
        { campo: 'fornecedor', rotulo: 'Fornecedor' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono', link: { prefixo: '/materia-prima/', campoId: 'mpId' } },
        { campo: 'mpDescricao', rotulo: 'Descrição' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'situacao', rotulo: 'Situação' },
      ],
      itens,
      aviso: avisoHistorico(maxData(comData.map((x) => x.data)), 'PCPA34I'),
    };
  }

  /**
   * PC1037 / PC1037M — cotação para compra: os itens da requisição de compra (PCPA34I) com as medidas
   * da MP, para enviar ao fornecedor. O legado pula requisição cancelada.
   */
  async cotacaoCompra(q: RelatorioCotacaoQueryDto): Promise<RelatorioTabela> {
    const [reqs, mps] = await Promise.all([
      this.prisma.requisicaoCompra.findMany({
        where: { codPedido: q.requisicao ?? { not: null } },
        orderBy: { codPedido: 'asc' },
      }),
      this.mapaMps(),
    ]);
    const itens = reqs
      .filter((r) => r.cancela?.trim() !== 'CAN')
      .flatMap((r) =>
        itensCompra(r.tabComplemetar).map((i, idx) => {
          const mp = mps.get(i.codigo);
          return {
            ...(idx === 0
              ? {
                  requisicao: r.codPedido,
                  data: dataLegado(r.anoPedido, r.mesPedido, r.diaPedido),
                  localEntrega: r.locent?.replace(/^0+$/, '').trim() || null,
                  condicao: r.condEnt?.trim() || null,
                }
              : { requisicao: r.codPedido }),
            mp: i.codigo,
            mpDescricao: mp?.descricao ?? null,
            unidade: mp?.unidade ?? null,
            espessura: num(mp?.espessura) || null,
            largura: num(mp?.largura) || null,
            comprimento: mp?.comprimento || null,
            qualidade: mp?.qualidade?.trim() || null,
            dureza: mp?.dureza?.trim() || null,
            quantidade: i.quantidade,
          };
        }),
      );
    return {
      titulo: 'Cotação para compra',
      referencia: 'PC1037',
      colunas: [
        { campo: 'requisicao', rotulo: 'Requisição', tipo: 'mono' },
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono' },
        { campo: 'mpDescricao', rotulo: 'Descrição' },
        { campo: 'unidade', rotulo: 'Un.' },
        { campo: 'espessura', rotulo: 'Esp.', tipo: 'numero', casas: 2 },
        { campo: 'largura', rotulo: 'Larg.', tipo: 'numero', casas: 3 },
        { campo: 'comprimento', rotulo: 'Compr.', tipo: 'numero' },
        { campo: 'qualidade', rotulo: 'Qualidade' },
        { campo: 'dureza', rotulo: 'Dureza' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'localEntrega', rotulo: 'Local de entrega' },
        { campo: 'condicao', rotulo: 'Cond. entrega' },
      ],
      itens,
      aviso: avisoHistorico(maxData(reqs.map((r) => dataLegado(r.anoPedido, r.mesPedido, r.diaPedido))), 'PCPA34I'),
    };
  }

  /** PC1088 — emissão da requisição de estoque de MP (PCPA86I): requisições e itens. */
  async requisicaoEstoque(q: RelatorioCotacaoQueryDto): Promise<RelatorioTabela> {
    const [reqs, mps] = await Promise.all([
      this.prisma.requisicaoEstoque.findMany({
        where: q.requisicao ? { codPedido: q.requisicao } : {},
        orderBy: { codPedido: 'asc' },
      }),
      this.mapaMps(),
    ]);
    const itens = reqs.flatMap((r) =>
      itensCompra(r.tabComplemetar).map((i) => ({
        requisicao: r.codPedido,
        data: dataLegado(r.anoPedido, r.mesPedido, r.diaPedido),
        requisitante: r.nome?.trim() || null,
        setor: [r.depto, r.setor].map((x) => x?.trim()).filter(Boolean).join(' / ') || null,
        mp: i.codigo,
        mpDescricao: mps.get(i.codigo)?.descricao ?? null,
        quantidade: i.quantidade,
        unidade: mps.get(i.codigo)?.unidade ?? null,
      })),
    );
    return {
      titulo: 'Requisição de estoque de MP',
      referencia: 'PC1088',
      colunas: [
        { campo: 'requisicao', rotulo: 'Requisição', tipo: 'mono' },
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'requisitante', rotulo: 'Requisitante' },
        { campo: 'setor', rotulo: 'Depto / setor' },
        { campo: 'mp', rotulo: 'MP', tipo: 'mono' },
        { campo: 'mpDescricao', rotulo: 'Descrição' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'unidade', rotulo: 'Un.' },
      ],
      itens,
      aviso: `Dados do sistema antigo (PCPA86I): o arquivo tem ${reqs.length} registro(s)${itens.length ? '' : ', sem itens preenchidos'}.`,
    };
  }

  /** PC1083 / PC1084 — entradas ou saídas de estoque de produto no período (PCPA61I / PCPA80I). */
  async movimentoEstoque(tipo: 'entradas' | 'saidas', q: RelatorioEstoqueHistoricoQueryDto): Promise<RelatorioTabela> {
    const rows =
      tipo === 'entradas'
        ? (await this.prisma.entradaEstoque.findMany()).map((r) => ({ ...r, desenho: r.codigo }))
        : (await this.prisma.saidaEstoque.findMany()).map((r) => ({ ...r, desenho: r.produto }));
    const comData = rows.map((r) => ({ r, data: dataLegado(r.anoMovimento, r.mesMovimento, r.diaMovimento) }));
    const filtrados = comData
      .filter((x) => noPeriodo(x.data, q.dataInicio, q.dataFim))
      .sort((a, b) => a.data!.getTime() - b.data!.getTime() || (a.r.desenho ?? '').localeCompare(b.r.desenho ?? ''));
    const desc = await this.descricoesDesenho(filtrados.map((x) => (x.r.desenho ?? '').trim()));
    const itens = filtrados.map(({ r, data }) => ({
      data,
      desenho: (r.desenho ?? '').trim() || null,
      descricao: desc.get((r.desenho ?? '').trim()) ?? null,
      quantidade: num(r.quantidade),
      saldo: r.qtdeEmEstoque == null ? null : num(r.qtdeEmEstoque),
    }));
    const entradas = tipo === 'entradas';
    return {
      titulo: entradas ? 'Relatório de entradas de estoque' : 'Relatório de saídas de estoque',
      referencia: entradas ? 'PC1083' : 'PC1084',
      colunas: [
        { campo: 'data', rotulo: 'Data', tipo: 'data' },
        { campo: 'desenho', rotulo: 'Desenho', tipo: 'mono' },
        { campo: 'descricao', rotulo: 'Descrição' },
        { campo: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', casas: 3 },
        { campo: 'saldo', rotulo: 'Estoque após', tipo: 'numero', casas: 3 },
      ],
      itens,
      totais: { quantidade: r3(itens.reduce((t, i) => t + i.quantidade, 0)) },
      aviso: avisoHistorico(maxData(comData.map((x) => x.data)), entradas ? 'PCPA61I' : 'PCPA80I'),
    };
  }
}
