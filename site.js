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
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));
}
