import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

/** Lote de MP/componente — NRMP (PC1073 / PCPA73I). */
export class CriarLoteMpDto {
  /** NRMP-LETRA X(02) */
  @IsString()
  @Matches(/^[A-Za-z0-9 ]{1,2}$/, { message: 'letra: 1 ou 2 caracteres' })
  letra: string;

  /** NRMP-NUMERO 9(06) — se omitido, usa o próximo livre da letra (BUSCA-NUMERO-NRMP). */
  @IsOptional() @IsInt() @Min(1) @Max(999999) numero?: number;

  /** NRMP-LETRA2 X(02) */
  @IsOptional() @IsString() @MaxLength(2) letra2?: string;

  /** NRMP-FORNECEDOR 9(05) — obrigatório e cadastrado. */
  @IsInt() @Min(1) @Max(99999) fornecedorCodigo: number;

  /** NRMP-NOTA 9(08) — obrigatória. */
  @IsInt() @Min(1) @Max(99999999) nota: number;

  @IsOptional() @IsString() @MaxLength(2) serie?: string | null;

  /** NRMP-DATA — obrigatória. */
  @IsDateString() dataEntrada: string;

  @IsOptional() @IsString() @MaxLength(10) corrida?: string | null;

  /** NRMP-PRIMA — obrigatória e cadastrada. */
  @IsString() @Matches(/^[A-Za-z]$/) classeLetra: string;
  @IsInt() @Min(0) @Max(99) classeNumero: number;
  @IsInt() @Min(1) @Max(99999) itemCodigo: number;

  /** NRMP-QTDE 9(06)V999 — obrigatória. */
  @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) @Max(999999.999) quantidade: number;

  /** NRMP-OF X(15) */
  @IsOptional() @IsString() @MaxLength(15) ofCodigo?: string | null;
}

/** A chave (letra/número/letra2) não muda — como no PC1073 (alteração lê pela chave). */
export class AtualizarLoteMpDto extends PartialType(OmitType(CriarLoteMpDto, ['letra', 'numero', 'letra2'] as const)) {}

export class ListarLotesQueryDto extends PaginationQueryDto {
  /** PC1085: lotes de uma MP (código letra+classe+item, ex.: P4500387). */
  @IsOptional() @Matches(/^[A-Za-z]\d{2}\d{5}$/, { message: 'MP: letra + classe (2) + item (5), ex.: P4500387' }) mp?: string;
  /** PC1085 opção 1: só lotes com saldo (em aberto). */
  @IsOptional() @Transform(({ value }) => value === true || value === 'true' || value === '1') @IsBoolean() comSaldo?: boolean;
}

/** PC1077: emissão das fichas NRMP de uma faixa de lotes (mesma letra). */
export class EmissaoLotesQueryDto {
  @Matches(/^[A-Za-z0-9]{1,2}-?\d{1,6}$/, { message: 'Lote inicial: letra-número, ex.: S-120' }) de: string;
  @Matches(/^[A-Za-z0-9]{1,2}-?\d{1,6}$/, { message: 'Lote final: letra-número, ex.: S-130' }) ate: string;
}

export class ProximoNumeroQueryDto {
  @IsString() @Matches(/^[A-Za-z0-9 ]{1,2}$/) letra: string;
}

/** Baixa (B) ou retorno (R) de MP por lote — PC1076 / PCPA76I. */
export class MovimentoLoteDto {
  @IsIn(['B', 'R']) tipo: 'B' | 'R';

  /** MV-DATA — o legado sugeria hoje. */
  @IsDateString() data: string;

  /** MV-QTDE S9(06)V99 */
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(999999.99) quantidade: number;

  /** MV-NOTA 9(08) — "Documento" na tela (6 + 2 dígitos). */
  @IsOptional() @IsInt() @Min(0) @Max(99999999) documento?: number | null;
}

export class RelatorioMovimentosQueryDto {
  @IsOptional() @IsIn(['B', 'R']) tipo?: 'B' | 'R';
  @IsOptional() @IsDateString() inicio?: string;
  @IsOptional() @IsDateString() fim?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5000) limit?: number;
  /** PC1085 opção 2: baixas de uma MP. */
  @IsOptional() @Matches(/^[A-Za-z]\d{2}\d{5}$/, { message: 'MP: letra + classe (2) + item (5), ex.: P4500387' }) mp?: string;
}
