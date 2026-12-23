import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateEquipamentoDto } from './create-equipamento.dto';

/** A chave (grupo + código) não muda: excluir e incluir de novo, como no PC1064. */
export class UpdateEquipamentoDto extends PartialType(
  OmitType(CreateEquipamentoDto, ['grupoCodigo', 'codigo'] as const),
) {}
