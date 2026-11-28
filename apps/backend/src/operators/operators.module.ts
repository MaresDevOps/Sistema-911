import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OperatorsService } from './operators.service';
import { OperatorsController } from './operators.controller';

@Module({
  imports: [AuthModule],
  providers: [OperatorsService],
  controllers: [OperatorsController],
})
export class OperatorsModule {}
