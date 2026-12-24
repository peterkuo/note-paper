// Browser worker checks must never change the user's installed app release.
const prefix = 'webapp:' + self.registration.scope + ':';
const installed = prefix + 'manual';
const shortcut = './tools/note-paper.shortcut';
const files = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest', './home-names.js',
  './manifest-zh-TW.webmanifest', './manifest-zh-CN.webmanifest', './manifest-ja.webmanifest',
  './manifest-ko.webmanifest', './manifest-es.webmanifest', './manifest-pt.webmanifest',
  './manifest-fr.webmanifest', './manifest-de.webmanifest', './manifest-it.webmanifest',
  './manifest-ru.webmanifest', './manifest-tr.webmanifest', './manifest-ar.webmanifest',
  './manifest-hi.webmanifest', './manifest-bn.webmanifest', './manifest-id.webmanifest',
  './manifest-vi.webmanifest', './manifest-th.webmanifest',
  './version.js', './locales.js', './site.js', './download.js', './versions.js', './offline.html', './LICENSE',
  shortcut,
  './icons/app-180.png', './icons/app-192.png', './icons/app-512.png',
  './icons/canvas-180.png', './icons/canvas-192.png'
];

async function versionOf(response) {
  if (!response?.ok) throw Error('Missing version');
  const match = /^const RELEASE = 'v(\d+)';$/.exec((await response.text()).trim());
  if (!match) throw Error('Invalid version');
  return Number(match[1]);
}

// Cache.addAll replaces the batch atomically. A failed download leaves the old files intact.
async function installFiles(cache) {
  // A server that cannot serve shortcuts must not block saving the paper for offline use.
  await cache.addAll(files.filter(url => url !== shortcut).map(url => new Request(url, {cache:'reload'})));
  try { await cache.add(new Request(shortcut, {cache:'reload'})); }
  catch { /* Retry on launch. The direct link still works when online. */ }
}

// Retain the previous manual cache on migration. An update of this worker alone
// never updates an installed app, even in a browser that shares site storage.
const browser = prefix + 'browser';
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
// The previous worker can install a new page using its shorter asset list.
// Fill only missing Help files referenced by this page. Never advance its release.
async function completeHelpFiles(name) {
  try {
    const cache = await caches.open(name);
    const missing = [];
    for (const file of ['./versions.js', shortcut]) {
      if (!await cache.match(file)) missing.push(file);
    }
    if (!missing.length) return;
    const page = await cache.match('./index.html');
    if (!page) return;
    const html = await page.text();
    for (const file of missing) {
      if (html.includes('="' + file + '"')) await cache.add(new Request(file, {cache:'reload'}));
    }
  } catch { /* Offline. Keep the existing release and retry on launch. */ }
}
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  for (const key of [browser, installed]) {
    if (keys.includes(key)) await completeHelpFiles(key);
  }
  await self.clients.claim();
})()));

const pending = new Map();
function refresh(name, check) {
  if (pending.has(name)) return pending.get(name);
  const task = (async () => {
    const cache = await caches.open(name);
    const saved = await cache.match('./version.js');
    if (saved) {
      const current = await versionOf(saved);
      await completeHelpFiles(name);
      if (!check) return current;
      const latest = await versionOf(await fetch('./version.js', {cache:'no-store'}));
      if (latest <= current) return current;
    }
    // Cache.addAll commits a complete batch or leaves the old cache untouched.
    await installFiles(cache);
    return versionOf(await cache.match('./version.js'));
  })();
  pending.set(name,task);
  return task.finally(() => pending.delete(name));
}

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (event.data === 'check-and-update' && port) {
    event.waitUntil(refresh(installed,true).then(n=>port.postMessage(n),()=>port.postMessage(null)));
  } else if (event.data === 'prime-browser' || event.data === 'prime-installed') {
    const name = event.data === 'prime-browser' ? browser : installed;
    event.waitUntil(refresh(name,false).catch(()=>{}));
  }
});

const htmlHeaders = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'};
// Navigation requests don't report display-mode. Ask the window before choosing
// a cache, including on first use of this worker over a legacy cached app.
function launch() {
  return new Response('<!doctype html><meta charset="utf-8"><script>' +
    'const url=new URL(location.href);' +
    'const app=navigator.standalone||matchMedia("(display-mode: standalone), (display-mode: minimal-ui)").matches;' +
    'url.searchParams.set("__launch",app?"installed":"browser");location.replace(url.href);' +
    '</script>',{headers:htmlHeaders});
}

// An offline fallback may still run v020 site.js. Newer pages consume the
// marker themselves before DOMContentLoaded. Leave the cached copy intact.
function finishLegacyDirectoryVisit() {
  const url = new URL(location.href);
  if (url.searchParams.get('from') !== 'webApps') return;
  url.searchParams.delete('from');
  history.replaceState(history.state, '', url);
  const button = document.getElementById('update');
  if (button) button.hidden = true;
  const hint = document.querySelector('[data-text="updates"]');
  if (hint) {
    hint.dataset.text = 'browserUpdates';
    hint.textContent = messages[document.documentElement.lang].browserUpdates;
  }
}

async function openPage(name, directory = false) {
  let timer;
  try {
    await Promise.race([refresh(name,name===browser), new Promise(resolve => {
      timer = setTimeout(resolve,3500);
    })]);
  } catch { /* Offline or incomplete download. Keep the last complete copy. */ }
  finally { clearTimeout(timer); }
  let key = name;
  let page = await caches.match('./index.html',{cacheName:key});
  if (!page) {
    // A device can be offline during its first launch in the other mode.
    key = name===browser ? installed : browser;
    page = await caches.match('./index.html',{cacheName:key});
  }
  if (!page) return fetch('./index.html',{cache:'no-store'});

  // Mark subresources explicitly. A worker can be restarted mid-load and two
  // different releases may be open in neighboring windows.
  const tag = key===browser ? 'browser' : 'installed';
  const clean = '<script>{const launchURL=new URL(location.href);launchURL.searchParams.delete("__launch");' +
    'history.replaceState(history.state,"",launchURL.href);}' +
    (directory ? 'addEventListener("DOMContentLoaded",' + finishLegacyDirectoryVisit + ');' : '') +
    '</script>';
  const html = (await page.text()).replace('<head>','<head>'+clean)
    .replace(/(src|href)="(\.\/[^"?]+)"/g,'$1="$2?__assets='+tag+'"');
  return new Response(html,{headers:htmlHeaders});
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method!=='GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  const file = './'+url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (request.mode==='navigate' && (file==='./' || file==='./index.html')) {
    // The directory can run standalone too. Its links always use the browser
    // cache, even when the legacy __launch hint is missing or disagrees.
    const directory = url.searchParams.get('from')==='webApps';
    const mode = directory ? 'browser' : url.searchParams.get('__launch');
    event.respondWith(mode==='installed' ? openPage(installed) :
      mode==='browser' ? openPage(browser,directory) : launch());
    return;
  }
  if (!files.includes(file)) return;
  event.respondWith((async () => {
    const name = url.searchParams.get('__assets')==='installed' ? installed : browser;
    const hit = await caches.match(file,{cacheName:name}) ||
      await caches.match(file,{cacheName:name===browser ? installed : browser});
    if (!hit) return fetch(request);
    if (!['script','style'].includes(request.destination)) return hit;
    const headers = new Headers(hit.headers);
    headers.set('Cache-Control','no-store');
    headers.delete('Content-Encoding');
    headers.delete('Content-Length');
    return new Response(hit.body,{headers});
  })());
});
