const MONTHS = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };

const iso = (year, month, day) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date.toISOString().slice(0, 10) : null;
};

/**
 * Fecha en español → "YYYY-MM-DD" o null. Admite "16 Dic, 2026", "16 de diciembre de 2026",
 * "16/12/2026" y "2026-12-16". A diferencia de `toIsoDate`, acepta fechas futuras (plazos).
 */
export function parseSpanishDate(value) {
  const text = String(value ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let m = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return iso(Number(m[1]), Number(m[2]), Number(m[3]));
  m = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m) return iso(Number(m[3]), Number(m[2]), Number(m[1]));
  m = text.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?,?\s*(?:de\s+)?(\d{4})/);
  if (m && MONTHS[m[2]]) return iso(Number(m[3]), MONTHS[m[2]], Number(m[1]));
  return null;
}
