import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sentenceCase } from '../../src/core/normalize/sentence-case.js';

test('pasa TODO MAYÚSCULAS a frase, conservando siglas, romanos y códigos', () => {
  assert.equal(
    sentenceCase('CONVOCATORIA DE 23 DE NOVIEMBRE DE 2026. PLAZAS DE PROFESOR AYUDANTE DOCTOR.'),
    'Convocatoria de 23 de noviembre de 2026. Plazas de profesor ayudante doctor.',
  );
  assert.equal(sentenceCase('PERSONAL LABORAL GRUPOS II, III Y PDI AG415'), 'Personal laboral grupos II, III y PDI AG415');
});

test('un título ya mixto no se toca', () => {
  assert.equal(sentenceCase('Técnico de Sistemas'), 'Técnico de Sistemas');
  assert.equal(sentenceCase('IT'), 'IT');
});
