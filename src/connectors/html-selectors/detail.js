import * as cheerio from 'cheerio';
import { collapseSpaces } from '../../core/normalize/text.js';
import { parseSpanishDate } from '../../core/normalize/es-date.js';

const HARD_MAX_DETAILS = 50; // tope de cortesía: fichas abiertas por ejecución
const clean = (text) => collapseSpaces(text).replace(/:$/, '').toLowerCase();

/** "Ponferrada (León)" → "Ponferrada": la provincia entre paréntesis confundiría al filtro de área. */
export const stripProvince = (text) => collapseSpaces(text.replace(/\s*\([^)]*\)\s*$/, ''));

/**
 * Lee pares etiqueta/valor de una ficha. `labels`: { campo: "Etiqueta:" }. Dos formas:
 *   <strong>Etiqueta:</strong> valor   (valor = texto del padre sin la etiqueta)
 *   <div>Etiqueta</div><div>valor</div>  (valor = el elemento siguiente, p. ej. campos de Drupal)
 * Devuelve solo los campos encontrados.
 */
export function extractLabeled(html, labels) {
  const $ = cheerio.load(html);
  const found = {};
  for (const [field, label] of Object.entries(labels)) {
    const want = clean(label);
    const $strong = $('strong, b, dt, th').filter((_, el) => clean($(el).text()) === want).first();
    let value = '';
    if ($strong.length) {
      value = collapseSpaces($strong.parent().text().replace($strong.text(), ''));
      if (!value) value = collapseSpaces($strong.next().text());
    } else {
      const $leaf = $('div, span, p, label, h3, h4').filter((_, el) => $(el).children().length === 0 && clean($(el).text()) === want).first();
      if ($leaf.length) value = collapseSpaces($leaf.next().text() || $leaf.parent().next().text());
    }
    if (value) found[field] = value;
  }
  return found;
}

/**
 * Abre la ficha de cada oferta y completa empresa/ubicación. Si una ficha falla, se queda el listado.
 * Con el campo `deadline` en `labels`, descarta las ofertas cuyo plazo ya pasó (`today` = "YYYY-MM-DD").
 * El array devuelto lleva `filteredOut` (cuántas se descartaron): así `run-source` distingue
 * "todo vencido" (normal) de "la web ya no devuelve nada" (posible rotura).
 */
export async function enrichFromDetails(raws, labels, http, today) {
  const limit = Math.min(raws.length, HARD_MAX_DETAILS);
  const expired = new Set();
  for (let i = 0; i < limit; i += 1) {
    try {
      const found = extractLabeled(await http.getText(raws[i].url), labels);
      if (found.company) raws[i].company = found.company;
      if (found.location) raws[i].locationText = stripProvince(found.location);
      const deadline = parseSpanishDate(found.deadline);
      if (deadline && deadline < today) expired.add(raws[i]);
    } catch {
      // ficha inaccesible: se conserva lo del listado
    }
  }
  const kept = raws.filter((raw) => !expired.has(raw));
  kept.filteredOut = expired.size;
  return kept;
}
