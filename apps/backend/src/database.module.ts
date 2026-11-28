import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { User } from './entities/user.entity';
import { Operator } from './entities/operator.entity';
import { Call } from './entities/call.entity';
import { Incident } from './entities/incident.entity';
import { Unit } from './entities/unit.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 5432),
        username: configService.get<string>('DB_USER', 'emergency_admin'),
        password: configService.get<string>('DB_PASSWORD', 'supersecret911'),
        database: configService.get<string>('DB_NAME', 'emergency_db'),
        entities: [User, Operator, Call, Incident, Unit],
        synchronize: false, // Auto-create schema (development only)
      }),
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
