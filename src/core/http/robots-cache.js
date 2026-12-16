import { isAllowed, parseRobots } from './robots.js';

/** Descarga y guarda en memoria el robots.txt de cada origen. */
export class RobotsCache {
  constructor({ userAgent, loadText }) {
    this.userAgent = userAgent;
    this.loadText = loadText; // (url) => Promise<string>; lanza HttpError con .status si falla
    this.byOrigin = new Map();
  }

  async allowed(url) {
    const { origin, pathname, search } = new URL(url);
    if (!this.byOrigin.has(origin)) this.byOrigin.set(origin, this.#load(origin));
    const groups = await this.byOrigin.get(origin);
    return groups === null ? false : isAllowed(groups, this.userAgent, pathname + search);
  }

  async #load(origin) {
    try {
      return parseRobots(await this.loadText(`${origin}/robots.txt`));
    } catch (err) {
      // 4xx: no hay robots.txt → todo permitido. 5xx o red caída: por prudencia, no rastrear.
      return err.status >= 400 && err.status < 500 ? [] : null;
    }
  }
}
