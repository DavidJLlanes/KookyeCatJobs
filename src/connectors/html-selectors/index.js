import { extractPage } from './extract.js';
import { enrichFromDetails } from './detail.js';

const DEFAULT_MAX_PAGES = 1;
const HARD_MAX_PAGES = 10; // tope de cortesía: nunca más de 10 páginas por ejecución

/**
 * Ofertas en una página HTML normal, leídas con selectores CSS (Cheerio). Para webs sin JSON-LD,
 * sin API y sin JavaScript obligatorio. `source.url` es la página del listado.
 * Opciones (`source.options`):
 *   item      (obligatorio) selector de cada oferta, p. ej. "article.oferta"
 *   title     selector del título dentro del item (por defecto, el texto del propio item)
 *   link      selector del enlace dentro del item (por defecto, el título o el primer <a href>)
 *   company, location, date   selectores opcionales dentro del item (date admite <time datetime>)
 *   exclude   expresión regular (sin distinguir mayúsculas): descarta los items cuyo título la cumpla
 *   companyFromTitle, sentenceCase   retoques del título (ver title.js)
 *   include    expresión regular (sin distinguir mayúsculas): solo se conservan los items cuyo texto la cumpla
 *             (para portales nacionales: p. ej. "León")
 *   next      selector del enlace "página siguiente" (paginación)
 *   maxPages  páginas a recorrer, por defecto 1 (máximo 10)
 *   detail    { company: "Empresa:", location: "Ubicación:", deadline: "Fecha fin…" }: abre cada ficha
 *             (máx. 50) y lee esos pares etiqueta/valor; de la ubicación se quita "(León)" final;
 *             con `deadline` se descartan las ofertas cuyo plazo ya pasó
 * La empresa y la ubicación de reserva salen de `source.company` y `source.defaultLocation`.
 */
export default {
  type: 'html-selectors',

  async collect(source, { http, clock = () => new Date() }) {
    const sel = source.options ?? {};
    if (!sel.item) throw new Error('html-selectors necesita options.item (selector CSS de cada oferta)');
    const maxPages = Math.min(sel.maxPages ?? DEFAULT_MAX_PAGES, HARD_MAX_PAGES);

    const raws = [];
    const seen = new Set();
    let url = source.url;
    for (let page = 0; page < maxPages && url && !seen.has(url); page += 1) {
      seen.add(url);
      const result = extractPage(await http.getText(url), url, sel);
      raws.push(...result.raws);
      url = result.nextUrl;
    }
    return sel.detail ? enrichFromDetails(raws, sel.detail, http, clock().toISOString().slice(0, 10)) : raws;
  },
};
