import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateOrderDto {
  @IsString() @MinLength(2) shippingName: string;
  @IsString() shippingPhone: string;
  @IsString() shippingAddress: string;
  @IsString() shippingCity: string;
  @IsString() shippingCountry: string;
  @IsOptional() @IsString() notes?: string;
}
