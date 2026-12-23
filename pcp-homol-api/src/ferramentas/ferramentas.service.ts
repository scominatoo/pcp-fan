import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Ferramenta, Prisma } from '@prisma/client';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import {
  AtualizarFerramentaDto,
  CriarFerramentaDto,
  FerramentaMpDto,
  ListarFerramentasQueryDto,
} from './dto/salvar-ferramenta.dto';

type Relacionamento = {
  equipamentoGrupo?: number;
  equipamentoCodigo?: number;
  rgMaquina?: number;
  produtoGrupo?: number;
  produtoClassificacao?: number;
  produtoItem?: number;
};
type MpJson = { classeLetra?: string; classeNumero?: number; itemCodigo?: number };

const texto = (v: string | null | undefined) => (v == null ? v : v.trim() || null);
const codigoMp = (l: string, n: number, i: number) =>
  `${l}${String(n).padStart(2, '0')}${String(i).padStart(5, '0')}`;

/** Ferramentas / dispositivos — PCPA129I (PC1128 → PC1129 cadastro, PC1130 relatório). */
@Injectable()
export class FerramentasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListarFerramentasQueryDto) {
    const { page, limit, skip, take } = paginateParams(query);
    const termo = query.search?.trim();
    const and: Prisma.FerramentaWhereInput[] = [];
    if (query.fabrica?.trim()) and.push({ fabrica: query.fabrica.trim().toUpperCase() });
    if (termo) {
      and.push({
        OR: [
          { numero: { contains: termo, mode: 'insensitive' } },
          { descricao: { contains: termo, mode: 'insensitive' } },
          { sufixo: { contains: termo, mode: 'insensitive' } },
        ],
      });
    }
    const where = and.length ? { AND: and } : {};
    const [rows, total, fabricas] = await Promise.all([
      this.prisma.ferramenta.findMany({
        where,
        skip,
        take,
        orderBy: [{ fabrica: 'asc' }, { numero: 'asc' }, { matricula: 'asc' }],
      }),
      this.prisma.ferramenta.count({ where }),
      this.prisma.ferramenta.groupBy({ by: ['fabrica'], _count: true, orderBy: { fabrica: 'asc' } }),
    ]);
    return {
      ...paginated(rows.map((f) => this.resumo(f)), total, page, limit),
      fabricas: fabricas.map((f) => ({ fabrica: f.fabrica, total: f._count })),
    };
  }

  async findOne(id: number) {
    const f = await this.prisma.ferramenta.findUnique({ where: { id } });
    if (!f) throw new NotFoundException(`Ferramenta ${id} não encontrada`);

    const mps = this.lerMps(f.materiasPrimas);
    const grupos = this.lerGrupos(f.relacionamentos);
    const [mpsDb, gruposDb, processos] = await Promise.all([
      mps.length
        ? this.prisma.materiaPrima.findMany({
            where: { OR: mps.map((m) => ({ classeLetra: m.classeLetra, classeNumero: m.classeNumero, itemCodigo: m.itemCodigo })) },
            select: { id: true, classeLetra: true, classeNumero: true, itemCodigo: true, descricao: true },
          })
        : Promise.resolve([]),
      this.prisma.equipamentoGrupo.findMany({ where: { eqptoCodigo: { in: grupos } } }),
      this.processosQueUsam(f),
    ]);
    const mpPorCodigo = new Map(mpsDb.map((m) => [codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo), m]));
    const grupoDesc = new Map(gruposDb.map((g) => [g.eqptoCodigo, g.eqptoDescricao?.trim() ?? null]));

    return {
      ...this.resumo(f),
      acumGolpes: f.acumGolpes,
      dataInicio: f.dataInicio,
      dataFim: f.dataFim,
      materiasPrimas: mps.map((m) => {
        const codigo = codigoMp(m.classeLetra, m.classeNumero, m.itemCodigo);
        const db = mpPorCodigo.get(codigo);
        return { ...m, codigo, materiaPrimaId: db?.id ?? null, descricao: db?.descricao ?? null };
      }),
      equipamentos: grupos.map((codigo) => ({ codigo, descricao: grupoDesc.get(codigo) ?? null })),
      processos,
      pecas: await this.pecasQueUsam(f, processos),
    };
  }

  /**
   * PC1102 — consulta ferramenta × peças: desenhos cujo processo usa a ferramenta, mais os que só
   * constam no cadastro antigo PCPA102I (tabela FerramentaPeca, gravada pelo PC1070 do legado).
   */
  private async pecasQueUsam(
    f: Ferramenta,
    processos: Array<{ id: number; produtoCodigo: string; numeroOperacao: number }>,
  ) {
    const antigos = await this.prisma.$queryRaw<Array<{ produto: string }>>`
      SELECT DISTINCT trim(produto) AS produto FROM "FerramentaPeca"
      WHERE upper(trim("frFabr")) = ${f.fabrica.trim().toUpperCase()}
        AND trim("frNum") = ${f.numero.trim()}
        AND coalesce("frMatr", 0) = ${f.matricula}
        AND trim(coalesce(produto, '')) <> ''`;
    const pecas = new Map<string, { desenho: string; processoId: number | null; operacoes: number[]; noCadastroAntigo: boolean }>();
    for (const p of processos) {
      const d = p.produtoCodigo.trim();
      const atual = pecas.get(d) ?? { desenho: d, processoId: p.id, operacoes: [], noCadastroAntigo: false };
      atual.operacoes.push(p.numeroOperacao);
      pecas.set(d, atual);
    }
    for (const a of antigos) {
      const atual = pecas.get(a.produto);
      if (atual) atual.noCadastroAntigo = true;
      else pecas.set(a.produto, { desenho: a.produto, processoId: null, operacoes: [], noCadastroAntigo: true });
    }
    const desenhos = await this.prisma.desenhoCliente.findMany({
      where: { desenhoCliente: { in: [...pecas.keys()] } },
      select: { desenhoCliente: true, descricao: true },
    });
    const desc = new Map(desenhos.map((d) => [d.desenhoCliente.trim(), d.descricao?.trim() || null]));
    return [...pecas.values()]
      .sort((a, b) => a.desenho.localeCompare(b.desenho))
      .map((p) => ({ ...p, descricao: desc.get(p.desenho) ?? null }));
  }

  async opcoes() {
    const grupos = await this.prisma.equipamentoGrupo.findMany({
      where: { eqptoCodigo: { gt: 0 } },
      orderBy: { eqptoCodigo: 'asc' },
      select: { eqptoCodigo: true, eqptoDescricao: true },
    });
    return {
      gruposEquipamento: grupos.map((g) => ({ codigo: g.eqptoCodigo!, descricao: g.eqptoDescricao?.trim() ?? null })),
    };
  }

  async create(dto: CriarFerramentaDto) {
    const chave = {
      fabrica: dto.fabrica.trim().toUpperCase(),
      numero: dto.numero.trim(),
      matricula: dto.matricula,
    };
    const existente = await this.prisma.ferramenta.findUnique({ where: { fabrica_numero_matricula: chave } });
    if (existente) {
      throw new ConflictException(
        `Ferramenta ${chave.fabrica} ${chave.numero} ${chave.matricula} já cadastrada (id ${existente.id})`,
      );
    }
    const criada = await this.prisma.ferramenta.create({
      data: { ...chave, ...(await this.campos(dto, null)) },
    });
    return this.findOne(criada.id);
  }

  async update(id: number, dto: AtualizarFerramentaDto) {
    const atual = await this.prisma.ferramenta.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException(`Ferramenta ${id} não encontrada`);
    await this.prisma.ferramenta.update({ where: { id }, data: await this.campos(dto, atual) });
    return this.findOne(id);
  }

  /** O legado apaga sem conferir. Aqui recusa ferramenta citada em processo ou OP. */
  async remove(id: number) {
    const f = await this.prisma.ferramenta.findUnique({ where: { id } });
    if (!f) throw new NotFoundException(`Ferramenta ${id} não encontrada`);
    const [processos, ops] = await Promise.all([
      this.processosQueUsam(f),
      this.prisma.ordemProducaoOperacao.count({
        where: {
          ferramentaFabrica: f.fabrica,
          ferramentaNumero: f.numero,
          OR: [{ ferramentaMatricula: f.matricula }, ...(f.matricula === 0 ? [{ ferramentaMatricula: null }] : [])],
        },
      }),
    ]);
    const uso = [
      processos.length && `${processos.length} processos`,
      ops && `${ops} operações de OP`,
    ].filter(Boolean);
    if (uso.length) {
      throw new BadRequestException(`Ferramenta em uso (${uso.join(', ')}) não pode ser excluída`);
    }
    await this.prisma.ferramenta.delete({ where: { id } });
    return { ok: true };
  }

  // ---------------------------------------------------------------------------

  private resumo(f: Ferramenta) {
    return {
      id: f.id,
      fabrica: f.fabrica,
      numero: f.numero,
      matricula: f.matricula,
      cavidade: f.cavidade,
      sufixo: f.sufixo?.trim() || null,
      descricao: f.descricao?.trim() || null,
      checkList: f.checkList?.trim() || null,
      limiteAfiacao: f.limiteAfiacao,
      plContNr: f.plContNr,
      gruposEquipamento: this.lerGrupos(f.relacionamentos),
    };
  }

  private async campos(
    dto: AtualizarFerramentaDto,
    atual: Ferramenta | null,
  ): Promise<Omit<Prisma.FerramentaCreateInput, 'fabrica' | 'numero' | 'matricula'>> {
    const data: Omit<Prisma.FerramentaCreateInput, 'fabrica' | 'numero' | 'matricula'> = {
      cavidade: dto.cavidade,
      sufixo: texto(dto.sufixo),
      descricao: texto(dto.descricao),
      checkList: texto(dto.checkList),
      limiteAfiacao: dto.limiteAfiacao,
      plContNr: dto.plContNr,
    };
    if (dto.materiasPrimas !== undefined) {
      data.materiasPrimas = await this.validarMps(dto.materiasPrimas);
    }
    if (dto.equipamentos !== undefined) {
      data.relacionamentos = await this.montarRelacionamentos(dto.equipamentos, atual?.relacionamentos ?? null);
    }
    return data;
  }

  /** INPUT-MP-ITEM-1 / PESQ-MAT: MP cadastrada e sem repetir. */
  private async validarMps(lista: FerramentaMpDto[]) {
    const vistos = new Set<string>();
    const saida: Array<{ classeLetra: string; classeNumero: number; itemCodigo: number }> = [];
    for (const m of lista) {
      const letra = m.classeLetra.toUpperCase();
      const codigo = codigoMp(letra, m.classeNumero, m.itemCodigo);
      if (vistos.has(codigo)) throw new BadRequestException(`MP ${codigo} repetida`);
      vistos.add(codigo);
      const existe = await this.prisma.materiaPrima.count({
        where: { classeLetra: letra, classeNumero: m.classeNumero, itemCodigo: m.itemCodigo },
      });
      if (!existe) throw new BadRequestException(`MP ${codigo} não cadastrada`);
      saida.push({ classeLetra: letra, classeNumero: m.classeNumero, itemCodigo: m.itemCodigo });
    }
    return saida;
  }

  /**
   * INPUT-EQ-CODIGO / PESQ-EQUIP: grupo cadastrado (PCPA65I) e sem repetir. Entradas só de
   * máquina/produto (FR-RG, FR-PR — nenhuma no legado migrado) são mantidas no fim.
   */
  private async montarRelacionamentos(grupos: number[], atual: Prisma.JsonValue) {
    if (new Set(grupos).size !== grupos.length) {
      throw new BadRequestException('Grupo de equipamento repetido');
    }
    const cadastrados = await this.prisma.equipamentoGrupo.findMany({
      where: { eqptoCodigo: { in: grupos } },
      select: { eqptoCodigo: true },
    });
    const ok = new Set(cadastrados.map((g) => g.eqptoCodigo));
    const faltando = grupos.filter((g) => !ok.has(g));
    if (faltando.length) {
      throw new BadRequestException(`Grupo de equipamento ${faltando.join(', ')} não cadastrado`);
    }
    const anteriores = (Array.isArray(atual) ? atual : []) as Relacionamento[];
    const extras = anteriores.filter(
      (r) => !(Number(r?.equipamentoGrupo ?? 0) > 0) && (Number(r?.rgMaquina ?? 0) > 0 || Number(r?.produtoGrupo ?? 0) > 0),
    );
    return [
      ...grupos.map((g) => ({
        rgMaquina: 0,
        produtoGrupo: 0,
        produtoClassificacao: 0,
        produtoItem: 0,
        equipamentoGrupo: g,
        equipamentoCodigo: 0,
      })),
      ...extras,
    ];
  }

  private lerGrupos(rel: Prisma.JsonValue): number[] {
    const lista = (Array.isArray(rel) ? rel : []) as Relacionamento[];
    return [...new Set(lista.map((r) => Number(r?.equipamentoGrupo ?? 0)).filter((g) => g > 0))];
  }

  private lerMps(raw: Prisma.JsonValue) {
    const lista = (Array.isArray(raw) ? raw : []) as MpJson[];
    return lista
      .map((m) => ({
        classeLetra: String(m?.classeLetra ?? '').trim().toUpperCase(),
        classeNumero: Number(m?.classeNumero ?? 0),
        itemCodigo: Number(m?.itemCodigo ?? 0),
      }))
      .filter((m) => /^[A-Z]$/.test(m.classeLetra) && m.itemCodigo > 0);
  }

  /** Processos cuja operação usa a ferramenta (PROC-OP-FERR fica no 1º slot de equipamentosTab). */
  private async processosQueUsam(f: Ferramenta) {
    const rows = await this.prisma.$queryRaw<Array<{ id: number; produtoCodigo: string; numeroOperacao: number }>>`
      SELECT p.id, p."produtoCodigo", o."numeroOperacao"
      FROM "ProcessoOperacao" o
      JOIN "ProcessoProdutivo" p ON p.id = o."processoId"
      WHERE o."equipamentosTab"->0->>'ferramentaFabrica' = ${f.fabrica}
        AND trim(o."equipamentosTab"->0->>'ferramentaNumero') = ${f.numero}
        AND coalesce((o."equipamentosTab"->0->>'ferramentaMatricula')::int, 0) = ${f.matricula}
      ORDER BY p."produtoCodigo", o."numeroOperacao"
      LIMIT 200`;
    return rows;
  }
}
