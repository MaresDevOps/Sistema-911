import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Request,
  Body,
} from '@nestjs/common';
import { AsteriskService } from './asterisk.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('asterisk')
export class AsteriskController {
  constructor(private readonly asteriskService: AsteriskService) {}

  @Get('status')
  getStatus() {
    return this.asteriskService.getStatus();
  }

  @UseGuards(JwtAuthGuard)
  @Get('channels')
  getActiveChannels() {
    return this.asteriskService.getActiveChannels();
  }

  @UseGuards(JwtAuthGuard)
  @Post('channels/:channelId/answer')
  async answerChannel(
    @Param('channelId') channelId: string,
    @Request() req: any,
  ) {
    const operator = req.user?.username || 'operator';
    return await this.asteriskService.answerChannel(channelId, operator);
  }

  @UseGuards(JwtAuthGuard)
  @Post('channels/:channelId/hangup')
  async hangupChannel(
    @Param('channelId') channelId: string,
    @Body('reason') reason: string,
    @Request() req: any,
  ) {
    const operator = req.user?.username || 'operator';
    return await this.asteriskService.hangupChannel(
      channelId,
      reason || 'normal',
      operator,
    );
  }
}

@Controller('system')
export class SystemAsteriskController {
  constructor(private readonly asteriskService: AsteriskService) {}

  @Get('asterisk')
  getSystemAsteriskStatus() {
    const status = this.asteriskService.getStatus();
    if (!status.connected) {
      return {
        connected: false,
        host: status.host,
        ari: false,
        error: 'Asterisk ARI desconectado o pendiente de autenticación',
      };
    }

    return {
      connected: true,
      host: status.host,
      ari: true,
      app: status.app,
    };
  }
}
