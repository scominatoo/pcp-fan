import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** Grupo de equipamento (PC1065 / PCPA65I). */
export class CriarGrupoEquipamentoDto {
  /** GR-EQPTO-CODIGO 9(02) */
  @IsInt()
  @Min(1)
  @Max(99)
  codigo: number;

  @IsOptional() @IsString() @MaxLength(25) descricao?: string | null;
}

export class AtualizarGrupoEquipamentoDto {
  @IsOptional() @IsString() @MaxLength(25) descricao?: string | null;
}
