import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dedupeJobs } from '../../src/export/dedupe-jobs.js';
import { exportCity, SCHEMA_VERSION } from '../../src/export/export-city.js';
import { openStorage } from '../../src/storage/index.js';
import { loadCity } from '../../src/core/config/load.js';
import { makeJob } from '../helpers/make-job.js';

const sources = [
  { id: 'empresa', name: 'Web de la empresa', enabled: true, priority: 1 },
  { id: 'portal', name: 'Portal', enabled: true, priority: 3 },
  { id: 'apagada', name: 'Apagada', enabled: false, priority: 1 },
];
const withSeen = (job) => ({ ...job, firstSeenAt: '2026-12-10T10:00:00.000Z' });

test('dedupe: gana la fuente de menor prioridad y anota dónde más aparece', () => {
  const result = dedupeJobs([
    withSeen(makeJob({ id: 'p', sourceId: 'portal', url: 'https://portal/1' })),
    withSeen(makeJob({ id: 'e', sourceId: 'empresa', url: 'https://empresa/1' })),
  ], sources);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'e');
  assert.deepEqual(result[0].alsoIn, [{ id: 'portal', url: 'https://portal/1' }]);
});

test('dedupe: vacantes iguales dentro de una misma fuente se conservan', () => {
  const result = dedupeJobs([
    withSeen(makeJob({ id: 'a', sourceId: 'empresa' })),
    withSeen(makeJob({ id: 'b', sourceId: 'empresa' })),
  ], sources);
  assert.equal(result.length, 2);
});

test('exportCity escribe jobs.json y meta.json solo con fuentes activas y datos públicos', () => {
  const storage = openStorage(':memory:');
  const outDir = mkdtempSync(join(tmpdir(), 'kcj-export-'));
  storage.jobs.upsertMany([
    makeJob({ id: '1', sourceId: 'empresa', fingerprint: 'x', title: 'Zeta', postedAt: '2026-12-01' }),
    makeJob({ id: '2', sourceId: 'empresa', fingerprint: 'y', title: 'Alfa', municipality: 'Astorga', ring: 2, postedAt: '2026-12-14' }),
    makeJob({ id: '3', sourceId: 'apagada', fingerprint: 'z', title: 'Oculta' }),
  ], '2026-12-15T10:00:00.000Z');

  const meta = exportCity({ city: loadCity('leon'), sources, storage, outDir, now: new Date('2026-12-16T10:00:00Z') });

  const data = JSON.parse(readFileSync(join(outDir, 'leon', 'jobs.json'), 'utf8'));
  assert.equal(data.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(data.jobs.map((j) => j.title), ['Alfa', 'Zeta']); // más reciente primero
  assert.equal(meta.total, 2);
  assert.deepEqual(meta.municipalities.map((m) => m.name), ['León', 'Astorga']);
  assert.ok(!('fingerprint' in data.jobs[0]) && !('sourceId' in data.jobs[0]));
  assert.equal(data.jobs[0].source.name, 'Web de la empresa');
  assert.deepEqual(JSON.parse(readFileSync(join(outDir, 'leon', 'meta.json'), 'utf8')), meta);
});
