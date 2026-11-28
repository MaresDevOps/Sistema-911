import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { IncidentsModule } from '../incidents/incidents.module';
import { Module } from '@nestjs/common';
import { UnitsService } from './units.service';
import { UnitsController } from './units.controller';

@Module({
  imports: [AuthModule, IncidentsModule, AuditModule, EventsModule],
  providers: [UnitsService],
  controllers: [UnitsController],
})
export class UnitsModule {}
