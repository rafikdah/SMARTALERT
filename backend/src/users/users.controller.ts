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
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService, private prisma: PrismaService) {}

  @Post()
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  create(
    @Body() dto: CreateUserDto,
    @Request() req: { user: { id: number; role: Role } },
  ) {
    return this.usersService.create(dto, req.user);
  }

  @Get()
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  findAll() {
    return this.usersService.findAll();
  }

  @Get('grouped')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  findGrouped() {
    return this.usersService.findGrouped();
  }

  @Get('stats')
  @Roles('PLANT_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER', 'PRODUCTION_MANAGER', 'TEAM_LEADER')
  getStats() {
    return this.usersService.getStats();
  }

  @Put('push-token')
  async savePushToken(
    @Request() req,
    @Body() body: { token: string },
  ) {
    return this.prisma.user.update({
      where: { id: req.user.id },
      data: { expoPushToken: body.token },
    });
  }

  @Get(':id')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(':id')
  @Roles(
    'PLANT_MANAGER',
    'PRODUCTION_MANAGER',
    'MAINTENANCE_MANAGER',
    'QUALITY_MANAGER',
    'TEAM_LEADER',
  )
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}