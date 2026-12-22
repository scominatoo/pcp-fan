import { Module } from '@nestjs/common';
import { LegadoController } from './legado.controller';
import { LegadoService } from './legado.service';

@Module({
  controllers: [LegadoController],
  providers: [LegadoService],
})
export class LegadoModule {}
