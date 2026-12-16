import { DATA_BASE } from '../config.js';
import { prepareJobs } from '../search/prepare.js';

const SUPPORTED_SCHEMA = 1;

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

export async function loadCityData(citySlug) {
  const base = `${DATA_BASE}/${citySlug}`;
  const [meta, data] = await Promise.all([getJson(`${base}/meta.json`), getJson(`${base}/jobs.json`)]);
  if (meta.schemaVersion !== SUPPORTED_SCHEMA) {
    throw new Error(`Formato de datos ${meta.schemaVersion} no soportado por esta web`);
  }
  return { meta, jobs: prepareJobs(data.jobs) };
}
