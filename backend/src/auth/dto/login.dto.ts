import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  matricule: string;

  @IsString()
  @MinLength(6)
  password: string;
}
