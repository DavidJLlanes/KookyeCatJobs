import { loadApp, loadCity, loadSources } from '../core/config/load.js';
import { fromRoot } from '../core/config/paths.js';
import { createHttpClient } from '../core/http/client.js';
import { createLogger } from '../core/log/logger.js';
import { createAreaMatcher } from '../core/location/area-matcher.js';
import { openStorage } from '../storage/index.js';

/** Construye lo que necesitan los comandos. Cada pieza es perezosa para no abrir lo que no se usa. */
export function createContext({ citySlug = 'leon' } = {}) {
  const app = loadApp();
  const log = createLogger();
  return {
    app,
    log,
    citySlug,
    city: () => loadCity(citySlug),
    sources: () => loadSources(citySlug),
    http: (overrides = {}) => createHttpClient({ userAgent: app.userAgent, ...app.http, ...overrides }),
    storage: () => openStorage(fromRoot(process.env.JOBS_DB_PATH ?? app.dbPath)),
    areaMatcher: () => createAreaMatcher(loadCity(citySlug)),
    paths: { web: fromRoot('web'), dist: fromRoot(process.env.JOBS_DIST_DIR ?? app.distDir) },
  };
}
