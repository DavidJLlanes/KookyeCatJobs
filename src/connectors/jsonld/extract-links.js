import { normalizeUrl } from '../../core/normalize/url.js';

const HREF_RE = /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi;

/** Enlaces de una página que cumplen `pattern` (regex sobre la URL) y, por defecto, del mismo origen. */
export function extractLinks(html, pageUrl, { pattern, sameOrigin = true }) {
  const matcher = new RegExp(pattern);
  const origin = new URL(pageUrl).origin;
  const links = new Set();
  for (const match of String(html ?? '').matchAll(HREF_RE)) {
    const url = normalizeUrl(match[1].replace(/&amp;/g, '&'), pageUrl);
    if (!url || (sameOrigin && new URL(url).origin !== origin)) continue;
    if (matcher.test(url)) links.add(url);
  }
  return [...links];
}
