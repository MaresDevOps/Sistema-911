// Run from apps/backend: node test/persistence.integration.cjs
// Uses the configured database; all test records are rolled back.
const assert = require('node:assert/strict');
const { DataSource } = require('typeorm');
const { IncidentsService } = require('../dist/incidents/incidents.service');
const { UnitsService } = require('../dist/units/units.service');
require('dotenv').config({ path: '.env', quiet: true });

(async () => {
  const database = new DataSource({ type: 'postgres', host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT), username: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  await database.initialize();
  const runner = database.createQueryRunner();
  await runner.startTransaction();
  const adapter = { query: (...args) => runner.query(...args), transaction: fn => runner.manager.transaction(fn) };
  const incidents = new IncidentsService(adapter);
  const units = new UnitsService(adapter, incidents);
  const actor = 'Prueba de persistencia';
  try {
    const input = { tipo_incidente: 'ROBO', prioridad: 'ALTA', numero_telefono: 'PRUEBA', descripcion: 'Prueba transaccional', latitud: 0, longitud: 0 };
    const first = await incidents.create(input, actor);
    const second = await incidents.create(input, actor);
    const suffix = Date.now().toString(36).toUpperCase();
    const unit = await units.create({ codigo: `TEST-${suffix}`, tipo: 'POLICIA', vehiculo: 'Prueba', personal: ['Prueba'], latitud: 0, longitud: 0 });
    assert.equal(unit.latitud, 0);
    await units.update(unit.id,{vehiculo:'Vehículo editado',personal:['Turno A'],latitud:1,longitud:2});
    const edited=(await units.findAll()).find(row=>row.id===unit.id);
    assert.equal(edited.vehiculo,'Vehículo editado');
    assert.equal(edited.latitud,1);
    assert.deepEqual(edited.personal,['Turno A']);
    await assert.rejects(runner.manager.transaction(() => units.create({codigo:unit.codigo,tipo:'POLICIA'})), error => error.status === 409);
    await incidents.update(first.id, { descripcion: 'Actualizado', colonia: 'Centro' }, actor);
    await incidents.addNote(first.id, 'Nota persistente', actor);
    let loaded = await incidents.findOne(first.id);
    assert.equal(loaded.descripcion, 'Actualizado');
    assert.equal(loaded.colonia, 'Centro');
    assert.match(loaded.notas[0], /Nota persistente/);
    await units.dispatch(first.id, unit.id, false, actor);
    loaded = await incidents.findOne(first.id);
    assert.equal(loaded.unidad_id, unit.id);
    await assert.rejects(units.remove(unit.id),error=>error.status===409);
    await assert.rejects(runner.manager.transaction(manager => manager.query(
      'INSERT INTO incidentes_unidades(incidente_id,unidad_id) VALUES($1,$2)', [second.id,unit.id]
    )), error => error.code === '23505');
    await assert.rejects(units.dispatch(second.id, unit.id, false, actor), error => error.status === 409);
    await assert.rejects(units.changeStatus(unit.id, 'DISPONIBLE', actor), error => error.status === 409);
    await incidents.changeStatus(first.id, 'EN_CAMINO', actor);
    assert.equal((await units.findAll()).find(row => row.id === unit.id).estado, 'EN_CAMINO');
    await incidents.changeStatus(first.id, 'EN_SITIO', actor);
    await incidents.changeStatus(first.id, 'RESUELTO', actor);
    assert.equal((await units.findAll()).find(row => row.id === unit.id).estado, 'DISPONIBLE');
    assert.equal((await incidents.findOne(first.id)).unidad_id, null);
    await assert.rejects(incidents.changeStatus(first.id, 'CREADO', actor), error => error.status === 409);
    await units.dispatch(second.id, unit.id, false, actor);
    await units.dispatch(second.id, unit.id, true, actor);
    assert.equal((await incidents.findOne(second.id)).estado, 'OPERADOR_ASIGNADO');
    await units.dispatch(second.id, unit.id, false, actor);
    await incidents.changeStatus(second.id, 'CANCELADO', actor);
    assert.equal((await units.findAll()).find(row => row.id === unit.id).estado, 'DISPONIBLE');
    assert.equal((await incidents.findOne(second.id)).estado, 'CANCELADO');
    await units.remove(unit.id);
    assert.equal((await units.findAll()).some(row=>row.id===unit.id),false);
    const [history]=await runner.query('SELECT count(*)::int AS total FROM incidentes_unidades WHERE unidad_id=$1',[unit.id]);
    assert.ok(history.total>0);
    await assert.rejects(units.dispatch(second.id,unit.id,false,actor),error=>error.status===404);
    console.log('OK: edición y eliminación de unidad con historial conservado; alta, edición, notas, despacho, conflictos, avance, cierre, liberación y reasignación');
  } finally {
    await runner.rollbackTransaction();
    await runner.release();
    await database.destroy();
    console.log('Registros de prueba revertidos');
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

