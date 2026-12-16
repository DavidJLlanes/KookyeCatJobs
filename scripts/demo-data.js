// SOLO PARA VER LA WEB EN LOCAL: genera dist/ con ofertas FALSAS en una BD temporal.
// Nunca toca var/jobs.db ni se publica (publish.sh reconstruye dist/ con datos reales).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite } from '../src/export/build-site.js';
import { openStorage } from '../src/storage/index.js';
import { loadCity } from '../src/core/config/load.js';
import { fromRoot } from '../src/core/config/paths.js';

const city = loadCity('leon');
const sources = [
  { id: 'demo-empresa', name: 'Empresa Demo (datos falsos)', enabled: true, priority: 1 },
  { id: 'demo-portal', name: 'Portal Demo (datos falsos)', enabled: true, priority: 3 },
];
const storage = openStorage(join(mkdtempSync(join(tmpdir(), 'kcj-demo-')), 'demo.db'));

const base = { citySlug: 'leon', externalId: null, locationText: 'León', salaryText: null, excerpt: 'Oferta de demostración: texto de ejemplo para ver el diseño de la tarjeta.' };
const demo = [
  ['Camarero/a de sala', 'Bar Demo', 'León', 0, 'Jornada completa', '2026-12-15'],
  ['Desarrollador/a web junior', 'Estudio Demo', 'León', 0, 'Jornada completa', '2026-12-14'],
  ['Administrativo/a contable', 'Gestoría Demo', 'San Andrés del Rabanedo', 1, 'Media jornada', '2026-12-10'],
  ['Conductor/a de reparto', 'Logística Demo', 'Villaquilambre', 1, 'Jornada completa', '2026-12-01'],
  ['Operario/a de producción', 'Fábrica Demo', 'La Robla', 2, 'Temporal', null],
];
const jobs = demo.map(([title, company, municipality, ring, employmentType, postedAt], i) => ({
  ...base, id: `demo${i}`, sourceId: 'demo-empresa', title, company, municipality, ring,
  employmentType, postedAt, url: `https://example.com/oferta/${i}`, fingerprint: `fp${i}`,
}));
jobs.push({ ...jobs[0], id: 'demo-dup', sourceId: 'demo-portal', url: 'https://example.org/portal/1' });

for (const job of jobs) storage.jobs.upsertMany([job], '2026-12-16T09:00:00.000Z');
const meta = buildSite({ webDir: fromRoot('web'), distDir: fromRoot('dist'), city, sources, storage, now: new Date('2026-12-16T10:00:00Z') });
console.log(`dist/ de DEMOSTRACIÓN listo (${meta.total} ofertas falsas). Verlo: npm run serve`);
storage.close();
