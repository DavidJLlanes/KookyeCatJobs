import { postingsFromHtml } from './postings-from-html.js';
import { extractLinks } from './extract-links.js';

const DEFAULT_MAX_DETAIL_PAGES = 50;

/**
 * Conector genérico: lee datos estructurados JobPosting (JSON-LD) de una página de empleo.
 * Opciones de la fuente (`source.options`):
 *   pages:           lista de URLs de listado (por defecto, `source.url`)
 *   followLinks:     { pattern, sameOrigin } → visita las páginas de detalle que enlaza el listado
 *   maxDetailPages:  límite de páginas de detalle (50 por defecto)
 */
export default {
  type: 'jsonld',

  async collect(source, { http, log }) {
    const options = source.options ?? {};
    const listingUrls = options.pages ?? [source.url];
    const found = [];
    const detailUrls = new Set();

    for (const url of listingUrls) {
      const html = await http.getText(url);
      found.push(...postingsFromHtml(html, url));
      if (options.followLinks) extractLinks(html, url, options.followLinks).forEach((l) => detailUrls.add(l));
    }

    for (const url of [...detailUrls].slice(0, options.maxDetailPages ?? DEFAULT_MAX_DETAIL_PAGES)) {
      try {
        found.push(...postingsFromHtml(await http.getText(url), url));
      } catch (err) {
        log.warn(`[${source.id}] no se pudo leer ${url}: ${err.message}`);
      }
    }
    return found;
  },
};
