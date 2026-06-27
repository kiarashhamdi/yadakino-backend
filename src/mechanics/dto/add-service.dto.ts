import { IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class AddServiceDto {
  @IsString() @MinLength(2) nameFa: string;
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsInt() @Min(15) durationMin?: number;
}
