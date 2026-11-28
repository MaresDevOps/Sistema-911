import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { CallsService } from './calls.service';
import { CallsController, CtiController } from './calls.controller';

@Module({
  imports: [AuthModule, AuditModule, EventsModule],
  providers: [CallsService],
  controllers: [CallsController, CtiController],
})
export class CallsModule {}
