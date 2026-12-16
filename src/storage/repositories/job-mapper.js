/** Fila SQLite (snake_case) → objeto de dominio (camelCase). */
export function rowToJob(row) {
  return {
    id: row.id,
    citySlug: row.city_slug,
    sourceId: row.source_id,
    externalId: row.external_id,
    title: row.title,
    company: row.company,
    municipality: row.municipality,
    ring: row.ring,
    locationText: row.location_text,
    url: row.url,
    postedAt: row.posted_at,
    employmentType: row.employment_type,
    salaryText: row.salary_text,
    excerpt: row.excerpt,
    fingerprint: row.fingerprint,
    status: row.status,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
    missedRuns: row.missed_runs,
  };
}
