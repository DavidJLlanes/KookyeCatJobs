import { PAGE_SIZE, SEARCH_DEBOUNCE_MS } from '../config.js';
import { filterJobs, sortJobs } from '../search/filter.js';
import { parseState, serializeState } from '../state/url-state.js';
import { bindForm } from '../ui/form-binding.js';
import { renderList } from '../ui/job-list.js';
import { renderStatus } from '../ui/status.js';

/** Conecta datos, filtros, URL y pantalla. No contiene lógica de búsqueda ni de pintado. */
export function startApp(doc, { meta, jobs }) {
  const form = bindForm(doc, meta);
  const list = doc.getElementById('results');
  const status = doc.getElementById('status');
  const moreButton = doc.getElementById('more');

  let filters = parseState(location.search);
  let visible = PAGE_SIZE;

  function render() {
    const found = sortJobs(filterJobs(jobs, filters), filters.sort);
    const shown = found.slice(0, visible);
    renderList(list, shown);
    renderStatus(status, { shown: shown.length, total: found.length, meta });
    moreButton.hidden = found.length <= visible;
  }

  let timer;
  form.onChange((values) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      filters = parseState(`?${new URLSearchParams(values)}`);
      visible = PAGE_SIZE;
      history.replaceState(null, '', location.pathname + serializeState(filters));
      render();
    }, SEARCH_DEBOUNCE_MS);
  });

  moreButton.addEventListener('click', () => {
    visible += PAGE_SIZE;
    render();
  });

  form.write(filters);
  render();
}
