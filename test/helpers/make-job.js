/** Oferta normalizada de ejemplo para tests (se pueden sobrescribir campos). */
export function makeJob(overrides = {}) {
  return {
    id: 'job1',
    citySlug: 'leon',
    sourceId: 'acme',
    externalId: null,
    title: 'Camarero/a',
    company: 'Acme',
    municipality: 'León',
    ring: 0,
    locationText: 'León',
    url: 'https://acme.es/1',
    postedAt: '2026-12-10',
    employmentType: null,
    salaryText: null,
    excerpt: null,
    fingerprint: 'fp-1',
    ...overrides,
  };
}
