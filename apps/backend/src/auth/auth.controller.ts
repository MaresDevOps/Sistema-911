import { Roles } from './roles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Roles('ADMIN', 'SUPERVISOR', 'OPERATOR', 'UNIT')
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() request: any) {
    return {
      id: request.user.sub,
      username: request.user.username,
      role: request.user.role,
      unidad_id: request.user.unidad_id,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: { username: string; password: string }) {
    return this.authService.login(body);
  }
}
