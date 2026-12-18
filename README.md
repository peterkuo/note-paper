# webNotePaper

[Open the local preview](http://127.0.0.1:4317/) after starting the server below, or open [offline.html](offline.html) directly in a browser. There is no public site yet.

A small pad of paper for iPhone, iPad, Android phones and tablets, and desktop browsers. No account or app store required.

## Write and find notes

- Tap the paper and type. Each sheet has a creation date. Pick a color if it helps you recognize the note.
- Tap **+** for a blank sheet. An existing blank can be reused. Use the arrows to turn pages or the grid to browse and search your text.
- Use the overlapping squares to copy a note. If clipboard access is unavailable, copy the selected text manually. The bin asks for confirmation before permanently deleting a note.

## Storage and privacy

Text, color, the last page and language preference stay in this browser’s local storage. The app sends no notes to a server and uses no analytics. There is no sync or encryption. A different browser, device, server port, home screen installation or file location may have separate storage. Other pages on the same origin can share storage. Avoid sensitive information.

Copy important notes elsewhere. Clearing site data, private browsing, storage limits or browser cleanup can remove notes or prevent saving. If the app warns that changes are unsaved, copy your notes before leaving. Open tabs do not live-sync. Reload to see changes from another tab after saving your own work.

## Offline use and languages

- **iPhone and iPad** — Open the hosted app in Safari, tap Share and choose Add to Home Screen, then Add.
- **Android phones and tablets** — Open the hosted app in Chrome and use the menu to install or add it to the home screen.
- Open the installed app online once to cache the files. Reopen it online to pick up updates. Browser storage and cached app files are separate.
- With the website focused, use **Ctrl+S**, **⌘S** or **? → Download offline HTML**. Open the downloaded `webNotePaper.html` alone in a browser with JavaScript enabled. The file includes the app and license. Notes are excluded. Download again to update. Local file storage depends on the browser and some mobile file viewers disable scripts.

The globe menu offers 18 languages. Automatic mode uses the browser’s first language and falls back to English if unsupported. A URL such as `?lang=zh-TW` overrides your selection for that visit.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root. No dependency installation is required.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4317
```

Regenerate the icons after artwork changes and the offline file after editing the HTML, CSS, scripts, translations, version or license. Commit the generated files with their sources. The local server binds to 127.0.0.1. Use a fresh port for development if a previous service worker is still serving the same release.

For an authorized release, confirm the GitHub repository and Pages settings, then run `node tools/publish.mjs` on clean `main` with the confirmed origin. The script versions, builds, tests, pushes and checks the remote commit. Verify Pages deployment and the online app separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Source notes](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
