import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStorage } from '../../src/storage/index.js';
import { makeJob } from '../helpers/make-job.js';

const T1 = '2026-12-10T10:00:00.000Z';
const T2 = '2026-12-10T13:00:00.000Z';
const T3 = '2026-12-10T16:00:00.000Z';
const T4 = '2026-12-10T19:00:00.000Z';

test('upsert distingue nuevas de actualizadas y conserva first_seen', () => {
  const { jobs } = openStorage(':memory:');
  assert.deepEqual(jobs.upsertMany([makeJob()], T1), { inserted: 1, updated: 0 });
  assert.deepEqual(jobs.upsertMany([makeJob({ title: 'Camarero/a (nuevo)' })], T2), { inserted: 0, updated: 1 });
  const [job] = jobs.listActive('leon');
  assert.equal(job.title, 'Camarero/a (nuevo)');
  assert.equal(job.firstSeenAt, T1);
  assert.equal(job.lastSeenAt, T2);
});

test('ids repetidos en un mismo lote cuentan una sola vez', () => {
  const { jobs } = openStorage(':memory:');
  assert.deepEqual(jobs.upsertMany([makeJob(), makeJob()], T1), { inserted: 1, updated: 0 });
});

test('una oferta caduca tras N ejecuciones sin verse y revive si reaparece', () => {
  const { jobs } = openStorage(':memory:');
  jobs.upsertMany([makeJob()], T1);

  assert.equal(jobs.expireMissing('acme', T2, 3), 0);
  assert.equal(jobs.expireMissing('acme', T3, 3), 0);
  assert.equal(jobs.listActive('leon').length, 1);
  assert.equal(jobs.expireMissing('acme', T4, 3), 1);
  assert.equal(jobs.listActive('leon').length, 0);

  jobs.upsertMany([makeJob()], '2026-12-11T10:00:00.000Z');
  assert.equal(jobs.listActive('leon').length, 1);
});

test('lo visto en esta ejecución no suma "no visto"; otras fuentes no se tocan', () => {
  const { jobs } = openStorage(':memory:');
  jobs.upsertMany([makeJob(), makeJob({ id: 'b', sourceId: 'otra' })], T1);
  jobs.upsertMany([makeJob()], T2);
  jobs.expireMissing('acme', T2, 1);
  assert.deepEqual(jobs.listActive('leon').map((j) => j.id).sort(), ['b', 'job1']);
});

test('runs: registra inicio y fin y devuelve la última por fuente', () => {
  const { runs } = openStorage(':memory:');
  const first = runs.start('acme', T1);
  runs.finish(first, { status: 'error', error: 'caído' });
  const second = runs.start('acme', T2);
  runs.finish(second, { status: 'ok', found: 3 });
  const [latest] = runs.latestPerSource();
  assert.equal(latest.status, 'ok');
  assert.equal(latest.found, 3);
});
