import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class SelectRepoItemDto {
  @IsString()
  externalId!: string;

  @IsString()
  @MaxLength(120)
  name!: string;

  @IsString()
  @MaxLength(240)
  fullName!: string;

  @IsString()
  visibility!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stars?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(25)
  selectedLabels?: string[];
}

export class SelectReposDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectRepoItemDto)
  repos!: SelectRepoItemDto[];
}
