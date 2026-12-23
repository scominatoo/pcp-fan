import { PartialType, OmitType } from '@nestjs/mapped-types';
import {
  IsDateString,
  IsInt,
  Matches,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** Campos do PCPA106I digitados no PC1106. */
export class CriarDesenhoDto {
  /** D-DESENHO-CLIENTE — chave; não muda depois de gravado. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  desenhoCliente: string;

  /** D-SUFIXO (F2 no legado abre a busca de clientes) */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sufixo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  descricao?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  unidade?: string | null;

  /** D-QTDE-MIN-ESTOQUE 9(06)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999.999)
  qtdeMinEstoque?: number | null;

  /** D-QTDE-MAX-ESTOQUE 9(06)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999.999)
  qtdeMaxEstoque?: number | null;

  /** D-QTDE-EM-ESTOQUE S9(06)V999 — aceita negativo, como o legado */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(-999999.999)
  @Max(999999.999)
  qtdeEstoque?: number | null;

  @IsOptional()
  @IsDateString({ strict: true })
  dataUltimaEntrada?: string | null;

  @IsOptional()
  @IsDateString({ strict: true })
  dataUltimaSaida?: string | null;

  /** D-AMOSTRA — em branco = amostra não aprovada (o PC1028 recusa abrir OP). */
  @IsOptional()
  @IsString()
  @MaxLength(8)
  amostra?: string | null;

  @IsOptional()
  @IsDateString({ strict: true })
  dataAmostra?: string | null;
}

export class AtualizarDesenhoDto extends PartialType(OmitType(CriarDesenhoDto, ['desenhoCliente'] as const)) {}

/** PC1103 — MP ligada à peça (PCPA103I). */
export class IncluirMpPecaDto {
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

/** PC1055 — confirmação explícita: o texto precisa ser exatamente "ZERAR". */
export class ZerarEstoqueDto {
  @IsString()
  @Matches(/^ZERAR$/, { message: 'Para confirmar, envie confirmacao = "ZERAR"' })
  confirmacao: string;
}
