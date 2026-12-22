import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

export class LegadoRegistrosQueryDto extends PaginationQueryDto {
  @IsString()
  @MaxLength(20)
  arquivo!: string;

  @IsOptional()
  @IsIn(['ATIVO', 'SOBRESCRITO', 'ORFAO'])
  situacao?: 'ATIVO' | 'SOBRESCRITO' | 'ORFAO';
}
