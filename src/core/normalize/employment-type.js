import { normalizeKey } from './key.js';

const RULES = [
  [/full time|jornada completa|tiempo completo/, 'Jornada completa'],
  [/part time|parcial|media jornada/, 'Media jornada'],
  [/contract|autonom|freelance/, 'Contratista'],
  [/temporary|temporal|interino/, 'Temporal'],
  [/intern|practicas|becari/, 'Prácticas'],
];

/** Acepta texto o lista (schema.org usa FULL_TIME, PART_TIME…) y devuelve una etiqueta en español o null. */
export function normalizeEmploymentType(value) {
  for (const item of [].concat(value ?? [])) {
    const key = normalizeKey(item);
    const match = RULES.find(([pattern]) => pattern.test(key));
    if (match) return match[1];
  }
  return null;
}
