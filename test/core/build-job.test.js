import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildJob } from '../../src/core/model/build-job.js';
import { createAreaMatcher } from '../../src/core/location/area-matcher.js';
import { loadCity } from '../../src/core/config/load.js';

const city = loadCity('leon');
const ctx = {
  source: { id: 'acme', name: 'Acme', company: 'Acme S.L.', defaultLocation: 'León' },
  city,
  resolveArea: createAreaMatcher(city),
  now: new Date('2026-12-16T10:00:00Z'),
};

test('normaliza una oferta completa', () => {
  const { job } = buildJob({
    title: '  Camarero/a ', url: 'https://acme.es/empleo/1?utm_source=x', description: '<p>Buen <b>sitio</b></p>',
    postedAt: '2026-12-10', employmentType: 'FULL_TIME', locationText: 'Villaquilambre, León',
  }, ctx);
  assert.equal(job.title, 'Camarero/a');
  assert.equal(job.company, 'Acme S.L.');
  assert.equal(job.municipality, 'Villaquilambre');
  assert.equal(job.ring, 1);
  assert.equal(job.url, 'https://acme.es/empleo/1');
  assert.equal(job.excerpt, 'Buen sitio');
  assert.equal(job.employmentType, 'Jornada completa');
  assert.match(job.id, /^[0-9a-f]{16}$/);
});

test('sin ubicación usa la ubicación por defecto de la fuente', () => {
  const { job } = buildJob({ title: 'Mozo', url: 'https://acme.es/2' }, ctx);
  assert.equal(job.municipality, 'León');
});

test('descarta ofertas inválidas o fuera del área', () => {
  assert.equal(buildJob({ title: '', url: 'https://acme.es/3' }, ctx).skip, 'invalid');
  assert.equal(buildJob({ title: 'X', url: 'javascript:alert(1)' }, ctx).skip, 'invalid');
  assert.equal(buildJob({ title: 'X', url: 'https://acme.es/4', locationText: 'Madrid' }, ctx).skip, 'out-of-area');
});

test('el id es estable y la huella ignora la fuente', () => {
  const raw = { title: 'Mozo', url: 'https://acme.es/5' };
  const a = buildJob(raw, ctx).job;
  const b = buildJob(raw, ctx).job;
  const other = buildJob(raw, { ...ctx, source: { ...ctx.source, id: 'otra' } }).job;
  assert.equal(a.id, b.id);
  assert.notEqual(a.id, other.id);
  assert.equal(a.fingerprint, other.fingerprint);
});
