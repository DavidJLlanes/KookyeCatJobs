import { collapseSpaces } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';

const FALLBACK_BASE = 'https://empleopublico.jcyl.es/';

/**
 * Una convocatoria o bolsa de empleo público de la Junta → oferta "cruda" para `buildJob`.
 * `location` ya llega resuelta (la provincia buscada): en este dataset `municipio` es en
 * realidad la lista de provincias de la convocatoria ("Burgos, León, Salamanca").
 */
export function mapOffer(entry, location) {
  const deadline = entry.fecha_de_finalizacion;
  return {
    title: collapseSpaces(entry.titulo),
    company: '', // `buildJob` usa `source.company`
    url: normalizeUrl(entry.enlace_al_contenido, FALLBACK_BASE),
    externalId: entry.identificador ?? null,
    locationText: location,
    postedAt: entry.fechabocyl ?? entry.fecha_de_inicio ?? null,
    employmentType: null,
    salaryText: '',
    description: deadline ? `Plazo de presentación hasta el ${deadline}.` : '',
  };
}
