import { RobotsBlockedError } from '../core/http/errors.js';
import { detectAts } from './ats-signatures.js';
import { findCareersLinks } from './find-careers-links.js';
import { probeUrl } from './probe-url.js';

const MAX_FOLLOWED = 2; // enlaces de empleo que se sondean por empresa

/** Código corto del veredicto de `probeUrl`, para listas de cientos de empresas. */
export function shortCode(report) {
  if (!report.robotsAllowed) return 'ROBOTS';
  if (!report.reachable) return 'ERROR';
  if (report.jsonLdPostings > 0) return `LISTO-jsonld(${report.jsonLdPostings})`;
  if (report.ats.length) return `ATS:${report.ats.join('+')}`;
  if (report.selectors.length) return `SELECTORES(${report.selectors[0].count})`;
  return 'SIN-LISTADO';
}

/**
 * Descubre la página de empleo de una web corporativa: lee la portada, busca enlaces tipo
 * "trabaja con nosotros" y sondea los mejores. Devuelve { home, links: [{ url, code, report }] }.
 */
export async function discoverSite(homeUrl, { http }) {
  let html;
  try {
    html = await http.getText(homeUrl);
  } catch (err) {
    return { home: err instanceof RobotsBlockedError ? 'ROBOTS' : 'SIN-WEB', error: err.message, links: [] };
  }
  const links = [];
  for (const url of findCareersLinks(html, homeUrl).slice(0, MAX_FOLLOWED)) {
    const report = await probeUrl(url, { http });
    links.push({ url, code: shortCode(report), report });
  }
  const ats = detectAts(html);
  return { home: 'OK', homeAts: ats, links };
}
