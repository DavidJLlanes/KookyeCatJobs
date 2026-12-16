import { openDb } from './db.js';
import { createJobsRepo } from './repositories/jobs-repo.js';
import { createRunsRepo } from './repositories/runs-repo.js';

/** Punto único de entrada al almacenamiento: abre la BD y devuelve sus repositorios. */
export function openStorage(path) {
  const db = openDb(path);
  return { db, jobs: createJobsRepo(db), runs: createRunsRepo(db), close: () => db.close() };
}
