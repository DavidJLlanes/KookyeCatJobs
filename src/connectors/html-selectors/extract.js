import * as cheerio from 'cheerio';
import { collapseSpaces } from '../../core/normalize/text.js';
import { normalizeUrl } from '../../core/normalize/url.js';
import { refineTitle } from './title.js';

const textOf = ($scope, selector) => (selector ? collapseSpaces($scope.find(selector).first().text()) : '');

function linkOf($item, $title, selector) {
  const $node = selector ? $item.find(selector).first() : $title;
  if ($node.is('a[href]')) return $node.attr('href');
  const own = $item.is('a[href]') ? $item.attr('href') : undefined; // el item puede ser el propio <a>
  return $node.find('a[href]').first().attr('href') ?? own ?? $item.find('a[href]').first().attr('href');
}

function dateOf($item, selector) {
  if (!selector) return null;
  const $node = $item.find(selector).first();
  return $node.attr('datetime') || collapseSpaces($node.text()) || null;
}

/**
 * Extrae ofertas de una página HTML con selectores CSS (todos relativos a `item`, salvo `item`).
 * `sel`: { item, title?, link?, company?, location?, date?, exclude? } (`exclude`: regex que descarta títulos; `include`: regex que debe cumplir el texto entero del item; `companyFromTitle`, `sentenceCase`: ver title.js). Sin `title`, el título es el texto del item.
 * Devuelve { raws, nextUrl }.
 */
export function extractPage(html, pageUrl, sel) {
  const $ = cheerio.load(html);
  const exclude = sel.exclude ? new RegExp(sel.exclude, 'i') : null;
  const include = sel.include ? new RegExp(sel.include, 'i') : null;
  const raws = [];
  $(sel.item).each((_, element) => {
    const $item = $(element);
    const $title = sel.title ? $item.find(sel.title).first() : $item;
    const rawTitle = collapseSpaces($title.text());
    const url = normalizeUrl(linkOf($item, $title, sel.link), pageUrl);
    if (!rawTitle || !url || exclude?.test(rawTitle)) return;
    if (include && !include.test(collapseSpaces($item.text()))) return; // portales nacionales: solo lo que nombra la zona
    const { title, company } = refineTitle(rawTitle, sel);
    raws.push({
      title,
      company: textOf($item, sel.company) || company,
      url,
      externalId: url,
      locationText: textOf($item, sel.location),
      postedAt: dateOf($item, sel.date),
      employmentType: null,
      salaryText: '',
      description: '',
    });
  });
  const nextUrl = sel.next ? normalizeUrl($(sel.next).first().attr('href'), pageUrl) : null;
  return { raws, nextUrl };
}
