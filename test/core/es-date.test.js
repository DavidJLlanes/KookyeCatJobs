import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSpanishDate } from '../../src/core/normalize/es-date.js';

test('parseSpanishDate: formatos habituales y fechas futuras', () => {
  assert.equal(parseSpanishDate('16 Dic, 2026'), '2026-12-16');
  assert.equal(parseSpanishDate('3 de septiembre de 2027'), '2027-09-03');
  assert.equal(parseSpanishDate('01/02/2026'), '2026-02-01');
  assert.equal(parseSpanishDate('2026-12-16T10:00'), '2026-12-16');
});

test('parseSpanishDate: basura e inválidas → null', () => {
  assert.equal(parseSpanishDate(''), null);
  assert.equal(parseSpanishDate(undefined), null);
  assert.equal(parseSpanishDate('31/02/2026'), null);
  assert.equal(parseSpanishDate('pronto'), null);
});
