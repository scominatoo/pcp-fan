import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CreateEquipamentoDto } from './dto/create-equipamento.dto';
import { UpdateEquipamentoDto } from './dto/update-equipamento.dto';
import { AtualizarGrupoEquipamentoDto, CriarGrupoEquipamentoDto } from './dto/salvar-grupo.dto';
import { EquipamentosService } from './equipamentos.service';

@Controller('equipamentos')
export class EquipamentosController {
  constructor(private readonly equipamentosService: EquipamentosService) {}

  @RequirePermission('equipamentos.ver')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.equipamentosService.findAll(query);
  }

  /** Grupos (PCPA65I) — antes de :id para não ser engolido pela rota. */
  @RequirePermission('equipamentos.ver', 'secoes.ver')
  @Get('grupos')
  listarGrupos() {
    return this.equipamentosService.listarGrupos();
  }

  /** Cadastro de grupos (PC1065) — mesmas permissões do cadastro de equipamentos. */
  @RequirePermission('equipamentos.criar')
  @Post('grupos')
  criarGrupo(@Body() dto: CriarGrupoEquipamentoDto) {
    return this.equipamentosService.criarGrupo(dto);
  }

  @RequirePermission('equipamentos.editar')
  @Patch('grupos/:codigo')
  atualizarGrupo(
    @Param('codigo', ParseIntPipe) codigo: number,
    @Body() dto: AtualizarGrupoEquipamentoDto,
  ) {
    return this.equipamentosService.atualizarGrupo(codigo, dto);
  }

  @RequirePermission('equipamentos.excluir')
  @Delete('grupos/:codigo')
  excluirGrupo(@Param('codigo', ParseIntPipe) codigo: number) {
    return this.equipamentosService.excluirGrupo(codigo);
  }

  @RequirePermission('equipamentos.ver')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.equipamentosService.findOne(id);
  }

  @RequirePermission('equipamentos.criar')
  @Post()
  create(@Body() dto: CreateEquipamentoDto) {
    return this.equipamentosService.create(dto);
  }

  @RequirePermission('equipamentos.editar')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEquipamentoDto,
  ) {
    return this.equipamentosService.update(id, dto);
  }

  @RequirePermission('equipamentos.excluir')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.equipamentosService.remove(id);
  }
}
