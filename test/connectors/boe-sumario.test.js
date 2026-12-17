import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import connector from '../../src/connectors/boe-sumario/index.js';
import { offersFromSumario } from '../../src/connectors/boe-sumario/parse-sumario.js';
import { getConnector } from '../../src/connectors/registry.js';
import { normalizeKey } from '../../src/core/normalize/key.js';

const json = JSON.parse(readFileSync(new URL('../fixtures/json/boe-sumario.json', import.meta.url), 'utf8'));
const wanted = [{ name: 'León', key: normalizeKey('León') }];

test('el conector está registrado', () => {
  assert.equal(getConnector('boe-sumario'), connector);
});

test('solo sección 2B, administración local y provincia buscada', () => {
  const raws = offersFromSumario(json, '20260422', { wanted, sections: ['2B'] });
  assert.deepEqual(raws.map((r) => r.externalId), ['BOE-A-2026-8833', 'BOE-A-2026-8835']);
});

test('mapea entidad, municipio, título, enlace y fecha', () => {
  const [first, second] = offersFromSumario(json, '20260422', { wanted, sections: ['2B'] });
  assert.deepEqual(
    [first.company, first.locationText, first.title, first.postedAt, first.url],
    ['Ayuntamiento de Villaquilambre', 'Villaquilambre', 'Convocatoria para proveer varias plazas', '2026-04-22', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-8833'],
  );
  assert.equal(second.locationText, 'León'); // Ayuntamiento de León: la ciudad
});

test('collect: salta domingos, ignora 404 y pide JSON', async () => {
  const calls = [];
  const http = {
    getText: async (url, opts) => {
      calls.push([url, opts?.accept]);
      if (url.endsWith('20260422')) return JSON.stringify(json);
      const err = new Error('404'); err.status = 404; throw err;
    },
  };
  const clock = () => new Date('2026-04-22T09:00:00Z'); // miércoles
  const raws = await connector.collect({ options: { provinces: ['León'], days: 5 } }, { http, clock });
  assert.equal(raws.length, 2);
  assert.equal(calls.filter(([url]) => url.includes('sumario')).length, 4); // 5 días menos el domingo 19
  assert.equal(calls[0][1], 'application/json');
});

test('collect: si todos los días fallan (no 404), lanza el error', async () => {
  const http = { getText: async () => { throw new Error('robots'); } };
  await assert.rejects(connector.collect({ options: { provinces: ['León'], days: 2 } }, { http }), /robots/);
});

test('collect: exige options.provinces', async () => {
  await assert.rejects(connector.collect({ options: {} }, { http: {} }), /provinces/);
});

import { positionsFromHtml } from '../../src/connectors/boe-sumario/positions.js';

test('positionsFromHtml: extrae puestos con cantidad, sin duplicados y sin la coletilla', () => {
  const html = readFileSync(new URL('../fixtures/html/boe-convocatoria.html', import.meta.url), 'utf8');
  assert.deepEqual(positionsFromHtml(html), [
    '2× Auxiliar Administrativo',
    '4× Oficial/a de Policía Local',
    '1× Peón/a operario del servicio de obras',
  ]);
});

test('collect: pone los puestos en el título y, si el texto falla, deja el genérico', async () => {
  const ficha = readFileSync(new URL('../fixtures/html/boe-convocatoria.html', import.meta.url), 'utf8');
  const http = {
    getText: async (url) => {
      if (url.includes('sumario')) return url.endsWith('20260422') ? JSON.stringify(json) : (() => { const e = new Error('404'); e.status = 404; throw e; })();
      if (url.endsWith('BOE-A-2026-8833')) return ficha;
      throw new Error('caído');
    },
  };
  const clock = () => new Date('2026-04-22T09:00:00Z');
  const raws = await connector.collect({ options: { provinces: ['León'], days: 1 } }, { http, clock });
  assert.match(raws[0].title, /^2× Auxiliar Administrativo; 4× Oficial/);
  assert.equal(raws[1].title, 'Convocatoria para proveer una plaza de Arquitecto/a');
});
