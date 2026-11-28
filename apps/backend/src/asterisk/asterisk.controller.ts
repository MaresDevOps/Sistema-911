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

@UseGuards(JwtAuthGuard)
@Controller('asterisk')
export class AsteriskController {
  constructor(private readonly asteriskService: AsteriskService) {}

  @Get('status')
  getStatus() {
    const { connected, ari, activeChannelsCount } = this.asteriskService.getStatus();
    return { connected, ari, activeChannelsCount };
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

@UseGuards(JwtAuthGuard)
@Controller('system')
export class SystemAsteriskController {
  constructor(private readonly asteriskService: AsteriskService) {}

  @Get('asterisk')
  getSystemAsteriskStatus() {
    const status = this.asteriskService.getStatus();
    if (!status.connected) {
      return {
        connected: false,
        ari: false,
        error: 'Asterisk ARI desconectado o pendiente de autenticación',
      };
    }

    return {
      connected: true,
      ari: true,
    };
  }
}
