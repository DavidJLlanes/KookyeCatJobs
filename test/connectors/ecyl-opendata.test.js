import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ecyl from '../../src/connectors/ecyl-opendata/index.js';
import { mapOffer } from '../../src/connectors/ecyl-opendata/map-offer.js';
import { getConnector } from '../../src/connectors/registry.js';

const body = readFileSync(new URL('../fixtures/json/ecyl-ofertas.json', import.meta.url), 'utf8');
const http = { getText: async () => body };
const source = { id: 'ecyl', url: 'https://datos.example/ofertas.json', options: { provinces: ['León'] } };

test('el conector está registrado', () => {
  assert.equal(getConnector('ecyl-opendata'), ecyl);
});

test('mapOffer: ubicación, enlace e identificador', () => {
  const raw = mapOffer(JSON.parse(body)[1]);
  assert.equal(raw.title, 'MOZOS DE ALMACÉN');
  assert.equal(raw.locationText, 'Onzonilla, León');
  assert.equal(raw.externalId, '1285700000002');
  assert.equal(raw.postedAt, '2026-12-14');
  assert.match(raw.url, /^https:\/\/empleo\.jcyl\.es\/.+1285700000002/);
  assert.equal(raw.company, '');
});

test('collect: filtra por provincia (también la alternativa, sin tildes ni mayúsculas)', async () => {
  const raws = await ecyl.collect(source, { http });
  assert.deepEqual(raws.map((r) => r.externalId), ['1285700000001', '1285700000002', '1285700000004']);
});

test('collect: sin filtro devuelve todas', async () => {
  const raws = await ecyl.collect({ ...source, options: {} }, { http });
  assert.equal(raws.length, 4);
});

test('collect: rechaza un JSON que no es una lista', async () => {
  await assert.rejects(ecyl.collect(source, { http: { getText: async () => '{"a":1}' } }), /no es una lista/);
});
