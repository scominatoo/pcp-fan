import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const booleano = ({ value }: { value: unknown }) => value === true || value === 'true' || value === '1';

/** PC1079 — filtro opcional pela classe da MP (letra e/ou número). */
export class RelatorioMpComprasQueryDto {
  @IsOptional() @Matches(/^[A-Za-z]$/, { message: 'Classe: uma letra' }) classeLetra?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(99) classeNumero?: number;
}

/** PC1056 — MN = estoque mínimo, MX = estoque máximo. */
export class RelatorioDesenhosMinMaxQueryDto {
  @IsIn(['MN', 'MX'], { message: 'Tipo: MN (mínimo) ou MX (máximo)' }) tipo: 'MN' | 'MX';
}

/** PC1081 — o legado lista todos os desenhos; opcionalmente só os com estoque. */
export class RelatorioDesenhosEstoqueQueryDto {
  @IsOptional() @Transform(booleano) @IsBoolean() somenteComEstoque?: boolean;
}

/** PC1146 — período da abertura da OP (obrigatório) e desenho (opcional). */
export class RelatorioOpPorDesenhoQueryDto {
  @IsDateString({}, { message: 'Informe a data inicial' }) dataInicio: string;
  @IsDateString({}, { message: 'Informe a data final' }) dataFim: string;
  @IsOptional() @IsString() @MaxLength(15) desenho?: string;
}

/** PC1171 — faixa de OPs. */
export class RelatorioOpNecessidadeMpQueryDto {
  @Type(() => Number) @IsInt({ message: 'Informe a OP inicial' }) @Min(1) opInicio: number;
  @Type(() => Number) @IsInt({ message: 'Informe a OP final' }) @Min(1) opFim: number;
}

/** PC1105 — período da programação; atrasos = programações anteriores ainda com saldo. */
export class RelatorioComprasProgramacaoQueryDto {
  @IsDateString({}, { message: 'Informe a data inicial' }) dataInicio: string;
  @IsDateString({}, { message: 'Informe a data final' }) dataFim: string;
  @IsOptional() @Transform(booleano) @IsBoolean() incluirAtrasos?: boolean;
}

const MP_REGEX = /^[A-Za-z]\d{2}\d{5}$/;
const MP_MSG = 'MP: letra + classe (2) + item (5), ex.: P4500387';

/** PC1039 / PC1121 / PC1123 — período opcional (dados antigos) e MP opcional. */
export class RelatorioComprasHistoricoQueryDto {
  @IsOptional() @IsDateString() dataInicio?: string;
  @IsOptional() @IsDateString() dataFim?: string;
  @IsOptional() @Matches(MP_REGEX, { message: MP_MSG }) mp?: string;
}

/** PC1134 — MP obrigatória. */
export class RelatorioUltimaCompraQueryDto {
  @Matches(MP_REGEX, { message: MP_MSG }) mp: string;
}

/** PC1037 / PC1088 — número da requisição (em branco = todas). */
export class RelatorioCotacaoQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) requisicao?: number;
}

/** PC1083 / PC1084 — período opcional. */
export class RelatorioEstoqueHistoricoQueryDto {
  @IsOptional() @IsDateString() dataInicio?: string;
  @IsOptional() @IsDateString() dataFim?: string;
}
