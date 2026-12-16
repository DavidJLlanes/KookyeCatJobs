const countBy = (items, keyOf) => {
  const counts = new Map();
  for (const item of items) counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  return counts;
};

/** Resumen para los filtros de la web: municipios con ofertas, zonas y totales. */
export function buildMeta({ city, jobs, generatedAt, schemaVersion }) {
  const ringOf = new Map(city.municipalities.map((m) => [m.name, m.ring]));
  const municipalities = [...countBy(jobs, (j) => j.municipality)]
    .map(([name, count]) => ({ name, ring: ringOf.get(name) ?? 0, count }))
    .sort((a, b) => a.ring - b.ring || b.count - a.count || a.name.localeCompare(b.name, 'es'));

  return {
    schemaVersion,
    generatedAt,
    city: { slug: city.slug, name: city.name },
    total: jobs.length,
    companies: new Set(jobs.map((j) => j.company)).size,
    rings: city.rings,
    municipalities,
  };
}
