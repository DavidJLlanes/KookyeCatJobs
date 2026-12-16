import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import wordpress from '../../src/connectors/wordpress/index.js';
import { mapPost } from '../../src/connectors/wordpress/map-post.js';
import { getConnector } from '../../src/connectors/registry.js';
import { loadCity } from '../../src/core/config/load.js';
import { createAreaMatcher } from '../../src/core/location/area-matcher.js';
import { buildJob } from '../../src/core/model/build-job.js';

const body = readFileSync(new URL('../fixtures/json/wordpress-posts.json', import.meta.url), 'utf8');
const source = {
  id: 'ildefe',
  name: 'ILDEFE',
  company: 'ILDEFE (agencia de colocación)',
  defaultLocation: 'León',
  url: 'https://ildefe.es/wp-json/wp/v2/posts',
  options: { categories: [9], titleStrip: '^OFERTA\\s*[–-]\\s*' },
};

test('el conector está registrado', () => {
  assert.equal(getConnector('wordpress'), wordpress);
});

test('collect: pide solo la categoría indicada y quita el prefijo del título', async () => {
  const urls = [];
  const http = { getText: async (url) => (urls.push(url), body) };
  const raws = await wordpress.collect(source, { http });
  const asked = new URL(urls[0]);
  assert.equal(asked.searchParams.get('categories'), '9');
  assert.equal(asked.searchParams.get('per_page'), '100');
  assert.deepEqual(raws.map((r) => r.title), ['Auxiliar de charcutería grandes superficies', 'Auxiliar de carnicería grandes superficies']);
  assert.equal(raws[0].externalId, 76633);
  assert.match(raws[0].url, /^https:\/\/ildefe\.es\/ofertas-de-empleo\/oferta-auxiliar-de-charcuteria/);
});

test('mapPost: decodifica entidades y no usa el contenido', () => {
  const raw = mapPost({ id: 1, date: '2026-01-01T10:00:00', link: 'https://a.es/x/', title: { rendered: 'Camarero &#8211; sala' }, content: { rendered: '[et_pb_section]' } });
  assert.equal(raw.title, 'Camarero – sala');
  assert.equal(raw.description, '');
});

test('buildJob: sin ubicación en la entrada usa defaultLocation y cae en León', async () => {
  const [raw] = await wordpress.collect(source, { http: { getText: async () => body } });
  const { job } = buildJob(raw, { source, city: { slug: 'leon' }, resolveArea: createAreaMatcher(loadCity('leon')) });
  assert.equal(job.municipality, 'León');
  assert.equal(job.company, 'ILDEFE (agencia de colocación)');
});

test('collect: rechaza una respuesta que no es una lista', async () => {
  await assert.rejects(wordpress.collect(source, { http: { getText: async () => '{"code":"rest_no_route"}' } }), /no devolvió una lista/);
});
