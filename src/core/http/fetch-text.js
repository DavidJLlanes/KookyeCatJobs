import { HttpError } from './errors.js';

const DEFAULT_ACCEPT = 'text/html,application/json;q=0.9,*/*;q=0.5';
const TEXT_TYPES = /^(text\/|application\/(json|ld\+json|xml|xhtml\+xml|rss\+xml|atom\+xml))/i;

async function readLimited(response, maxBytes, url) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new HttpError(`La respuesta supera ${maxBytes} bytes`, { url });
    }
    chunks.push(value);
  }
  return new TextDecoder('utf-8').decode(Buffer.concat(chunks));
}

/** Una petición GET de texto con timeout, límite de tamaño y control del tipo de contenido. */
export async function fetchText(url, { userAgent, timeoutMs, maxBytes, fetchImpl = fetch, accept = DEFAULT_ACCEPT }) {
  const response = await fetchImpl(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'user-agent': userAgent, accept, 'accept-language': 'es-ES,es;q=0.9' },
  });
  if (!response.ok) {
    throw new HttpError(`HTTP ${response.status} en ${url}`, { status: response.status, url });
  }
  const type = response.headers.get('content-type') ?? '';
  if (type && !TEXT_TYPES.test(type)) {
    throw new HttpError(`Tipo de contenido no admitido (${type})`, { url });
  }
  return { text: await readLimited(response, maxBytes, url), finalUrl: response.url || url };
}
