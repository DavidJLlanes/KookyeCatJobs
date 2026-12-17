import { normalizeKey } from '../../core/normalize/key.js';
import { collapseSpaces } from '../../core/normalize/text.js';

const asArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const ENTITY = '(?:Ayuntamiento|Diputación Provincial|Mancomunidad|Consorcio|Entidad Local Menor)';
// "…, del Ayuntamiento de Villaquilambre (León), referente a la convocatoria para proveer varias plazas."
const TITLE_RE = new RegExp(`\\b(?:del|de la)\\s+(${ENTITY}[^,(]*?)(?:\\s*\\(([^)]+)\\))?,\\s*(?:referente a|relativa a|por la que se)?\\s*(.*?)\\.?$`, 'i');
const IS_CALL = /convocatoria|proveer|bolsa|plaza/i;

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Municipio de la entidad: "Ayuntamiento de La Bañeza" → "La Bañeza"; "Diputación Provincial de León" → "León". */
const placeOf = (entity) => collapseSpaces(entity.replace(new RegExp(`^${ENTITY}\\s*(?:de la |del |de los |de las |de )?`, 'i'), ''));

/**
 * Convierte un ítem del sumario del BOE en una oferta "cruda", o null si no es una convocatoria
 * de una entidad local de las provincias buscadas (`wanted`: [{name, key}]).
 */
export function mapItem(item, day, wanted) {
  const match = TITLE_RE.exec(collapseSpaces(item.titulo));
  if (!match || !IS_CALL.test(item.titulo)) return null;
  const [, entity, parenthesis, rest] = match;
  const place = placeOf(entity);
  const province = wanted.find((p) => p.key === normalizeKey(parenthesis ?? place));
  if (!province || !place) return null;
  return {
    title: capitalize(rest.replace(/^la\s+/i, '')) || 'Convocatoria de empleo público',
    company: collapseSpaces(entity),
    url: `https://www.boe.es/diario_boe/txt.php?id=${item.identificador}`,
    externalId: item.identificador,
    locationText: place,
    postedAt: `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`,
    employmentType: null,
    salaryText: '',
    description: 'Convocatoria publicada en el BOE (plazo: 20 días hábiles desde su publicación).',
  };
}

/** Recorre el sumario de un día: secciones `sections` (p. ej. "2B"), departamento "Administración Local". */
export function offersFromSumario(json, day, { wanted, sections }) {
  const raws = [];
  for (const daily of asArray(json?.data?.sumario?.diario)) {
    for (const section of asArray(daily.seccion).filter((s) => sections.includes(s.codigo))) {
      for (const department of asArray(section.departamento).filter((d) => /administraci[oó]n local/i.test(d.nombre))) {
        for (const epigraph of asArray(department.epigrafe)) {
          for (const item of asArray(epigraph.item)) {
            const raw = mapItem(item, day, wanted);
            if (raw) raws.push(raw);
          }
        }
      }
    }
  }
  return raws;
}
