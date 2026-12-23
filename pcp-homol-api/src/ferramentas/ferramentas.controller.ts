import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import {
  AtualizarFerramentaDto,
  CriarFerramentaDto,
  ListarFerramentasQueryDto,
} from './dto/salvar-ferramenta.dto';
import { FerramentasService } from './ferramentas.service';
import { RelatorioStatusQueryDto, SalvarStatusFerramentaDto } from './dto/status-ferramenta.dto';
import { StatusFerramentaService } from './status-ferramenta.service';

/** Ferramentas (PC1128 → PC1129 cadastro, PC1130 relatório). */
@Controller('ferramentas')
export class FerramentasController {
  constructor(
    private readonly ferramentas: FerramentasService,
    private readonly status: StatusFerramentaService,
  ) {}

  /** PC1131 — relatório de status no período (antes de :id). */
  @RequirePermission('ferramentas.ver')
  @Get('status')
  relatorioStatus(@Query() q: RelatorioStatusQueryDto) {
    return this.status.relatorio(q);
  }

  @RequirePermission('ferramentas.ver')
  @Get(':id/status')
  listarStatus(@Param('id', ParseIntPipe) id: number, @Query() q: RelatorioStatusQueryDto) {
    return this.status.listar(id, q.inicio, q.fim);
  }

  @RequirePermission('ferramentas.editar')
  @Post(':id/status')
  incluirStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: SalvarStatusFerramentaDto) {
    return this.status.incluir(id, dto);
  }

  @RequirePermission('ferramentas.editar')
  @Patch(':id/status/:statusId')
  alterarStatus(
    @Param('id', ParseIntPipe) id: number,
    @Param('statusId', ParseIntPipe) statusId: number,
    @Body() dto: SalvarStatusFerramentaDto,
  ) {
    return this.status.alterar(id, statusId, dto);
  }

  @RequirePermission('ferramentas.ver')
  @Get()
  findAll(@Query() query: ListarFerramentasQueryDto) {
    return this.ferramentas.findAll(query);
  }

  /** Grupos de equipamento (PCPA65I) para a tela de cadastro. */
  @RequirePermission('ferramentas.criar', 'ferramentas.editar')
  @Get('opcoes')
  opcoes() {
    return this.ferramentas.opcoes();
  }

  @RequirePermission('ferramentas.ver')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ferramentas.findOne(id);
  }

  @RequirePermission('ferramentas.criar')
  @Post()
  create(@Body() dto: CriarFerramentaDto) {
    return this.ferramentas.create(dto);
  }

  @RequirePermission('ferramentas.editar')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarFerramentaDto) {
    return this.ferramentas.update(id, dto);
  }

  @RequirePermission('ferramentas.excluir')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ferramentas.remove(id);
  }
}
