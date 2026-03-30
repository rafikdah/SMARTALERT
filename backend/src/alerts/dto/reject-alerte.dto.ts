import { IsString, IsNotEmpty } from 'class-validator';

export class RejectAlerteDto {
  @IsString()
  @IsNotEmpty()
  motif: string;
}
