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
import { SettingsService } from './settings.service';
import { CreateDepartementDto } from './dto/create-departement.dto';
import { CreateShiftDto } from './dto/create-shift.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('settings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Post('departements')
  @Roles('PLANT_MANAGER')
  createDepartement(@Body() dto: CreateDepartementDto) {
    return this.settingsService.createDepartement(dto);
  }

  @Get('departements')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  findAllDepartements() {
    return this.settingsService.findAllDepartements();
  }

  @Put('departements/:id')
  @Roles('PLANT_MANAGER')
  updateDepartement(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateDepartementDto,
  ) {
    return this.settingsService.updateDepartement(id, dto);
  }

  @Delete('departements/:id')
  @Roles('PLANT_MANAGER')
  removeDepartement(@Param('id', ParseIntPipe) id: number) {
    return this.settingsService.removeDepartement(id);
  }

  @Post('shifts')
  @Roles('PLANT_MANAGER')
  createShift(@Body() dto: CreateShiftDto) {
    return this.settingsService.createShift(dto);
  }

  @Get('shifts')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  findAllShifts() {
    return this.settingsService.findAllShifts();
  }

  @Put('shifts/:id')
  @Roles('PLANT_MANAGER')
  updateShift(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateShiftDto,
  ) {
    return this.settingsService.updateShift(id, dto);
  }

  @Delete('shifts/:id')
  @Roles('PLANT_MANAGER')
  removeShift(@Param('id', ParseIntPipe) id: number) {
    return this.settingsService.removeShift(id);
  }
}
