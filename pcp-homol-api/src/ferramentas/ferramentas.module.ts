import { Module } from '@nestjs/common';
import { FerramentasController } from './ferramentas.controller';
import { FerramentasService } from './ferramentas.service';

@Module({
  controllers: [FerramentasController],
  providers: [FerramentasService],
})
export class FerramentasModule {}
