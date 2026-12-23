import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { AuthRequest } from '../auth/auth-user';
import { RequirePermission } from '../auth/require-permission.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { DesenhosClienteService } from './desenhos-cliente.service';
import { AtualizarDesenhoDto, CriarDesenhoDto, IncluirMpPecaDto, ZerarEstoqueDto } from './dto/salvar-desenho.dto';

/** Cadastro de desenho do cliente (PC1106 / PCPA106I). */
@Controller('desenhos-cliente')
export class DesenhosClienteController {
  constructor(private readonly desenhos: DesenhosClienteService) {}

  @RequirePermission('desenhos_cliente.ver', 'clientes.ver')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.desenhos.findAll(query);
  }

  /** PC1055 — prévia do zeramento: quantos desenhos mudam e os valores atuais (para guardar antes). */
  @RequirePermission('desenhos_cliente.zerar_estoque')
  @Get('zerar-estoque')
  previaZerarEstoque() {
    return this.desenhos.previaZerarEstoque();
  }

  /** PC1055 — zera estoque e datas de última entrada/saída de todos os desenhos. */
  @RequirePermission('desenhos_cliente.zerar_estoque')
  @Post('zerar-estoque')
  zerarEstoque(@Body() _dto: ZerarEstoqueDto, @Req() req: AuthRequest) {
    return this.desenhos.zerarEstoque(req.user?.username ?? '?');
  }

  @RequirePermission('desenhos_cliente.ver', 'clientes.ver')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.desenhos.findOne(id);
  }

  /** PC1103 — consulta de peças × MP */
  @RequirePermission('desenhos_cliente.ver', 'clientes.ver')
  @Get(':id/materias-primas')
  listarMps(@Param('id', ParseIntPipe) id: number) {
    return this.desenhos.listarMps(id);
  }

  @RequirePermission('desenhos_cliente.editar')
  @Post(':id/materias-primas')
  incluirMp(@Param('id', ParseIntPipe) id: number, @Body() dto: IncluirMpPecaDto) {
    return this.desenhos.incluirMp(id, dto);
  }

  @RequirePermission('desenhos_cliente.editar')
  @Delete(':id/materias-primas/:pecaId')
  excluirMp(@Param('id', ParseIntPipe) id: number, @Param('pecaId', ParseIntPipe) pecaId: number) {
    return this.desenhos.excluirMp(id, pecaId);
  }

  @RequirePermission('desenhos_cliente.criar')
  @Post()
  create(@Body() dto: CriarDesenhoDto) {
    return this.desenhos.create(dto);
  }

  @RequirePermission('desenhos_cliente.editar')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarDesenhoDto) {
    return this.desenhos.update(id, dto);
  }

  @RequirePermission('desenhos_cliente.excluir')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.desenhos.remove(id);
  }
}
