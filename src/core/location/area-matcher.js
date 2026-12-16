import { normalizeKey } from '../normalize/key.js';

// Las claves normalizadas solo contienen [a-z0-9 ], así que son seguras dentro de una regex.
const phraseRegex = (phrase, flags = '') => new RegExp(`(^| )${phrase}( |$)`, flags);

/**
 * Crea una función `resolve(texto)` que dice a qué municipio del área pertenece una ubicación.
 * Devuelve { municipality, ring } o null si está fuera del área o es ambigua (p. ej. "Nuevo León").
 */
export function createAreaMatcher(city) {
  const ignore = (city.ignore ?? []).map((p) => phraseRegex(normalizeKey(p), 'g'));
  const reject = (city.reject ?? []).map((p) => phraseRegex(normalizeKey(p)));

  const entries = city.municipalities
    .flatMap((m) => [m.name, ...(m.aliases ?? [])].map((name) => ({
      key: normalizeKey(name),
      municipality: m.name,
      ring: m.ring,
    })))
    .sort((a, b) => b.key.length - a.key.length);

  return function resolve(text) {
    let haystack = normalizeKey(text);
    if (!haystack) return null;
    if (reject.some((re) => re.test(haystack))) return null;
    for (const re of ignore) haystack = haystack.replace(re, ' ');
    const padded = ` ${haystack} `;
    const hit = entries.find((e) => padded.includes(` ${e.key} `));
    return hit ? { municipality: hit.municipality, ring: hit.ring } : null;
  };
}
