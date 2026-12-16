import { runSource } from './run-source.js';

/** Ejecuta, una tras otra (por educación con los servidores), las fuentes activas de una ciudad. */
export async function runCity({ city, sources, deps, onlySourceId = null }) {
  const selected = sources.filter((s) => s.enabled && (!onlySourceId || s.id === onlySourceId));
  if (onlySourceId && selected.length === 0) {
    throw new Error(`No hay ninguna fuente activa con id "${onlySourceId}" en ${city.slug}`);
  }
  deps.log.info(`Ciudad ${city.slug}: ${selected.length} fuente(s) activa(s)`);

  const results = [];
  for (const source of selected) {
    results.push(await runSource({ source, city, deps }));
  }
  return results;
}
