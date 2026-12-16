import { RobotsBlockedError } from '../core/http/errors.js';
import { extractJsonLd } from '../connectors/jsonld/extract-jsonld.js';
import { findJobPostings } from '../connectors/jsonld/find-postings.js';
import { detectAts } from './ats-signatures.js';

/** Analiza una URL de empleo y dice qué conector sería viable. No guarda nada. */
export async function probeUrl(url, { http }) {
  const report = { url, robotsAllowed: true, reachable: false, jsonLdPostings: 0, ats: [], verdict: '' };
  try {
    const html = await http.getText(url);
    report.reachable = true;
    report.jsonLdPostings = findJobPostings(extractJsonLd(html)).length;
    report.ats = detectAts(html);
  } catch (err) {
    if (err instanceof RobotsBlockedError) report.robotsAllowed = false;
    report.error = err.message;
  }
  report.verdict = verdictOf(report);
  return report;
}

function verdictOf(r) {
  if (!r.robotsAllowed) return 'NO rastrear: robots.txt lo prohíbe.';
  if (!r.reachable) return 'No se pudo leer la página.';
  if (r.jsonLdPostings > 0) return `Listo: conector "jsonld" (${r.jsonLdPostings} ofertas con datos estructurados).`;
  if (r.ats.length) return `Usa ${r.ats.join(', ')}: requiere conector específico (pendiente).`;
  return 'Sin JSON-LD ni ATS conocido en esta página: probar con followLinks hacia las fichas de detalle.';
}
