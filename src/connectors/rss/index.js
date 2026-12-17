import * as cheerio from 'cheerio';
import { collapseSpaces } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';

const text = ($item, tag) => collapseSpaces($item.children(tag).first().text());

/**
 * Ofertas publicadas como feed RSS 2.0 (`<item>`: título, enlace, fecha). `source.url` es el feed.
 * Solo lee título, enlace y fecha: no se usa la descripción del feed.
 * Opciones (`source.options`):
 *   include / exclude   expresiones regulares (sin distinguir mayúsculas) sobre el título
 *   maxItems            tope de entradas (100 por defecto)
 * La empresa y la ubicación salen de `company` y `defaultLocation` de la fuente.
 */
export default {
  type: 'rss',

  async collect(source, { http }) {
    const options = source.options ?? {};
    const include = options.include ? new RegExp(options.include, 'i') : null;
    const exclude = options.exclude ? new RegExp(options.exclude, 'i') : null;
    const $ = cheerio.load(await http.getText(source.url, { accept: 'application/rss+xml, application/xml, text/xml' }), { xmlMode: true });

    const raws = [];
    $('item').each((_, element) => {
      const $item = $(element);
      const title = text($item, 'title');
      const url = normalizeUrl(text($item, 'link'), source.url);
      if (!title || !url || (include && !include.test(title)) || exclude?.test(title)) return;
      raws.push({
        title,
        company: '',
        url,
        externalId: text($item, 'guid') || url,
        locationText: '',
        postedAt: text($item, 'pubDate') || null,
        employmentType: null,
        salaryText: '',
        description: '',
      });
    });
    if (raws.length === 0 && $('rss, feed').length === 0) throw new Error('La respuesta no es un feed RSS');
    return raws.slice(0, options.maxItems ?? 100);
  },
};
