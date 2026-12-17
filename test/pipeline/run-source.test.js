import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runSource } from '../../src/pipeline/run-source.js';
import { openStorage } from '../../src/storage/index.js';
import { createAreaMatcher } from '../../src/core/location/area-matcher.js';
import { loadCity } from '../../src/core/config/load.js';
import { silentLogger } from '../../src/core/log/logger.js';
import { RobotsBlockedError } from '../../src/core/http/errors.js';

const city = loadCity('leon');
const fixture = (name) => readFileSync(new URL(`../fixtures/html/${name}`, import.meta.url), 'utf8');
const source = { id: 'acme', name: 'Acme', type: 'jsonld', url: 'https://acme.es/empleo', company: 'Acme', defaultLocation: 'León', options: {} };

function setup(pages) {
  let time = Date.parse('2026-12-16T09:00:00Z');
  const storage = openStorage(':memory:');
  const http = { getText: async (url) => {
    const page = pages[url];
    if (page instanceof Error) throw page;
    if (page === undefined) throw new Error('404');
    return page;
  } };
  const deps = {
    storage, http, log: silentLogger, expireAfterMissedRuns: 2,
    resolveArea: createAreaMatcher(city),
    clock: () => new Date((time += 3 * 3600 * 1000)),
  };
  return { storage, deps, pages };
}

test('flujo completo: recoge, guarda y descarta lo que está fuera del área', async () => {
  const { storage, deps } = setup({ 'https://acme.es/empleo': fixture('detail-camarero.html') });
  const result = await runSource({ source, city, deps });
  assert.equal(result.status, 'ok');
  assert.equal(result.inserted, 1);
  assert.equal(storage.jobs.listActive('leon')[0].title, 'Camarero/a de sala');
});

test('segunda ejecución: actualiza y no duplica', async () => {
  const { storage, deps } = setup({ 'https://acme.es/empleo': fixture('detail-camarero.html') });
  await runSource({ source, city, deps });
  const again = await runSource({ source, city, deps });
  assert.equal(again.inserted, 0);
  assert.equal(again.updated, 1);
  assert.equal(storage.jobs.listActive('leon').length, 1);
});

test('si la oferta desaparece, caduca tras el límite; si la fuente queda vacía, NO caduca', async () => {
  const { storage, deps, pages } = setup({ 'https://acme.es/empleo': fixture('detail-camarero.html') });
  await runSource({ source, city, deps });

  pages['https://acme.es/empleo'] = fixture('detail-mozo.html'); // otra oferta distinta
  await runSource({ source, city, deps });
  const second = await runSource({ source, city, deps });
  assert.equal(second.expired, 1);

  pages['https://acme.es/empleo'] = '<html></html>'; // la web "se rompe": 0 ofertas
  const broken = await runSource({ source, city, deps });
  assert.equal(broken.status, 'empty');
  assert.equal(broken.expired, 0);
  assert.equal(storage.jobs.listActive('leon').length, 1);
});

test('errores y bloqueos por robots se registran sin lanzar', async () => {
  const failing = setup({ 'https://acme.es/empleo': new Error('conexión rechazada') });
  assert.equal((await runSource({ source, city, deps: failing.deps })).status, 'error');

  const blocked = setup({ 'https://acme.es/empleo': new RobotsBlockedError('https://acme.es/empleo') });
  assert.equal((await runSource({ source, city, deps: blocked.deps })).status, 'blocked');
  assert.equal(blocked.storage.runs.latestPerSource()[0].status, 'blocked');
});

test('tipo de fuente desconocido → error controlado', async () => {
  const { deps } = setup({});
  const result = await runSource({ source: { ...source, type: 'inventado' }, city, deps });
  assert.equal(result.status, 'error');
  assert.match(result.error, /desconocido/);
});

test('fuente con todo vencido por plazo (filteredOut) no es "empty": las antiguas caducan', async () => {
  const open = '<a class="o" href="/f/1">Plaza</a>';
  const pages = { 'https://acme.es/lista': open, 'https://acme.es/f/1': fixture('ficha-plazo.html') };
  const { storage, deps } = setup(pages);
  const deadlineSource = { ...source, type: 'html-selectors', url: 'https://acme.es/lista',
    options: { item: 'a.o', detail: { deadline: 'Fecha fin de presentación de instancias' } } };

  deps.clock = () => new Date('2026-12-10T10:00:00Z'); // plazo (16 dic) aún vigente
  assert.equal((await runSource({ source: deadlineSource, city, deps })).inserted, 1);

  let day = Date.parse('2026-12-17T10:00:00Z'); // ya vencido
  deps.clock = () => new Date((day += 3600 * 1000));
  await runSource({ source: deadlineSource, city, deps });
  const last = await runSource({ source: deadlineSource, city, deps });
  assert.equal(last.status, 'ok');
  assert.equal(last.expired, 1);
  assert.equal(storage.jobs.listActive('leon').length, 0);
});
