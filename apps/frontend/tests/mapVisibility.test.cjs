const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
const source = fs.readFileSync(path.join(__dirname, '../src/services/mapVisibility.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
vm.runInNewContext(code, { exports: exportsObject, Date, Number, Math, String });
const { isIncidentOpen, withPresenceDeadlines, isUnitOnline, isUnitVisibleOnMap } = exportsObject;
const serverTime = '2026-11-28T12:00:00.000Z';
const localTime = 1000000;
const base = { en_linea: true, gps_reciente: true, ultima_conexion: serverTime, ultima_ubicacion: serverTime, presencia_verificada_en: serverTime, latitud: 0, longitud: 0 };

test('resolved and cancelled incidents are excluded, including lowercase aliases', () => {
  for (const estado of ['RESUELTO', 'resuelto', 'finalizado', 'CANCELADO', 'cancelado', 'CLOSED', 'resolved'])
    assert.equal(isIncidentOpen({ estado }), false);
  for (const estado of ['CREADO', 'EN_SITIO', 'en_ruta']) assert.equal(isIncidentOpen({ estado }), true);
});

test('a connected unit with recent GPS is visible, including zero coordinates', () => {
  const unit = withPresenceDeadlines(base, localTime);
  assert.equal(isUnitOnline(unit, localTime), true);
  assert.equal(isUnitVisibleOnMap(unit, localTime), true);
});

test('old coordinates and operational availability do not imply a connection', () => {
  assert.equal(isUnitVisibleOnMap({ estado: 'DISPONIBLE', latitud: 19, longitud: -99 }, localTime), false);
  assert.equal(isUnitVisibleOnMap(withPresenceDeadlines({ ...base, en_linea: false }, localTime), localTime), false);
});

test('a unit may be online without a current GPS position', () => {
  const unit = withPresenceDeadlines({ ...base, gps_reciente: false }, localTime);
  assert.equal(isUnitOnline(unit, localTime), true);
  assert.equal(isUnitVisibleOnMap(unit, localTime), false);
});

test('presence expires locally even if the API stops responding', () => {
  const unit = withPresenceDeadlines(base, localTime);
  assert.equal(isUnitVisibleOnMap(unit, localTime + 89999), true);
  assert.equal(isUnitOnline(unit, localTime + 90000), false);
  assert.equal(isUnitVisibleOnMap(unit, localTime + 90000), false);
});

test('GPS expiry is separate from connection heartbeat', () => {
  const unit = withPresenceDeadlines({ ...base, ultima_ubicacion: '2026-11-28T11:58:10.000Z' }, localTime);
  assert.equal(isUnitOnline(unit, localTime + 10000), true);
  assert.equal(isUnitVisibleOnMap(unit, localTime + 10000), false);
});

test('deadlines use server elapsed time rather than the workstation clock', () => {
  const unit = withPresenceDeadlines({ ...base, ultima_conexion: '2026-11-28T11:59:00.000Z' }, localTime);
  assert.equal(isUnitOnline(unit, localTime + 29999), true);
  assert.equal(isUnitOnline(unit, localTime + 30000), false);
});

test('missing timestamps or invalid coordinates never produce map markers', () => {
  for (const patch of [{ ultima_conexion: null }, { presencia_verificada_en: null }, { latitud: null }, { latitud: NaN }, { longitud: 181 }])
    assert.equal(isUnitVisibleOnMap(withPresenceDeadlines({ ...base, ...patch }, localTime), localTime), false);
});
