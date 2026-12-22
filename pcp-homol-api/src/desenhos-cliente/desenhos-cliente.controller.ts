import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { DesenhosClienteService } from './desenhos-cliente.service';

@Controller('desenhos-cliente')
export class DesenhosClienteController {
  constructor(private readonly desenhos: DesenhosClienteService) {}

  @RequirePermission('clientes.ver')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.desenhos.findAll(query);
  }
}
