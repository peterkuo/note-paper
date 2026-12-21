import { buildHomeFiles } from './home.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

// The shared LAN preview only serves web assets. Embed the signed file in
// the website's download link so it works there and in the installed app.
function buildShortcutLink() {
  const html = read('index.html');
  const bytes = readFileSync('tools/note-paper.shortcut');
  const link = /(<a [^>]*id="getShortcut"[^>]*href="data:application\/octet-stream;base64,)[^"]*/;
  if (!link.test(html)) throw Error('Missing shortcut download link');
  const next = html.replace(link, (_, prefix) => prefix + bytes.toString('base64'));
  if (next !== html) writeFileSync('index.html', next);
}

// Package the original markup, never a visitor's live data or preferences.
export function offlineHTML() {
  const source = read('index.html');
  const scripts = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file))
    .map(file => {
      const code = read(file);
      if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
      return '<script>\n' + code + '</script>';
    });
  const notice = read('LICENSE').trimEnd().replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return source
    .replace(/ *<!-- web:launch -->[\s\S]*?<!-- \/web:launch -->\n/, '')
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>\n' + read('style.css') + '</style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      '<details dir="ltr" lang="en"><summary>' + label + '</summary><pre>' + notice + '</pre></details>')
    .replace('</body>', () => scripts.join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildHomeFiles();
  buildShortcutLink();
  buildOffline();
}
