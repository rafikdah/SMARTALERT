import { IsString, IsNotEmpty, IsInt, IsOptional, IsUrl, Min } from 'class-validator';

export class CreateAlerteDto {
  @IsInt()
  @Min(1)
  machineId: number;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  photoUrl?: string;
}
