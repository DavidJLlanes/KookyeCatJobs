import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { exportCity } from './export-city.js';

/** Genera `dist/`: copia de `web/` + datos de la ciudad en `dist/data/<ciudad>/`. */
export function buildSite({ webDir, distDir, city, sources, storage, now }) {
  if (!existsSync(webDir)) throw new Error(`No existe la carpeta web: ${webDir}`);
  rmSync(distDir, { recursive: true, force: true });
  cpSync(webDir, distDir, { recursive: true });
  return exportCity({ city, sources, storage, outDir: join(distDir, 'data'), now });
}
