import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestSelectors } from '../src/discovery/suggest-selectors.js';
import { probeUrl } from '../src/discovery/probe-url.js';

const menu = '<nav><ul class="menu">' + ['Inicio de la web', 'Quiénes somos aquí', 'Contacto con nosotros'].map((t, n) => `<li><a href="/m${n}">${t}</a></li>`).join('') + '</ul></nav>';
const offers = [101, 102, 103, 104].map((n) => `<li class="oferta"><h3><a href="/empleo/${n}?utm_source=x">Auxiliar administrativo ${n}</a></h3></li>`).join('');
const page = `${menu}<main><ul class="ofertas">${offers}</ul></main>`;

test('suggestSelectors: propone el listado repetido e ignora el menú', () => {
  const [best] = suggestSelectors(page, 'https://web.example/empleo/');
  assert.equal(best.selector, 'ul.ofertas > li.oferta');
  assert.deepEqual([best.count, best.matches], [4, 4]);
  assert.equal(best.samples[0].text, 'Auxiliar administrativo 101');
  assert.equal(best.samples[0].url, 'https://web.example/empleo/101');
});

test('suggestSelectors: sin bloques repetidos devuelve una lista vacía', () => {
  assert.deepEqual(suggestSelectors('<p>Hola <a href="/x">enlace único de ejemplo</a></p>', 'https://w.example/'), []);
});

test('probeUrl: el veredicto menciona html-selectors cuando hay listado', async () => {
  const many = '<ul class="l">' + [1, 2, 3, 4].map((n) => `<li class="o"><a href="/o/${n}">Oferta número ${n} de prueba</a></li>`).join('') + '</ul>';
  const report = await probeUrl('https://web.example/e', { http: { getText: async () => many } });
  assert.match(report.verdict, /html-selectors/);
  assert.equal(report.selectors[0].selector, 'ul.l > li.o');
});

test('suggestSelectors: ignora menús repetidos aunque no estén dentro de <nav>', () => {
  const links = [1, 2, 3, 4].map((n) => `<div class="menu_principal-enlace"><a href="/s${n}">Sección número ${n} del sitio</a></div>`).join('');
  assert.deepEqual(suggestSelectors(`<main>${links}</main>`, 'https://w.example/'), []);
});
