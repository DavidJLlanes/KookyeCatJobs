import * as cheerio from 'cheerio';
import { collapseSpaces } from '../../core/normalize/text.js';

const HARD_MAX_DETAILS = 30; // tope de cortesía: textos del BOE abiertos por ejecución
const NUMBERS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const PLAZA_RE = /^(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|\d+)\s+plazas?\s+de(?:l| la| los| las)?\s+(.+)$/i;
const CUT_RE = /\s*(?:,|\(|;|\sde la plantilla|\sde la escala|\sperteneciente|\spertenecientes|\sadscrit|\spor el sistema|\sa cubrir).*$/i;

/** Puestos de una convocatoria del BOE: "Cuatro plazas de Oficial/a de Policía Local, …" → "4× Oficial/a de Policía Local". */
export function positionsFromHtml(html) {
  const $ = cheerio.load(html);
  const found = [];
  $('p').each((_, element) => {
    const match = PLAZA_RE.exec(collapseSpaces($(element).text()));
    if (!match) return;
    const count = NUMBERS[match[1].toLowerCase()] ?? Number(match[1]);
    const name = collapseSpaces(match[2].replace(CUT_RE, ''));
    if (name) found.push(`${count}× ${name}`);
  });
  return [...new Set(found)];
}

const MAX_TITLE = 180;

/** Sustituye el título genérico por los puestos si se encuentran; si una ficha falla, se conserva. */
export async function enrichWithPositions(raws, http) {
  for (const raw of raws.slice(0, HARD_MAX_DETAILS)) {
    try {
      const positions = positionsFromHtml(await http.getText(raw.url));
      if (positions.length === 0) continue;
      const joined = positions.join('; ');
      raw.title = joined.length > MAX_TITLE ? `${joined.slice(0, MAX_TITLE - 1)}…` : joined;
    } catch {
      // texto inaccesible: se queda el título genérico
    }
  }
  return raws;
}
