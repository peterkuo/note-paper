import { createHash } from 'node:crypto';
import './history.test.mjs';
import { homeFiles } from './home.mjs';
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

test('Help and the canvas share the same five instructions in every language', () => {
  for (const file of ['index.html', 'offline.html']) {
    const page = read(file);
    const guide = page.split('<div id="instructions">')[1].split('</div>')[0];
    assert.equal(guide.split('</p>').length - 1, 5);
    assert.ok(guide.includes('<strong data-text="screenshot"></strong>'));
    assert.ok(guide.includes('<strong data-text="eraser"></strong>'));
    assert.ok(guide.includes('<strong data-text="zoomablePaper"></strong>'));
    assert.ok(page.includes('data-label="paperGuide"'));
    for (const t of Object.values(messages)) {
      const text = guide.split('</p>').map(p => p.split('<br>').map(line =>
        Array.from(line.matchAll(/data-text="(\w+)"/g), m => t[m[1]]).join('')
      ).join(' ')).join(' ').trim();
      assert.equal(text, t.paperGuide);
    }
  }
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const withoutMoreApps = html.replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/"[^>]*>/g, '');
  assert.doesNotMatch(withoutMoreApps, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('R042 author byline and directory link appear in both web and offline HTML', () => {
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /<small id="version" dir="ltr"><span id="release"><\/span> <span class="byline">by TaiOne<\/span><\/small>/);
    assert.match(html, /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" data-label="moreAppsLabel"><\/a>/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps.includes('TaiOne'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel.includes('TaiOne'), lang + ' moreAppsLabel');
  }
});

test('Safari downloads the original signed shortcut through a short, same-origin file URL', () => {
  const tag = read('index.html').match(/<a [^>]*id="getShortcut"[^>]*>/)?.[0];
  const href = tag?.match(/href="([^"]+)"/)?.[1];
  assert.ok(href && href.length < 100, 'Expected a short file path rather than an embedded download');
  assert.equal(href, './tools/note-paper.shortcut');
  assert.match(tag, /download="Notepad\.shortcut"/);
  assert.doesNotMatch(read('tools/offline.mjs'), /buildShortcutLink|data:application\/octet-stream/);
  const bytes = readFileSync(href);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '0b0151a6902cea5f50d77e90f00c1ad7d64659977575475703dae25f0d175131');
  assert.doesNotMatch(read('offline.html'), /id="(?:launch|getShortcut|installApp)"|application\/octet-stream|beforeinstallprompt/);
  for (const text of Object.values(messages)) {
    assert.equal(text.useShortcut.split('{name}').length, 2);
    assert.match(text.siriWarning, /Siri/);
    assert.match(text.useGemini, /Gemini/);
  }
});

test('Apple help puts each way to save the shortcut in step one and the warning last',()=>{
  const panel = read('index.html').split('<div id="appleLaunch" hidden>')[1].split('<div id="androidLaunch"')[0];
  const [before,steps,after] = panel.split(/<ol id="siriSteps">|<\/ol>/);
  assert.match(before,/id="siriIntro"/);
  const items = Array.from(steps.matchAll(/<li>([\s\S]*?)<\/li>/g),m=>m[1]);
  assert.equal(items.length,3);
  assert.match(items[0],/data-text="downloadStep"[\s\S]*id="getShortcut"/);
  assert.match(items[0],/data-text="saveShortcut"[\s\S]*id="shareShortcut"/);
  assert.match(items[0],/data-text="shortcutSafari"[\s\S]*id="copyShortcut"/);
  assert.match(items[1],/data-text="installStep"[\s\S]*id="installShortcut"/);
  assert.match(items[2],/data-text="tryStep"[\s\S]*id="sayShortcut"[\s\S]*data-text="savedName"/);
  assert.match(after,/data-text="siriNotes"[\s\S]*data-text="siriWarning"/);
  assert.doesNotMatch(read('offline.html'),/id="siriSteps"/);
  for (const t of Object.values(messages)) {
    assert.equal(t.siriIntro.split('{phrase}').length,2);
    assert.equal(t.installShortcut.split('{file}').length,2);
    assert.match(t.tryStep,/Siri/);
    assert.match(t.downloadStep,/Safari/);
  }
});

function shortcutUI({standaloneWindow=true,canShare=true,broken=false}={}) {
  const page = read('index.html');
  const elements = {}, shared = [], copies = [];
  for (const tag of page.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)) {
    elements[tag[1]] = {hidden:tag[0].includes(' hidden'), disabled:tag[0].includes(' disabled')};
  }
  const base = 'https://peterkuo.github.io/note-paper/';
  const link = elements.getShortcut;
  link.download = '便條紙.shortcut';
  link.href = base+'tools/note-paper.shortcut?__assets=installed';
  elements.appleLaunch.hidden = false;
  elements.launchSource.querySelector = () => ({href:base});
  elements.launch.addEventListener = (event,fn) => { elements.launch[event]=fn; };
  const document = {documentElement:{lang:'zh-TW'},getElementById:id=>elements[id]};
  const navigator = {canShare:()=>canShare,share:data=>shared.push(data),
    clipboard:{writeText:url=>copies.push(url)}};
  const bytes = readFileSync('tools/note-paper.shortcut');
  let request;
  const fetch = async (url,options) => {
    request = {url,integrity:options.integrity};
    if (broken) throw new TypeError('Unavailable');
    return new Response(bytes);
  };
  const source = read('site.js');
  runInNewContext(source.slice(source.indexOf('function setupAppleShortcut()'),
    source.indexOf('setupAppleShortcut();')+'setupAppleShortcut();'.length),
    {document,navigator,standaloneWindow,location:new URL(base+'?private=1'),URL,
      setTimeout,clearTimeout,fetch,File,AbortController});
  return {elements,shared,copies,link,bytes,navigator,request:()=>request};
}

test('the iOS app shares only the verified file, named at tap time, without navigation',async()=>{
  const {elements,shared,link,bytes,request} = shortcutUI();
  assert.ok(link.hidden && elements.shareShortcut.disabled);
  assert.equal(request(),undefined);
  elements.launch.open = true;
  await elements.launch.toggle();
  assert.deepEqual(request(),{url:link.href,integrity:'sha256-'+createHash('sha256').update(bytes).digest('base64')});
  assert.ok(!elements.shareShortcut.disabled);
  link.download = '手書きメモ.shortcut';
  const pending = elements.shareShortcut.onclick();
  assert.equal(shared.length,1,'share runs in the original click');
  assert.deepEqual(Object.keys(shared[0]),['files']);
  assert.equal(shared[0].files.length,1);
  const file = shared[0].files[0];
  assert.equal(file.name,link.download);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),bytes);
  await pending;
  assert.ok(!elements.shareShortcut.disabled && elements.shortcutFallback.hidden);
});

test('an unsupported or missing shortcut offers a clean Safari URL without sharing HTML',async()=>{
  for (const options of [{canShare:false},{broken:true}]) {
    const {elements,shared,copies,link} = shortcutUI(options);
    elements.launch.open = true;
    await elements.launch.toggle();
    assert.ok(link.hidden && elements.shortcutShare.hidden && !elements.shortcutFallback.hidden);
    await elements.copyShortcut.onclick();
    assert.deepEqual(copies,['https://peterkuo.github.io/note-paper/?lang=zh-TW#shortcut']);
    assert.equal(shared.length,0);
  }
  const safari = shortcutUI({standaloneWindow:false});
  assert.ok(!safari.link.hidden && !safari.elements.shortcutDownloadHelp.hidden);
  assert.ok(shortcutUI().elements.shortcutDownloadHelp.hidden);
});

test('cancelling the iOS share sheet permits retry and never triggers a download',async()=>{
  const {elements,link,navigator,copies} = shortcutUI();
  elements.launch.open = true;
  await elements.launch.toggle();
  for (const name of ['AbortError','NotAllowedError']) {
    navigator.share = async()=>{throw new DOMException('test',name);};
    await elements.shareShortcut.onclick();
    assert.ok(link.hidden && !elements.shortcutFallback.hidden);
    assert.equal(elements.shortcutShare.hidden,name!=='AbortError');
    assert.equal(copies.length,0);
  }
});

function launchHelp(userAgent, installedMode = false, ipad = false) {
  const elements = {}, events = {};
  const element = id => elements[id] ||= {hidden:true};
  const panel = {querySelector:selector=>selector.includes('useIcon')
    ? {parentElement:element('icon')} : element('steps')};
  Object.assign(element('appleLaunch'),panel);
  Object.assign(element('androidLaunch'),panel);
  element('launchSource').querySelector = () => ({href:'https://peterkuo.github.io/note-paper/'});
  const site = read('site.js');
  const script = site.slice(site.indexOf('function setupLaunch()'),site.indexOf('setupLaunch();')+'setupLaunch();'.length);
  runInNewContext(script,{
    installedMode, document:{getElementById:element},
    location:new URL('https://peterkuo.github.io/note-paper/'),
    navigator:{userAgent, platform:ipad?'MacIntel':'',maxTouchPoints:ipad?5:0},
    window:{addEventListener(name,fn){events[name]=fn;}}
  });
  return {element,events};
}

test('Apple help uses Safari first, keeps an existing icon and stays off desktop', () => {
  for (const [ua,installed,ipad] of [['iPhone',false,false],['Macintosh',true,true]]) {
    const {element,events} = launchHelp(ua,installed,ipad);
    assert.ok(!element('appleLaunch').hidden && !element('appleTitle').hidden);
    assert.ok(element('androidLaunch').hidden && element('launchSource').hidden);
    assert.equal(element('steps').hidden,installed);
    assert.ok(!element('icon').hidden);
    assert.equal(events.beforeinstallprompt,undefined);
  }
  assert.ok(launchHelp('Macintosh').element('launch').hidden);
});

test('Android install offers are optional, single-use and disappear on installation', async () => {
  const {element,events} = launchHelp('Android');
  assert.ok(element('appleLaunch').hidden && !element('androidLaunch').hidden);
  const button = element('installApp');
  assert.ok(button.hidden && !element('steps').hidden);
  let calls=0;
  const offer = {preventDefault(){},prompt(){calls++;return Promise.reject(Error('expired'));}};
  events.beforeinstallprompt(offer);
  assert.ok(!button.hidden);
  await button.onclick();
  await button.onclick();
  assert.equal(calls,1);
  assert.ok(button.hidden && !element('steps').hidden);
  events.beforeinstallprompt(offer);
  events.appinstalled();
  assert.ok(button.hidden && element('steps').hidden && !element('icon').hidden);
  assert.equal(launchHelp('Android',true).events.beforeinstallprompt,undefined);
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

function sheet(width, store, opts) {
  const events = {};
  let resize;
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) { return target[key] ?? ((...args) => calls.push([key, ...args])); }
  });
  const canvas = {
    getContext: () => ctx,
    getBoundingClientRect: () => ({width:360, height:720, left:10, top:20}),
    addEventListener(type, fn) { events['canvas:' + type] = fn; }, setPointerCapture() {}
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
    module: {}, window: {devicePixelRatio:2, addEventListener(type, fn) {events[type] = fn;}},
    document: {addEventListener(type, fn) {events[type] = fn;}},
    ResizeObserver: class { constructor(fn) { resize = fn; } observe() {} }
  };
  runInNewContext(read('app.js'), env);
  const changes = [], modes = [];
  const api = env.module.exports.setupPaper(canvas,
    (ink, available) => changes.push([ink, available]), visible => modes.push(visible), width, store, opts);
  const send = (type, x, y, extra = {}) => canvas['onpointer' + type]({
    pointerId:1, isPrimary:true, button:0, clientX:x + 10, clientY:y + 20,
    preventDefault() {}, ...extra
  });
  return {send, calls, ctx, canvas, resize, ...api, advance, changes, modes, events};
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

test('one canvas without uploads or zoom controls', () => {
  const html = read('index.html');
  assert.equal(html.match(/<canvas\b/g).length, 1);
  assert.doesNotMatch(html, /<textarea|<input/);
  assert.match(html, /maximum-scale=1, user-scalable=no/);
  assert.match(read('style.css'), /canvas\s*\{[^}]*touch-action: none/);
  const source = read('app.js');
  assert.doesNotMatch(source, /fetch\(|sendBeacon|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /reload (for|to) (a blank|discard)/i);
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
  assert.deepEqual(s.changes.at(-1), [true, true]);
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
  assert.deepEqual(changes.at(-1), [true, true]);
  calls.length = 0;
  resize();
  assert.deepEqual(calls.filter(c => c[0] === 'arc').map(c => c.slice(1,3)), [[15,35],[45,65]]);
  advance(1);
  assert.deepEqual(changes.at(-1), [true, true]);
});

test('3 seconds expires even with delayed timers and never restores the discarded sheet', () => {
  for (const fire of [true, false]) {
    const {send, calls, undo, changes, advance, resize} = discardedSheet();
    send('down', 33, 44);
    send('up', 33, 44);
    advance(3000, fire);
    if (fire) assert.deepEqual(changes.at(-1), [true, true]);
    undo(); // After expiry, undo removes the new stroke instead of restoring the old 2-stroke sheet.
    assert.deepEqual(changes.at(-1), [false, false]);
    calls.length = 0;
    resize();
    assert.deepEqual(calls.filter(c => c[0] === 'arc'), []);
  }
});

test('a 12 px movement or a second stroke ends discard undo immediately', () => {
  for (const second of [true, false]) {
    const {send, changes, undo, calls, resize} = discardedSheet();
    send('down', 33, 44);
    if (second) {
      send('up', 33, 44);
      send('down', 34, 44);
      send('up', 34, 44);
    } else {
      send('move', 45, 44);
      send('up', 45, 44);
    }
    assert.deepEqual(changes.at(-1), [true, true]);
    undo(); // Undoes the new stroke, never restoring the old discarded sheet.
    calls.length = 0;
    resize();
    const arcs = calls.filter(c => c[0] === 'arc').map(c => c.slice(1, 3));
    assert.deepEqual(arcs, second ? [[33, 44]] : []);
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
  const home = 'https://peterkuo.github.io/note-paper/';
  const html = read('index.html');
  const expected = [['x-default', home], ...Object.keys(messages).map(code => [code, home + '?lang=' + code])];
  const links = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  assert.deepEqual(links.map(m => m.slice(1)), expected);
  assert.ok(html.includes('<link rel="canonical" href="' + home + '">'));
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(urls.map(m => m[1]), expected.map(pair => pair[1]));
  assert.ok(read('README.md').includes('](' + home + ')'));
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  const withoutErrorHatch = file
    .replace("if (errorReload) onPress(errorReload, () => location.reload());", '')
    .replace(/if \(errorReset\) onPress\(errorReset, \(\) => \{[\s\S]*?location\.reload\(\);\s*\}\);/, '');
  assert.doesNotMatch(withoutErrorHatch, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('a previous worker can leave the shortcut uncached without blocking the paper or updating old releases', async () => {
  const shortcut='./tools/note-paper.shortcut';
  const core=[], extras=[];
  let page='<a href="data:application/octet-stream;base64,AA=="></a>';
  const cache={
    match: async file => file === shortcut ? undefined : new Response(page),
    addAll: async files => core.push(...files),
    add: async req => {extras.push(req.url);throw Error('not available');}
  };
  const env={self:{registration:{scope:'https://example.org/app/'},addEventListener(){}},
    caches:{open:async()=>cache}, Request:class {constructor(url){this.url=url;}}};
  runInNewContext(read('sw.js'),env);
  await env.completeHelpFiles('manual');
  assert.deepEqual(extras,[]);
  page=read('index.html');
  await env.completeHelpFiles('manual');
  assert.deepEqual(extras,[shortcut]);
  assert.equal(core.length,0);
  await env.installFiles(cache);
  assert.ok(core.some(r=>r.url==='./index.html'));
  assert.ok(core.every(r=>r.url!==shortcut));
  assert.deepEqual(extras,[shortcut,shortcut]);
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('a directory visit primes only browser assets and leaves the next icon launch manual', async () => {
  const location = new URL('https://example.org/note-paper/?lang=ja&from=webApps&keep=1&__launch=browser#test');
  const state = {page:1};
  const history = {state, replaceState(saved, title, url) {
    assert.equal(saved,state);
    location.href = url;
  }};
  const posts = [];
  const active = {postMessage:msg => posts.push(msg)};
  const serviceWorker = {register:async()=>({}),ready:Promise.resolve({active})};
  async function visit(standalone, controller) {
    const hint = {dataset:{text:'browserUpdates'}};
    const update = {};
    const document = {documentElement:{lang:'ja'},
      getElementById:id => id==='update' ? update : {addEventListener(){}},
      querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {}};
    runInNewContext(read('site.js'), {document,location,history,URL,URLSearchParams,messages,
      matchLanguage:()=>null, matchMedia:()=>({matches:true}),
      navigator:{standalone,serviceWorker:{...serviceWorker,controller}}});
    await Promise.resolve();
    return [hint.dataset.text,update.hidden,typeof update.onclick];
  }
  assert.deepEqual(await visit(true),['browserUpdates',true,'undefined']);
  assert.equal(location.search+location.hash,'?lang=ja&keep=1#test');
  assert.deepEqual(posts,['prime-browser']);
  location.search = '?from=webApps&lang=ja';
  assert.deepEqual(await visit(false,active),['browserUpdates',true,'undefined']);
  assert.equal(location.search,'?lang=ja');
  assert.deepEqual(await visit(true),['updates',false,'function']);
  assert.deepEqual(posts,['prime-browser','prime-installed']);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

const finger = id => ({pointerId:id, pointerType:'touch', isPrimary:id === 1});

test('two fingers erase with the moving finger and leave no anchor or trailing marks', () => {
  for (const moving of [1,2]) {
    const {send, modes, calls, ctx} = sheet();
    send('down',20,70);
    send('move',200,70);
    send('up',200,70);
    calls.length = 0;
    send('down',50,90,finger(1));
    send('down',160,90,finger(2));
    assert.equal(modes.at(-1),true);
    assert.equal(calls.length,0);
    send('move',moving === 1 ? 50 : 160,40,finger(moving));
    assert.equal(ctx.globalCompositeOperation,'destination-out');
    assert.deepEqual(calls[1].slice(0,4),['arc',moving === 1 ? 50 : 160,90,5*96/25.4/2]);
    send('up',50,90,finger(1));
    assert.equal(modes.at(-1),moving === 1); // Only the support finger keeps the hint.
    const count = calls.length;
    send('move',190,50,finger(2));
    send('up',190,50,finger(2));
    assert.equal(modes.at(-1),false);
    assert.equal(calls.length,count);
    send('down',25,75,finger(1));
    send('up',25,75,finger(1));
    assert.equal(ctx.globalCompositeOperation,'source-over');
    assert.equal(ctx.lineWidth,96/25.4);
  }
});

test('switching tools mid-stroke never erases from the original pen position', () => {
  const {send, calls, modes} = sheet();
  send('down',20,40,finger(1));
  send('move',130,40,finger(1));
  send('down',230,120,finger(2));
  send('down',250,130,finger(3));
  send('move',160,40,finger(1));
  assert.deepEqual(calls.filter(c=>c[0] === 'arc').at(-1).slice(1,3),[130,40]);
  send('cancel',250,130,finger(3));
  assert.equal(modes.at(-1),true);
  send('cancel',230,120,finger(2));
  assert.equal(modes.at(-1),false);
  send('up',160,40,finger(1));
});

test('eraser width stays with each stroke across resize and restore', () => {
  let width = 2;
  const {send, calls, clear, undo, resize} = sheet(() => width);
  send('down',10,20);send('up',10,20);
  for (width of [2,7]) {
    send('down',50,60,finger(1));
    send('down',100,60,finger(2));
    send('move',100,10,finger(2));
    send('up',100,10,finger(2));
    send('up',50,60,finger(1));
  }
  width = 9;
  for (const replay of [resize, () => { clear(); undo(); }]) {
    calls.length = 0;
    replay();
    const widths = calls.filter(c=>c[0] === 'arc').map(c=>Math.round(c[3]*2*25.4/96));
    assert.deepEqual(widths,[1,2,7]);
  }
});

test('two-finger resting contact on blank paper keeps discard undo available', () => {
  const {send, calls, changes, undo} = discardedSheet();
  calls.length = 0;
  send('down',50,60,finger(1));
  send('down',100,60,finger(2));
  send('move',100,10,finger(2));
  send('up',100,10,finger(2));
  send('up',50,60,finger(1));
  assert.equal(calls.length,0);
  assert.deepEqual(changes.at(-1),[false,true]);
  undo();
  assert.deepEqual(changes.at(-1),[true,true]);
});

function savedSheet(raw = null) {
  const store = {
    key:'sheet', raw, warnings:[],
    read() {return store.raw;},
    write(value) {store.raw = value;},
    warn(value) {store.warnings.push(value);}
  };
  return {store, open:() => sheet(() => 3,store)};
}

test('completed ink and eraser paths replay on reopen, including after resizing', () => {
  const {store,open} = savedSheet();
  const s = open();
  s.send('down',20,60);
  s.send('move',130,100);
  s.send('up',210,500);
  s.canvas.getBoundingClientRect = () => ({width:320,height:280,left:10,top:20});
  s.resize();
  s.send('down',60,90,finger(1));
  s.send('down',110,130,finger(2));
  s.send('move',160,145,finger(2));
  s.send('up',160,145,finger(2));
  s.send('up',60,90,finger(1));
  s.calls.length = 0;
  s.canvas.getBoundingClientRect = () => ({width:360,height:720,left:10,top:20});
  s.resize();
  const restored = open();
  assert.deepEqual(restored.changes.at(-1),[true,false]);
  assert.deepEqual(restored.calls.slice(-s.calls.length),s.calls);
  assert.equal(restored.ctx.globalCompositeOperation,'destination-out');
  assert.equal(restored.ctx.lineWidth,3*96/25.4);
  assert.ok(store.raw);
});

test('discard removes local ink immediately, undo writes it back without a stray tap', () => {
  const {store,open} = savedSheet();
  const s = open();
  s.send('down',30,32);
  s.send('up',30,32);
  const original = store.raw;
  s.clear();
  assert.equal(store.raw,null);
  assert.ok(!open().calls.some(c=>c[0]==='arc'));
  s.send('down',8,12);
  s.send('up',8,12);
  s.undo();
  assert.equal(store.raw,original);
  s.clear();
  s.advance(3001);
  s.undo();
  assert.equal(store.raw,null);
});

test('pagehide persists the active line and another tab can clear the sheet', () => {
  const {store,open} = savedSheet();
  const first = open();
  first.send('down',54,71);
  first.send('move',75,120);
  first.events.pagehide();
  const second = open();
  assert.ok(second.calls.some(c=>c[0]==='lineTo' && c[1]===75));
  second.clear();
  first.events.storage({key:store.key});
  assert.deepEqual(first.changes.at(-1),[false,false]);
  first.events.pagehide();
  assert.equal(store.raw,null);
});

test('bad records and blocked saves show a warning and keep drawing usable', () => {
  const {store,open} = savedSheet('[30,40,[7,0,1,2]]');
  const s = open();
  assert.equal(store.warnings.at(-1),true);
  const write=store.write;
  store.write=()=>{throw Error('quota');};
  s.send('down',11,12);
  s.send('up',13,15);
  s.events.pageshow();
  assert.equal(store.warnings.at(-1),true);
  store.write=write;
  s.send('down',20,24);
  s.send('up',20,24);
  assert.equal(store.warnings.at(-1),false);
  assert.equal(open().calls.filter(c=>c[0]==='arc').length,2);
});

test('a finger settling before the second contact never saves an ink smudge', () => {
  const {store, open} = savedSheet();
  const s = open();
  s.send('down',20,50);
  s.send('up',120,50);
  const before = store.raw;
  s.calls.length = 0;
  s.send('down',40,100,finger(1));
  s.send('move',46,103,finger(1));
  s.send('move',49,104,finger(1));
  s.send('down',140,100,finger(2));
  s.send('move',52,104,finger(1));
  s.send('move',140,55,finger(2));
  s.send('up',140,55,finger(2));
  s.send('up',49,104,finger(1));
  assert.deepEqual(s.calls.filter(c=>c[0]==='arc').map(c=>c.slice(1,3)),[[140,100]]);
  assert.ok(store.raw.startsWith(before.slice(0,-1)+',[3,'));
  assert.equal(open().calls.filter(c=>c[0]==='arc').length,2);
});

test('a brief recontact at either eraser finger leaves no ink but a new stroke works', () => {
  for (const x of [35,180]) {
    const {store,open}=savedSheet();
    const s=open();
    s.send('down',35,100,finger(1));
    s.send('down',180,100,finger(2));
    s.send('up',180,100,finger(2));
    s.send('up',35,100,finger(1));
    s.advance(45);
    s.send('down',x+3,101,finger(1));
    s.send('up',x+4,102,finger(1));
    assert.equal(store.raw,null);
    s.send('down',x,100,finger(1));
    s.send('move',x,125,finger(1));
    s.send('up',x,150,finger(1));
    assert.equal(s.ctx.globalCompositeOperation,'source-over');
    assert.ok(store.raw);
  }
});

test('intentional dots, tiny curves and taps away from an eraser stay intact', () => {
  const {send,advance,calls}=sheet();
  send('down',45,80,finger(1));
  send('down',210,80,finger(2));
  send('up',45,80,finger(1));
  send('up',210,80,finger(2));
  send('down',135,200,finger(1));
  send('up',135,200,finger(1));
  advance(220);
  send('down',45,80,finger(1));
  send('move',47,79,finger(1));
  send('move',50,83,finger(1));
  send('up',52,85,finger(1));
  assert.deepEqual(calls.filter(c=>c[0]==='arc').map(c=>c.slice(1,3)),[[135,200],[45,80]]);
  assert.ok(calls.some(c=>c[0]==='quadraticCurveTo' && c[1]===47 && c[2]===79));
});

test('switching to erase during incidental movement preserves a cleared sheet for undo', () => {
  const s=discardedSheet();
  s.send('down',60,80,finger(1));
  s.send('move',66,82,finger(1));
  s.send('down',150,200,finger(2));
  s.send('move',150,150,finger(2));
  s.send('up',150,150,finger(2));
  s.send('up',66,82,finger(1));
  assert.deepEqual(s.changes.at(-1),[false,true]);
  s.undo();
  assert.deepEqual(s.changes.at(-1),[true,true]);
});

test('iPhone status bar has full-width solid paper behind the writable canvas', () => {
  for (const file of ['index.html','offline.html']) {
    const html = read(file);
    assert.match(html, /<body>\s*<div id="paperTop" aria-hidden="true"><\/div>\s*<main>\s*<canvas/);
    assert.doesNotMatch(html, /black-translucent/);
  }
  const css = read('style.css');
  const top = css.match(/#paperTop\s*\{([^}]+)\}/)?.[1] || '';
  assert.match(css, /--paper: #fff4bd;/);
  assert.match(top, /position: fixed;/);
  assert.match(top, /inset: 0 0 auto;/);
  assert.match(top, /height: calc\(var\(--top\) \+ var\(--toolbar\)\);/);
  assert.match(top, /background-color: var\(--paper\);/);
  assert.match(top, /pointer-events: none;/);
  assert.doesNotMatch(top, /filter:|opacity:/);
  assert.match(css, /canvas\s*\{[^}]*inset: var\(--top\) 0 0;[^}]*z-index: 1;[^}]*height: calc\(100% - var\(--top\)\);/);
});

test('a resting finger can drift before repeated eraser passes without adding ink', () => {
  for (const [x, delay] of [[8,30],[165,380],[351,50]]) {
    const {store,open}=savedSheet();
    const s=open();
    s.send('down',20,180); s.send('up',340,180);
    s.send('down',x,90,finger(1));
    s.advance(delay);
    s.send('move',x,106,finger(1));
    s.advance(180);
    for (const id of [2,3,4]) {
      const moving = finger(id);
      s.send('down',50*id,140,moving);
      s.send('move',x,114,finger(1)); // stationary finger slips first
      s.advance(30);
      s.send('move',50*id,220,moving);
      s.send('up',50*id,220,moving);
      s.advance(250);
      s.send('move',x,106,finger(1));
    }
    s.send('up',x,106,finger(1));
    const paths=JSON.parse(store.raw).slice(2);
    assert.deepEqual(paths.map(row=>row[0]),[0,3,3,3]);
    assert.deepEqual(paths.slice(1).map(row=>row.slice(2)),[
      [100,140,100,220],[150,140,150,220],[200,140,200,220]
    ]);
  }
});

test('the second finger can hold the edge while the first lifts and resumes erasing', () => {
  const {store,open}=savedSheet();
  const s=open();
  s.send('down',20,180); s.send('up',340,180);
  s.send('down',120,150,finger(1));
  s.send('down',350,210,finger(2));
  s.send('move',342,210,finger(2));
  s.send('move',120,215,finger(1));
  s.send('up',120,215,finger(1));
  s.advance(400);
  s.send('down',160,145,finger(3));
  s.send('move',326,210,finger(2));
  s.send('move',160,215,finger(3));
  s.send('up',160,215,finger(3));
  s.send('up',326,210,finger(2));
  s.advance(230);
  s.send('down',330,211,finger(1));
  s.advance(180);
  s.send('up',345,210,finger(1));
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r=>[r[0],r[2]]),[[0,20],[3,120],[3,160]]);
});

test('a Home swipe never paints or saves, even when interrupted after a pause', () => {
  for (const end of ['up','cancel','lostpointercapture','blur','pagehide','resize']) {
    const {store,open} = savedSheet();
    const s = open();
    s.send('down',110,150); s.send('up',130,150);
    const original = store.raw;
    s.calls.length = 0;
    s.send('down',180,716,finger(1));
    s.advance(25);
    s.send('move',184,671,finger(1));
    s.send('move',190,510,finger(1));
    s.advance(550);
    s.send('move',192,508,finger(1));
    assert.ok(!s.calls.some(c => c[0] === 'arc'), end);
    if (end === 'lostpointercapture') s.canvas.onlostpointercapture(finger(1));
    else if (end === 'resize') s.resize();
    else if (s.events[end]) s.events[end]();
    else s.send(end,192,508,finger(1));
    assert.equal(store.raw,original,end);
    assert.equal(open().calls.filter(c => c[0] === 'arc').length,1);
  }
});

test('a delayed first jump followed by a fast swipe is not a deliberate press', () => {
  for (const fast of [true,false]) {
    const {store,open} = savedSheet();
    const s = open();
    s.send('down',195,717,finger(1));
    s.advance(436);
    s.send('move',197,644,finger(1));
    assert.ok(!s.calls.some(c => c[0] === 'arc'));
    s.advance(fast ? 21 : 230);
    s.send('move',200,571,finger(1));
    s.send('up',200,571,finger(1));
    if (fast) assert.equal(store.raw,null);
    else assert.deepEqual(JSON.parse(store.raw)[2].slice(2),[195,717,197,644,200,571]);
  }
});

test('bottom, top and side swipes leave discard undo intact, including a single up event', () => {
  for (const [x,y,u,v] of [[180,685,215,510],[60,710,300,703],[300,715,80,695],
      [180,716,182,701],[175,5,180,170],[355,8,290,180],[5,200,145,210],[356,240,230,220]]) {
    const s = discardedSheet();
    s.send('down',x,y,finger(1));
    s.advance(50);
    s.send('up',u,v,finger(1));
    assert.deepEqual(s.changes.at(-1),[false,true],String([x,y,u,v]));
    s.undo();
    assert.equal(s.calls.filter(c => c[0] === 'arc').length,2);
  }
});

test('intentional edge writing replays its start and turns, including coalesced points', () => {
  const {store,open} = savedSheet();
  const s = open();
  s.send('down',180,715,finger(1));
  s.send('move',180,675,finger(1));
  s.send('move',210,675,finger(1));
  assert.ok(s.calls.some(c => c[0] === 'arc'));
  s.send('up',210,670,finger(1));
  s.send('down',5,350,finger(1));
  s.send('move',65,350,{...finger(1),getCoalescedEvents:()=>[
    {clientX:45,clientY:370},{clientX:45,clientY:400}]});
  s.send('up',65,350,finger(1));
  s.send('down',155,700,finger(1)); s.advance(320); s.send('up',155,620,finger(1));
  s.send('down',8,230,finger(1)); s.send('up',9,310,finger(1));
  s.send('down',120,5,finger(1)); s.send('up',200,5,finger(1));
  s.send('down',140,300,finger(1)); s.send('up',140,718,finger(1));
  s.send('down',160,718,{pointerType:'pen'}); s.send('up',160,585,{pointerType:'pen'});
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r=>r.slice(2)),[
    [180,715,180,675,210,675,210,670],[5,350,35,350,35,380,65,350],
    [155,700,155,620],[8,230,9,310],[120,5,200,5],[140,300,140,718],[160,718,160,585]
  ]);
});

test('a long stationary press or interrupted hold is not a dot, quick edge writing still works', () => {
  const {store,open}=savedSheet();
  const s=open();
  for (const x of [6,180]) {
    s.send('down',x,400,finger(1));
    s.advance(500);
    s.send('move',x+5,402,finger(1));
    s.send('up',x+6,402,finger(1));
    assert.equal(store.raw,null);
  }
  s.send('down',5,90,finger(1)); s.advance(60); s.send('up',5,90,finger(1));
  s.send('down',6,200,finger(1)); s.send('move',12,207,finger(1)); s.send('up',23,216,finger(1));
  s.send('down',350,250,finger(1)); s.advance(600); s.send('move',250,250,finger(1)); s.send('up',120,250,finger(1));
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r=>r.slice(2)),
    [[5,90],[6,200,12,207,23,216],[350,250,250,250,120,250]]);
});

test('a slow drift does not steal erasing in the centre or take away discard undo', () => {
  const s=discardedSheet();
  s.send('down',110,160,finger(1));
  s.advance(270);
  s.send('move',125,160,finger(1));
  s.send('down',190,240,finger(2));
  s.send('move',190,170,finger(2)); s.send('up',190,170,finger(2));
  s.send('up',125,160,finger(1));
  assert.deepEqual(s.changes.at(-1),[false,true]);
  s.undo();
  assert.deepEqual(s.changes.at(-1),[true,true]);
});

test('a centre twitch cannot take over and a known support allows short passes near the edge', () => {
  const {store,open}=savedSheet();
  const s=open();
  s.send('down',5,300); s.send('up',320,300);
  s.send('down',145,400,finger(1));
  s.send('down',225,270,finger(2));
  s.send('move',153,400,finger(1));
  s.send('move',225,330,finger(2));
  s.send('up',225,330,finger(2));
  s.send('down',10,295,finger(3));
  s.advance(180);
  s.send('move',10,305,finger(3));
  s.send('up',10,305,finger(3));
  s.send('up',153,400,finger(1));
  assert.deepEqual(JSON.parse(store.raw).slice(3).map(r=>r.slice(2)),
    [[225,270,225,330],[10,295,10,305]]);
});

test('the eraser hint stays visible between passes until the support finger leaves', () => {
  for (const end of ['up','cancel','lostpointercapture','blur']) {
    const {send,modes,events,calls,canvas}=sheet();
    send('down',25,200); send('up',330,200);
    modes.length=0;
    send('down',10,300,finger(1));
    assert.deepEqual(modes,[]);
    for (const id of [2,3,4]) {
      send('down',id*60,150,finger(id));
      send('move',id*60,245,finger(id));
      send('up',id*60,245,finger(id));
      const count=calls.length;
      send('move',12,310,finger(1));
      assert.equal(calls.length,count);
      assert.deepEqual(modes,[true]);
    }
    if (end === 'blur') events.blur();
    else if (end === 'lostpointercapture') canvas.onlostpointercapture(finger(1));
    else send(end,12,310,finger(1));
    assert.deepEqual(modes,[true,false]);
  }
});

test('a brief second touch does not blink the hint before the first full pass', () => {
  const {send,modes}=sheet();
  modes.length=0;
  send('down',10,300,finger(1));
  send('down',120,140,finger(2));
  send('up',120,142,finger(2));
  send('down',150,145,finger(3));
  send('move',150,230,finger(3));
  assert.deepEqual(modes,[true]);
  send('up',10,300,finger(1));
  assert.deepEqual(modes,[true,false]);
  send('up',150,230,finger(3));
  assert.deepEqual(modes,[true,false]);
});

test('Traditional Chinese tab, install labels and offline copy use the approved name', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(names['zh-TW'], '便條紙');
  const manifest = JSON.parse(read('manifest-zh-TW.webmanifest'));
  assert.deepEqual([manifest.name, manifest.short_name, manifest.lang], ['便條紙','便條紙','zh-TW']);
  const meta = [{}, {}];
  const link = {getAttribute:()=>link.href, setAttribute:(_,url)=>{link.href=url;}};
  const document = {querySelectorAll:()=>meta, getElementById:()=>link};
  const env = {document, location:{protocol:'https:'}};
  runInNewContext(read('home-names.js'), env);
  for (const [lang,name] of Object.entries(names)) {
    env.updateInstallName(lang);
    assert.deepEqual([document.title, ...meta.map(m=>m.content)], [name,name,name]);
    assert.equal(link.href, lang === 'en' ? './manifest.webmanifest' : './manifest-'+lang+'.webmanifest');
  }
  assert.ok(read('offline.html').includes(read('home-names.js')));
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?lang=ja&from=webApps&__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  const fallback = await open('?from=webApps');
  assert.match(fallback,/__assets=browser.*2$/);
  const location = new URL(scope+'?from=webApps&__launch=browser&lang=ja#paper');
  const button = {hidden:false}, hint = {dataset:{text:'updates'}};
  runInNewContext(fallback.match(/<script>([\s\S]*?)<\/script>/)[1], {
    URL,location,messages,history:{replaceState:(_,title,url)=>{location.href=url;}},
    addEventListener:(name,fn)=>{assert.equal(name,'DOMContentLoaded');fn();},
    document:{documentElement:{lang:'ja'},getElementById:()=>button,querySelector:()=>hint}
  });
  assert.equal(location.search+location.hash,'?lang=ja#paper');
  assert.equal(button.hidden,true);
  assert.equal(hint.textContent,messages.ja.browserUpdates);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.match(await open('?from=webApps&__launch=installed'),/__assets=browser.*3$/);
  assert.match(await open('?from=other&__launch=installed'),/__assets=installed.*1$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/note-paper/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/note-paper/');
    assert.equal(u.searchParams.get('t'),'note-paper');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///note-paper/index.html','http://localhost/note-paper/',
    'https://example.org/note-paper/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('zoomable mode pinches and pans with two fingers without erasing or leaving ink', () => {
  const {store} = savedSheet();
  let tool = 'blue';
  const views = [];
  const s = sheet(() => 20, store, {
    zoomable: true,
    getTool: () => tool,
    onView: (scale, overview, panY, z) => views.push({scale, overview, panY, z})
  });
  s.send('down', 40, 80); s.send('move', 140, 80); s.send('up', 140, 80);
  const savedBefore = store.raw;
  s.modes.length = 0;
  s.send('down', 100, 200, finger(1));
  s.send('down', 200, 200, finger(2));
  s.send('move', 50, 200, finger(1));
  s.send('move', 250, 200, finger(2));
  s.send('up', 50, 200, finger(1));
  s.send('up', 250, 200, finger(2));
  assert.equal(s.modes.length, 0);
  assert.equal(store.raw, savedBefore);
  assert.ok(s.getView().scale > 1.9 && s.getView().scale < 2.1);
});

test('zoomable mode supports blue, black, red pens, wide erasers up to 30 mm, 1-device-pixel floor, and fit toggle', () => {
  const {store} = savedSheet();
  let tool = 'blue';
  let eraserW = 30;
  const s = sheet(() => eraserW, store, { zoomable: true, getTool: () => tool });
  // Draw across a wide area including negative world coords via wheel/pan.
  s.send('down', 50, 100); s.send('up', 120, 100);
  tool = 'black';
  s.send('down', 50, 150); s.send('up', 120, 150);
  tool = 'red';
  s.send('down', 50, 200); s.send('up', 120, 200);
  tool = 'eraser';
  s.send('down', 80, 150); s.send('up', 90, 150);
  // Pan right so next stroke is at negative X, and zoom out far to test 1-device-pixel floor.
  tool = 'blue';
  s.send('down', 100, 100, {button: 1});
  s.send('move', 600, 100, {button: 1});
  s.send('up', 600, 100, {button: 1});
  s.send('down', 10, 100); s.send('up', 30, 100);
  const rows = JSON.parse(store.raw).slice(2);
  assert.deepEqual(rows.map(r => r[0]), [0, -1, -2, 30, 0]);
  assert.ok(rows[4][2] < 0, 'extended into negative X');

  // Toggle fit-all overview and verify it fits everything cleanly, then toggles back to 100%.
  s.toggleFit();
  assert.equal(s.getView().overview, true);
  assert.ok(s.getView().scale < 1);
  s.toggleFit();
  assert.equal(s.getView().overview, false);
  assert.equal(s.getView().scale, 1);

  // Turning off zoomable mode keeps all strokes and fits them into 1 page without throwing.
  s.setZoomable(false);
  assert.equal(s.getView().zoomable, false);
  assert.ok(s.getView().scale < 1);

  // Reopen from storage preserves all 5 strokes including black/red and 30 mm eraser.
  const reopened = sheet(() => 5, store, { zoomable: true, getTool: () => 'blue' });
  assert.equal(reopened.calls.filter(c => c[0] === 'arc').length, 5);
});

test('zoomable mode provides a distinct Home Screen icon and supports #paper=zoomable', () => {
  assert.ok(existsSync('icons/canvas-180.png'));
  assert.ok(existsSync('icons/canvas-192.png'));
  const sw = read('sw.js');
  assert.ok(sw.includes("'./icons/canvas-180.png'") && sw.includes("'./icons/canvas-192.png'"));
  const js = read('app.js');
  assert.match(js, /icons\/canvas-180\.png/);
  assert.match(js, /location\.hash/);
});

test('zoomable mode supports up to 20-step undo/redo while preserving 3-second discard restore', () => {
  const {store} = savedSheet();
  const s = sheet(() => 5, store, { zoomable: true, getTool: () => 'blue' });
  for (let i = 0; i < 22; i++) {
    s.send('down', 10 + i * 5, 40);
    s.send('up', 10 + i * 5, 60);
  }
  assert.equal(JSON.parse(store.raw).slice(2).length, 22);
  // Undo 21 times — should cap at 20 steps, leaving 2 strokes.
  for (let i = 0; i < 21; i++) s.undo();
  assert.equal(JSON.parse(store.raw).slice(2).length, 2);
  // Redo 3 strokes back -> 5 strokes.
  for (let i = 0; i < 3; i++) s.redo();
  assert.equal(JSON.parse(store.raw).slice(2).length, 5);
  // Drawing a new stroke clears redo stack.
  s.send('down', 200, 200); s.send('up', 220, 200);
  assert.equal(JSON.parse(store.raw).slice(2).length, 6);
  s.redo();
  assert.equal(JSON.parse(store.raw).slice(2).length, 6);
  // Discard + undo within 3 seconds restores all 6 strokes.
  s.clear();
  assert.equal(store.raw, null);
  s.undo();
  assert.equal(JSON.parse(store.raw).slice(2).length, 6);
  // Fixed mode also supports stroke-level undo (up to 20 steps).
  s.setZoomable(false);
  s.undo();
  assert.equal(JSON.parse(store.raw).slice(2).length, 5);
});

test('v027: default mode supports desktop right-click eraser, single-stroke undo, separated trash/undo, Top Layer toast and PNG export', () => {
  const {store} = savedSheet();
  const s = sheet(() => 10, store);
  // Right-click on blank paper does not start erasing or show hint.
  s.send('down', 40, 40, {button: 2, pointerType: 'mouse'});
  s.send('up', 60, 40, {button: 2, pointerType: 'mouse'});
  assert.equal(store.raw, null);
  assert.deepEqual(s.modes, []);

  // Draw two strokes, then erase with right-click drag.
  s.send('down', 20, 60, {button: 0, pointerType: 'mouse'});
  s.send('up', 120, 60, {button: 0, pointerType: 'mouse'});
  s.send('down', 20, 120, {button: 0, pointerType: 'mouse'});
  s.send('up', 120, 120, {button: 0, pointerType: 'mouse'});
  s.send('down', 50, 60, {button: 2, pointerType: 'mouse'});
  assert.equal(s.modes.at(-1), true);
  s.send('move', 90, 60, {button: 2, pointerType: 'mouse'});
  s.send('up', 90, 60, {button: 2, pointerType: 'mouse'});
  assert.equal(s.modes.at(-1), false);
  assert.equal(s.ctx.globalCompositeOperation, 'destination-out');
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r => r[0]), [0, 0, 10]);

  // Single-stroke undo in default mode undoes the right-click erase, then the second stroke.
  s.undo();
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r => r[0]), [0, 0]);
  s.undo();
  assert.deepEqual(JSON.parse(store.raw).slice(2).map(r => r[0]), [0]);

  // Trash and Undo have >= 24px separation, Toast uses popover="manual", and UI controls exist in web + offline.
  const css = read('style.css');
  assert.match(css, /#trash\s*\{\s*left:\s*calc\(var\(--left\)\s*\+\s*4px\)/);
  assert.match(css, /#undo\s*\{\s*left:\s*calc\(var\(--left\)\s*\+\s*80px\)/);
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /id="toast"[^>]*popover="manual"/);
    assert.match(html, /id="paperModeSwitch"/);
    assert.match(html, /id="savePng"/);
    assert.match(html, /id="emptyHint"/);
  }
});

test('R2 spec: design tokens, reduced motion, Open Graph, R053 share, error hatch and safe storage', () => {
  const html = read('index.html');
  const offline = read('offline.html');
  const css = read('style.css');
  const js = read('app.js');
  const knowledge = read('docs/KNOWLEDGE.md');

  // Open Graph metadata on web entry; offline keeps zero external URLs in head.
  assert.match(html, /<meta property="og:type" content="website">/);
  assert.match(html, /<meta property="og:title" content="[^"]+">/);
  assert.match(html, /<meta property="og:description" content="[^"]+">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/peterkuo\.github\.io\/note-paper\/icons\/app-512\.png">/);
  assert.doesNotMatch(offline, /property="og:image"/);

  // R053 share button placed inside Help dialog top (keeping main sheet minimal), plus Toast & error hatch.
  for (const doc of [html, offline]) {
    assert.match(doc, /<dialog id="guideBox"[\s\S]*?id="shareApp"[\s\S]*?id="instructions"/);
    assert.match(doc, /id="toast"[^>]*role="status"/);
    assert.match(doc, /id="errorBanner"[^>]*role="alert"/);
  }
  assert.doesNotMatch(html.split('<dialog')[0], /id="shareApp"/);

  // Shared CSS Design Tokens & reduced motion & WCAG AA byline contrast.
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:']) {
    assert.ok(css.includes(token), 'Missing token ' + token);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /#version \.byline[\s\S]*?#6f6647/);

  // Storage helpers wrap all calls cleanly without bare references, plus global error handlers.
  const withoutAllowed = js.replace(/\blocalStorage\.(getItem|setItem|removeItem)\(/g, '');
  assert.doesNotMatch(withoutAllowed, /\blocalStorage\b/);
  assert.match(js, /window\.addEventListener\('error'/);
  assert.match(js, /window\.addEventListener\('unhandledrejection'/);
  assert.match(js, /SCHEMA_VERSION = 1/);
  assert.match(js, /event\.key === '\?'/);

  // Four-layer KNOWLEDGE.md structure and line budget.
  for (const heading of ['## ⚠️', '## 🎯', '## 💡', '## ⭐', '## 📥']) {
    assert.ok(knowledge.includes(heading), 'Missing layer ' + heading);
  }
  assert.ok(knowledge.split('\n').length <= 150, 'KNOWLEDGE.md exceeds 150 lines');

  // decodeSheet handles both legacy array and schemaVersion-wrapped object, rejects corrupt data safely.
  const { decodeSheet } = createRequire(import.meta.url)('../app.js');
  const legacy = decodeSheet('[100,200,[0,4,10,20,30,40]]');
  assert.equal(legacy.strokes.length, 1);
  const wrapped = decodeSheet(JSON.stringify({ schemaVersion: 1, sheet: [100, 200, [0, 4, 10, 20, 30, 40]] }));
  assert.equal(wrapped.strokes.length, 1);
  assert.throws(() => decodeSheet('{not json'));
});

test('preview server allows zoomable canvas icons and exports isAllowedPreviewFile', async () => {
  const { isAllowedPreviewFile } = await import('./preview.mjs');
  assert.equal(isAllowedPreviewFile('icons/app-180.png'), true);
  assert.equal(isAllowedPreviewFile('icons/canvas-180.png'), true);
  assert.equal(isAllowedPreviewFile('icons/canvas-192.png'), true);
  assert.equal(isAllowedPreviewFile('docs/HANDOFF.md'), false);
});

test('GitHub Actions CI workflow and smoke script exist', () => {
  assert.ok(existsSync('.github/workflows/verify.yml'));
  assert.ok(existsSync('tools/smoke.mjs'));
  assert.match(read('.github/workflows/verify.yml'), /node --test tools\/verify\.mjs/);
  assert.match(read('.github/workflows/verify.yml'), /node tools\/smoke\.mjs/);
});
