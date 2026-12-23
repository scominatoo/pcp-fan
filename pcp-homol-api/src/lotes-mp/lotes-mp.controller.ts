import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import {
  AtualizarLoteMpDto,
  CriarLoteMpDto,
  EmissaoLotesQueryDto,
  ListarLotesQueryDto,
  MovimentoLoteDto,
  ProximoNumeroQueryDto,
  RelatorioMovimentosQueryDto,
} from './dto/lote-mp.dto';
import { LotesMpService } from './lotes-mp.service';

/** Lotes de MP/componente — NRMP (PC1073 cadastro, PC1076 baixa/retorno por lote). */
@Controller('lotes-mp')
export class LotesMpController {
  constructor(private readonly lotes: LotesMpService) {}

  @RequirePermission('lotes_mp.ver')
  @Get()
  findAll(@Query() q: ListarLotesQueryDto) {
    return this.lotes.findAll(q);
  }

  @RequirePermission('lotes_mp.criar')
  @Get('proximo-numero')
  proximoNumero(@Query() q: ProximoNumeroQueryDto) {
    return this.lotes.proximoNumero(q.letra);
  }

  @RequirePermission('lotes_mp.ver')
  @Get('movimentos')
  relatorioMovimentos(@Query() q: RelatorioMovimentosQueryDto) {
    return this.lotes.relatorioMovimentos(q);
  }

  @RequirePermission('lotes_mp.ver')
  @Get('emissao')
  emissao(@Query() q: EmissaoLotesQueryDto) {
    return this.lotes.emissao(q);
  }

  @RequirePermission('lotes_mp.ver')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.lotes.findOne(id);
  }

  @RequirePermission('lotes_mp.criar')
  @Post()
  create(@Body() dto: CriarLoteMpDto) {
    return this.lotes.create(dto);
  }

  @RequirePermission('lotes_mp.editar')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarLoteMpDto) {
    return this.lotes.update(id, dto);
  }

  @RequirePermission('lotes_mp.excluir')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.lotes.remove(id);
  }

  @RequirePermission('lotes_mp.movimentar')
  @Post(':id/movimentos')
  movimentar(@Param('id', ParseIntPipe) id: number, @Body() dto: MovimentoLoteDto) {
    return this.lotes.movimentar(id, dto);
  }
}
