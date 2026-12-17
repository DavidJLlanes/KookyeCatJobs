import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import connector from '../../src/connectors/jcyl-convocatorias/index.js';
import { getConnector } from '../../src/connectors/registry.js';

const body = readFileSync(new URL('../fixtures/json/jcyl-convocatorias.json', import.meta.url), 'utf8');
const http = { getText: async () => body };
const clock = () => new Date('2026-12-16T12:00:00Z');
const source = { id: 'jcyl-conv', url: 'https://datos.example/conv.json', options: { provinces: ['León'] } };

test('el conector está registrado', () => {
  assert.equal(getConnector('jcyl-convocatorias'), connector);
});

test('collect: solo León (municipio, lista de provincias u organismo) y plazo vigente', async () => {
  const raws = await connector.collect(source, { http, clock });
  assert.deepEqual(raws.map((r) => r.externalId), ['1285463671412', '1285900000002', '1285900000006']);
});

test('collect: descarta caducadas, sin fecha de fin y de otras provincias', async () => {
  const ids = (await connector.collect(source, { http, clock })).map((r) => r.externalId);
  for (const gone of ['1284182701029', '1285122394404', '1285900000007', '1285900000003', '1285900000008']) {
    assert.ok(!ids.includes(gone), gone);
  }
});

test('collect: el último día de plazo todavía cuenta', async () => {
  const today = () => new Date('2026-12-18T23:00:00Z');
  const ids = (await connector.collect(source, { http, clock: today })).map((r) => r.externalId);
  assert.ok(ids.includes('1285900000002'));
});

test('mapOffer: la ubicación es la provincia buscada, no la lista completa', async () => {
  const raw = (await connector.collect(source, { http, clock }))[1];
  assert.equal(raw.title, 'Personal Subalterno (2025)');
  assert.equal(raw.locationText, 'León');
  assert.equal(raw.postedAt, '2026-11-20');
  assert.equal(raw.description, 'Plazo de presentación hasta el 2026-12-18.');
  assert.match(raw.url, /^https:\/\/empleopublico\.jcyl\.es\/.+1285900000002/);
});

test('collect: exige options.provinces y una lista en el JSON', async () => {
  await assert.rejects(connector.collect({ ...source, options: {} }, { http, clock }), /options\.provinces/);
  await assert.rejects(connector.collect(source, { http: { getText: async () => '{}' }, clock }), /no es una lista/);
});

test('collect: con todo cerrado devuelve 0 pero marca filteredOut (no es una fuente rota)', async () => {
  const raws = await connector.collect(source, { http, clock: () => new Date('2030-01-01T00:00:00Z') });
  assert.equal(raws.length, 0);
  assert.ok(raws.filteredOut > 0);
});
