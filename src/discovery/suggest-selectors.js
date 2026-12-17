import * as cheerio from 'cheerio';
import { collapseSpaces } from '../core/normalize/text.js';
import { normalizeUrl } from '../core/normalize/url.js';

const SAFE_CLASS = /^[\w-]+$/;
const MIN_ITEMS = 3;
const MAX_CANDIDATES = 3;
// Clases de menús, paginadores y similares: se repiten pero no son ofertas.
const NOT_A_LISTING = /menu|nav|breadcrumb|pager|paginat|footer|header|sidebar|social/i;

function selectorOf($el) {
  const el = $el.get(0);
  const id = $el.attr('id');
  if (id && SAFE_CLASS.test(id)) return `${el.tagName}#${id}`;
  const classes = ($el.attr('class') ?? '').split(/\s+/).filter((c) => SAFE_CLASS.test(c));
  return el.tagName + classes.map((c) => `.${c}`).join('');
}

const firstLink = ($el) => ($el.is('a[href]') ? $el : $el.find('a[href]').first());

/**
 * Busca bloques que se repiten en una página (hermanos con la misma etiqueta y clases, con enlace
 * y texto razonable, fuera de menús/cabecera/pie) y propone un selector `item` para `html-selectors`.
 * Devuelve [{ selector, count, matches, samples: [{ text, url }] }], los mejores primero.
 */
export function suggestSelectors(html, pageUrl) {
  const $ = cheerio.load(html);
  const groups = new Map();
  $('body *').each((_, node) => {
    const $el = $(node);
    if ($el.closest('nav, header, footer, aside, script, style').length) return;
    if (!firstLink($el).length) return;
    const text = collapseSpaces($el.text());
    if (text.length < 15 || text.length > 400) return;
    const parent = $el.parent();
    const key = `${selectorOf(parent)} > ${selectorOf($el)}`;
    const group = groups.get(key) ?? [];
    group.push($el);
    groups.set(key, group);
  });

  return [...groups]
    .filter(([selector, items]) => items.length >= MIN_ITEMS && !NOT_A_LISTING.test(selector))
    .map(([selector, items]) => {
      const distinct = new Set(items.map((i) => firstLink(i).attr('href'))).size;
      return { selector, count: items.length, matches: $(selector).length, distinct, items };
    })
    .filter((c) => c.distinct >= MIN_ITEMS)
    .sort((a, b) => b.distinct - a.distinct)
    .slice(0, MAX_CANDIDATES)
    .map(({ selector, count, matches, items }) => ({
      selector,
      count,
      matches,
      samples: items.slice(0, 2).map((i) => ({
        text: collapseSpaces(i.text()).slice(0, 70),
        url: normalizeUrl(firstLink(i).attr('href'), pageUrl),
      })),
    }));
}
