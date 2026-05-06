import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('machines')
  getMachinePerformance(@Query('departement') departement?: string) {
    return this.reportsService.getMachinePerformance(departement);
  }

  @Get('technicians')
  @UseGuards(RolesGuard)
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER')
  getTechnicianPerformance(
    @Query('departement') departement?: string,
    @Query('shift') shift?: string,
  ) {
    return this.reportsService.getTechnicianPerformance(departement, shift);
  }
}
