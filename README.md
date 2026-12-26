# Notepad

**[Open Notepad](https://peterkuo.github.io/note-paper/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

One sheet of paper and a blue pen for iPhone, iPad, Android phones and tablets, and desktop browsers.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/note-paper/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Write and come back

- Write directly with a finger, stylus or mouse. The pen has a fixed blue line, 1.0 CSS mm wide. Its physical size depends on your screen. The paper ignores pinch gestures in single-page mode. Browser and operating system accessibility settings may override zoom limits.
- A quick, straight swipe starting at the very edge can be treated as a system gesture. To draw a straight line from the edge with a finger, pause briefly before moving. You can also draw toward the edge or use a stylus.
- To erase in single-page mode, hold one finger on the paper and slide another — or right-click and drag with a mouse on desktop. Keep the resting finger down while you lift and move the other between passes. Either finger can be the resting one. The width stays visible at the top until you lift the resting finger. Lift both fingers before writing again. For a dot, tap briefly. A long press with little movement or a quick touch near a finger that just lifted may be ignored to avoid stray ink. Choose **? → Eraser width** (`2 / 5 / 10 / 20 / 30 mm`, default 5; older saved 1–30 mm values remain supported). The new width applies only to future erasing.
- Tap the undo arrow (or press **Ctrl/⌘+Z**) to undo up to 20 strokes in both single-page and zoomable modes. Tap the bin at the top left (separated from undo to prevent accidental taps) to clear the saved sheet immediately. For 3 seconds, tap the blue undo arrow to restore the previous sheet. One stray tap or small slip is forgiven. Undo discard ends as soon as the first contact moves 12 CSS pixels from its starting point or a second stroke begins.
- **Zoomable canvas**: Open **? → Paper size** and switch to **Zoomable canvas** for an infinite sheet (`0.1x–8x` pinch/wheel zoom and pan), a bottom tool dock with blue/black/red 1.0 CSS mm pens, a dedicated eraser button (long-press or right-click for quick width presets), 20-step Undo/Redo, and a one-tap fit-all ↔ 100% toggle.
- Your sheet saves automatically in this browser after each stroke. Reload or reopen the same app to keep writing, even offline if the app has been cached. Use **? → Save note as PNG** to export a clean local image (yellow lined paper + ink, no UI buttons), or take a screenshot for a separate backup.
- Discard restore is only available on the page where you cleared it. Reloading after discarding starts with a blank sheet.
- Use the same browser profile or installed app. Switching browsers or devices, private browsing, clearing site data or browser storage limits can leave you without your note. If saving fails, a warning appears on the paper.

## Privacy

The browser stores one sheet of ink and eraser paths locally. Erasing covers parts of earlier strokes in the saved drawing. Use the bin to remove the whole record. Anyone with access to the same browser profile may see the note. The app never uploads your handwriting or includes it in downloads. The browser can cache the blank app and remember your language and eraser width. Any notes created by the earlier text prototype are left untouched.  [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs visitor IP addresses for security.

## Offline use and languages

- **iPhone and iPad** — In Safari, open the [official site](https://peterkuo.github.io/note-paper/), tap Share → Add to Home Screen, turn on Open as Web App and tap Add. If already installed, keep your existing icon. Open it to check your note.
- **Siri** — Open **? → Home Screen & Siri shortcut** on iPhone or iPad.
  1. **Save the shortcut.** Tap **Share Siri shortcut**, scroll down to **Save to Files**, choose a folder and tap **Save**. In Safari, use **Download Siri shortcut**. If sharing is unavailable, copy the download link and paste it into Safari.
  2. **Add the shortcut.** In Files, find the `.shortcut` file in your chosen folder or Downloads. Open it, review it and tap **Add Shortcut**.
  3. **Try Siri.** Say “Hey Siri, Notepad” or use the name you saved. The shortcut targets the official Home Screen app and passes no ink.
- If Shortcuts warns that **Dismiss Siri and Continue** will be retired, you can remove that first action and try again. Siri may speak. Full-screen launch and silence vary by system. If a different app or tab opens, tap your original icon.
- **Android phones and tablets** — Open **? → Home screen & Gemini**. Use Install app if available, or use Chrome’s menu to install the app or add it to the home screen. On supported devices, try asking Gemini to open the installed app by name.
- Browser tabs and links from the app directory check for a newer release when opened online, even if you launch the directory from the Home Screen. If the check fails, a saved copy can still open.
- Open Notepad from its own icon online once to cache the files. This copy stays on its current version until you use **? → Check for updates and install**. With ink or Undo available, a new version takes effect on the next launch. Clearing browser data, using another device or losing the cache can load a newer release.
- To keep a version, download its offline HTML before updating. The file stays on that version even online. Keep the old file when downloading another version.
- With the website focused, use **Ctrl+S**, **⌘S** or **? → Download offline HTML**. Open the downloaded `note-paper.html` alone in a browser with JavaScript enabled. The file includes the app and license. The download excludes your handwriting. The file can remember its own sheet in browsers that support local storage for files. Moving or renaming it can change which sheet you see. Download again to update. Some mobile file viewers disable scripts.

The language menu at the top of **?** offers 18 languages. Automatic mode uses the browser’s first language and falls back to English if unsupported. A URL such as `?lang=zh-TW` overrides your selection for that visit.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the project root. No dependency installation is required.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4323
```

[Open the local preview](http://127.0.0.1:4323/). Regenerate the icons after artwork changes and the offline file after editing the HTML, CSS, scripts, translations, version or license. Commit the generated files with their sources. The local server binds to 127.0.0.1. Use a fresh port for development if a previous service worker is still serving the same release.

GitHub Pages serves the root of `main`. The [sitemap](https://peterkuo.github.io/note-paper/sitemap.xml) includes the automatic entry and all 18 language links. For an authorized release, confirm the GitHub repository and Pages settings, then run `node tools/publish.mjs` on clean `main` with the confirmed origin. The script versions, builds, tests, pushes and checks the remote commit. Verify Pages deployment and the online app separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Source notes](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
