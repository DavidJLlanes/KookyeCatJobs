import { collapseSpaces } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';

const FALLBACK_BASE = 'https://empleo.jcyl.es/';

// Solo el municipio: si añadiéramos la provincia ("Ponferrada, León"), el filtro de área
// reconocería "León" y metería en la capital toda la provincia.
// ECyL escribe el artículo al final: "Bañeza (La)" → "La Bañeza".
const ARTICLE_AT_END = /^(.+?)\s*\((el|la|los|las)\)$/i;

function locationOf(offer) {
  const name = collapseSpaces(offer.localidad_asset0);
  const match = ARTICLE_AT_END.exec(name);
  return match ? `${match[2]} ${match[1]}` : name;
}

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
