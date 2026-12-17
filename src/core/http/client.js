import { fetchText } from './fetch-text.js';
import { HostThrottle } from './host-throttle.js';
import { RobotsCache } from './robots-cache.js';
import { RobotsBlockedError } from './errors.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isRetryable = (err) => err.status === 0 || err.status === 429 || err.status >= 500;

/**
 * Cliente HTTP "educado": respeta robots.txt, separa las peticiones por host,
 * reintenta errores transitorios y limita tiempo y tamaño.
 */
export function createHttpClient({
  userAgent,
  timeoutMs = 15000,
  minDelayMs = 1500,
  maxBytes = 2_000_000,
  retries = 2,
  respectRobots = true,
  fetchImpl = fetch,
  throttle = new HostThrottle(minDelayMs),
}) {
  const options = { userAgent, timeoutMs, maxBytes, fetchImpl };

  async function throttled(url, accept) {
    await throttle.wait(new URL(url).host);
    return fetchText(url, accept ? { ...options, accept } : options);
  }

  const robots = new RobotsCache({ userAgent, loadText: async (url) => (await throttled(url)).text });

  async function get(url, accept) {
    if (respectRobots && !(await robots.allowed(url))) throw new RobotsBlockedError(url);
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await throttled(url, accept);
      } catch (err) {
        const transient = err.name === 'TimeoutError' || err.name === 'TypeError' || isRetryable(err);
        if (!transient || attempt >= retries) throw err;
        await sleep(1000 * (attempt + 1));
      }
    }
  }

  return {
    getText: async (url, { accept } = {}) => (await get(url, accept)).text,
    get,
  };
}
