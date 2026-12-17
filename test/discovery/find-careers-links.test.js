import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findCareersLinks } from '../../src/discovery/find-careers-links.js';
import { discoverSite, shortCode } from '../../src/discovery/discover-site.js';

const home = `<html><body><nav>
  <a href="/quienes-somos">Quiénes somos</a>
  <a href="/noticias/nuevo-empleo-en-leon">Noticias</a>
  <a href="/trabaja-con-nosotros/">Trabaja con nosotros</a>
  <a href="/empleo/ofertas-de-trabajo">Ofertas de trabajo</a>
  <a href="https://twitter.com/acme">Síguenos</a>
  <a href="https://acme.jobs.personio.de/">Únete</a>
  <a href="/politica-privacidad">Política de privacidad y empleo</a>
</nav></body></html>`;

test('encuentra enlaces de empleo del propio sitio o de un ATS, mejor puntuados primero', () => {
  const links = findCareersLinks(home, 'https://www.acme.es/');
  assert.equal(links[0], 'https://www.acme.es/empleo/ofertas-de-trabajo');
  assert.ok(links.includes('https://www.acme.es/trabaja-con-nosotros/'));
  assert.ok(links.includes('https://acme.jobs.personio.de/'));
  assert.ok(!links.some((l) => /twitter|noticias|privacidad/.test(l)));
});

test('discoverSite sondea los mejores enlaces y resume con un código corto', async () => {
  const pages = {
    'https://acme.es/': home,
    'https://acme.es/empleo/ofertas-de-trabajo': '<ul><li><a href="/o/1">Técnico de mantenimiento industrial</a></li><li><a href="/o/2">Operario de producción en León</a></li><li><a href="/o/3">Administrativo/a de logística</a></li></ul>',
    'https://acme.es/trabaja-con-nosotros/': '<p>Envíanos tu CV</p>',
  };
  const http = { getText: async (url) => { if (!(url in pages)) throw new Error('404'); return pages[url]; } };
  const found = await discoverSite('https://acme.es/', { http });
  assert.equal(found.home, 'OK');
  assert.equal(found.links.length, 2);
  assert.match(found.links[0].code, /^SELECTORES/);
  assert.equal(found.links[1].code, 'SIN-LISTADO');
});

test('web inaccesible → SIN-WEB; shortCode distingue robots y error', async () => {
  const http = { getText: async () => { throw new Error('timeout'); } };
  assert.equal((await discoverSite('https://x.es/', { http })).home, 'SIN-WEB');
  assert.equal(shortCode({ robotsAllowed: false }), 'ROBOTS');
  assert.equal(shortCode({ robotsAllowed: true, reachable: false }), 'ERROR');
  assert.equal(shortCode({ robotsAllowed: true, reachable: true, jsonLdPostings: 2, ats: [], selectors: [] }), 'LISTO-jsonld(2)');
});
