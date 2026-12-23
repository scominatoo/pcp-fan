import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProcessoOperacao } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { pesoMpPorPeca } from '../ordens-producao/ordens-producao.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AtualizarProcessoDto,
  CriarProcessoDto,
  ProcessoFerramentaDto,
  ProcessoMpDto,
} from './dto/salvar-processo.dto';

/** PROC-OP-TAB OCCURS 15 — slot vazio como o legado grava. */
const SLOT_VAZIO = {
  equipamentoGrupo: 0,
  equipamentoCodigo: 0,
  ferramentaFabrica: '0',
  ferramentaNumero: '000000000000000',
  ferramentaMatricula: null,
};
const SLOTS_EQUIPAMENTO = 15;

type TabItem = {
  equipamentoGrupo?: number;
  equipamentoCodigo?: number;
  ferramentaFabrica?: string | null;
  ferramentaNumero?: string | null;
  ferramentaMatricula?: number | null;
};

/** Lê a ferramenta e os grupos de equipamento gravados em equipamentosTab. */
export function lerEquipamentosTab(tab: unknown): {
  ferramenta: ProcessoFerramentaDto | null;
  equipamentos: number[];
} {
  const itens = (Array.isArray(tab) ? tab : []) as TabItem[];
  const primeiro = itens[0];
  const fab = primeiro?.ferramentaFabrica?.trim() ?? '';
  const num = primeiro?.ferramentaNumero?.trim() ?? '';
  const temFerramenta = fab !== '' && fab !== '0' && num !== '' && !/^0+$/.test(num);
  return {
    ferramenta: temFerramenta
      ? { fabrica: fab, numero: num, matricula: primeiro?.ferramentaMatricula ?? 0 }
      : null,
    equipamentos: itens
      .map((i) => Number(i.equipamentoGrupo ?? 0))
      .filter((g) => g > 0),
  };
}

function assinaturaOperacao(
  descricao: string | null,
  observacao1: string | null,
  ferramenta: ProcessoFerramentaDto | null,
  equipamentos: number[],
) {
  return JSON.stringify([
    descricao?.trim() ?? '',
    observacao1?.trim() ?? '',
    ferramenta ? [ferramenta.fabrica, ferramenta.numero.trim(), ferramenta.matricula] : null,
    equipamentos,
  ]);
}

/**
 * Consulta dos processos produtivos migrados do PC1070 (PCPA70I / PCPA70XI).
 * Consulta e cadastro (inclusão, alteração do roteiro e exclusão).
 */
@Injectable()
export class ProcessosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PaginationQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const termo = query.search?.trim();

    // Busca por código do desenho OU descrição do produto vinculado
    const where = termo
      ? {
          OR: [
            {
              produtoCodigo: {
                contains: termo,
                mode: 'insensitive' as const,
              },
            },
            {
              produto: {
                descricao: {
                  contains: termo,
                  mode: 'insensitive' as const,
                },
              },
            },
            {
              produto: {
                desenhoCliente: {
                  contains: termo,
                  mode: 'insensitive' as const,
                },
              },
            },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      this.prisma.processoProdutivo.findMany({
        where,
        skip,
        take,
        // Prioriza roteiros com operações (mais úteis na homologação)
        orderBy: [
          { operacoes: { _count: 'desc' } },
          { produtoCodigo: 'asc' },
        ],
        include: {
          produto: {
            select: {
              id: true,
              descricao: true,
              desenhoCliente: true,
              desenhoSparta: true,
            },
          },
          _count: { select: { operacoes: true } },
        },
      }),
      this.prisma.processoProdutivo.count({ where }),
    ]);

    const data = rows.map((p) => ({
      id: p.id,
      produtoCodigo: p.produtoCodigo,
      pesoBruto: p.pesoBruto,
      pesoLiquido: p.pesoLiquido,
      qtdeOp: p.qtdeOp,
      producaoHr: p.producaoHr,
      produtoId: p.produtoId,
      produtoDescricao: p.produto?.descricao ?? null,
      desenhoCliente: p.produto?.desenhoCliente ?? p.produtoCodigo,
      desenhoSparta: p.produto?.desenhoSparta ?? null,
      qtdeOperacoes: p._count.operacoes,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    return paginated(data, total, page, limit);
  }

  async findOne(id: number) {
    const processo = await this.prisma.processoProdutivo.findUnique({
      where: { id },
      include: {
        produto: {
          select: {
            id: true,
            descricao: true,
            desenhoCliente: true,
            desenhoSparta: true,
            grupoCodigo: true,
            classificacaoCodigo: true,
            itemCodigo: true,
          },
        },
        operacoes: { orderBy: { numeroOperacao: 'asc' } },
      },
    });

    if (!processo) {
      throw new NotFoundException(`Processo ${id} não encontrado`);
    }

    const descricoes = await this.descricoesDoRoteiro(processo);

    return {
      id: processo.id,
      produtoCodigo: processo.produtoCodigo,
      pesoBruto: processo.pesoBruto,
      pesoLiquido: processo.pesoLiquido,
      qtdeOp: processo.qtdeOp,
      producaoHr: processo.producaoHr,
      materiasPrimas: processo.materiasPrimas,
      materiasPrimasComplemento: processo.materiasPrimasComplemento,
      /** MPs do PCPA70I + PCPA70C juntas, com a descrição do cadastro (tela de edição). */
      itensMp: descricoes.itensMp,
      produto: processo.produto,
      operacoes: processo.operacoes.map((op) => ({
        ...this.operacaoComDescricoes(op, descricoes),
        id: op.id,
        numeroOperacao: op.numeroOperacao,
        descricao: op.descricao,
        observacao1: op.observacao1,
        observacao2: op.observacao2,
        plano: op.plano,
        secaoCodigo: op.secaoCodigo,
        preparacaoSegundos: op.preparacaoSegundos,
        producaoSegundos: op.producaoSegundos,
        cacamba: op.cacamba,
        pecas: op.pecas,
        equipamentoEscolhido: op.equipamentoEscolhido,
        equipamentosTab: op.equipamentosTab,
      })),
    };
  }

  /** PC1070 — inclusão de processo. A chave é o desenho do cliente, que precisa existir (PCPA106I). */
  async create(dto: CriarProcessoDto) {
    const digitado = dto.desenho.trim();
    const desenho = await this.prisma.desenhoCliente.findFirst({
      where: { desenhoCliente: { equals: digitado, mode: 'insensitive' } },
    });
    if (!desenho) {
      throw new BadRequestException(
        `Desenho ${digitado} não cadastrado — cadastre o desenho do cliente antes do processo`,
      );
    }
    const codigo = desenho.desenhoCliente;
    const existente = await this.prisma.processoProdutivo.findUnique({
      where: { produtoCodigo: codigo },
    });
    if (existente) {
      throw new ConflictException(`Já existe processo para o desenho ${codigo} (id ${existente.id})`);
    }

    const dados = await this.prepararDados(dto, codigo, []);
    const produto = await this.prisma.produto.findFirst({
      where: { desenhoCliente: { equals: codigo, mode: 'insensitive' } },
      select: { id: true },
    });

    const criado = await this.prisma.$transaction(async (tx) => {
      const processo = await tx.processoProdutivo.create({
        data: {
          produtoCodigo: codigo,
          produtoId: produto?.id ?? null,
          qtdeOp: dados.operacoes.length,
          materiasPrimas: dados.materiasPrimas,
          materiasPrimasComplemento: dados.materiasPrimasComplemento,
          operacoes: { create: dados.operacoes },
        },
      });
      await this.gravarPrimaPeca(tx, codigo, produto?.id ?? null, dados.mpIds);
      return processo;
    });
    return this.findOne(criado.id);
  }

  /**
   * PC1070 — alteração (MPs e roteiro). O array de operações substitui o roteiro inteiro, na ordem
   * enviada: cobre "alterar", "incluir operação entre as existentes" e "excluir operação" (o legado
   * renumera as seguintes nos dois últimos casos). OPs já abertas não mudam: copiaram o roteiro.
   */
  async update(id: number, dto: AtualizarProcessoDto) {
    const atual = await this.prisma.processoProdutivo.findUnique({
      where: { id },
      include: { operacoes: true },
    });
    if (!atual) {
      throw new NotFoundException(`Processo ${id} não encontrado`);
    }
    const dados = await this.prepararDados(dto, atual.produtoCodigo, atual.operacoes);

    await this.prisma.$transaction(async (tx) => {
      await tx.processoProdutivo.update({
        where: { id },
        data: {
          qtdeOp: dados.operacoes.length,
          materiasPrimas: dados.materiasPrimas,
          materiasPrimasComplemento: dados.materiasPrimasComplemento,
          operacoes: { deleteMany: {}, create: dados.operacoes },
        },
      });
      await this.gravarPrimaPeca(tx, atual.produtoCodigo, atual.produtoId, dados.mpIds);
    });
    return this.findOne(id);
  }

  /** PC1070 — exclusão completa (processo + operações). OPs já abertas guardam a própria cópia. */
  async remove(id: number) {
    const atual = await this.prisma.processoProdutivo.findUnique({ where: { id } });
    if (!atual) {
      throw new NotFoundException(`Processo ${id} não encontrado`);
    }
    await this.prisma.processoProdutivo.delete({ where: { id } });
    return { ok: true };
  }

  /** Listas da tela de cadastro: grupos de equipamento (PCPA65I). */
  async opcoes() {
    const grupos = await this.prisma.equipamentoGrupo.findMany({
      where: { eqptoCodigo: { gt: 0 } },
      orderBy: { eqptoCodigo: 'asc' },
      select: { eqptoCodigo: true, eqptoDescricao: true },
    });
    return {
      gruposEquipamento: grupos.map((g) => ({
        codigo: g.eqptoCodigo!,
        descricao: g.eqptoDescricao?.trim() ?? null,
      })),
    };
  }

  /** Busca de ferramenta (PCPA129I) pelo número ou descrição — F2 "PCFER" do legado. */
  async buscarFerramentas(search?: string) {
    const termo = search?.trim();
    const rows = await this.prisma.ferramenta.findMany({
      where: termo
        ? {
            OR: [
              { numero: { startsWith: termo, mode: 'insensitive' } },
              { descricao: { contains: termo, mode: 'insensitive' } },
            ],
          }
        : {},
      orderBy: [{ numero: 'asc' }, { fabrica: 'asc' }, { matricula: 'asc' }],
      take: 20,
    });
    return rows.map((f) => ({
      fabrica: f.fabrica,
      numero: f.numero,
      matricula: f.matricula,
      descricao: f.descricao?.trim() ?? null,
      equipamentos: this.gruposDaFerramenta(f.relacionamentos),
    }));
  }

  // ---------------------------------------------------------------------------

  private async descricoesDoRoteiro(processo: {
    materiasPrimas: Prisma.JsonValue;
    materiasPrimasComplemento: Prisma.JsonValue;
    operacoes: ProcessoOperacao[];
  }) {
    const lidas = processo.operacoes.map((o) => lerEquipamentosTab(o.equipamentosTab));
    const grupos = [...new Set(lidas.flatMap((l) => l.equipamentos))];
    const ferramentas = lidas.map((l) => l.ferramenta).filter((f): f is ProcessoFerramentaDto => f != null);
    const secoes = [...new Set(processo.operacoes.map((o) => o.secaoCodigo).filter((c): c is number => c != null))];
    const mpsBrutas = [processo.materiasPrimas, processo.materiasPrimasComplemento]
      .flatMap((l) => (Array.isArray(l) ? l : []))
      .map((m) => m as { classeLetra?: string; classeNumero?: number; itemCodigo?: number; peso?: unknown })
      .filter((m) => m?.classeLetra && m.itemCodigo);

    const [gruposDb, ferramentasDb, secoesDb, mpsDb] = await Promise.all([
      this.prisma.equipamentoGrupo.findMany({ where: { eqptoCodigo: { in: grupos } } }),
      ferramentas.length
        ? this.prisma.ferramenta.findMany({
            where: { OR: ferramentas.map((f) => ({ fabrica: f.fabrica, numero: f.numero, matricula: f.matricula })) },
          })
        : Promise.resolve([]),
      this.prisma.secao.findMany({ where: { codigo: { in: secoes } }, select: { codigo: true, descricao: true } }),
      mpsBrutas.length
        ? this.prisma.materiaPrima.findMany({
            where: {
              OR: mpsBrutas.map((m) => ({
                classeLetra: m.classeLetra!,
                classeNumero: Number(m.classeNumero ?? 0),
                itemCodigo: Number(m.itemCodigo),
              })),
            },
            select: { classeLetra: true, classeNumero: true, itemCodigo: true, descricao: true },
          })
        : Promise.resolve([]),
    ]);
    const chaveMp = (l: string, n: number, i: number) => `${l}-${n}-${i}`;
    const descMp = new Map(mpsDb.map((m) => [chaveMp(m.classeLetra, m.classeNumero, m.itemCodigo), m.descricao]));
    return {
      grupo: new Map(gruposDb.map((g) => [g.eqptoCodigo, g.eqptoDescricao?.trim() ?? null])),
      ferramenta: new Map(ferramentasDb.map((f) => [`${f.fabrica}|${f.numero}|${f.matricula}`, f.descricao?.trim() ?? null])),
      secao: new Map(secoesDb.map((s) => [s.codigo, s.descricao?.trim() ?? null])),
      itensMp: mpsBrutas.map((m) => {
        const numero = Number(m.classeNumero ?? 0);
        const item = Number(m.itemCodigo);
        return {
          classeLetra: m.classeLetra!,
          classeNumero: numero,
          itemCodigo: item,
          peso: pesoMpPorPeca(m.peso),
          descricao: descMp.get(chaveMp(m.classeLetra!, numero, item)) ?? null,
        };
      }),
    };
  }

  private operacaoComDescricoes(
    op: ProcessoOperacao,
    d: Awaited<ReturnType<ProcessosService['descricoesDoRoteiro']>>,
  ) {
    const { ferramenta, equipamentos } = lerEquipamentosTab(op.equipamentosTab);
    return {
      ferramenta: ferramenta
        ? {
            ...ferramenta,
            descricao: d.ferramenta.get(`${ferramenta.fabrica}|${ferramenta.numero}|${ferramenta.matricula}`) ?? null,
          }
        : null,
      equipamentos: equipamentos.map((codigo) => ({ codigo, descricao: d.grupo.get(codigo) ?? null })),
      secaoDescricao: op.secaoCodigo != null ? (d.secao.get(op.secaoCodigo) ?? null) : null,
    };
  }

  private async prepararDados(
    dto: AtualizarProcessoDto,
    produtoCodigo: string,
    existentes: ProcessoOperacao[],
  ) {
    const mps = await this.validarMps(dto.materiasPrimas);
    const porId = new Map(existentes.map((o) => [o.id, o]));
    const secoes = await this.prisma.secao.findMany({ orderBy: { codigo: 'asc' } });

    const operacoes: Prisma.ProcessoOperacaoCreateWithoutProcessoInput[] = [];
    for (const [i, op] of dto.operacoes.entries()) {
      const numero = i + 1;
      const anterior = op.id != null ? porId.get(op.id) : undefined;
      if (op.id != null && !anterior) {
        throw new BadRequestException(`Operação ${numero}: id ${op.id} não pertence a este processo`);
      }
      const ferramenta = op.ferramenta?.numero?.trim()
        ? { ...op.ferramenta, numero: op.ferramenta.numero.trim(), fabrica: op.ferramenta.fabrica.trim() }
        : null;
      const equipamentos = op.equipamentos;

      let secaoCodigo: number | null;
      const lido = anterior ? lerEquipamentosTab(anterior.equipamentosTab) : null;
      const inalterada =
        anterior &&
        lido &&
        assinaturaOperacao(anterior.descricao, anterior.observacao1, lido.ferramenta, lido.equipamentos) ===
          assinaturaOperacao(op.descricao, op.observacao1 ?? null, ferramenta, equipamentos);
      if (inalterada) {
        // Dado migrado que não mudou: não revalida (2% do legado não segue as regras do PC1070).
        secaoCodigo = anterior.secaoCodigo;
      } else {
        secaoCodigo = await this.validarOperacao(numero, ferramenta, equipamentos, secoes);
      }

      // Equipamento padrão (PROC-OP-EQPTO-ESC, gravado pelo PC1028): vale se o grupo naquela posição não mudou.
      const esc = anterior?.equipamentoEscolhido ?? null;
      const equipamentoEscolhido =
        esc && lido && lido.equipamentos[esc - 1] != null && lido.equipamentos[esc - 1] === equipamentos[esc - 1]
          ? esc
          : null;

      operacoes.push({
        numeroOperacao: numero,
        descricao: op.descricao.trim(),
        observacao1: op.observacao1?.trim() || null,
        observacao2: anterior?.observacao2 ?? null,
        plano: anterior?.plano ?? null,
        preparacaoSegundos: anterior?.preparacaoSegundos ?? null,
        producaoSegundos: anterior?.producaoSegundos ?? null,
        cacamba: anterior?.cacamba ?? null,
        pecas: anterior?.pecas ?? null,
        secaoCodigo,
        equipamentoEscolhido,
        equipamentosTab: this.montarEquipamentosTab(ferramenta, equipamentos),
      });
    }

    const json = (lista: ProcessoMpDto[]) =>
      lista.map((m) => ({
        classeLetra: m.classeLetra.toUpperCase(),
        classeNumero: m.classeNumero,
        itemCodigo: m.itemCodigo,
        peso: m.peso ?? null,
      }));
    return {
      materiasPrimas: json(dto.materiasPrimas.slice(0, 5)),
      materiasPrimasComplemento:
        dto.materiasPrimas.length > 5 ? json(dto.materiasPrimas.slice(5)) : Prisma.DbNull,
      mpIds: mps,
      operacoes,
      produtoCodigo,
    };
  }

  /** Cada MP precisa existir no PCPA22I (o legado não aceita código inexistente). */
  private async validarMps(lista: ProcessoMpDto[]) {
    const vistos = new Set<string>();
    const resolvidas: Array<{ id: number; classeLetra: string; classeNumero: number; itemCodigo: number }> = [];
    for (const m of lista) {
      const letra = m.classeLetra.toUpperCase();
      const codigo = `${letra}${String(m.classeNumero).padStart(2, '0')}${String(m.itemCodigo).padStart(5, '0')}`;
      if (vistos.has(codigo)) {
        throw new BadRequestException(`MP ${codigo} repetida no processo`);
      }
      vistos.add(codigo);
      const mp = await this.prisma.materiaPrima.findFirst({
        where: { classeLetra: letra, classeNumero: m.classeNumero, itemCodigo: m.itemCodigo },
        select: { id: true },
      });
      if (!mp) {
        throw new BadRequestException(`MP ${codigo} não cadastrada`);
      }
      resolvidas.push({ id: mp.id, classeLetra: letra, classeNumero: m.classeNumero, itemCodigo: m.itemCodigo });
    }
    return resolvidas;
  }

  /**
   * Regras do PC1070 (PROCESSO-ENTRADA4B…6C): ferramenta cadastrada; equipamento só com ferramenta;
   * grupo cadastrado; o 1º grupo precisa constar na ferramenta (VERIFICA-EQPTO-FERR); a seção é a
   * primeira que tem o 1º grupo e os demais grupos precisam ser da mesma seção (PESQUISA-SEC).
   */
  private async validarOperacao(
    numero: number,
    ferramenta: ProcessoFerramentaDto | null,
    equipamentos: number[],
    secoes: Array<{ codigo: number; maquinas: Prisma.JsonValue }>,
  ): Promise<number | null> {
    const pref = `Operação ${numero}`;
    if (!ferramenta) {
      if (equipamentos.length) {
        throw new BadRequestException(`${pref}: informe a ferramenta antes dos equipamentos`);
      }
      return null;
    }
    const fr = await this.prisma.ferramenta.findUnique({
      where: {
        fabrica_numero_matricula: {
          fabrica: ferramenta.fabrica,
          numero: ferramenta.numero,
          matricula: ferramenta.matricula,
        },
      },
    });
    if (!fr) {
      throw new BadRequestException(
        `${pref}: ferramenta ${ferramenta.fabrica} ${ferramenta.numero} ${ferramenta.matricula} não cadastrada`,
      );
    }
    if (!equipamentos.length) return null;
    if (new Set(equipamentos).size !== equipamentos.length) {
      throw new BadRequestException(`${pref}: grupo de equipamento repetido`);
    }

    const grupos = await this.prisma.equipamentoGrupo.findMany({
      where: { eqptoCodigo: { in: equipamentos } },
      select: { eqptoCodigo: true },
    });
    const cadastrados = new Set(grupos.map((g) => g.eqptoCodigo));
    const faltando = equipamentos.filter((g) => !cadastrados.has(g));
    if (faltando.length) {
      throw new BadRequestException(`${pref}: grupo de equipamento ${faltando.join(', ')} não cadastrado`);
    }

    const daFerramenta = this.gruposDaFerramenta(fr.relacionamentos);
    if (!daFerramenta.includes(equipamentos[0])) {
      throw new BadRequestException(
        `${pref}: o grupo ${equipamentos[0]} não está entre os equipamentos da ferramenta ` +
          `(${daFerramenta.join(', ') || 'nenhum'})`,
      );
    }

    const gruposDaSecao = (s: { maquinas: Prisma.JsonValue }) =>
      (Array.isArray(s.maquinas) ? s.maquinas : []).map((m) =>
        Number((m as { grupoMaq?: unknown } | null)?.grupoMaq ?? 0),
      );
    const secao = secoes.find((s) => gruposDaSecao(s).includes(equipamentos[0]));
    if (!secao) {
      throw new BadRequestException(`${pref}: não existe seção para o grupo ${equipamentos[0]}`);
    }
    const daSecao = gruposDaSecao(secao);
    const fora = equipamentos.filter((g) => !daSecao.includes(g));
    if (fora.length) {
      throw new BadRequestException(
        `${pref}: o grupo ${fora.join(', ')} não pertence à seção ${secao.codigo}`,
      );
    }
    return secao.codigo;
  }

  private montarEquipamentosTab(ferramenta: ProcessoFerramentaDto | null, equipamentos: number[]) {
    return Array.from({ length: SLOTS_EQUIPAMENTO }, (_, i) => {
      const grupo = equipamentos[i] ?? 0;
      if (i === 0 && ferramenta) {
        return {
          equipamentoGrupo: grupo,
          equipamentoCodigo: 0,
          ferramentaFabrica: ferramenta.fabrica,
          ferramentaNumero: ferramenta.numero,
          ferramentaMatricula: ferramenta.matricula || null,
        };
      }
      return { ...SLOT_VAZIO, equipamentoGrupo: grupo };
    });
  }

  private gruposDaFerramenta(relacionamentos: Prisma.JsonValue): number[] {
    const lista = Array.isArray(relacionamentos) ? relacionamentos : [];
    return [
      ...new Set(
        lista
          .map((r) => Number((r as { equipamentoGrupo?: unknown } | null)?.equipamentoGrupo ?? 0))
          .filter((g) => g > 0),
      ),
    ];
  }

  /** GRAVA-PRIMA-PECA: a relação peça × MP (PCPA103I) só ganha linhas, como no legado. */
  private async gravarPrimaPeca(
    tx: Prisma.TransactionClient,
    produtoCodigo: string,
    produtoId: number | null,
    mps: Array<{ id: number; classeLetra: string; classeNumero: number; itemCodigo: number }>,
  ) {
    if (!mps.length) return;
    await tx.materiaPrimaPeca.createMany({
      data: mps.map((m) => ({
        produtoCodigo,
        produtoId,
        classeLetra: m.classeLetra,
        classeNumero: m.classeNumero,
        itemCodigo: m.itemCodigo,
        materiaPrimaId: m.id,
      })),
      skipDuplicates: true,
    });
  }
}
