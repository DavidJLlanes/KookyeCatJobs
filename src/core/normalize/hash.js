import { createHash } from 'node:crypto';

/** Hash corto y estable a partir de varias partes de texto. */
export function shortHash(...parts) {
  return createHash('sha1').update(parts.map((p) => String(p ?? '')).join('\u0001')).digest('hex').slice(0, 16);
}
