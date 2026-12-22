import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateSecaoDto } from './create-secao.dto';

/** O código não muda: os processos guardam a seção pelo código. */
export class UpdateSecaoDto extends PartialType(OmitType(CreateSecaoDto, ['codigo'] as const)) {}
