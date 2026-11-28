import { Roles, RolesGuard } from '../auth/roles.guard';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UnitsService } from './units.service';
@Controller('units')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  private requireUnitId(request: any): string {
    const unidadId = request.user?.unidad_id;
    if (!unidadId)
      throw new ForbiddenException(
        'Esta cuenta no tiene una unidad asignada',
      );
    return unidadId;
  }

  @Get() findAll() {
    return this.unitsService.findAll();
  }

  // Endpoints para la app móvil de unidades
  @Get('me') me(@Req() request: any) {
    return this.unitsService.findMine(this.requireUnitId(request));
  }

  @Post('me/status') async meStatus(
    @Body('status') status: string,
    @Req() request: any,
  ) {
    const unidadId = this.requireUnitId(request);
    await this.unitsService.changeStatus(
      unidadId,
      status,
      request.user.username,
    );
    return this.unitsService.findMine(unidadId);
  }

  @Post('me/location') meLocation(
    @Body() body: { latitud?: number; longitud?: number },
    @Req() request: any,
  ) {
    return this.unitsService.update(
      this.requireUnitId(request),
      { latitud: body?.latitud, longitud: body?.longitud },
      { username: request.user.username, id: request.user.sub },
    );
  }

  @Post('me/respond') meRespond(
    @Body('accept') accept: boolean | string,
    @Req() request: any,
  ) {
    return this.unitsService.respondAssignment(
      this.requireUnitId(request),
      accept === true || accept === 'true',
      request.user.username,
    );
  }
  @Get('dispatchable/:incidentId') dispatchable(
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.unitsService.dispatchable(incidentId);
  }
  @Post()
  @Roles('ADMIN', 'SUPERVISOR')
  create(@Body() body: unknown, @Req() request: any) {
    return this.unitsService.create(body, {
      username: request.user.username,
      id: request.user.sub,
    });
  }
  @Patch(':id')
  @Roles('ADMIN', 'SUPERVISOR')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: any,
  ) {
    return this.unitsService.update(id, body, {
      username: request.user.username,
      id: request.user.sub,
    });
  }
  @Delete(':id')
  @Roles('ADMIN', 'SUPERVISOR')
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.unitsService.remove(id, {
      username: request.user.username,
      id: request.user.sub,
    });
  }
  @Patch(':id/status') status(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Req() request: any,
  ) {
    return this.unitsService.changeStatus(id, status, request.user.username);
  }
  @Post(':id/assign/:incidentId') assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @Req() request: any,
  ) {
    return this.unitsService.dispatch(
      incidentId,
      id,
      false,
      request.user.username,
    );
  }
  @Post(':id/release/:incidentId') release(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @Req() request: any,
  ) {
    return this.unitsService.dispatch(
      incidentId,
      id,
      true,
      request.user.username,
    );
  }
}
