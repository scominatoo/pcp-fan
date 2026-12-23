import { IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

/** SF-STATUS — PM pronto montado, PP pronto prateleira, M manutenção, '' sem status (PC1131 TIPO-STATUS). */
export const STATUS_FERRAMENTA = { PM: 'Pronto montado', PP: 'Pronto prateleira', M: 'Manutenção' } as const;

/** Lançamento de status (PC1131 inclusão/alteração). */
export class SalvarStatusFerramentaDto {
  @IsString()
  @IsIn(['PM', 'PP', 'M', ''], { message: 'status deve ser PM, PP, M ou vazio' })
  status: string;

  /** SF-DATA (AAAA-MM-DD). O legado sugeria hoje. */
  @IsDateString()
  data: string;

  /** SF-HORA (HH:MM ou HH:MM:SS). O legado sugeria a hora atual. */
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'hora deve ser HH:MM ou HH:MM:SS' })
  hora: string;

  @IsOptional() @IsString() @MaxLength(50) observacao?: string | null;

  /** SF-OP 9(08) — precisa existir. */
  @IsOptional() @IsInt() @Min(1) @Max(99999999) op?: number | null;

  /** SF-PECAS 9(07) — só com OP (INCLUSAO20). */
  @IsOptional() @IsInt() @Min(0) @Max(9999999) pecas?: number | null;
}

export class RelatorioStatusQueryDto {
  @IsOptional() @IsString() @MaxLength(1) fabrica?: string;
  @IsOptional() @IsDateString() inicio?: string;
  @IsOptional() @IsDateString() fim?: string;
}
