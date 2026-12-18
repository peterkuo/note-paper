import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-(?:text|label)="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  assert.doesNotMatch(html, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

function sheet() {
  let resize;
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) { return target[key] ?? ((...args) => calls.push([key, ...args])); }
  });
  const canvas = {
    getContext: () => ctx,
    getBoundingClientRect: () => ({width:360, height:720, left:10, top:20}),
    addEventListener() {}, setPointerCapture() {}
  };
  let now = 0, timer;
  function advance(ms, fire = true) {
    now += ms;
    if (fire && timer && now >= timer.at) timer.fn();
  }
  const env = {
    Date: {now: () => now},
    setTimeout(fn, delay) { timer = {fn, at: now + delay}; return timer; },
    clearTimeout(handle) { if (timer === handle) timer = null; },
    module: {}, window: {devicePixelRatio:2, addEventListener() {}},
    ResizeObserver: class { constructor(fn) { resize = fn; } observe() {} }
  };
  runInNewContext(read('app.js'), env);
  const changes = [];
  const {clear, undo} = env.module.exports.setupPaper(canvas, (ink, available) => changes.push([ink, available]));
  const send = (type, x, y, extra = {}) => canvas['onpointer' + type]({
    pointerId:1, isPrimary:true, button:0, clientX:x + 10, clientY:y + 20,
    preventDefault() {}, ...extra
  });
  return {send, calls, ctx, canvas, resize, clear, undo, advance, changes};
}

test('a tap leaves a blue 1 mm dot, pressure does not change the pen', () => {
  const {send, calls, ctx, canvas} = sheet();
  assert.equal(canvas.width, 720);
  assert.equal(ctx.fillStyle, '#183fa7');
  assert.equal(ctx.strokeStyle, ctx.fillStyle);
  send('down', 30, 44, {pressure:0.1});
  send('up', 30, 44);
  assert.deepEqual(calls.find(c => c[0] === 'arc').slice(1,4), [30,44,48/25.4]);
  send('down', 50, 60, {pressure:1});
  send('move', 150, 60);
  send('up', 160, 60);
  assert.equal(ctx.lineWidth, 96/25.4);
  assert.deepEqual(calls.at(-2), ['lineTo',160,60]);
  assert.ok(150 - calls.find(c => c[0] === 'quadraticCurveTo')[3] < 4);
});

test('only one pointer writes, cancellation stops ink and resize replays it', () => {
  const {send, calls, canvas, ctx, resize} = sheet();
  send('down', 5, 600);
  send('down', 100, 200, {isPrimary:false, pointerId:2});
  send('move', 200, 300, {pointerId:2});
  send('move', 55, 600, {getCoalescedEvents:()=>[{clientX:40, clientY:620}]});
  send('cancel', 0, 0);
  const length = calls.length;
  send('move', 55, 650);
  assert.equal(calls.length, length);
  assert.equal(calls.filter(c => c[0] === 'arc').length, 1);
  assert.equal(calls.filter(c => c[0] === 'quadraticCurveTo').length, 2);
  canvas.getBoundingClientRect = () => ({width:720,height:360});
  resize();
  assert.equal(calls.filter(c => c[0] === 'arc').length, 2);
  const transform = calls.filter(c => c[0] === 'setTransform').at(-1);
  assert.equal(transform[1], transform[4]);
  assert.ok(transform[1] < 2);
  assert.ok(Math.abs(ctx.lineWidth * transform[1] / 2 - 96/25.4) < 1e-8);
});

test('one temporary canvas, no note storage or zoom controls', () => {
  const html = read('index.html');
  assert.equal(html.match(/<canvas\b/g).length, 1);
  assert.doesNotMatch(html, /<textarea|<input/);
  assert.match(html, /maximum-scale=1, user-scalable=no/);
  assert.match(read('style.css'), /canvas\s*\{[^}]*touch-action: none/);
  const source = read('app.js');
  assert.doesNotMatch(source.slice(0,source.indexOf('function start()')), /Storage|indexedDB|fetch\(/);
  assert.match(html, /id="trash"[^>]*disabled/);
  assert.ok(html.indexOf('id="language"') < html.indexOf('data-text="guide"'));
  assert.ok(!sheet().calls.some(c => c[0] === 'arc'));
});

function discardedSheet() {
  const s = sheet();
  s.send('down', 15, 35);
  s.send('up', 25, 40);
  s.send('down', 45, 65);
  s.send('up', 45, 65);
  assert.deepEqual(s.changes, [[true, false]]);
  s.clear();
  assert.deepEqual(s.changes.at(-1), [false, true]);
  s.calls.length = 0;
  return s;
}

test('one stray tap can be replaced with the whole sheet before 3 seconds', () => {
  const {send, calls, undo, advance, changes, resize} = discardedSheet();
  send('down', 30, 50);
  send('up', 41, 50);
  assert.deepEqual(changes.at(-1), [true, true]);
  advance(2999);
  undo();
  assert.deepEqual(changes.at(-1), [true, false]);
  calls.length = 0;
  resize();
  assert.deepEqual(calls.filter(c => c[0] === 'arc').map(c => c.slice(1,3)), [[15,35],[45,65]]);
  advance(1);
  assert.deepEqual(changes.at(-1), [true, false]);
});

test('3 seconds expires even with delayed timers and never erases a new dot', () => {
  for (const fire of [true, false]) {
    const {send, calls, undo, changes, advance, resize} = discardedSheet();
    send('down', 33, 44);
    send('up', 33, 44);
    advance(3000, fire);
    if (fire) assert.deepEqual(changes.at(-1), [true, false]);
    undo();
    assert.deepEqual(changes.at(-1), [true, false]);
    calls.length = 0;
    resize();
    assert.deepEqual(calls.filter(c => c[0] === 'arc').map(c => c.slice(1,3)), [[33,44]]);
  }
});

test('a 12 px movement or a second stroke ends undo immediately', () => {
  for (const second of [true, false]) {
    const {send, changes, undo, calls} = discardedSheet();
    send('down', 33, 44);
    if (second) {
      send('up', 33, 44);
      send('down', 34, 44);
    } else send('move', 45, 44);
    assert.deepEqual(changes.at(-1), [true, false]);
    const count = calls.length;
    undo();
    assert.equal(calls.length, count);
  }
});

test('clearing a stray mark does not extend the original deadline', () => {
  const {send, clear, advance, changes} = discardedSheet();
  advance(2000);
  send('down', 33, 44);
  send('up', 33, 44);
  clear();
  advance(1000);
  assert.deepEqual(changes.at(-1), [false, false]);
});

test('Pages canonical, alternate languages and sitemap agree', () => {
  const home = 'https://peterkuo.github.io/webNotePaper/';
  const html = read('index.html');
  const expected = [['x-default', home], ...Object.keys(messages).map(code => [code, home + '?lang=' + code])];
  const links = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  assert.deepEqual(links.map(m => m.slice(1)), expected);
  assert.ok(html.includes('<link rel="canonical" href="' + home + '">'));
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(urls.map(m => m[1]), expected.map(pair => pair[1]));
  assert.ok(read('README.md').includes('](' + home + ')'));
});

function updatePage() {
  const events = {};
  const listen = (type, handler) => { events[type] = handler; };
  const elements = {trash:{disabled:true}, undo:{disabled:true}, guideBox:{open:false},
    language:{addEventListener:listen}};
  const counts = {checks:0, requests:0, reloads:0};
  const controller = {postMessage(data) {
    assert.equal(data, 'webNotePaper:version');
    counts.requests++;
  }};
  const registration = {active:controller, async update() { counts.checks++; }};
  const document = {visibilityState:'visible', addEventListener:listen,
    getElementById:id => elements[id], querySelector:() => ({})};
  const navigator = {onLine:true, serviceWorker:{
    controller, addEventListener:listen, register:async () => registration
  }};
  runInNewContext(read('site.js'), {
    RELEASE:'v009', matchLanguage:() => null, URLSearchParams, document, navigator,
    location:{protocol:'https:', search:'?lang=ja', reload:() => counts.reloads++},
    window:{addEventListener:listen}
  });
  const reply = (release, source = controller) =>
    events.message({source, data:{type:'webNotePaper:version',release}});
  return {events, elements, counts, document, navigator, reply, registration};
}

test('a new controller refreshes an empty sheet only once and never downgrades', async () => {
  const {events, counts, reply} = updatePage();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(counts, {checks:1, requests:1, reloads:0});
  events.controllerchange();
  assert.equal(counts.requests, 2);
  for (const version of ['v008','v009','invalid']) reply(version);
  reply('v010', {});
  assert.equal(counts.reloads, 0);
  reply('v010');
  reply('v010');
  assert.equal(counts.reloads, 1);
});

test('updates preserve ink, undo, help and background tabs at reply time', async () => {
  const {events, counts, elements, reply, document} = updatePage();
  for (const id of ['trash','undo']) {
    events.controllerchange();
    elements[id].disabled = false;
    reply('v010');
    elements[id].disabled = true;
  }
  elements.guideBox.open = true;
  reply('v010');
  elements.guideBox.open = false;
  document.visibilityState = 'hidden';
  await events.visibilitychange();
  reply('v010');
  assert.equal(counts.reloads, 0);
  document.visibilityState = 'visible';
  await events.visibilitychange();
  reply('v010');
  assert.equal(counts.reloads, 1);
});

test('offline, reconnect, failed update and restored navigation keep the sheet usable', async () => {
  const {events, counts, navigator, registration} = updatePage();
  await new Promise(resolve => setImmediate(resolve));
  navigator.onLine = false;
  await events.visibilitychange();
  assert.equal(counts.checks, 1);
  navigator.onLine = true;
  await events.online();
  events.pageshow({persisted:true});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(counts.checks, 3);
  registration.update = async () => { throw Error('disconnected'); };
  await events.online();
  assert.equal(counts.reloads, 0);
});

test('worker requires a matching cache before taking over and reports the installed version', async () => {
  const events = {}, calls = [];
  let cached = 'v009';
  const cache = {addAll:async () => {}, match:async () => ({text:async () => "const RELEASE = '" + cached + "';"})};
  const self = {registration:{scope:'https://example.org/project/'},
    addEventListener(type, fn) { events[type] = fn; },
    skipWaiting:() => calls.push('skip'), clients:{claim:() => calls.push('claim')}};
  runInNewContext(read('sw.js'), {self, importScripts(){}, RELEASE:'v010', Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:ink:v009']}});
  let ready;
  const lifecycle = {waitUntil(promise) { ready = promise; }};
  events.install(lifecycle);
  await assert.rejects(ready, /Inconsistent release/);
  assert.deepEqual(calls, []);
  cached = 'v010';
  events.install(lifecycle);
  await ready;
  events.activate(lifecycle);
  await ready;
  events.message({data:'webNotePaper:version',source:{postMessage:msg => calls.push(msg.release)}});
  assert.deepEqual(calls, ['skip','claim','v010']);
});
