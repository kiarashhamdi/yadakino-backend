import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class RegisterMechanicDto {
  @IsOptional() @IsString() shopName?: string;
  @IsOptional() @IsString() bio?: string;
  @IsString() phone: string;
  @IsString() @MinLength(2) city: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsInt() @Min(0) serviceRadius?: number;
  @IsOptional() @IsInt() @Min(0) yearsExperience?: number;
  @IsOptional() @IsBoolean() offersMobile?: boolean;
  @IsOptional() @IsBoolean() offersEmergency?: boolean;
  @IsOptional() @IsArray() @IsString({ each: true }) supportedBrands?: string[];
}
