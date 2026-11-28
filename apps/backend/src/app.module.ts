import { UsersModule } from './users/users.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditController } from './audit/audit.controller';
import { AuditModule } from './audit/audit.module';
import { DatabaseModule } from './database.module';
import { AsteriskModule } from './asterisk/asterisk.module';
import { EventsModule } from './events/events.module';
import { AuthModule } from './auth/auth.module';
import { CallsModule } from './calls/calls.module';
import { IncidentsModule } from './incidents/incidents.module';
import { UnitsModule } from './units/units.module';
import { OperatorsModule } from './operators/operators.module';
import { GeocodingModule } from './geocoding/geocoding.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    UsersModule,
    EventsModule,
    AuditModule,
    AsteriskModule,
    AuthModule,
    CallsModule,
    IncidentsModule,
    UnitsModule,
    OperatorsModule,
    GeocodingModule,
    ReportsModule,
  ],
  controllers: [AppController, AuditController],
  providers: [AppService],
})
export class AppModule {}
