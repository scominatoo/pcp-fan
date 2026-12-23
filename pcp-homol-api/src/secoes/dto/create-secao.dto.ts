import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

/** MAQUINA OCCURS 14 — grupo de equipamento e quantidade de máquinas dele na seção. */
export class SecaoMaquinaDto {
  @IsInt()
  @Min(1)
  @Max(99)
  grupo: number;

  @IsInt()
  @Min(0)
  @Max(99)
  quantidade: number;
}

/** Campos do PC1069. */
export class CreateSecaoDto {
  /** CODIGO 9(03) */
  @IsInt()
  @Min(1)
  @Max(999)
  codigo: number;

  @IsOptional() @IsString() @MaxLength(40) descricao?: string | null;
  @IsOptional() @IsString() @MaxLength(30) responsavel1?: string | null;
  @IsOptional() @IsString() @MaxLength(30) responsavel2?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(14)
  @ValidateNested({ each: true })
  @Type(() => SecaoMaquinaDto)
  maquinas?: SecaoMaquinaDto[];
}
