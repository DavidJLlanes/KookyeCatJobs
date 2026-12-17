import * as cheerio from 'cheerio';
import { collapseSpaces } from '../../core/normalize/text.js';

const HARD_MAX_DETAILS = 50; // tope de cortesía: fichas abiertas por ejecución

/** "Ponferrada (León)" → "Ponferrada": la provincia entre paréntesis confundiría al filtro de área. */
export const stripProvince = (text) => collapseSpaces(text.replace(/\s*\([^)]*\)\s*$/, ''));

/**
 * Lee pares "<strong>Etiqueta:</strong> valor" de una ficha. `labels`: { campo: "Etiqueta:" }.
 * Devuelve solo los campos encontrados. El valor es el texto del padre sin la etiqueta.
 */
export function extractLabeled(html, labels) {
  const $ = cheerio.load(html);
  const found = {};
  for (const [field, label] of Object.entries(labels)) {
    const $label = $('strong, b, dt, th').filter((_, el) => collapseSpaces($(el).text()) === label).first();
    if (!$label.length) continue;
    const $parent = $label.parent();
    const value = collapseSpaces($parent.text().replace($label.text(), ''));
    if (value) found[field] = value;
  }
  return found;
}

/** Abre la ficha de cada oferta y completa empresa/ubicación. Si una ficha falla, se queda el listado. */
export async function enrichFromDetails(raws, labels, http) {
  const limit = Math.min(raws.length, HARD_MAX_DETAILS);
  for (let i = 0; i < limit; i += 1) {
    try {
      const found = extractLabeled(await http.getText(raws[i].url), labels);
      if (found.company) raws[i].company = found.company;
      if (found.location) raws[i].locationText = stripProvince(found.location);
    } catch {
      // ficha inaccesible: se conserva lo del listado
    }
  }
  return raws;
}
