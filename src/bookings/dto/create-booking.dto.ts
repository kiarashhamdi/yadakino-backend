import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { BookingType } from '../../../generated/prisma/client.js';

export class CreateBookingDto {
  @IsUUID() mechanicId: string;
  @IsEnum(BookingType) type: BookingType;
  @IsString() @MinLength(10) issueDesc: string;
  @IsOptional() @IsUUID() vehicleId?: string;
  @IsOptional() @IsUUID() slotId?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsString() notes?: string;
}
