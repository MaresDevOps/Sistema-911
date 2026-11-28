import {
  Body,
  Controller,
  Get,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.guard';
import { IncidentsService } from './incidents.service';

@Controller('incidents')
@UseGuards(JwtAuthGuard)
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  private unitScope(request: any): string | undefined {
    if (request.user.role !== 'UNIT') return undefined;
    if (!request.user.unidad_id) throw new ForbiddenException('Cuenta sin unidad asignada');
    return request.user.unidad_id;
  }

  @Get()
  findAll() {
    return this.incidentsService.findAll();
  }

  @Roles('ADMIN', 'SUPERVISOR', 'OPERATOR', 'UNIT')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.incidentsService.findOne(id, this.unitScope(request));
  }

  @Post()
  create(@Body() body: unknown, @Req() request: any) {
    return this.incidentsService.create(body, request.user.username);
  }
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: any,
  ) {
    return this.incidentsService.update(id, body, request.user.username);
  }
  @Roles('ADMIN', 'SUPERVISOR', 'OPERATOR', 'UNIT')
  @Post(':id/notes')
  note(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('text') text: unknown,
    @Req() request: any,
  ) {
    return this.incidentsService.addNote(id, text, request.user.username, this.unitScope(request));
  }
  @Roles('ADMIN', 'SUPERVISOR', 'OPERATOR', 'UNIT')
  @Patch(':id/status')
  status(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Req() request: any,
  ) {
    return this.incidentsService.changeStatus(
      id,
      status,
      request.user.username,
      this.unitScope(request),
    );
  }
}
