import { ringOptions, municipalityOptions } from './filter-options.js';

function fillSelect(select, options) {
  const fixed = [...select.options].filter((o) => o.value === ''); // p. ej. "Todos", ya escrito en el HTML
  select.replaceChildren(...fixed, ...options.map(({ value, label }) => new Option(label, value)));
}

/** Rellena los selectores con los datos de la ciudad y expone leer/escribir/escuchar el formulario. */
export function bindForm(doc, meta) {
  const form = doc.getElementById('search-form');
  const fields = {
    q: doc.getElementById('f-q'),
    ring: doc.getElementById('f-ring'),
    municipality: doc.getElementById('f-municipality'),
    sort: doc.getElementById('f-sort'),
  };
  fillSelect(fields.ring, ringOptions(meta.rings));
  fillSelect(fields.municipality, municipalityOptions(meta.municipalities));
  form.addEventListener('submit', (event) => event.preventDefault());

  return {
    read: () => Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])),
    write(state) {
      for (const [key, field] of Object.entries(fields)) field.value = state[key] ?? '';
    },
    onChange(callback) {
      form.addEventListener('input', () => callback(this.read()));
    },
  };
}
