import { tokenize } from './normalize.js';

/** `ring` vacío = toda el área; si no, solo hasta ese anillo (0 capital, 1 alfoz, 2 provincia). */
export function filterJobs(jobs, { q = '', ring = '', municipality = '' } = {}) {
  const tokens = tokenize(q);
  const maxRing = ring === '' ? Infinity : Number(ring);
  return jobs.filter(
    (job) =>
      job.ring <= maxRing &&
      (!municipality || job.municipality === municipality) &&
      tokens.every((token) => job.searchText.includes(token)),
  );
}

export function sortJobs(jobs, sort = 'recent') {
  const copy = [...jobs];
  if (sort === 'company') return copy.sort((a, b) => a.company.localeCompare(b.company, 'es') || b.sortTime - a.sortTime);
  return copy.sort((a, b) => b.sortTime - a.sortTime);
}
