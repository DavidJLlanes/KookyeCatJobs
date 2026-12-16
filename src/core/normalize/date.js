const MAX_FUTURE_MS = 2 * 24 * 60 * 60 * 1000;

function fromParts(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date : null;
}

function parse(value) {
  const text = String(value).trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return fromParts(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const es = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (es) return fromParts(Number(es[3]), Number(es[2]), Number(es[1]));
  const fallback = new Date(text);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/** Devuelve "YYYY-MM-DD" o null si es inválida o está en el futuro lejano. */
export function toIsoDate(value, now = new Date()) {
  if (value == null || value === '') return null;
  const date = parse(value);
  if (!date || date.getTime() > now.getTime() + MAX_FUTURE_MS) return null;
  return date.toISOString().slice(0, 10);
}
