import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

/** MP do processo (PROCESSO-ITENS-PRIMA / COMP-PROCESSO-ITENS-PRIMA). */
export class ProcessoMpDto {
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

  /** PROCESSO-PESO-BRUTO-MP — PIC 9(03)V9(08), peso por peça */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(999.99999999)
  peso?: number | null;
}

/** Ferramenta da operação (PROC-OP-FERR, só no índice 1). */
export class ProcessoFerramentaDto {
  @IsString()
  @MaxLength(1)
  fabrica: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  numero: string;

  @IsInt()
  @Min(0)
  @Max(99)
  matricula: number;
}

/** Operação do roteiro (PCPA70XI). */
export class ProcessoOperacaoDto {
  /** Id da operação já gravada: preserva campos que a tela não edita e pula a revalidação se nada mudou. */
  @IsOptional()
  @IsInt()
  id?: number;

  @IsString()
  @IsNotEmpty({ message: 'descrição da operação é obrigatória' })
  @MaxLength(60)
  descricao: string;

  @IsOptional()
  @IsString()
  @MaxLength(65)
  observacao1?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProcessoFerramentaDto)
  ferramenta?: ProcessoFerramentaDto | null;

  /** Grupos de equipamento (PCPA65I) — o legado digita até 5. */
  @IsArray()
  @ArrayMaxSize(5)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(99, { each: true })
  equipamentos: number[];
}

export class AtualizarProcessoDto {
  /** Até 5 no PCPA70I + 5 no PCPA70C. */
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ProcessoMpDto)
  materiasPrimas: ProcessoMpDto[];

  /** Ordem do array = número da operação (o legado renumera ao incluir/excluir). */
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => ProcessoOperacaoDto)
  operacoes: ProcessoOperacaoDto[];
}

export class CriarProcessoDto extends AtualizarProcessoDto {
  /** PROCESSO-PRODUTO = desenho do cliente (PCPA106I). */
  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  desenho: string;
}

export class BuscarFerramentaQueryDto {
  @IsOptional()
  @IsString()
  search?: string;
}
