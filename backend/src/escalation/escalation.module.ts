import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '../prisma/prisma.module';
import { EscalationService } from './escalation.service';
import { EscalationScheduler } from './escalation.scheduler';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule],
  providers: [EscalationService, EscalationScheduler],
  exports: [EscalationService],
})
export class EscalationModule {}
