import { join } from 'node:path';
import { dedupeJobs } from './dedupe-jobs.js';
import { toPublicJob } from './public-job.js';
import { buildMeta } from './build-meta.js';
import { writeJsonAtomic } from './write-json.js';

// Súbelo si cambia la forma de jobs.json / meta.json de manera incompatible con la web.
export const SCHEMA_VERSION = 1;

const sortKey = (job) => job.postedAt ?? job.firstSeenAt;

/** Genera `<outDir>/<ciudad>/jobs.json` y `meta.json` a partir de las ofertas activas. */
export function exportCity({ city, sources, storage, outDir, now = new Date() }) {
  const sourceNames = new Map(sources.map((s) => [s.id, s.name]));
  const activeIds = new Set(sources.filter((s) => s.enabled).map((s) => s.id));

  const unique = dedupeJobs(
    storage.jobs.listActive(city.slug).filter((j) => activeIds.has(j.sourceId)),
    sources,
  );
  const jobs = unique
    .map((job) => toPublicJob(job, sourceNames))
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)) || a.title.localeCompare(b.title, 'es'));

  const generatedAt = now.toISOString();
  const meta = buildMeta({ city, jobs, generatedAt, schemaVersion: SCHEMA_VERSION });

  writeJsonAtomic(join(outDir, city.slug, 'jobs.json'), { schemaVersion: SCHEMA_VERSION, generatedAt, jobs });
  writeJsonAtomic(join(outDir, city.slug, 'meta.json'), meta);
  return meta;
}
