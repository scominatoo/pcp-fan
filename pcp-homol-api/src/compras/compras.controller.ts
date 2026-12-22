import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { ComprasService } from './compras.service';

@Controller('compras')
@RequirePermission('compras.ver')
export class ComprasController {
  constructor(private readonly compras: ComprasService) {}

  @Get('pedidos')
  listarPedidos(@Query() query: PaginationQueryDto) {
    return this.compras.listarPedidos(query);
  }

  @Get('pedidos/:id')
  obterPedido(@Param('id', ParseIntPipe) id: number) {
    return this.compras.obterPedido(id);
  }

  @Get('fornecedores')
  listarFornecedores(@Query() query: PaginationQueryDto) {
    return this.compras.listarFornecedores(query);
  }

  @Get('fornecedores/:id')
  obterFornecedor(@Param('id', ParseIntPipe) id: number) {
    return this.compras.obterFornecedor(id);
  }

  @Get('requisicoes')
  listarRequisicoes() {
    return this.compras.listarRequisicoes();
  }

  @Get('entradas-mp')
  listarEntradasMp(@Query() query: PaginationQueryDto) {
    return this.compras.listarEntradasMp(query);
  }

  @Get('transportadoras')
  listarTransportadoras(@Query() query: PaginationQueryDto) {
    return this.compras.listarTransportadoras(query);
  }
}
