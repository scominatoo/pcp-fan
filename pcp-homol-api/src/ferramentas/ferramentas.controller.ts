import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import {
  AtualizarFerramentaDto,
  CriarFerramentaDto,
  ListarFerramentasQueryDto,
} from './dto/salvar-ferramenta.dto';
import { FerramentasService } from './ferramentas.service';

/** Ferramentas (PC1128 → PC1129 cadastro, PC1130 relatório). */
@Controller('ferramentas')
export class FerramentasController {
  constructor(private readonly ferramentas: FerramentasService) {}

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
