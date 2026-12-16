const UNKNOWN_PRIORITY = 9;

const priorityOf = (sourcesById, sourceId) => sourcesById.get(sourceId)?.priority ?? UNKNOWN_PRIORITY;

function compareQuality(sourcesById) {
  return (a, b) =>
    priorityOf(sourcesById, a.sourceId) - priorityOf(sourcesById, b.sourceId) ||
    (a.postedAt ?? '9999').localeCompare(b.postedAt ?? '9999') ||
    a.firstSeenAt.localeCompare(b.firstSeenAt);
}

/**
 * Fusiona la misma oferta publicada en varias fuentes (misma huella título+empresa+municipio).
 * Se queda con las ofertas de la mejor fuente (menor `priority`) y anota en `alsoIn` dónde más aparece.
 * Varias ofertas iguales dentro de UNA misma fuente se respetan: son vacantes distintas.
 */
export function dedupeJobs(jobs, sources) {
  const sourcesById = new Map(sources.map((s) => [s.id, s]));
  const groups = new Map();
  for (const job of jobs) {
    if (!groups.has(job.fingerprint)) groups.set(job.fingerprint, []);
    groups.get(job.fingerprint).push(job);
  }

  const result = [];
  for (const group of groups.values()) {
    const bestSourceId = [...group].sort(compareQuality(sourcesById))[0].sourceId;
    const kept = group.filter((j) => j.sourceId === bestSourceId);
    const others = group.filter((j) => j.sourceId !== bestSourceId);
    const alsoIn = [...new Map(others.map((j) => [j.sourceId, { id: j.sourceId, url: j.url }])).values()];
    kept.forEach((job) => result.push({ ...job, alsoIn }));
  }
  return result;
}
