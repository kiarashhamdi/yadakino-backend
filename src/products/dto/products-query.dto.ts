import { IsEnum, IsNumberString, IsOptional, IsString } from 'class-validator';
import { FuelType, TransmissionType } from '../../../generated/prisma/client.js';

export class ProductsQueryDto {
  @IsOptional() @IsString() q?: string;               // full-text search
  @IsOptional() @IsString() category?: string;         // category slug
  @IsOptional() @IsString() brand?: string;            // part brand
  @IsOptional() @IsString() storeId?: string;
  @IsOptional() @IsNumberString() minPrice?: string;
  @IsOptional() @IsNumberString() maxPrice?: string;

  // Vehicle compatibility filter (Module 2)
  @IsOptional() @IsString() vehicleBrand?: string;
  @IsOptional() @IsString() vehicleModel?: string;
  @IsOptional() @IsNumberString() vehicleYear?: string;
  @IsOptional() @IsEnum(FuelType) vehicleFuel?: FuelType;
  @IsOptional() @IsEnum(TransmissionType) vehicleTransmission?: TransmissionType;

  @IsOptional() @IsNumberString() page?: string;
  @IsOptional() @IsNumberString() limit?: string;
}
