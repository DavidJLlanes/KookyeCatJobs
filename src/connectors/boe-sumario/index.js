import { normalizeKey } from '../../core/normalize/key.js';
import { offersFromSumario } from './parse-sumario.js';
import { enrichWithPositions } from './positions.js';

const API = 'https://www.boe.es/datosabiertos/api/boe/sumario/';
const DEFAULT_DAYS = 28; // 20 días hábiles de plazo ≈ 4 semanas naturales
const HARD_MAX_DAYS = 40;
const DAY_MS = 86_400_000;

const dayCode = (date) => date.toISOString().slice(0, 10).replaceAll('-', '');

/**
 * Convocatorias de empleo de entidades locales (ayuntamientos, diputaciones…) publicadas en el BOE,
 * sección II.B, leídas del sumario diario de la API de datos abiertos (sin clave).
 * Solo lee los últimos `days` días: el plazo de solicitud cuenta desde la publicación en el BOE.
 * Opciones (`source.options`):
 *   provinces (obligatorio) p. ej. ["León"]; days (por defecto 28, máx. 40); sections (por defecto ["2B"])
 * Después abre el texto de cada convocatoria (máx. 30) y pone los puestos en el título.
 * El BOE no publica los domingos: se saltan, y un 404 de un día se ignora.
 */
export default {
  type: 'boe-sumario',

  async collect(source, { http, clock = () => new Date() }) {
    const names = source.options?.provinces ?? [];
    if (names.length === 0) throw new Error('boe-sumario necesita options.provinces');
    const wanted = names.map((name) => ({ name, key: normalizeKey(name) }));
    const sections = source.options?.sections ?? ['2B'];
    const days = Math.min(source.options?.days ?? DEFAULT_DAYS, HARD_MAX_DAYS);

    const raws = [];
    let okDays = 0;
    let lastError = null;
    for (let i = 0; i < days; i += 1) {
      const date = new Date(clock().getTime() - i * DAY_MS);
      if (date.getUTCDay() === 0) continue;
      const day = dayCode(date);
      try {
        const json = JSON.parse(await http.getText(API + day, { accept: 'application/json' }));
        raws.push(...offersFromSumario(json, day, { wanted, sections }));
        okDays += 1;
      } catch (err) {
        if (err.status === 404) continue;
        lastError = err;
      }
    }
    if (okDays === 0 && lastError) throw lastError;
    return enrichWithPositions(raws, http);
  },
};
