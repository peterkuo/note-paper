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

const { Pad } = createRequire(import.meta.url)('../app.js');

class MemoryStore extends Map {
  get length() { return this.size; }
  key(i) { return [...this.keys()][i]; }
  getItem(k) { return this.get(k) ?? null; }
  setItem(k, v) {
    if (this.full) throw Error('Quota exceeded');
    this.set(k, v);
  }
  removeItem(k) { this.delete(k); }
}

test('notes, color and selected page survive restart, empty sheets are reused', () => {
  const store = new MemoryStore();
  store.setItem('other.notes', 'untouched');
  const pad = new Pad(store);
  pad.add();
  assert.equal(pad.notes.length, 1);
  pad.current.text = '茶葉\n牛奶';
  pad.current.color = 2;
  pad.save();
  pad.add();
  pad.add();
  assert.equal(pad.notes.length, 2);
  const reloaded = new Pad(store);
  assert.equal(reloaded.current.text, '');
  assert.equal(reloaded.notes[0].color, 2);
  assert.equal(reloaded.remove(), true);
  assert.equal(new Pad(store).current.text, '茶葉\n牛奶');
  reloaded.remove();
  assert.equal(new Pad(store).current.text, '');
  assert.equal(store.getItem('other.notes'), 'untouched');
});

test('failed storage keeps the draft and the previously saved copy', () => {
  const pad = new Pad(undefined);
  assert.ok(pad.unavailable);
  pad.current.text = 'in memory';
  pad.save();
  assert.ok(pad.dirty.has(pad.current.id));
  const store = new MemoryStore();
  const limited = new Pad(store);
  limited.current.text = 'saved';
  limited.save();
  store.full = true;
  limited.current.text = 'newer';
  limited.save();
  assert.ok(limited.dirty.size);
  assert.equal(limited.current.text, 'newer');
  store.full = false;
  assert.equal(new Pad(store).current.text, 'saved');
  limited.save();
  assert.equal(limited.dirty.size, 0);
  assert.equal(new Pad(store).current.text, 'newer');
});

test('a stale tab cannot delete or overwrite a newer edit', () => {
  const store = new MemoryStore();
  const a = new Pad(store);
  a.current.text = 'draft';
  a.save();
  const b = new Pad(store);
  a.current.text = 'first tab';
  a.save();
  assert.equal(b.remove(), false);
  b.current.text = 'second tab';
  b.save();
  assert.deepEqual(new Pad(store).notes.map(n => n.text).sort(), ['first tab', 'second tab']);
});
