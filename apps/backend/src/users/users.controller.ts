import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { UsersService } from './users.service';
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() list() {
    return this.users.findAll();
  }
  @Get('roles') roles() {
    return this.users.roles();
  }
  @Post() create(@Body() body: unknown, @Req() req: any) {
    return this.users.save(null, body, req.user.sub);
  }
  @Patch(':id') update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() req: any,
  ) {
    return this.users.save(id, body, req.user.sub);
  }
  @Delete(':id') disable(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ) {
    return this.users.disable(id, req.user.sub);
  }
}
