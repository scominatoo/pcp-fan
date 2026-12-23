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
import { CreateEquipamentoDto, HorarioDiaDto } from './dto/create-equipamento.dto';
import { AtualizarGrupoEquipamentoDto, CriarGrupoEquipamentoDto } from './dto/salvar-grupo.dto';
import { UpdateEquipamentoDto } from './dto/update-equipamento.dto';

@Injectable()
export class EquipamentosService {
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
              modelo: {
                contains: query.search.trim(),
                mode: 'insensitive' as const,
              },
            },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      this.prisma.equipamento.findMany({
        where,
        skip,
        take,
        orderBy: [{ grupoCodigo: 'asc' }, { codigo: 'asc' }],
      }),
      this.prisma.equipamento.count({ where }),
    ]);

    return paginated(rows, total, page, limit);
  }

  listarGrupos() {
    return this.prisma.equipamentoGrupo.findMany({
      where: { eqptoCodigo: { not: null } },
      orderBy: { eqptoCodigo: 'asc' },
      select: { eqptoCodigo: true, eqptoDescricao: true },
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.equipamento.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Equipamento ${id} não encontrado`);
    }
    return item;
  }

  async create(dto: CreateEquipamentoDto) {
    await this.exigirGrupo(dto.grupoCodigo);
    const existente = await this.prisma.equipamento.findUnique({
      where: { grupoCodigo_codigo: { grupoCodigo: dto.grupoCodigo, codigo: dto.codigo } },
    });
    if (existente) {
      throw new ConflictException(
        `Equipamento ${dto.grupoCodigo}-${dto.codigo} já cadastrado (id ${existente.id})`,
      );
    }
    return this.prisma.equipamento.create({
      data: { grupoCodigo: dto.grupoCodigo, codigo: dto.codigo, ...this.campos(dto) },
    });
  }

  async update(id: number, dto: UpdateEquipamentoDto) {
    await this.findOne(id);
    return this.prisma.equipamento.update({ where: { id }, data: this.campos(dto) });
  }

  /** Recusa se a máquina aparece em OP (roteiro ou baixa): o histórico perderia a descrição. */
  async remove(id: number) {
    const e = await this.findOne(id);
    const chave = { equipamentoGrupo: e.grupoCodigo, equipamentoCodigo: e.codigo };
    const [emOps, emBaixas] = await Promise.all([
      this.prisma.ordemProducaoOperacao.count({ where: chave }),
      this.prisma.ordemProducaoBaixaOperacao.count({ where: chave }),
    ]);
    if (emOps + emBaixas > 0) {
      throw new BadRequestException(
        `Equipamento ${e.grupoCodigo}-${e.codigo} aparece em ${emOps} operação(ões) de OP e ${emBaixas} baixa(s); não pode ser excluído`,
      );
    }
    await this.prisma.equipamento.delete({ where: { id } });
    return { ok: true };
  }

  // ── Grupos (PC1065 / PCPA65I) ─────────────────────────────────────────────

  async criarGrupo(dto: CriarGrupoEquipamentoDto) {
    const existente = await this.prisma.equipamentoGrupo.findFirst({ where: { eqptoCodigo: dto.codigo } });
    if (existente) {
      throw new ConflictException(`Grupo ${dto.codigo} já cadastrado`);
    }
    const g = await this.prisma.equipamentoGrupo.create({
      data: { eqptoCodigo: dto.codigo, eqptoDescricao: limpar(dto.descricao) },
    });
    return { eqptoCodigo: g.eqptoCodigo, eqptoDescricao: g.eqptoDescricao };
  }

  async atualizarGrupo(codigo: number, dto: AtualizarGrupoEquipamentoDto) {
    const g = await this.acharGrupo(codigo);
    const salvo = await this.prisma.equipamentoGrupo.update({
      where: { id: g.id },
      data: { eqptoDescricao: limpar(dto.descricao) },
    });
    return { eqptoCodigo: salvo.eqptoCodigo, eqptoDescricao: salvo.eqptoDescricao };
  }

  /**
   * O PC1065 excluía sem conferir nada; aqui recusa se o grupo ainda é usado
   * (equipamentos, seções, ferramentas ou processos), senão a validação do processo quebraria.
   */
  async excluirGrupo(codigo: number) {
    const g = await this.acharGrupo(codigo);
    const [equipamentos, usos] = await Promise.all([
      this.prisma.equipamento.count({ where: { grupoCodigo: codigo } }),
      this.prisma.$queryRaw<Array<{ secoes: bigint; ferramentas: bigint; processos: bigint }>>`
        SELECT
          (SELECT count(*) FROM "Secao" s
             WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(s.maquinas) = 'array' THEN s.maquinas ELSE '[]'::jsonb END) m
                           WHERE (m->>'grupoMaq')::int = ${codigo})) AS secoes,
          (SELECT count(*) FROM "Ferramenta" f
             WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(f.relacionamentos) = 'array' THEN f.relacionamentos ELSE '[]'::jsonb END) r
                           WHERE (r->>'equipamentoGrupo')::int = ${codigo})) AS ferramentas,
          (SELECT count(DISTINCT o."processoId") FROM "ProcessoOperacao" o
             WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o."equipamentosTab") = 'array' THEN o."equipamentosTab" ELSE '[]'::jsonb END) t
                           WHERE (t->>'equipamentoGrupo')::int = ${codigo})) AS processos`,
    ]);
    const u = usos[0];
    const partes = [
      equipamentos ? `${equipamentos} equipamento(s)` : null,
      Number(u.secoes) ? `${u.secoes} seção(ões)` : null,
      Number(u.ferramentas) ? `${u.ferramentas} ferramenta(s)` : null,
      Number(u.processos) ? `${u.processos} processo(s)` : null,
    ].filter(Boolean);
    if (partes.length) {
      throw new BadRequestException(`Grupo ${codigo} ainda é usado em ${partes.join(', ')}; não pode ser excluído`);
    }
    await this.prisma.equipamentoGrupo.delete({ where: { id: g.id } });
    return { ok: true };
  }

  private async acharGrupo(codigo: number) {
    const g = await this.prisma.equipamentoGrupo.findFirst({ where: { eqptoCodigo: codigo } });
    if (!g) throw new NotFoundException(`Grupo de equipamento ${codigo} não encontrado`);
    return g;
  }

  private async exigirGrupo(codigo: number) {
    const g = await this.prisma.equipamentoGrupo.findFirst({ where: { eqptoCodigo: codigo } });
    if (!g) throw new BadRequestException(`Grupo de equipamento ${codigo} não cadastrado`);
  }

  private campos(dto: UpdateEquipamentoDto): Omit<Prisma.EquipamentoCreateInput, 'grupoCodigo' | 'codigo'> {
    const data: Omit<Prisma.EquipamentoCreateInput, 'grupoCodigo' | 'codigo'> = {};
    for (const c of ['descricao', 'modelo', 'marca', 'capacidade'] as const) {
      if (dto[c] !== undefined) data[c] = limpar(dto[c]);
    }
    if (dto.ano !== undefined) data.ano = dto.ano;
    if (dto.quantidade !== undefined) data.quantidade = dto.quantidade;
    if (dto.custoHora !== undefined) {
      // COMPUTE sem ROUNDED: trunca em 2 casas, como o PC1064.
      const trunca = (v: number) => Math.floor(v * 100 + 1e-9) / 100;
      const h = dto.custoHora;
      data.custoHora = h;
      data.custoM = h == null ? null : trunca(h / 60);
      data.custoS = h == null ? null : trunca(h / 3600);
    }
    if (dto.horarioTrabalho !== undefined) {
      data.horarioTrabalho = dto.horarioTrabalho?.length
        ? (paraTabHorTrab(dto.horarioTrabalho) as Prisma.InputJsonValue)
        : Prisma.DbNull;
    }
    return data;
  }
}

const limpar = (v: string | null | undefined) => (v == null ? null : v.trim() || null);

/**
 * Converte para o formato migrado do TAB-HOR-TRAB: { ocorrencia, hrEnt, mnEnt, … } em texto,
 * sem os campos zerados (é como a migração grava). Dias sem nenhum horário ficam de fora.
 */
function paraTabHorTrab(dias: HorarioDiaDto[]) {
  const vistos = new Set<number>();
  const saida: Record<string, string | number>[] = [];
  for (const d of [...dias].sort((a, b) => a.dia - b.dia)) {
    if (vistos.has(d.dia)) {
      throw new BadRequestException(`Horário: dia ${d.dia} repetido`);
    }
    vistos.add(d.dia);
    const item: Record<string, string | number> = { ocorrencia: d.dia };
    const pares = [
      ['Ent', d.entrada],
      ['Sai', d.saida],
      ['Ent1', d.entrada1],
      ['Sai1', d.saida1],
    ] as const;
    for (const [suf, hhmm] of pares) {
      if (!hhmm) continue;
      const [h, m] = hhmm.split(':').map(Number);
      if (h) item[`hr${suf}`] = String(h);
      if (m) item[`mn${suf}`] = String(m);
    }
    if (Object.keys(item).length > 1) saida.push(item);
  }
  return saida;
}
