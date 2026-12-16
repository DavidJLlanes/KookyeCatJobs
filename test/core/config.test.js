import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCity, loadSources, loadApp } from '../../src/core/config/load.js';
import { validateSources, validateCity, ConfigError } from '../../src/core/config/validate.js';
import { connectorTypes } from '../../src/connectors/registry.js';

test('la configuración real de León es válida y sus fuentes usan conectores que existen', () => {
  assert.equal(loadCity('leon').slug, 'leon');
  assert.ok(loadApp().userAgent.includes('KookyeCatJobsBot'));
  for (const source of loadSources('leon')) assert.ok(connectorTypes().includes(source.type), source.id);
});

test('detecta fuentes con id duplicado o URL inválida', () => {
  const bad = [
    { id: 'a', name: 'A', type: 'jsonld', url: 'https://a.es' },
    { id: 'a', name: 'B', type: 'jsonld', url: 'ftp://b.es' },
  ];
  assert.throws(() => validateSources(bad, 'x.json'), (err) => err instanceof ConfigError && /duplicado/.test(err.message) && /http/.test(err.message));
});

test('aplica valores por defecto a las fuentes', () => {
  const [source] = validateSources([{ id: 'a', name: 'A', type: 'jsonld', url: 'https://a.es' }], 'x.json');
  assert.deepEqual([source.enabled, source.priority], [true, 5]);
});

test('una ciudad necesita anillos coherentes con sus municipios', () => {
  const city = { slug: 'x', name: 'X', rings: { 0: 'Centro' }, municipalities: [{ name: 'X', ring: 3 }] };
  assert.throws(() => validateCity(city, 'x.json'), ConfigError);
});
