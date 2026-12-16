// Debe comportarse igual que src/core/normalize/key.js (hay un test que lo comprueba).
export function normalizeKey(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const tokenize = (query) => normalizeKey(query).split(' ').filter(Boolean);
