import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { registerServiceWorker } from '../../web/assets/js/pwa/register.js';

const webPath = (p) => new URL(`../../web/${p}`, import.meta.url);
const manifest = JSON.parse(readFileSync(webPath('manifest.webmanifest'), 'utf8'));

test('el manifest es instalable: nombre, start_url relativo, standalone e iconos 192/512/maskable', () => {
  assert.ok(manifest.name && manifest.short_name);
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  const sizes = manifest.icons.map((i) => `${i.sizes}:${i.purpose}`);
  for (const wanted of ['192x192:any', '512x512:any', '512x512:maskable']) assert.ok(sizes.includes(wanted), wanted);
});

test('todos los iconos del manifest existen y son relativos', () => {
  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith('/'), `${icon.src} debe ser relativo (la web vive en /jobs/)`);
    assert.ok(existsSync(webPath(icon.src)), icon.src);
  }
});

test('las páginas enlazan manifest e iconos', () => {
  for (const page of ['index.html', 'bot.html']) {
    const html = readFileSync(webPath(page), 'utf8');
    for (const needle of ['rel="manifest"', 'rel="apple-touch-icon"', 'rel="icon"', 'name="theme-color"']) {
      assert.ok(html.includes(needle), `${page}: falta ${needle}`);
    }
  }
});

test('el service worker precachea un shell que existe', () => {
  const sw = readFileSync(webPath('sw.js'), 'utf8');
  const shell = JSON.parse(sw.match(/const SHELL = (\[.*?\]);/)[1].replaceAll("'", '"'));
  for (const file of shell) assert.ok(file === './' || existsSync(webPath(file)), file);
});

test('registerServiceWorker registra sw.js junto a la página y tolera fallos', async () => {
  let call;
  const ok = { serviceWorker: { register: async (url, opts) => { call = { url: String(url), opts }; return 'reg'; } } };
  assert.equal(await registerServiceWorker(ok, 'https://djl.com.es/jobs/'), 'reg');
  assert.deepEqual(call, { url: 'https://djl.com.es/jobs/sw.js', opts: { scope: '/jobs/' } });
  const bad = { serviceWorker: { register: async () => { throw new Error('x'); } } };
  assert.equal(await registerServiceWorker(bad, 'https://djl.com.es/jobs/'), null);
  assert.equal(await registerServiceWorker({}, 'https://djl.com.es/jobs/'), null);
});
