import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { FuelType, TransmissionType } from '../../../generated/prisma/client.js';

const CURRENT_YEAR = new Date().getFullYear();

export class CreateVehicleDto {
  @IsString()
  brand: string;

  @IsString()
  model: string;

  @IsInt()
  @Min(1950)
  @Max(CURRENT_YEAR + 1)
  year: number;

  @IsOptional()
  @IsString()
  trim?: string;

  @IsOptional()
  @IsString()
  engine?: string;

  @IsOptional()
  @IsEnum(TransmissionType)
  transmission?: TransmissionType;

  @IsOptional()
  @IsEnum(FuelType)
  fuelType?: FuelType;

  @IsOptional()
  @IsString()
  vin?: string;

  @IsOptional()
  @IsString()
  nickname?: string;
}
