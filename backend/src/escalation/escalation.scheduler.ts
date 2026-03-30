import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EscalationService } from './escalation.service';

@Injectable()
export class EscalationScheduler {
  constructor(private escalationService: EscalationService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleEscalades() {
    console.log('🔍 Vérification des escalades...');
    await this.escalationService.checkEscalades();
  }
}
