import {
  IsInt,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateMateriaPrimaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1)
  classeLetra: string;

  @IsInt()
  @Min(0)
  @Max(99)
  classeNumero: number;

  @IsInt()
  @Min(1)
  @Max(99999)
  itemCodigo: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  descricao: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  unidade?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  qualidade?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  dureza?: string;

  // --- Dimensões e tolerâncias (PCPA22I / PCPA22II) ---

  /** PIC 9(03)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999.99)
  espessura?: number;

  /** PIC 9(01)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9.99)
  espessuraTolMais?: number;

  /** PIC 9(01)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9.99)
  espessuraTolMenos?: number;

  /** PIC 9(05)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(99999.999)
  largura?: number;

  /** PIC 9(01)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9.99)
  larguraTolMais?: number;

  /** PIC 9(01)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9.99)
  larguraTolMenos?: number;

  /** PIC 9(05) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99999)
  comprimento?: number;

  /** PIC 9(02)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99.99)
  comprimentoTolMax?: number;

  /** PIC 9(02)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99.99)
  comprimentoTolMin?: number;

  // --- Rolo ---

  /** PIC S9(02) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99)
  qtdeRolos?: number;

  /** PIC 9(04)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(9999.999)
  pesoBruto?: number;

  /** PIC 9(05)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999.99)
  roloDiametroExterno?: number;

  /** PIC 9(05)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999.99)
  roloDiametroInterno?: number;

  /** PIC 9(04)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999.99)
  roloPeso?: number;

  // --- Estoque (quantidade e datas de entrada/saída só mudam por movimentação) ---

  /** PIC 9(06)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999.99)
  estoqueMin?: number;

  /** PIC 9(06)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999.99)
  estoqueMax?: number;

  /** PIC 9(05) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99999)
  previsao?: number;

  // --- Compras / fiscal ---

  /** PIC 9(07)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(9999999.999)
  precoCompra?: number;

  /** PIC 9(02)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99.99)
  ipi?: number;

  /** X(02) */
  @IsOptional()
  @IsString()
  @MaxLength(2)
  classeFiscal?: string;

  // --- Textos complementares ---

  /** PCPA22II X(60) */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  descricaoCompl1?: string;

  /** PCPA22II X(75) */
  @IsOptional()
  @IsString()
  @MaxLength(75)
  descricaoCompl2?: string;

  /** PCPA22B X(15) */
  @IsOptional()
  @IsString()
  @MaxLength(15)
  desenhoCliente?: string;
}
