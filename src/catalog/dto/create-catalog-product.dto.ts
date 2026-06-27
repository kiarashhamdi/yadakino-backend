import { IsArray, IsNumber, IsOptional, IsString, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CompatibilityDto {
  @IsString() modelId: string;
  @IsNumber() @Min(1950) yearFrom: number;
  @IsNumber() @Min(1950) yearTo: number;
  @IsOptional() @IsString() engine?: string;
  @IsOptional() @IsString() notes?: string;
}

export class CreateCatalogProductDto {
  @IsString() @MinLength(2) name: string;
  @IsString() @MinLength(2) nameFa: string;
  @IsString() slug: string;
  @IsString() categoryId: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() descFa?: string;
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() oemNumber?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) imageUrls?: string[];
  @IsOptional() @IsString() warranty?: string;
  @IsOptional() @IsNumber() weight?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CompatibilityDto)
  compatibility?: CompatibilityDto[];
}
