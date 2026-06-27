import { IsBoolean, IsNumberString, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class MechanicsQueryDto {
  @IsOptional() @IsString()  city?: string;
  @IsOptional() @IsString()  brand?: string;          // supported car brand
  @IsOptional() @Transform(({ value }) => value === 'true') @IsBoolean() mobile?: boolean;
  @IsOptional() @Transform(({ value }) => value === 'true') @IsBoolean() emergency?: boolean;
  @IsOptional() @IsNumberString() page?: string;
  @IsOptional() @IsNumberString() limit?: string;
}
