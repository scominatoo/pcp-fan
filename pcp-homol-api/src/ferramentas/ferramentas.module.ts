import { Module } from '@nestjs/common';
import { FerramentasController } from './ferramentas.controller';
import { FerramentasService } from './ferramentas.service';
import { StatusFerramentaService } from './status-ferramenta.service';

@Module({
  controllers: [FerramentasController],
  providers: [FerramentasService, StatusFerramentaService],
})
export class FerramentasModule {}
