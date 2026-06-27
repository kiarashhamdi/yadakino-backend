import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { UserRole } from 'generated/prisma/client';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  // Defaults to CUSTOMER if not provided.
  // VENDOR/MECHANIC/COURIER accounts start unverified and require
  // admin approval later (Module 7) before they can act on the platform.
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
