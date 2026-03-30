import { IsString, IsNotEmpty, IsEnum, IsInt, IsOptional } from 'class-validator';

export enum MachineStatus {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
  IN_MAINTENANCE = 'IN_MAINTENANCE',
}

export class CreateMachineDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsEnum(MachineStatus)
  @IsOptional()
  etat?: MachineStatus;

  @IsInt()
  departementId: number;
}
