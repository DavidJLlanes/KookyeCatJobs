import { formatRelative } from './format.js';

export function describeStatus({ shown, total, meta, now = new Date() }) {
  if (meta.total === 0) return 'Aún no hay ofertas publicadas: estamos conectando las primeras fuentes.';
  if (total === 0) return 'No hay ofertas con esos filtros. Prueba con otra búsqueda o amplía la zona.';
  const updated = `actualizado ${formatRelative(meta.generatedAt, now)}`;
  const count = total === 1 ? '1 oferta' : `${shown} de ${total} ofertas`;
  return `${count} · ${meta.companies} empresa(s) · ${updated}`;
}

export function renderStatus(element, info) {
  element.textContent = describeStatus(info);
}
