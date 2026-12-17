import { getConnector } from '../connectors/registry.js';
import { RobotsBlockedError } from '../core/http/errors.js';
import { buildJob } from '../core/model/build-job.js';

function buildAll(raws, ctx) {
  const jobs = [];
  let skipped = 0;
  for (const raw of raws) {
    const { job } = buildJob(raw, ctx);
    if (job) jobs.push(job);
    else skipped += 1;
  }
  return { jobs, skipped };
}

/**
 * Ejecuta una fuente: recoge, normaliza, guarda y caduca lo que ya no aparece.
 * Nunca lanza: devuelve un resumen con `status` (ok | empty | blocked | error).
 */
export async function runSource({ source, city, deps }) {
  const { storage, http, log, resolveArea, expireAfterMissedRuns, clock = () => new Date() } = deps;
  const startedAt = clock().toISOString();
  const runId = storage.runs.start(source.id, startedAt);
  const summary = { sourceId: source.id, status: 'ok', found: 0, inserted: 0, updated: 0, expired: 0, skipped: 0 };

  try {
    const raws = await getConnector(source.type).collect(source, { http, log, clock });
    summary.found = raws.length;

    // Una fuente que de pronto no devuelve nada suele estar rota: no caducamos nada.
    // Excepción: si el conector descartó ofertas a propósito (`filteredOut`, p. ej. plazo vencido),
    // que quede a 0 es normal y las antiguas deben poder caducar.
    const suspicious = raws.length === 0 && !raws.filteredOut;
    if (suspicious && storage.jobs.countActiveBySource(source.id) > 0) {
      summary.status = 'empty';
      summary.error = 'La fuente no devolvió ofertas (¿ha cambiado la web?)';
    } else {
      const { jobs, skipped } = buildAll(raws, { source, city, resolveArea, now: clock() });
      summary.skipped = skipped;
      Object.assign(summary, storage.jobs.upsertMany(jobs, startedAt));
      summary.expired = storage.jobs.expireMissing(source.id, startedAt, expireAfterMissedRuns);
    }
  } catch (err) {
    summary.status = err instanceof RobotsBlockedError ? 'blocked' : 'error';
    summary.error = err.message;
  }

  storage.runs.finish(runId, summary);
  log[summary.status === 'ok' ? 'info' : 'warn'](
    `[${source.id}] ${summary.status}: ${summary.found} encontradas, ${summary.inserted} nuevas, ` +
      `${summary.updated} actualizadas, ${summary.expired} caducadas, ${summary.skipped} descartadas` +
      (summary.error ? ` — ${summary.error}` : ''),
  );
  return summary;
}
