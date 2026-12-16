import { mapPost } from './map-post.js';

const DEFAULT_PER_PAGE = 100;

function buildUrl(source) {
  const options = source.options ?? {};
  const url = new URL(source.url);
  if (options.categories?.length) url.searchParams.set('categories', options.categories.join(','));
  url.searchParams.set('per_page', String(options.perPage ?? DEFAULT_PER_PAGE));
  url.searchParams.set('_fields', 'id,date,link,title');
  return url.toString();
}

/**
 * Ofertas publicadas como entradas de WordPress, leídas por su API REST.
 * `source.url` es el endpoint de entradas, p. ej. https://empresa.es/wp-json/wp/v2/posts
 * Opciones (`source.options`):
 *   categories:  ids de categoría que contienen las ofertas (si no, todas las entradas)
 *   titleStrip:  regex (texto) que se quita del título, p. ej. "^OFERTA\\s*[–-]\\s*"
 *   perPage:     entradas por petición (100, el máximo de WordPress)
 * Solo se lee la primera página: una web con más de `perPage` ofertas necesita paginar.
 */
export default {
  type: 'wordpress',

  async collect(source, { http }) {
    const posts = JSON.parse(await http.getText(buildUrl(source)));
    if (!Array.isArray(posts)) throw new Error('La API de WordPress no devolvió una lista de entradas');
    const titleStrip = source.options?.titleStrip ? new RegExp(source.options.titleStrip, 'i') : null;
    return posts.map((post) => mapPost(post, { titleStrip }));
  },
};
