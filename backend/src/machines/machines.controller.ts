import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { MachinesService } from './machines.service';
import { CreateMachineDto } from './dto/create-machine.dto';
import { UpdateMachineDto } from './dto/update-machine.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('machines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MachinesController {
  constructor(private machinesService: MachinesService) {}

  @Post()
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER')
  create(@Body() dto: CreateMachineDto) {
    return this.machinesService.create(dto);
  }

  @Get()
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
    'MAINTENANCE_TECH',
    'QUALITY_TECH',
    'OPERATOR',
  )
  findAll() {
    return this.machinesService.findAll();
  }

  @Get('stats')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER', 'PRODUCTION_MANAGER')
  getStats() {
    return this.machinesService.getStats();
  }

  @Get('status')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
    'MAINTENANCE_TECH',
    'QUALITY_TECH',
  )
  findStatus() {
    return this.machinesService.findStatus();
  }

  @Get(':id')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
    'MAINTENANCE_TECH',
    'QUALITY_TECH',
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.machinesService.findOne(id);
  }

  @Put(':id')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMachineDto) {
    return this.machinesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.machinesService.remove(id);
  }
}
