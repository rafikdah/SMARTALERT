import { IsString, IsNotEmpty } from 'class-validator';

export class CreateDepartementDto {
  @IsString()
  @IsNotEmpty()
  nom: string;
}
