import { rowToJob } from './job-mapper.js';

const UPSERT_SQL = `
  INSERT INTO jobs (id, city_slug, source_id, external_id, title, company, municipality, ring,
                    location_text, url, posted_at, employment_type, salary_text, excerpt, fingerprint,
                    status, first_seen_at, last_seen_at, missed_runs)
  VALUES (@id, @citySlug, @sourceId, @externalId, @title, @company, @municipality, @ring,
          @locationText, @url, @postedAt, @employmentType, @salaryText, @excerpt, @fingerprint,
          'active', @seenAt, @seenAt, 0)
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title, company = excluded.company, municipality = excluded.municipality,
    ring = excluded.ring, location_text = excluded.location_text, url = excluded.url,
    posted_at = excluded.posted_at, employment_type = excluded.employment_type,
    salary_text = excluded.salary_text, excerpt = excluded.excerpt, fingerprint = excluded.fingerprint,
    status = 'active', last_seen_at = excluded.last_seen_at, missed_runs = 0`;

export function createJobsRepo(db) {
  const exists = db.prepare('SELECT 1 FROM jobs WHERE id = ?');
  const upsert = db.prepare(UPSERT_SQL);
  const bumpMissed = db.prepare(
    "UPDATE jobs SET missed_runs = missed_runs + 1 WHERE source_id = ? AND status = 'active' AND last_seen_at < ?",
  );
  const expire = db.prepare(
    "UPDATE jobs SET status = 'expired' WHERE source_id = ? AND status = 'active' AND missed_runs >= ?",
  );

  const upsertTx = db.transaction((jobs, seenAt) => {
    let inserted = 0;
    let updated = 0;
    for (const job of jobs) {
      if (exists.get(job.id)) updated += 1;
      else inserted += 1;
      upsert.run({ ...job, seenAt });
    }
    return { inserted, updated };
  });

  const expireTx = db.transaction((sourceId, runStartedAt, maxMisses) => {
    bumpMissed.run(sourceId, runStartedAt);
    return expire.run(sourceId, maxMisses).changes;
  });

  return {
    /** Inserta o actualiza ofertas vistas en esta ejecución. */
    upsertMany: (jobs, seenAt) => upsertTx([...new Map(jobs.map((j) => [j.id, j])).values()], seenAt),

    /** Suma un "no visto" a las ofertas de la fuente que no aparecieron y caduca las que llegan al límite. */
    expireMissing: (sourceId, runStartedAt, maxMisses) => expireTx(sourceId, runStartedAt, maxMisses),

    countActiveBySource: (sourceId) =>
      db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE source_id = ? AND status = 'active'").get(sourceId).n,

    listActive: (citySlug) =>
      db.prepare("SELECT * FROM jobs WHERE city_slug = ? AND status = 'active'").all(citySlug).map(rowToJob),
  };
}
