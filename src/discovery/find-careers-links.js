import * as cheerio from 'cheerio';
import { normalizeKey } from '../core/normalize/key.js';
import { normalizeUrl } from '../core/normalize/url.js';
import { ATS_SIGNATURES } from './ats-signatures.js';

// [expresión sobre texto+ruta normalizados, puntos]. Lo que suena a "ofertas" pesa más que lo genérico.
const POSITIVE = [
  [/ofertas? (de )?(empleo|trabajo)|vacantes|bolsa (de )?trabajo|job offers|open positions|current openings/, 4],
  [/trabaja con nosotros|trabaja con|work with us|careers?|carreras|join us|unete/, 3],
  [/empleo|jobs?|talento|talent|candidatura/, 2],
  [/rrhh|recursos humanos|human resources/, 1],
];
const NEGATIVE = /noticia|news|blog|prensa|press|evento|event|politica|privacidad|cookies|aviso legal|\.(pdf|jpe?g|png|zip)$/;
const hostOf = (url) => new URL(url).hostname.replace(/^www\./, '');

function score(text, href) {
  const haystack = `${normalizeKey(text)} ${normalizeKey(decodeURI(new URL(href).pathname))}`;
  if (NEGATIVE.test(haystack) || NEGATIVE.test(href.toLowerCase())) return 0;
  return POSITIVE.reduce((best, [test, points]) => (test.test(haystack) ? Math.max(best, points) : best), 0);
}

/** ¿Es del mismo sitio (o subdominio) o de un ATS conocido? Así no seguimos enlaces a redes sociales. */
function sameSiteOrAts(url, base) {
  const host = hostOf(url);
  const root = hostOf(base);
  return host === root || host.endsWith(`.${root}`) || root.endsWith(`.${host}`) || ATS_SIGNATURES.some((s) => s.test.test(url));
}

/** Enlaces de la página que parecen llevar a "trabaja con nosotros / ofertas", de mejor a peor (máx. `limit`). */
export function findCareersLinks(html, baseUrl, limit = 3) {
  const $ = cheerio.load(html);
  const best = new Map();
  $('a[href]').each((_, el) => {
    const href = normalizeUrl($(el).attr('href'), baseUrl);
    if (!href || !sameSiteOrAts(href, baseUrl)) return;
    const points = score($(el).text(), href);
    if (points > (best.get(href) ?? 0)) best.set(href, points);
  });
  return [...best.entries()]
    .filter(([href]) => href.split('#')[0] !== normalizeUrl(baseUrl))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([url]) => url);
}
