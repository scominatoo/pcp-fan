import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const HORA = /^([01]?\d|2[0-3]):[0-5]\d$/;
const MSG_HORA = 'use HH:MM';

/** Um dia do TAB-HOR-TRAB (dia 1 = segunda). Horários "HH:MM"; vazio = sem turno. */
export class HorarioDiaDto {
  @IsInt()
  @Min(1)
  @Max(7)
  dia: number;

  @IsOptional() @Matches(HORA, { message: MSG_HORA }) entrada?: string;
  @IsOptional() @Matches(HORA, { message: MSG_HORA }) saida?: string;
  @IsOptional() @Matches(HORA, { message: MSG_HORA }) entrada1?: string;
  @IsOptional() @Matches(HORA, { message: MSG_HORA }) saida1?: string;
}

/** Campos do PC1064. Custo por minuto/segundo são calculados (custo/h ÷ 60 e ÷ 3600), como no legado. */
export class CreateEquipamentoDto {
  /** EQPTO-GRUPO 9(02) — precisa existir em grupos (PCPA65I). */
  @IsInt()
  @Min(1)
  @Max(99)
  grupoCodigo: number;

  /** EQPTO-CODIGO 9(04) */
  @IsInt()
  @Min(1)
  @Max(9999)
  codigo: number;

  @IsOptional() @IsString() @MaxLength(30) descricao?: string | null;
  @IsOptional() @IsString() @MaxLength(20) modelo?: string | null;
  @IsOptional() @IsString() @MaxLength(20) marca?: string | null;

  /** EQPTO-ANO 9(02) */
  @IsOptional() @IsInt() @Min(0) @Max(99) ano?: number | null;

  @IsOptional() @IsString() @MaxLength(20) capacidade?: string | null;

  /** EQPTO-QTDE 9(02) */
  @IsOptional() @IsInt() @Min(0) @Max(99) quantidade?: number | null;

  /** EQPTO-CUSTO-H 9(06)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999.99)
  custoHora?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => HorarioDiaDto)
  horarioTrabalho?: HorarioDiaDto[] | null;
}
