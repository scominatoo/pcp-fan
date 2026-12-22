import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FerramentaMpDto {
  @IsString()
  @Matches(/^[A-Za-z]$/, { message: 'classeLetra deve ser uma letra' })
  classeLetra: string;

  @IsInt()
  @Min(0)
  @Max(99)
  classeNumero: number;

  @IsInt()
  @Min(1)
  @Max(99999)
  itemCodigo: number;
}

/** Campos do PCPA129I digitados no PC1129. */
export class CriarFerramentaDto {
  /** FR-FABR — F, D, S, *, … */
  @IsString()
  @Matches(/^\S$/, { message: 'fábrica é um caractere' })
  fabrica: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  numero: string;

  @IsInt()
  @Min(0)
  @Max(99)
  matricula: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99)
  cavidade?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  sufixo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  descricao?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  checkList?: string | null;

  /** FR-LMT-AFIACAO 9(07) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999999)
  limiteAfiacao?: number | null;

  /** FR-PL-CONT-NR 9(08) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99999999)
  plContNr?: number | null;

  /** A tela do PC1129 mostra 10 linhas de MP. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => FerramentaMpDto)
  materiasPrimas?: FerramentaMpDto[];

  /** Grupos de equipamento (PCPA65I) — a tela do PC1129 mostra 8. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(99, { each: true })
  equipamentos?: number[];
}

export class AtualizarFerramentaDto extends PartialType(
  OmitType(CriarFerramentaDto, ['fabrica', 'numero', 'matricula'] as const),
) {}

export class ListarFerramentasQueryDto extends PaginationQueryDto {
  /** PC1130 "por fabricante" */
  @IsOptional()
  @IsString()
  @MaxLength(1)
  fabrica?: string;
}
