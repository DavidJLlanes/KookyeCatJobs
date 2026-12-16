import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, isAllowed } from '../../src/core/http/robots.js';
import { HostThrottle } from '../../src/core/http/host-throttle.js';
import { createHttpClient } from '../../src/core/http/client.js';
import { RobotsBlockedError } from '../../src/core/http/errors.js';

const UA = 'KookyeCatJobsBot/0.1 (+https://djl.com.es/jobs/bot.html)';

test('robots: Disallow, Allow más específico y comodines', () => {
  const groups = parseRobots(`
    User-agent: *
    Disallow: /privado/
    Allow: /privado/publico
    Disallow: /*.pdf$
  `);
  assert.equal(isAllowed(groups, UA, '/empleo'), true);
  assert.equal(isAllowed(groups, UA, '/privado/x'), false);
  assert.equal(isAllowed(groups, UA, '/privado/publico/a'), true);
  assert.equal(isAllowed(groups, UA, '/doc/a.pdf'), false);
  assert.equal(isAllowed(groups, UA, '/doc/a.pdf?x=1'), true);
});

test('robots: un grupo específico para nuestro bot manda sobre *', () => {
  const groups = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: KookyeCatJobsBot\nAllow: /\n');
  assert.equal(isAllowed(groups, UA, '/empleo'), true);
  const blocked = parseRobots('User-agent: kookyecatjobsbot\nDisallow: /\n');
  assert.equal(isAllowed(blocked, UA, '/empleo'), false);
});

test('robots: Disallow vacío permite todo', () => {
  assert.equal(isAllowed(parseRobots('User-agent: *\nDisallow:\n'), UA, '/x'), true);
});

test('HostThrottle separa peticiones al mismo host y no mezcla hosts', async () => {
  let clock = 1000;
  const sleeps = [];
  const throttle = new HostThrottle(500, { now: () => clock, sleep: async (ms) => { sleeps.push(ms); } });
  await throttle.wait('a.es');
  await throttle.wait('a.es');
  await throttle.wait('b.es');
  assert.deepEqual(sleeps, [500]);
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const route = routes[url];
    if (!route) return new Response('no', { status: 404 });
    return new Response(route.body, { status: route.status ?? 200, headers: { 'content-type': route.type ?? 'text/html' } });
  };
  return { impl, calls };
}

const client = (fetchImpl, extra = {}) =>
  createHttpClient({ userAgent: UA, minDelayMs: 0, retries: 0, fetchImpl, ...extra });

test('cliente: lee la página si robots.txt no existe (404)', async () => {
  const { impl } = fakeFetch({ 'https://a.es/empleo': { body: '<h1>Hola</h1>' } });
  assert.equal(await client(impl).getText('https://a.es/empleo'), '<h1>Hola</h1>');
});

test('cliente: lanza RobotsBlockedError y no pide la página prohibida', async () => {
  const { impl, calls } = fakeFetch({
    'https://a.es/robots.txt': { body: 'User-agent: *\nDisallow: /empleo', type: 'text/plain' },
    'https://a.es/empleo': { body: 'secreto' },
  });
  await assert.rejects(client(impl).getText('https://a.es/empleo'), RobotsBlockedError);
  assert.ok(!calls.includes('https://a.es/empleo'));
});

test('cliente: si robots.txt da 500 no rastrea por prudencia', async () => {
  const { impl } = fakeFetch({ 'https://a.es/robots.txt': { body: 'x', status: 500 }, 'https://a.es/p': { body: 'ok' } });
  await assert.rejects(client(impl).getText('https://a.es/p'), RobotsBlockedError);
});

test('cliente: rechaza tipos no textuales y respuestas gigantes', async () => {
  const { impl } = fakeFetch({
    'https://a.es/img': { body: 'x', type: 'image/png' },
    'https://a.es/big': { body: 'x'.repeat(200) },
  });
  await assert.rejects(client(impl).getText('https://a.es/img'), /no admitido/);
  await assert.rejects(client(impl, { maxBytes: 100 }).getText('https://a.es/big'), /supera/);
});
