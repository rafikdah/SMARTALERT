import { IsString, IsNotEmpty, IsDateString } from 'class-validator';

export class CreateShiftDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsDateString()
  heureDebut: string;

  @IsDateString()
  heureFin: string;
}
