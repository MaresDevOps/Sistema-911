import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsteriskService } from './asterisk.service';
import {
  AsteriskController,
  SystemAsteriskController,
} from './asterisk.controller';
import { AuditModule } from '../audit/audit.module';
import { EventsModule } from '../events/events.module';
import { AuthModule } from '../auth/auth.module';
import { Call } from '../entities/call.entity';
import { AriService } from './ari/ari.service';

@Module({
  imports: [
    EventsModule,
    AuditModule,
    AuthModule,
    TypeOrmModule.forFeature([Call]),
  ],
  controllers: [AsteriskController, SystemAsteriskController],
  providers: [AsteriskService, AriService],
  exports: [AsteriskService],
})
export class AsteriskModule {}
