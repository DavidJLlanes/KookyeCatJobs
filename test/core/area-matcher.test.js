import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAreaMatcher } from '../../src/core/location/area-matcher.js';
import { loadCity } from '../../src/core/config/load.js';

const resolve = createAreaMatcher(loadCity('leon'));

test('reconoce León capital y sus pedanías', () => {
  assert.deepEqual(resolve('León'), { municipality: 'León', ring: 0 });
  assert.deepEqual(resolve('Armunia, León'), { municipality: 'León', ring: 0 });
});

test('gana el municipio más específico aunque aparezca "León" (provincia)', () => {
  assert.deepEqual(resolve('Trobajo del Camino, León'), { municipality: 'San Andrés del Rabanedo', ring: 1 });
  assert.deepEqual(resolve('Astorga (León)'), { municipality: 'Astorga', ring: 2 });
  assert.deepEqual(resolve('La Virgen del Camino'), { municipality: 'Valverde de la Virgen', ring: 1 });
});

test('ignora tildes y mayúsculas', () => {
  assert.equal(resolve('SAN ANDRES DEL RABANEDO').municipality, 'San Andrés del Rabanedo');
});

test('rechaza otros Leones del mundo', () => {
  assert.equal(resolve('León, Guanajuato'), null);
  assert.equal(resolve('Monterrey, Nuevo León'), null);
  assert.equal(resolve('León, Gto.'), null);
});

test('"Castilla y León" por sí solo no es León', () => {
  assert.equal(resolve('Valladolid, Castilla y León'), null);
  assert.equal(resolve('Castilla y León'), null);
  assert.equal(resolve('Ponferrada, Castilla y León'), null);
  assert.equal(resolve('Astorga, Castilla y León').municipality, 'Astorga');
});

test('texto vacío o desconocido → null (se usa en varias llamadas seguidas)', () => {
  assert.equal(resolve(''), null);
  assert.equal(resolve('Madrid'), null);
  assert.equal(resolve('Madrid'), null);
});
