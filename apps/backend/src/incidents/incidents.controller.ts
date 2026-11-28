import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IncidentsService } from './incidents.service';

@Controller('incidents')
@UseGuards(JwtAuthGuard)
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  findAll() {
    return this.incidentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.incidentsService.findOne(id);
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
  @Post(':id/notes')
  note(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('text') text: unknown,
    @Req() request: any,
  ) {
    return this.incidentsService.addNote(id, text, request.user.username);
  }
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
    );
  }
}
