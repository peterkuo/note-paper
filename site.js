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

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const workers = navigator.serviceWorker;
  const requestVersion = () => workers.controller?.postMessage('webNotePaper:version');
  let reloading = false;
  workers.addEventListener('message', event => {
    if (event.source !== workers.controller || event.data?.type !== 'webNotePaper:version') return;
    const next = /^v(\d+)$/.exec(event.data.release);
    if (!next || Number(next[1]) <= Number(RELEASE.slice(1)) || reloading) return;

    // Check at the last moment. A single dot or a recoverable sheet counts as work.
    if (document.visibilityState !== 'visible' || document.getElementById('guideBox').open ||
        !document.getElementById('trash').disabled || !document.getElementById('undo').disabled) return;
    reloading = true;
    location.reload();
  });
  workers.addEventListener('controllerchange', requestVersion);

  // A suspended tab can miss the switch, or resume without a new navigation.
  const registration = workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));
  async function checkUpdate() {
    if (document.visibilityState !== 'visible') return;
    requestVersion();
    const current = await registration;
    if (current?.active && !current.installing && navigator.onLine !== false) {
      try { await current.update(); } catch { /* Keep using the last complete copy. */ }
    }
  }
  document.addEventListener('visibilitychange', checkUpdate);
  window.addEventListener('pageshow', event => { if (event.persisted) checkUpdate(); });
  window.addEventListener('online', checkUpdate);
  checkUpdate();
}
