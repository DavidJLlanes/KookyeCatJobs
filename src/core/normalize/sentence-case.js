const KEEP_UPPER = new Set(['PDI', 'PTGAS', 'PAS', 'ULE', 'BOE', 'BOP', 'ECYL', 'UE', 'TIC', 'IT', 'RRHH']);
const ROMAN = /^[IVX]{1,4}$/;

/** Una palabra en mayúsculas que debe seguir así: siglas conocidas, números romanos y códigos con cifras. */
const keepsUpper = (word) => KEEP_UPPER.has(word) || ROMAN.test(word) || /\d/.test(word);

/**
 * Pasa un título escrito TODO EN MAYÚSCULAS a minúsculas con la inicial de cada frase en mayúscula.
 * Si el título ya mezcla mayúsculas y minúsculas, no lo toca.
 */
export function sentenceCase(text) {
  const letters = String(text ?? '').replace(/[^\p{L}]/gu, '');
  if (letters.length < 4 || letters !== letters.toUpperCase()) return text;
  const lower = text
    .split(/(\s+)/)
    .map((part) => {
      const bare = part.replace(/[^\p{L}\p{N}]/gu, '');
      return keepsUpper(bare) ? part : part.toLowerCase();
    })
    .join('');
  return lower.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, start, ch) => start + ch.toUpperCase());
}
