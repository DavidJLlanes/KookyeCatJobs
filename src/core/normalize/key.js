/** Clave de comparación: minúsculas, sin tildes, solo [a-z0-9] separados por un espacio. */
export function normalizeKey(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
