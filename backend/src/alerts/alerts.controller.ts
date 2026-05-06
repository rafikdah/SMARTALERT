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
  Request,
  Query,
} from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { CreateAlerteDto } from './dto/create-alerte.dto';
import { RejectAlerteDto } from './dto/reject-alerte.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AlertStatus } from '@prisma/client';

@Controller('alerts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Post()
  @Roles('OPERATOR', 'QUALITY_TECH')
  create(
    @Body() dto: CreateAlerteDto,
    @Request() req: { user: { id: number } },
  ) {
    return this.alertsService.create(dto, req.user.id);
  }

  @Delete(':id')
  @Roles('OPERATOR', 'QUALITY_TECH','PLANT_MANAGER', 'MAINTENANCE_MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.remove(id);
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
  findAll(@Query('statut') statut?: AlertStatus) {
    return this.alertsService.findAll(statut);
  }

  @Get('stats')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER')
  getStats() {
    return this.alertsService.getStats();
  }

  @Get('dashboard')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER', 'PRODUCTION_MANAGER')
  getDashboard(
    @Query('dateRange') dateRange = 'Last 7 days',
    @Query('department') department?: string,
    @Query('shift') shift?: string,
  ) {
    return this.alertsService.getDashboardStats({ dateRange, department, shift });
  }

  @Get('history')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER')
  findHistory(
    @Query('machineId') machineId?: string,
    @Query('statut') statut?: AlertStatus,
    @Query('dateDebut') dateDebut?: string,
    @Query('dateFin') dateFin?: string,
  ) {
    return this.alertsService.findHistory({
      machineId: machineId ? parseInt(machineId, 10) : undefined,
      statut,
      dateDebut,
      dateFin,
    });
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
    'OPERATOR',
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.findOne(id);
  }

  @Post(':id/accept')
  @Roles('MAINTENANCE_TECH')
  accept(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
  ) {
    return this.alertsService.accept(id, req.user.id);
  }

  @Post(':id/start')
  @Roles('MAINTENANCE_TECH')
  start(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
  ) {
    return this.alertsService.start(id, req.user.id);
  }

  @Put(':id/details')
  @Roles('MAINTENANCE_TECH')
  updateDetails(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      descriptionPanne: string;
      causeRacine: string;
      solution: string;
      piecesUtilisees?: string;
    },
  ) {
    return this.alertsService.updateDetails(id, body);
  }

  @Post(':id/request-validation')
  @Roles('MAINTENANCE_TECH')
  requestValidation(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.requestValidation(id);
  }

  @Post(':id/accept-validation')
  @Roles('QUALITY_TECH')
  acceptValidation(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
  ) {
    return this.alertsService.acceptValidation(id, req.user.id);
  }

  @Post(':id/validate')
  @Roles('QUALITY_TECH')
  validate(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.validate(id);
  }

  @Post(':id/reject')
  @Roles('QUALITY_TECH')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectAlerteDto,
  ) {
    return this.alertsService.reject(id, dto);
  }
}
