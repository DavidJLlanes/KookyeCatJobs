import { stripHtml } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';

/**
 * Una entrada de WordPress (API REST) → oferta "cruda" que entiende `buildJob`.
 * No se usa el contenido: en muchas webs es código del maquetador (Divi, Elementor…).
 * La ubicación y la empresa salen de `defaultLocation` y `company` de la fuente.
 */
export function mapPost(post, { titleStrip } = {}) {
  let title = stripHtml(post.title?.rendered);
  if (titleStrip) title = title.replace(titleStrip, '').trim();
  return {
    title,
    company: '',
    url: normalizeUrl(post.link),
    externalId: post.id ?? null,
    locationText: '',
    postedAt: post.date ?? null,
    employmentType: null,
    salaryText: '',
    description: '',
  };
}
