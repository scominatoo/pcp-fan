import { Module } from '@nestjs/common';
import { LotesMpController } from './lotes-mp.controller';
import { LotesMpService } from './lotes-mp.service';

@Module({
  controllers: [LotesMpController],
  providers: [LotesMpService],
})
export class LotesMpModule {}
