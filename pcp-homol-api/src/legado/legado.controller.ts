import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import { LegadoRegistrosQueryDto } from './legado.dto';
import { LegadoService } from './legado.service';

@Controller('legado')
@RequirePermission('legado.ver')
export class LegadoController {
  constructor(private readonly legado: LegadoService) {}

  @Get('arquivos')
  listarArquivos() {
    return this.legado.listarArquivos();
  }

  @Get('registros')
  listarRegistros(@Query() query: LegadoRegistrosQueryDto) {
    return this.legado.listarRegistros(query);
  }
}
