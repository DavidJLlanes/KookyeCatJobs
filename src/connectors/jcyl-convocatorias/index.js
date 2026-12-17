import { normalizeKey } from '../../core/normalize/key.js';
import { mapOffer } from './map-offer.js';

const isoDay = (date) => date.toISOString().slice(0, 10);

/** Primera provincia buscada que aparece en `municipio` (lista separada por comas) o en el organismo. */
function matchProvince(entry, wanted) {
  const listed = String(entry.municipio ?? '').split(',').map(normalizeKey);
  const organism = normalizeKey(entry.organismo_gestor);
  return wanted.find((p) => listed.includes(p.key) || organism.split(' ').includes(p.key))?.name ?? null;
}

/**
 * Convocatorias y bolsas de empleo público de la Junta de Castilla y León (datos abiertos,
 * CC BY 4.0). Solo cubre a la Junta: no incluye ayuntamientos, diputaciones ni universidades.
 * Conserva únicamente las que siguen abiertas hoy (`fecha_de_finalizacion` ≥ hoy; sin fecha, se descartan).
 * Opciones de la fuente (`source.options`):
 *   provinces: provincias a conservar, p. ej. ["León"] (obligatorio: sin filtro entrarían las 9)
 */
export default {
  type: 'jcyl-convocatorias',

  async collect(source, { http, clock = () => new Date() }) {
    const names = source.options?.provinces ?? [];
    if (names.length === 0) throw new Error('jcyl-convocatorias necesita options.provinces');
    const wanted = names.map((name) => ({ name, key: normalizeKey(name) }));
    const today = isoDay(clock());

    const data = JSON.parse(await http.getText(source.url));
    if (!Array.isArray(data)) throw new Error('El JSON de convocatorias no es una lista');

    const raws = [];
    let closed = 0;
    for (const entry of data) {
      if (!(entry.fecha_de_finalizacion >= today)) { closed += 1; continue; }
      const province = matchProvince(entry, wanted);
      if (province) raws.push(mapOffer(entry, province));
    }
    // El dataset arrastra histórico: si hay cerradas, que no quede ninguna abierta es normal, no una rotura.
    raws.filteredOut = closed;
    return raws;
  },
};
