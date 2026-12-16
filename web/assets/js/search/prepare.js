import { normalizeKey } from './normalize.js';

/** Añade a cada oferta el texto de búsqueda ya normalizado y su fecha como número (una sola vez, al cargar). */
export function prepareJobs(jobs) {
  return jobs.map((job) => ({
    ...job,
    searchText: normalizeKey([job.title, job.company, job.municipality, job.excerpt].join(' ')),
    sortTime: Date.parse(job.postedAt ?? job.firstSeenAt) || 0,
  }));
}
