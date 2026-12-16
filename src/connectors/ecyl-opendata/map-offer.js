import { collapseSpaces } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';

const FALLBACK_BASE = 'https://empleo.jcyl.es/';

// Solo el municipio: si añadiéramos la provincia ("Ponferrada, León"), el filtro de área
// reconocería "León" y metería en la capital toda la provincia.
const locationOf = (offer) => collapseSpaces(offer.localidad_asset0);

/** Una oferta del JSON de datos abiertos de la Junta → oferta "cruda" que entiende `buildJob`. */
export function mapOffer(offer) {
  return {
    title: collapseSpaces(offer.titulo),
    company: '', // el dataset no informa de la empresa: `buildJob` usa `source.company`
    url: normalizeUrl(offer.enlace_al_contenido, FALLBACK_BASE),
    externalId: offer.identificador ?? null,
    locationText: locationOf(offer),
    postedAt: offer.fecha_publicacion ?? null,
    employmentType: null,
    salaryText: '',
    description: typeof offer.descripcion === 'string' ? offer.descripcion : '',
  };
}
