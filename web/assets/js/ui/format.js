const DAY_MS = 86_400_000;

/** "hoy", "ayer", "hace 3 días", "hace 2 semanas" o la fecha completa si es antigua. */
export function formatRelative(iso, now = new Date()) {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return '';
  const days = Math.max(0, Math.floor((now.getTime() - time) / DAY_MS));
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days} días`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'hace 1 semana' : `hace ${weeks} semanas`;
  }
  return new Date(time).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}
