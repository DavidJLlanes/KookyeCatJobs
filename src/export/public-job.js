/** Lo único que se publica de cada oferta (contrato con la web; ver docs/ARCHITECTURE.md). */
export function toPublicJob(job, sourceNames) {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    municipality: job.municipality,
    ring: job.ring,
    url: job.url,
    postedAt: job.postedAt,
    firstSeenAt: job.firstSeenAt,
    employmentType: job.employmentType,
    salaryText: job.salaryText,
    excerpt: job.excerpt,
    source: { id: job.sourceId, name: sourceNames.get(job.sourceId) ?? job.sourceId },
    alsoIn: job.alsoIn.map((o) => ({ ...o, name: sourceNames.get(o.id) ?? o.id })),
  };
}
