import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import connector from '../../src/connectors/html-selectors/index.js';
import { extractPage } from '../../src/connectors/html-selectors/extract.js';
import { getConnector } from '../../src/connectors/registry.js';

const read = (name) => readFileSync(new URL(`../fixtures/html/${name}`, import.meta.url), 'utf8');
const page1 = read('listado-empleo.html');
const page2 = read('listado-empleo-2.html');
const options = {
  item: 'li.oferta', title: 'h3', link: 'a', company: '.org', location: '.lugar', date: 'time, .fecha', next: 'a.sig',
};
const URL1 = 'https://web.example/empleo/';

test('el conector está registrado', () => {
  assert.equal(getConnector('html-selectors'), connector);
});

test('extractPage: título, enlace absoluto sin tracking, empresa, lugar y fecha', () => {
  const { raws } = extractPage(page1, URL1, options);
  assert.equal(raws.length, 2);
  assert.deepEqual(
    { title: raws[0].title, url: raws[0].url, company: raws[0].company, locationText: raws[0].locationText, postedAt: raws[0].postedAt },
    { title: 'Auxiliar administrativo', url: 'https://web.example/empleo/101', company: 'Ayuntamiento de Ejemplo', locationText: 'León', postedAt: '2026-12-10' },
  );
  assert.equal(raws[1].url, 'https://otra.example/o/102');
  assert.equal(raws[1].postedAt, '12/12/2026');
  assert.equal(raws[0].externalId, raws[0].url);
});

test('extractPage: descarta items sin enlace válido y devuelve la página siguiente', () => {
  const { raws, nextUrl } = extractPage(page1, URL1, options);
  assert.ok(!raws.some((r) => /Sin enlace|roto/.test(r.title)));
  assert.equal(nextUrl, 'https://web.example/empleo/?pagina=2');
});

test('extractPage: sin `title` ni `link`, usa el texto del item y su primer enlace', () => {
  const { raws } = extractPage('<a class="o" href="/x">Camarero/a</a>', URL1, { item: 'a.o' });
  assert.deepEqual([raws[0].title, raws[0].url], ['Camarero/a', 'https://web.example/x']);
});

test('collect: sigue la paginación hasta maxPages y no repite páginas', async () => {
  const calls = [];
  const http = { getText: async (u) => (calls.push(u), calls.length === 1 ? page1 : page2) };
  const source = { url: URL1, options: { ...options, maxPages: 3 } };
  const raws = await connector.collect(source, { http });
  assert.deepEqual(raws.map((r) => r.title), ['Auxiliar administrativo', 'Peón de jardinería', 'Conductor']);
  assert.equal(calls.length, 2); // la 2.ª página no trae "siguiente"
});

test('collect: por defecto lee una sola página, con tope duro de 10', async () => {
  let calls = 0;
  const http = { getText: async () => (calls += 1, page1) };
  await connector.collect({ url: URL1, options }, { http });
  assert.equal(calls, 1);
  calls = 0;
  const loop = { getText: async (u) => (calls += 1, `<li class="oferta"><a href="/${calls}">T${calls}</a></li><a class="sig" href="/p${calls}">s</a>`) };
  await connector.collect({ url: URL1, options: { item: 'li.oferta', next: 'a.sig', maxPages: 99 } }, { http: loop });
  assert.equal(calls, 10);
});

test('collect: exige options.item', async () => {
  await assert.rejects(connector.collect({ url: URL1, options: {} }, { http: { getText: async () => '' } }), /options\.item/);
});

test('detail: lee empresa y ubicación de la ficha y quita la provincia entre paréntesis', async () => {
  const ficha = read('ficha-etiquetas.html');
  const http = { getText: async (url) => (url.endsWith('/listado') ? '<a class="o" href="/f/1">Veterinario/a</a>' : ficha) };
  const source = {
    url: 'https://web.example/listado',
    options: { item: 'a.o', detail: { company: 'Empresa:', location: 'Ubicación:' } },
  };
  const [raw] = await connector.collect(source, { http });
  assert.equal(raw.company, 'Unavets Corp, S.L.U.');
  assert.equal(raw.locationText, 'Ponferrada');
});

test('detail: si la ficha falla se conserva lo del listado', async () => {
  const http = { getText: async (url) => { if (url.endsWith('/listado')) return '<a class="o" href="/f/1">Camarero/a</a>'; throw new Error('404'); } };
  const source = { url: 'https://web.example/listado', options: { item: 'a.o', detail: { company: 'Empresa:' } } };
  const [raw] = await connector.collect(source, { http });
  assert.equal(raw.title, 'Camarero/a');
  assert.equal(raw.company, '');
});

test('extractPage: `exclude` descarta títulos que no son ofertas', () => {
  const html = '<ul><li><a href="/a">Técnico de Sistemas</a></li><li><a href="/b">Premio Trabajo Fin de Máster</a></li><li><a href="/c">Expo León</a></li></ul>';
  const { raws } = extractPage(html, 'https://x.test/', { item: 'li', exclude: 'premio|expo' });
  assert.deepEqual(raws.map((r) => r.title), ['Técnico de Sistemas']);
});

test('detail.deadline: descarta ofertas con plazo vencido (etiqueta y valor en elementos hermanos)', async () => {
  const ficha = read('ficha-plazo.html');
  const http = { getText: async (url) => (url.endsWith('/listado') ? '<a class="o" href="/f/1">Plaza</a>' : ficha) };
  const source = { url: 'https://web.example/listado', options: { item: 'a.o', detail: { deadline: 'Fecha fin de presentación de instancias' } } };
  assert.equal((await connector.collect(source, { http, clock: () => new Date('2026-12-17T10:00:00Z') })).length, 0);
  assert.equal((await connector.collect(source, { http, clock: () => new Date('2026-12-16T10:00:00Z') })).length, 1);
});

test('companyFromTitle saca la empresa del final del título; sentenceCase arregla las mayúsculas', () => {
  const html = '<ul><li><a href="/a">Técnico/a de laboratorio – Leasba</a></li><li><a href="/b">AUXILIAR DE ARCHIVO</a></li><li><a href="/c">Peón - mozo - Con guion</a></li></ul>';
  const sel = { item: 'li', companyFromTitle: '\\s+[–—-]\\s+([^–—-]{2,40})$', sentenceCase: true };
  const { raws } = extractPage(html, 'https://x.test/', sel);
  assert.deepEqual(raws.map((r) => [r.title, r.company]), [
    ['Técnico/a de laboratorio', 'Leasba'],
    ['Auxiliar de archivo', ''],
    ['Peón - mozo', 'Con guion'],
  ]);
});

test('include: en un listado nacional solo se conservan los items que nombran la zona', () => {
  const html = '<ul><li><a href="/a">Dependiente/a · León · Jornada completa</a></li><li><a href="/b">Dependiente/a · Bilbao · Jornada completa</a></li></ul>';
  const { raws } = extractPage(html, 'https://x.test/', { item: 'li', include: 'le[oó]n' });
  assert.deepEqual(raws.map((r) => r.url), ['https://x.test/a']);
});

test('el item puede ser el propio enlace; título y ubicación salen de elementos internos', () => {
  const html = '<div class="jobs-list"><a class="job" href="/es/talento/admin/"><h3>Administrador/a de Sistemas</h3><div class="job-meta"><span>Tecnología</span> <span>León</span> <span>Híbrido</span></div></a></div>';
  const { raws } = extractPage(html, 'https://x.test/es/talento/', { item: 'div.jobs-list a.job', title: 'h3', location: '.job-meta span:nth-child(2)' });
  assert.equal(raws.length, 1);
  assert.deepEqual([raws[0].title, raws[0].locationText, raws[0].url], ['Administrador/a de Sistemas', 'León', 'https://x.test/es/talento/admin/']);
});
