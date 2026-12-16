import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import jsonld from '../../src/connectors/jsonld/index.js';
import { extractJsonLd } from '../../src/connectors/jsonld/extract-jsonld.js';
import { extractLinks } from '../../src/connectors/jsonld/extract-links.js';
import { postingsFromHtml } from '../../src/connectors/jsonld/postings-from-html.js';
import { silentLogger } from '../../src/core/log/logger.js';

const fixture = (name) => readFileSync(new URL(`../fixtures/html/${name}`, import.meta.url), 'utf8');

test('extrae JSON-LD válido e ignora el roto', () => {
  assert.equal(extractJsonLd(fixture('detail-mozo.html')).length, 1);
});

test('mapea un JobPosting completo', () => {
  const [posting] = postingsFromHtml(fixture('detail-camarero.html'), 'https://acme.es/empleo/camarero-leon');
  assert.equal(posting.title, 'Camarero/a de sala');
  assert.equal(posting.company, 'Hostelería Acme');
  assert.equal(posting.externalId, 'CAM-001');
  assert.equal(posting.locationText, 'León');
  assert.equal(posting.salaryText, '1200–1400 EUR /month');
  assert.equal(posting.url, 'https://acme.es/empleo/camarero-leon');
});

test('encuentra JobPosting dentro de @graph, con empresa como texto y ubicación como lista', () => {
  const [posting] = postingsFromHtml(fixture('detail-mozo.html'), 'https://acme.es/empleo/mozo-almacen');
  assert.equal(posting.company, 'Logística Acme');
  assert.equal(posting.locationText, 'Onzonilla, León');
  assert.equal(posting.url, 'https://acme.es/empleo/mozo-almacen');
});

test('extractLinks filtra por patrón, mismo origen y limpia tracking', () => {
  const links = extractLinks(fixture('listing.html'), 'https://acme.es/empleo', { pattern: '/empleo/[a-z-]+' });
  assert.deepEqual(links, ['https://acme.es/empleo/camarero-leon', 'https://acme.es/empleo/mozo-almacen']);
});

test('collect: sigue enlaces de detalle y tolera un detalle que falla', async () => {
  const pages = {
    'https://acme.es/empleo': fixture('listing.html'),
    'https://acme.es/empleo/camarero-leon': fixture('detail-camarero.html'),
  };
  const http = {
    getText: async (url) => {
      if (!(url in pages)) throw new Error('404');
      return pages[url];
    },
  };
  const source = { id: 'acme', url: 'https://acme.es/empleo', options: { followLinks: { pattern: '/empleo/[a-z-]+' } } };
  const raws = await jsonld.collect(source, { http, log: silentLogger });
  assert.equal(raws.length, 1);
  assert.equal(raws[0].title, 'Camarero/a de sala');
});
