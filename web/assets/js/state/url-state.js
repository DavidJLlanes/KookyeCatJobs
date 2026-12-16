const SORTS = ['recent', 'company'];
export const DEFAULT_STATE = { q: '', ring: '', municipality: '', sort: 'recent' };

/** "?q=camarero&ring=1" → estado de los filtros (valida y descarta lo raro). */
export function parseState(search) {
  const params = new URLSearchParams(search);
  const ring = params.get('ring') ?? '';
  const sort = params.get('sort') ?? '';
  return {
    q: (params.get('q') ?? '').slice(0, 80),
    ring: /^\d$/.test(ring) ? ring : '',
    municipality: (params.get('municipality') ?? '').slice(0, 60),
    sort: SORTS.includes(sort) ? sort : DEFAULT_STATE.sort,
  };
}

/** Estado → query string ("" si todo está por defecto, para mantener la URL limpia). */
export function serializeState(state) {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_STATE)) {
    if (state[key] && state[key] !== DEFAULT_STATE[key]) params.set(key, state[key]);
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}
