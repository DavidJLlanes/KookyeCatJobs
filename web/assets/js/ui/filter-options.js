/** Opciones del selector "Zona" a partir de los anillos de la ciudad (0 = centro, el último = todo el área). */
export function ringOptions(rings) {
  const keys = Object.keys(rings).map(Number).sort((a, b) => a - b);
  const last = keys[keys.length - 1];
  return keys.map((key) => {
    if (key === last) return { value: '', label: 'Toda el área' };
    if (key === keys[0]) return { value: String(key), label: `Solo ${rings[key]}` };
    return { value: String(key), label: `Hasta ${rings[key]}` };
  });
}

export function municipalityOptions(municipalities) {
  return municipalities.map((m) => ({ value: m.name, label: `${m.name} (${m.count})` }));
}
