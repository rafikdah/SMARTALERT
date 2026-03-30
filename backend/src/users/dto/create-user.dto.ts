import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsEnum,
  IsInt,
  IsBoolean,
  IsOptional,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  prenom: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  matricule: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum(Role)
  role: Role;

  @IsInt()
  departementId: number;

  @IsInt()
  shiftId: number;

  @IsBoolean()
  @IsOptional()
  present?: boolean;
}
