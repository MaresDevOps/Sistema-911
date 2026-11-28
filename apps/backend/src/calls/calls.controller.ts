import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CallsService } from './calls.service';

@Controller('calls')
@UseGuards(JwtAuthGuard)
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Get()
  getCalls() {
    return this.callsService.findAll();
  }

  @Post()
  register(@Body() body: unknown, @Req() request: any) {
    return this.callsService.registerIncoming(body, request.user.username);
  }

  @Patch(':id/status')
  status(
    @Param('id') id: string,
    @Body('status') status: string,
    @Req() request: any,
  ) {
    return this.callsService.updateStatus(id, status, request.user.username);
  }
}

@Controller('cti')
export class CtiController {
  @Get('token')
  async getToken() {
    return {
      token:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJkZW1vIiwiaWRlbnRpdHkiOiJvcGVyYXRvcl8xMDAxIiwiZXhwIjoyNTM0MDIzMDA3OTl9.signature',
      identity: 'operator_1001',
    };
  }
}
