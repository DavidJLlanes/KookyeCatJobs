import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterJobs, sortJobs } from '../../web/assets/js/search/filter.js';
import { prepareJobs } from '../../web/assets/js/search/prepare.js';
import { normalizeKey as webKey } from '../../web/assets/js/search/normalize.js';
import { normalizeKey as coreKey } from '../../src/core/normalize/key.js';
import { parseState, serializeState } from '../../web/assets/js/state/url-state.js';
import { formatRelative } from '../../web/assets/js/ui/format.js';
import { ringOptions } from '../../web/assets/js/ui/filter-options.js';
import { describeStatus } from '../../web/assets/js/ui/status.js';

const jobs = prepareJobs([
  { title: 'Camarero/a', company: 'Bar Acme', municipality: 'León', ring: 0, excerpt: 'Turno de tarde', postedAt: '2026-12-10', firstSeenAt: '2026-12-11T00:00:00Z' },
  { title: 'Administrativo', company: 'Gestoría Beta', municipality: 'Astorga', ring: 2, excerpt: null, postedAt: null, firstSeenAt: '2026-12-15T00:00:00Z' },
]);

test('la normalización de la web es idéntica a la del servidor', () => {
  for (const text of ['León', 'Peñacorada  ', 'ÁÉÍÓÚ ñ', 'a-b_c', '', null]) {
    assert.equal(webKey(text), coreKey(text));
  }
});

test('filtra por texto sin importar tildes, por municipio y por zona', () => {
  assert.equal(filterJobs(jobs, { q: 'CAMARERO leon' }).length, 1);
  assert.equal(filterJobs(jobs, { q: 'gestoria' }).length, 1);
  assert.equal(filterJobs(jobs, { municipality: 'Astorga' }).length, 1);
  assert.equal(filterJobs(jobs, { ring: '0' }).length, 1);
  assert.equal(filterJobs(jobs, { ring: '' }).length, 2);
  assert.equal(filterJobs(jobs, { q: 'inexistente' }).length, 0);
});

test('ordena por recientes (usa fecha de detección si no hay publicación) o por empresa', () => {
  assert.equal(sortJobs(jobs, 'recent')[0].title, 'Administrativo');
  assert.equal(sortJobs(jobs, 'company')[0].company, 'Bar Acme');
});

test('estado en la URL: valida, descarta basura y mantiene la URL limpia', () => {
  assert.deepEqual(parseState('?q=cocina&ring=1&sort=raro&x=1'), { q: 'cocina', ring: '1', municipality: '', sort: 'recent' });
  assert.equal(parseState('?ring=99').ring, '');
  assert.equal(serializeState({ q: '', ring: '', municipality: '', sort: 'recent' }), '');
  assert.equal(serializeState({ q: 'a b', ring: '1', municipality: '', sort: 'company' }), '?q=a+b&ring=1&sort=company');
});

test('fechas relativas', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  assert.equal(formatRelative('2026-12-16', now), 'hoy');
  assert.equal(formatRelative('2026-12-15', now), 'ayer');
  assert.equal(formatRelative('2026-12-12', now), 'hace 4 días');
  assert.equal(formatRelative('2026-12-02', now), 'hace 2 semanas');
  assert.equal(formatRelative('basura', now), '');
});

test('opciones de zona a partir de los anillos', () => {
  assert.deepEqual(ringOptions({ 0: 'León capital', 1: 'Alfoz', 2: 'Provincia' }), [
    { value: '0', label: 'Solo León capital' },
    { value: '1', label: 'Hasta Alfoz' },
    { value: '', label: 'Toda el área' },
  ]);
});

test('mensajes de estado', () => {
  const meta = { total: 5, companies: 2, generatedAt: '2026-12-16T10:00:00Z' };
  const now = new Date('2026-12-16T12:00:00Z');
  assert.match(describeStatus({ shown: 5, total: 5, meta, now }), /5 de 5 ofertas · 2 empresa\(s\) · actualizado hoy/);
  assert.match(describeStatus({ shown: 0, total: 0, meta, now }), /No hay ofertas con esos filtros/);
  assert.match(describeStatus({ shown: 0, total: 0, meta: { ...meta, total: 0 }, now }), /Aún no hay ofertas/);
});
