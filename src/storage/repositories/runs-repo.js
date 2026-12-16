export function createRunsRepo(db) {
  const insert = db.prepare("INSERT INTO runs (source_id, started_at, status) VALUES (?, ?, 'running')");
  const finish = db.prepare(`
    UPDATE runs SET finished_at = @finishedAt, status = @status, found = @found, inserted = @inserted,
                    updated = @updated, expired = @expired, skipped = @skipped, error = @error
    WHERE id = @id`);
  const latest = db.prepare(`
    SELECT r.* FROM runs r
    JOIN (SELECT source_id, MAX(id) AS id FROM runs GROUP BY source_id) last ON last.id = r.id`);

  return {
    start: (sourceId, startedAt) => Number(insert.run(sourceId, startedAt).lastInsertRowid),

    finish: (id, result) => {
      finish.run({
        id,
        finishedAt: new Date().toISOString(),
        found: 0,
        inserted: 0,
        updated: 0,
        expired: 0,
        skipped: 0,
        error: null,
        ...result,
      });
    },

    /** Última ejecución de cada fuente. */
    latestPerSource: () => latest.all(),
  };
}
