import { Module } from '@nestjs/common';
import { RelatoriosController } from './relatorios.controller';
import { RelatoriosTabelaService } from './relatorios-tabela.service';
import { RelatoriosService } from './relatorios.service';

@Module({
  controllers: [RelatoriosController],
  providers: [RelatoriosService, RelatoriosTabelaService],
})
export class RelatoriosModule {}
