import { Type } from 'class-transformer';
import {
  IsArray, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength, ValidateNested,
} from 'class-validator';
import { FuelType, TransmissionType } from '../../../generated/prisma/client.js';

export class CompatibilityEntryDto {
  @IsString() brand: string;
  @IsString() model: string;
  @IsNumber() @Min(1950) yearFrom: number;
  @IsNumber() @Min(1950) yearTo: number;
  @IsOptional() @IsString() engine?: string;
  @IsOptional() @IsEnum(TransmissionType) transmission?: TransmissionType;
  @IsOptional() @IsEnum(FuelType) fuelType?: FuelType;
  @IsOptional() @IsString() notes?: string;
}

export class CreateProductDto {
  @IsString() @MinLength(2) name: string;
  @IsString() @MinLength(2) nameFa: string;
  @IsString() slug: string;
  @IsString() categoryId: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() descFa?: string;
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() oemNumber?: string;
  @IsOptional() @IsString() sku?: string;
  @IsNumber() @Min(0) price: number;
  @IsOptional() @IsArray() @IsString({ each: true }) imageUrls?: string[];
  @IsOptional() @IsString() warranty?: string;
  @IsOptional() @IsNumber() weight?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CompatibilityEntryDto)
  compatibility?: CompatibilityEntryDto[];
}
