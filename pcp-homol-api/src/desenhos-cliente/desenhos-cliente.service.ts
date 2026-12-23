import {
  Logger,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginateParams, paginated } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarDesenhoDto, CriarDesenhoDto, IncluirMpPecaDto } from './dto/salvar-desenho.dto';

const texto = (v: string | null | undefined) => (v == null ? v : v.trim() || null);
const data = (v: string | null | undefined) => (v == null ? v : new Date(`${v.slice(0, 10)}T00:00:00Z`));

/** Desenhos do cliente — PCPA106I (PC1106): consulta e cadastro. */
@Injectable()
export class DesenhosClienteService {
  private readonly logger = new Logger(DesenhosClienteService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── PC1055 — zeramento de estoque ─────────────────────────────────────────

  /** Desenhos que o zeramento altera (estoque ≠ 0 ou alguma data de última entrada/saída). */
  private readonly ondeZerar: Prisma.DesenhoClienteWhereInput = {
    OR: [
      { qtdeEstoque: { not: 0 } },
      { dataUltimaEntrada: { not: null } },
      { dataUltimaSaida: { not: null } },
    ],
  };

  async previaZerarEstoque() {
    const [total, itens] = await Promise.all([
      this.prisma.desenhoCliente.count(),
      this.prisma.desenhoCliente.findMany({
        where: this.ondeZerar,
        orderBy: { desenhoCliente: 'asc' },
        select: {
          desenhoCliente: true,
          descricao: true,
          unidade: true,
          qtdeEstoque: true,
          dataUltimaEntrada: true,
          dataUltimaSaida: true,
        },
      }),
    ]);
    return { total, afetados: itens.length, itens };
  }

  /**
   * Como o PC1055 (030-CONVERTENDO): em todos os desenhos, D-QTDE-EM-ESTOQUE = 0 e as datas de
   * última entrada e saída zeradas. Não tem volta — a tela oferece a planilha da prévia antes.
   */
  async zerarEstoque(usuario: string) {
    const r = await this.prisma.desenhoCliente.updateMany({
      where: this.ondeZerar,
      data: { qtdeEstoque: 0, dataUltimaEntrada: null, dataUltimaSaida: null },
    });
    this.logger.warn(`PC1055: estoque de ${r.count} desenho(s) zerado por ${usuario}`);
    return { alterados: r.count };
  }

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

  async findOne(id: number) {
    const desenho = await this.prisma.desenhoCliente.findUnique({ where: { id } });
    if (!desenho) throw new NotFoundException(`Desenho ${id} não encontrado`);
    const processo = await this.prisma.processoProdutivo.findUnique({
      where: { produtoCodigo: desenho.desenhoCliente },
      select: { id: true },
    });
    return { ...desenho, processoId: processo?.id ?? null };
  }

  async create(dto: CriarDesenhoDto) {
    const codigo = dto.desenhoCliente.trim();
    const existente = await this.prisma.desenhoCliente.findFirst({
      where: { desenhoCliente: { equals: codigo, mode: 'insensitive' } },
      select: { id: true, desenhoCliente: true },
    });
    if (existente) {
      throw new ConflictException(`Desenho ${existente.desenhoCliente} já cadastrado (id ${existente.id})`);
    }
    const criado = await this.prisma.desenhoCliente.create({
      data: { desenhoCliente: codigo, ...this.campos(dto) },
    });
    return this.findOne(criado.id);
  }

  async update(id: number, dto: AtualizarDesenhoDto) {
    await this.findOne(id);
    await this.prisma.desenhoCliente.update({ where: { id }, data: this.campos(dto) });
    return this.findOne(id);
  }

  /**
   * O legado apaga sem conferir nada. Aqui recusa desenho com processo ou OP: o processo
   * ficaria sem desenho (e não se abre OP sem desenho com amostra aprovada).
   */
  async remove(id: number) {
    const desenho = await this.findOne(id);
    const ops = await this.prisma.ordemProducao.count({ where: { produtoCodigo: desenho.desenhoCliente } });
    const uso = [desenho.processoId && 'processo produtivo', ops && `${ops} ordens de produção`].filter(Boolean);
    if (uso.length) {
      throw new BadRequestException(`Desenho em uso (${uso.join(', ')}) não pode ser excluído`);
    }
    await this.prisma.desenhoCliente.delete({ where: { id } });
    return { ok: true };
  }

  // --- PC1103: peças × MP (PCPA103I) ---------------------------------------

  /** MPs ligadas ao desenho — usadas na emissão da OP como sugestão de requisição. */
  async listarMps(id: number) {
    const desenho = await this.findOne(id);
    const pecas = await this.prisma.materiaPrimaPeca.findMany({
      where: { produtoCodigo: desenho.desenhoCliente },
      include: { materiaPrima: { select: { id: true, descricao: true, unidade: true } } },
      orderBy: [{ classeLetra: 'asc' }, { classeNumero: 'asc' }, { itemCodigo: 'asc' }],
    });
    return pecas.map((p) => ({
      id: p.id,
      codigo: `${p.classeLetra}${String(p.classeNumero).padStart(2, '0')}${String(p.itemCodigo).padStart(5, '0')}`,
      classeLetra: p.classeLetra,
      classeNumero: p.classeNumero,
      itemCodigo: p.itemCodigo,
      materiaPrimaId: p.materiaPrima?.id ?? null,
      descricao: p.materiaPrima?.descricao ?? null,
      unidade: p.materiaPrima?.unidade ?? null,
    }));
  }

  /** PC1103 INCLUSAO: desenho e MP precisam existir; repetir não duplica. */
  async incluirMp(id: number, dto: IncluirMpPecaDto) {
    const desenho = await this.findOne(id);
    const letra = dto.classeLetra.toUpperCase();
    const codigo = `${letra}${String(dto.classeNumero).padStart(2, '0')}${String(dto.itemCodigo).padStart(5, '0')}`;
    const mp = await this.prisma.materiaPrima.findFirst({
      where: { classeLetra: letra, classeNumero: dto.classeNumero, itemCodigo: dto.itemCodigo },
      select: { id: true },
    });
    if (!mp) throw new BadRequestException(`MP ${codigo} não cadastrada`);
    const produto = await this.prisma.produto.findFirst({
      where: { desenhoCliente: { equals: desenho.desenhoCliente, mode: 'insensitive' } },
      select: { id: true },
    });
    await this.prisma.materiaPrimaPeca.upsert({
      where: {
        produtoCodigo_classeLetra_classeNumero_itemCodigo: {
          produtoCodigo: desenho.desenhoCliente,
          classeLetra: letra,
          classeNumero: dto.classeNumero,
          itemCodigo: dto.itemCodigo,
        },
      },
      create: {
        produtoCodigo: desenho.desenhoCliente,
        produtoId: produto?.id ?? null,
        classeLetra: letra,
        classeNumero: dto.classeNumero,
        itemCodigo: dto.itemCodigo,
        materiaPrimaId: mp.id,
      },
      update: { materiaPrimaId: mp.id },
    });
    return this.listarMps(id);
  }

  /** PC1103 EXCLUSAO. OPs já emitidas guardam as próprias requisições. */
  async excluirMp(id: number, pecaId: number) {
    const desenho = await this.findOne(id);
    const peca = await this.prisma.materiaPrimaPeca.findUnique({ where: { id: pecaId } });
    if (!peca || peca.produtoCodigo !== desenho.desenhoCliente) {
      throw new NotFoundException(`Vínculo ${pecaId} não pertence ao desenho ${desenho.desenhoCliente}`);
    }
    await this.prisma.materiaPrimaPeca.delete({ where: { id: pecaId } });
    return this.listarMps(id);
  }

  private campos(dto: AtualizarDesenhoDto): Omit<Prisma.DesenhoClienteCreateInput, 'desenhoCliente'> {
    return {
      sufixo: texto(dto.sufixo),
      descricao: texto(dto.descricao),
      unidade: texto(dto.unidade)?.toUpperCase() ?? texto(dto.unidade),
      qtdeMinEstoque: dto.qtdeMinEstoque,
      qtdeMaxEstoque: dto.qtdeMaxEstoque,
      qtdeEstoque: dto.qtdeEstoque,
      dataUltimaEntrada: data(dto.dataUltimaEntrada),
      dataUltimaSaida: data(dto.dataUltimaSaida),
      amostra: texto(dto.amostra),
      dataAmostra: data(dto.dataAmostra),
    };
  }
}
