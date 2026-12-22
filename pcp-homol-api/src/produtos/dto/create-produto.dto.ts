import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProdutoDto {
  @IsInt()
  @Min(1)
  @Max(999)
  grupoCodigo: number;

  @IsInt()
  @Min(1)
  @Max(99)
  classificacaoCodigo: number;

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
  unidade?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  desenhoSparta?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  desenhoCliente?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1)
  planejamento?: string | null;
  // --- Campos do PCPA18I (o estoque e as datas mudam só por movimentação: não entram aqui)

  /** PIC 9(08)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  precoCusto?: number | null;

  /** PIC 9(08)V99 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  precoVenda?: number | null;

  /** PIC 9(06)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999.999)
  estoqueMin?: number | null;

  /** PIC 9(06)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999.999)
  estoqueMax?: number | null;

  /** PIC 9(04)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(9999.999)
  peso?: number | null;

  /** PIC 9(03)V999 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999.999)
  pesoBruto?: number | null;

  /** PIC 9(03)V9 */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(999.9)
  percentualIpi?: number | null;

  /** PIC 9(08) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99999999)
  qtdeEmbalagemInterna?: number | null;

  /** PIC 9(06) */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999999)
  embalagem?: number | null;

  /** CI-CODIGO-FISCAL */
  @IsOptional()
  @IsString()
  @MaxLength(1)
  codigoFiscal?: string | null;

  /** CI-CODIGO-TRIBUT */
  @IsOptional()
  @IsString()
  @MaxLength(1)
  codigoTributario?: string | null;

  /** CI-CLASSIF-ABC */
  @IsOptional()
  @IsString()
  @MaxLength(1)
  classifAbc?: string | null;

  /** CI-CLASSIF-ABC2 */
  @IsOptional()
  @IsString()
  @MaxLength(1)
  classifAbc2?: string | null;

  /** CI-DESCARGA */
  @IsOptional()
  @IsString()
  @MaxLength(15)
  descarga?: string | null;

  /** CI-ALMOX */
  @IsOptional()
  @IsString()
  @MaxLength(4)
  almoxarifado?: string | null;

  /** CI-DELIVERY */
  @IsOptional()
  @IsString()
  @MaxLength(6)
  delivery?: string | null;

  /** CI-USING */
  @IsOptional()
  @IsString()
  @MaxLength(6)
  usingLegado?: string | null;

  /** CI-EQPTO */
  @IsOptional()
  @IsString()
  @MaxLength(6)
  equipamento?: string | null;

  /** CI-FERRAMENTA */
  @IsOptional()
  @IsString()
  @MaxLength(10)
  ferramenta?: string | null;
}
