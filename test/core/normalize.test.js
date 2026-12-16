import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripHtml, decodeEntities, collapseSpaces } from '../../src/core/normalize/text.js';
import { normalizeKey } from '../../src/core/normalize/key.js';
import { truncateWords } from '../../src/core/normalize/truncate.js';
import { toIsoDate } from '../../src/core/normalize/date.js';
import { normalizeUrl } from '../../src/core/normalize/url.js';
import { normalizeEmploymentType } from '../../src/core/normalize/employment-type.js';

test('stripHtml quita etiquetas, scripts y decodifica entidades', () => {
  assert.equal(stripHtml('<p>Hola&nbsp;<b>mundo</b></p><script>alert(1)</script>'), 'Hola mundo');
  assert.equal(stripHtml('&lt;p&gt;Texto &amp; más&lt;/p&gt;'), 'Texto & más');
  assert.equal(stripHtml(null), '');
});

test('decodeEntities entiende numéricas y deja intactas las desconocidas', () => {
  assert.equal(decodeEntities('&#241; &#xF1; &foo;'), 'ñ ñ &foo;');
  assert.equal(collapseSpaces('  a \n b  '), 'a b');
});

test('normalizeKey quita tildes y símbolos', () => {
  assert.equal(normalizeKey('  León, Ñandú–Té! '), 'leon nandu te');
});

test('truncateWords no parte palabras', () => {
  assert.equal(truncateWords('uno dos tres cuatro', 15), 'uno dos tres…');
  assert.equal(truncateWords('uno dos tres cuatro', 12), 'uno dos tres…');
  assert.equal(truncateWords('corto', 12), 'corto');
});

test('toIsoDate acepta ISO y dd/mm/aaaa, rechaza inválidas y futuras', () => {
  const now = new Date('2026-12-16T10:00:00Z');
  assert.equal(toIsoDate('2026-12-10T08:00:00+01:00', now), '2026-12-10');
  assert.equal(toIsoDate('05/11/2026', now), '2026-11-05');
  assert.equal(toIsoDate('31/02/2026', now), null);
  assert.equal(toIsoDate('2027-06-01', now), null);
  assert.equal(toIsoDate('', now), null);
});

test('normalizeUrl limpia tracking y rechaza esquemas peligrosos', () => {
  assert.equal(normalizeUrl('/empleo/1?utm_source=x&id=7#top', 'https://a.es/x'), 'https://a.es/empleo/1?id=7');
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('ftp://a.es/f'), null);
  assert.equal(normalizeUrl(''), null);
});

test('normalizeEmploymentType traduce schema.org y texto en español', () => {
  assert.equal(normalizeEmploymentType('FULL_TIME'), 'Jornada completa');
  assert.equal(normalizeEmploymentType(['PART_TIME']), 'Media jornada');
  assert.equal(normalizeEmploymentType('Contrato temporal'), 'Temporal');
  assert.equal(normalizeEmploymentType('otra cosa'), null);
});
