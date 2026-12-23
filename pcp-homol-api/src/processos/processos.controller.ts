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
import {
  AtualizarProcessoDto,
  BuscarFerramentaQueryDto,
  CriarProcessoDto,
} from './dto/salvar-processo.dto';
import { ProcessosService } from './processos.service';

/** Cadastro de processo produtivo (PC1070): roteiro de operações e MPs por desenho. */
@Controller('processos')
export class ProcessosController {
  constructor(private readonly processosService: ProcessosService) {}

  @RequirePermission('processos.ver')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.processosService.findAll(query);
  }

  @RequirePermission('processos.criar', 'processos.editar')
  @Get('opcoes')
  opcoes() {
    return this.processosService.opcoes();
  }

  @RequirePermission('processos.criar', 'processos.editar')
  @Get('ferramentas')
  buscarFerramentas(@Query() query: BuscarFerramentaQueryDto) {
    return this.processosService.buscarFerramentas(query.search);
  }

  @RequirePermission('processos.ver')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.processosService.findOne(id);
  }

  @RequirePermission('processos.criar')
  @Post()
  create(@Body() dto: CriarProcessoDto) {
    return this.processosService.create(dto);
  }

  @RequirePermission('processos.editar')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarProcessoDto) {
    return this.processosService.update(id, dto);
  }

  @RequirePermission('processos.excluir')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.processosService.remove(id);
  }
}
