const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$)/i;

/** Devuelve una URL http(s) limpia (sin hash ni tracking) o null si no es válida. */
export function normalizeUrl(value, base) {
  if (!value) return null;
  let url;
  try {
    url = new URL(String(value).trim(), base);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}
