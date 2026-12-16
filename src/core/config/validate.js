export class ConfigError extends Error {
  constructor(file, problems) {
    super(`Configuración inválida en ${file}:\n - ${problems.join('\n - ')}`);
    this.name = 'ConfigError';
  }
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const isHttpUrl = (value) => /^https?:\/\/\S+$/i.test(String(value ?? ''));

export function validateCity(city, file) {
  const problems = [];
  if (!SLUG.test(city.slug ?? '')) problems.push('slug inválido (minúsculas, números y guiones)');
  if (!city.name) problems.push('falta name');
  if (!Array.isArray(city.municipalities) || city.municipalities.length === 0) {
    problems.push('municipalities debe tener al menos un municipio');
  } else {
    city.municipalities.forEach((m, i) => {
      if (!m.name) problems.push(`municipalities[${i}] sin name`);
      if (!Number.isInteger(m.ring) || !(String(m.ring) in (city.rings ?? {}))) {
        problems.push(`municipalities[${i}] (${m.name}) tiene un ring que no existe en "rings"`);
      }
    });
  }
  if (problems.length) throw new ConfigError(file, problems);
  return city;
}

export function validateSources(sources, file) {
  const problems = [];
  const seen = new Set();
  sources.forEach((s, i) => {
    const label = `sources[${i}] (${s.id ?? 'sin id'})`;
    if (!SLUG.test(s.id ?? '')) problems.push(`${label}: id inválido`);
    if (seen.has(s.id)) problems.push(`${label}: id duplicado`);
    seen.add(s.id);
    if (!s.name) problems.push(`${label}: falta name`);
    if (!s.type) problems.push(`${label}: falta type`);
    if (!isHttpUrl(s.url)) problems.push(`${label}: url debe ser http(s)`);
  });
  if (problems.length) throw new ConfigError(file, problems);
  return sources.map((s) => ({ enabled: true, priority: 5, options: {}, ...s }));
}
