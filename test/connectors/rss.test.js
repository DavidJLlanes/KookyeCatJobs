import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import connector from '../../src/connectors/rss/index.js';
import { getConnector } from '../../src/connectors/registry.js';

const xml = readFileSync(new URL('../fixtures/xml/feed-empleo.xml', import.meta.url), 'utf8');
const http = { getText: async () => xml };
const source = { id: 'x', url: 'https://www.xeridia.com/empleo/feed/', options: {} };

test('el conector rss está registrado', () => assert.equal(getConnector('rss'), connector));

test('lee las entradas <item> (no el título del canal) con enlace, guid y fecha', async () => {
  const raws = await connector.collect(source, { http });
  assert.deepEqual(raws.map((r) => r.title), ['Software Team Leader', 'Software Architect', 'Premio de innovación 2026']);
  assert.equal(raws[0].url, 'https://www.xeridia.com/empleo/empleo-tech-lead');
  assert.equal(raws[0].externalId, '101');
  assert.match(raws[0].postedAt, /14 Dec 2026/);
});

test('exclude e include filtran por título', async () => {
  assert.equal((await connector.collect({ ...source, options: { exclude: '^Premio' } }, { http })).length, 2);
  assert.equal((await connector.collect({ ...source, options: { include: 'architect' } }, { http })).length, 1);
});

test('si no es un feed, falla con un mensaje claro', async () => {
  await assert.rejects(connector.collect(source, { http: { getText: async () => '<html><body>hola</body></html>' } }), /no es un feed/);
});
