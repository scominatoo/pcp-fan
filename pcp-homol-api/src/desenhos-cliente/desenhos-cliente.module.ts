import { Module } from '@nestjs/common';
import { DesenhosClienteController } from './desenhos-cliente.controller';
import { DesenhosClienteService } from './desenhos-cliente.service';

@Module({
  controllers: [DesenhosClienteController],
  providers: [DesenhosClienteService],
})
export class DesenhosClienteModule {}
