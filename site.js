'use strict';

// Keep website-only services out of the portable file.
// Direct language links share the same HTML. Use the matching alternate
// as the canonical URL while the visitor keeps the language in the URL.
function updateCanonical() {
  const lang = matchLanguage(new URLSearchParams(location.search).get('lang'));
  const alternate = document.querySelector('link[hreflang="' + (lang || 'x-default') + '"]');
  document.querySelector('link[rel="canonical"]').href = alternate.href;
}
updateCanonical();
document.getElementById('language').addEventListener('change', updateCanonical);

function canApplyUpdate() {
  return document.getElementById('trash').disabled && document.getElementById('undo').disabled;
}

// The directory may itself be a standalone app. Consume its hint only for
// this document, including the first network load and pages served by v020.
const fromDirectory = new URLSearchParams(location.search).get('from') === 'webApps';
if (fromDirectory) {
  const url = new URL(location.href);
  url.searchParams.delete('from');
  url.searchParams.delete('__launch');
  history.replaceState(history.state, '', url);
}
const standaloneWindow = navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches);
const installedMode = !fromDirectory && standaloneWindow;
// Launch options belong to the website. An iPad may request desktop pages.
function setupLaunch() {
  const android = /Android/i.test(navigator.userAgent);
  const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (location.protocol === 'file:' || (!android && !apple)) return;
  const launch = document.getElementById('launch');
  const panel = document.getElementById(android ? 'androidLaunch' : 'appleLaunch');
  const install = document.getElementById('installApp');
  const steps = panel.querySelector(android ? '[data-text="installAndroid"]' : '[data-text="installApple"]');
  const icon = panel.querySelector('[data-text="useIcon"]').parentElement;
  document.getElementById(android ? 'androidTitle' : 'appleTitle').hidden = false;
  panel.hidden = launch.hidden = false;
  // A preview on the LAN is not the site targeted by the signed shortcut.
  const source = document.getElementById('launchSource');
  source.hidden = location.origin + location.pathname.replace(/index\.html$/, '') === source.querySelector('a').href;
  steps.hidden = installedMode;
  icon.hidden = android && !installedMode;
  if (!android || installedMode) return;

  // A prompt is single-use. Leave the Chrome menu instructions available
  // when it is dismissed, unsupported, or no longer valid.
  let offer;
  window.addEventListener('beforeinstallprompt', event => {
    if (typeof event.prompt !== 'function' || steps.hidden) return;
    event.preventDefault();
    offer = event;
    install.hidden = false;
  });
  install.onclick = async () => {
    if (!offer) return;
    const current = offer;
    offer = null;
    install.hidden = true;
    try { await current.prompt(); }
    catch { /* The browser menu remains available. */ }
  };
  window.addEventListener('appinstalled', () => {
    offer = null;
    install.hidden = steps.hidden = true;
    icon.hidden = false;
  });
}
setupLaunch();

// A standalone directory still uses the iOS app's download UI, even though
// it uses browser updates. Never navigate that window to the shortcut file.
function setupAppleShortcut() {
  const el = id => document.getElementById(id);
  if (el('appleLaunch')?.hidden !== false) return;
  const launch = el('launch');
  const link = el('getShortcut');
  if (!standaloneWindow) {
    el('shortcutDownloadHelp').hidden = false;
    link.hidden = false;
    if (location.hash === '#shortcut') {
      history.replaceState(history.state, '', location.pathname + location.search);
      launch.open = true;
      el('guideBox').showModal();
      link.focus();
      link.scrollIntoView({block:'center'});
    }
    return;
  }

  const share = el('shareShortcut');
  const panel = el('shortcutShare');
  const fallback = el('shortcutFallback');
  const manual = el('shortcutURL');
  el('copyShortcut').onclick = async () => {
    const url = new URL(el('launchSource').querySelector('a').href);
    url.searchParams.set('lang', document.documentElement.lang);
    url.hash = 'shortcut';
    manual.hidden = true;
    try {
      await navigator.clipboard.writeText(url.href);
      el('shortcutCopied').hidden = false;
    } catch {
      el('shortcutCopied').hidden = true;
      manual.textContent = url.href;
      manual.hidden = false;
      window.getSelection()?.selectAllChildren(manual);
    }
  };

  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    fallback.hidden = false;
    return;
  }
  let bytes;
  function payload() {
    return {files:[new File([bytes], link.download, {type:'application/octet-stream'})]};
  }
  // Load on expansion. Keep share() synchronous with the later tap because
  // iOS can expire user activation during a network or cache read.
  panel.hidden = false;
  let loading = false;
  launch.addEventListener('toggle', async () => {
    if (!launch.open || loading || bytes) return;
    loading = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(link.href, {
        signal:controller.signal, integrity:'sha256-CwFRppAs6l9Q136Q8Awa19ZGWZd1dUdXA9riXw0XUTE='
      });
      if (!response.ok) throw Error('Shortcut unavailable');
      bytes = await response.arrayBuffer();
      if (!navigator.canShare(payload())) throw Error('Unsupported file');
      panel.hidden = false;
      fallback.hidden = true;
      share.disabled = false;
    } catch {
      panel.hidden = true;
      fallback.hidden = false;
    } finally {
      clearTimeout(timeout);
      loading = false;
    }
  });
  share.onclick = async () => {
    if (!bytes || share.disabled) return;
    share.disabled = true;
    try {
      await navigator.share(payload());
    } catch (error) {
      if (error.name !== 'AbortError') panel.hidden = true;
      fallback.hidden = false;
    } finally {
      share.disabled = false;
    }
  };
}
setupAppleShortcut();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  // On a first, uncontrolled visit the network has already supplied this page.
  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(()=>{});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    hint.textContent = messages[document.documentElement.lang].updates;
  }
  button.hidden = !installedMode;
  if (installedMode) button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        // Only reload while the person who requested the update is still here.
        if (document.visibilityState === 'visible' && document.querySelector('dialog').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Count public page visits only. Keep URL parameters and application data private.
(() => {
  const path = '/note-paper/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=note-paper&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(() => {}); // A blocked counter must not affect the tool.
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(() => {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      !['/note-paper/', '/note-paper/index.html'].includes(location.pathname)) return;
  const labels = {
    en: 'Online page views only', 'zh-TW': '只統計線上頁面瀏覽', 'zh-CN': '仅统计在线页面浏览',
    ja: 'オンラインのページ閲覧のみ', ko: '온라인 페이지 조회만 집계',
    es: 'Solo visitas en línea', pt: 'Apenas visitas online', fr: 'Consultations en ligne uniquement',
    de: 'Nur Online-Seitenaufrufe', it: 'Solo visualizzazioni online', ru: 'Только просмотры онлайн',
    tr: 'Yalnızca çevrimiçi sayfa görüntülemeleri', ar: 'مشاهدات الصفحة عبر الإنترنت فقط',
    hi: 'केवल ऑनलाइन पेज व्यू', bn: 'শুধু অনলাইন পৃষ্ঠা দর্শন',
    id: 'Hanya kunjungan halaman daring', vi: 'Chỉ đếm lượt xem trực tuyến', th: 'นับเฉพาะการเข้าชมหน้าออนไลน์'
  };
  function notice() {
    const status = document.getElementById('updateStatus');
    if (!status) return;
    const note = document.createElement('small');
    note.dir = 'auto';
    note.style.display = 'block';
    note.style.overflowWrap = 'anywhere';
    function translate() {
      const lang = document.documentElement.lang.replace(/^zh-Hant.*$/, 'zh-TW').replace(/^zh-Hans.*$/, 'zh-CN');
      note.textContent = (labels[lang] || labels.en) + ' · GoatCounter';
    }
    translate();
    status.after(note);
    new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, {once:true});
  else notice();
})();
