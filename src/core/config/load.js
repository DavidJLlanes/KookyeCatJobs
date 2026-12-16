import { readFileSync } from 'node:fs';
import { fromRoot } from './paths.js';
import { validateCity, validateSources } from './validate.js';

function readJson(relativePath) {
  return JSON.parse(readFileSync(fromRoot(relativePath), 'utf8'));
}

export const loadApp = () => readJson('config/app.json');

export function loadCity(slug) {
  return validateCity(readJson(`config/cities/${slug}.json`), `config/cities/${slug}.json`);
}

export function loadSources(slug) {
  const file = `config/sources/${slug}.json`;
  return validateSources(readJson(file).sources ?? [], file);
}
