import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';
import { startApp } from './app.mjs';

test('Chrome stays available and opening Edge uses the same workbench URL', async t => {
  const opened = [];
  const { server, url } = await startApp({
    open: false,
    openEdge: async target => { opened.push(target); },
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const endpoint = path => new URL(path, url);
  const headers = { Authorization: 'Bearer ' + new URL(url).hash.slice(1) };
  const html = await (await fetch(endpoint('/'))).text();
  assert.match(html, /id="login">连接普通 Chrome/);
  assert.match(html, /id="login-edge">连接 Microsoft Edge/);
  assert.equal((await (await fetch(endpoint('/status'), { headers })).json()).edgeLaunchAvailable, true);

  const edge = endpoint('/open-edge?url=https://example.invalid/');
  assert.equal((await fetch(edge, { method: 'POST' })).status, 403);
  assert.equal((await fetch(edge, {
    method: 'POST',
    headers: { ...headers, Origin: 'https://example.invalid' },
  })).status, 403);
  assert.equal((await fetch(edge, { headers })).status, 404);
  assert.deepEqual(opened, []);

  const response = await fetch(edge, { method: 'POST', headers });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(opened, [url]);
});

test('the regular workbench is available when Edge launch is unavailable', async t => {
  const { server, url } = await startApp({ open: false, openEdge: null });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const headers = { Authorization: 'Bearer ' + new URL(url).hash.slice(1) };
  const status = await fetch(new URL('/status', url), { headers });
  assert.equal(status.status, 200);
  assert.equal((await status.json()).edgeLaunchAvailable, false);
  assert.equal((await fetch(new URL('/open-edge', url), { method: 'POST', headers })).status, 404);
});

test('the two connection buttons show browser-specific instructions for the same pairing address', async t => {
  const { server, url } = await startApp({ open: false, openEdge: async () => {} });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const elements = new Map();
  const script = await readFile(new URL('./ui.js', import.meta.url), 'utf8');
  const entry = new URL(url);
  const getElementById = id => {
    if (!elements.has(id)) elements.set(id, { classList: { toggle() {} }, focus() {}, select() {} });
    return elements.get(id);
  };
  await vm.runInNewContext(script, {
    document: { getElementById },
    location: entry,
    navigator: { userAgent: 'Mozilla/5.0 Edg/158.0.0.0' },
    sessionStorage: { setItem() {} },
    history: { replaceState() {} },
    fetch: async (path, options) => fetch(new URL(path, entry), options),
  });

  await getElementById('login').onclick();
  const address = getElementById('link-address').value;
  assert.match(getElementById('pairing-note').textContent, / Chrome /);
  assert.equal(getElementById('pairing').hidden, false);
  assert.match(address, /#link-[a-f0-9]{64}$/);
  await getElementById('login-edge').onclick();
  assert.match(getElementById('pairing-note').textContent, / Microsoft Edge /);
  assert.equal(getElementById('link-address').value, address);
  assert.equal(getElementById('open-edge').hidden, true);
});
