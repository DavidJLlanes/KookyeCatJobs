import { normalizeKey } from '../../core/normalize/key.js';
import { mapOffer } from './map-offer.js';

const inProvinces = (offer, wanted) =>
  wanted.size === 0 ||
  [offer.provincia, offer.provincia_alternativa].some((p) => wanted.has(normalizeKey(p)));

/**
 * Ofertas del Servicio Público de Empleo de Castilla y León (ECyL), publicadas como datos
 * abiertos (CC BY 4.0, actualización diaria). `source.url` apunta al fichero .json.
 * Opciones de la fuente (`source.options`):
 *   provinces: lista de provincias a conservar, p. ej. ["León"] (por defecto, todas)
 */
export default {
  type: 'ecyl-opendata',

  async collect(source, { http }) {
    const wanted = new Set((source.options?.provinces ?? []).map(normalizeKey));
    const data = JSON.parse(await http.getText(source.url));
    if (!Array.isArray(data)) throw new Error('El JSON de ECyL no es una lista de ofertas');
    return data.filter((offer) => inProvinces(offer, wanted)).map(mapOffer);
  },
};
