'use strict';

const INK = '#183fa7';
const MM = 96 / 25.4; // One CSS millimetre, independent of pressure and pixel density.

// For dense samples join midpoints. Limit the tail to one pen width so a
// fast stroke stays close to the finger and sharp corners keep their shape.
function drawSample(ctx, last, p) {
  ctx.beginPath();
  if (!last) {
    ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }
  ctx.moveTo(last.endX, last.endY);
  if (p) ctx.quadraticCurveTo(last.x, last.y, p.endX, p.endY);
  else ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

const UNDO_MS = 3000;
const TAP_RADIUS = 12; // CSS pixels from the first contact, independent of screen density.

function setupPaper(canvas, update = () => {}) {
  const ctx = canvas.getContext('2d');
  // Only this page owns these points. Reloading always starts with a blank canvas.
  let strokes = [];
  let active = null;
  let scale = 1;
  let right = 0, bottom = 0;
  let discarded = null;
  let timeout;

  function forget() {
    clearTimeout(timeout);
    discarded = null;
  }

  function expire() {
    if (!discarded) return;
    forget();
    update(strokes.length > 0, false);
  }

  function checkExpiry() {
    if (discarded && Date.now() >= discarded.until) expire();
  }

  function finish() {
    if (active === null) return;
    const points = strokes.at(-1);
    if (points.length > 1) drawSample(ctx, points.at(-1), null);
    active = null;
  }

  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    finish();
    const density = Math.min(window.devicePixelRatio || 1, Math.sqrt(12000000 / (width * height)));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    // On a smaller viewport keep all handwriting in view without stretching it.
    scale = Math.min(1, Math.max(width - MM / 2, 1) / (right || 1),
      Math.max(height - MM / 2, 1) / (bottom || 1));
    ctx.setTransform(canvas.width / width * scale, 0, 0, canvas.height / height * scale, 0, 0);
    ctx.lineWidth = MM / scale;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle = INK;
    for (const points of strokes) {
      for (let i = 0; i < points.length; i++) drawSample(ctx, points[i - 1], points[i]);
      if (points.length > 1) drawSample(ctx, points.at(-1), null);
    }
  }

  function sample(event) {
    const rect = canvas.getBoundingClientRect();
    const points = strokes.at(-1);
    const append = e => {
      const x = (e.clientX - rect.left) / scale;
      const y = (e.clientY - rect.top) / scale;
      // Let one stray touch leave a visible dot without losing the old page.
      if (discarded && points.length &&
          Math.hypot(x - points[0].x, y - points[0].y) * scale >= TAP_RADIUS) expire();
      const last = points.at(-1);
      if (last && x === last.x && y === last.y) return;
      const dx = last ? last.x - x : 0;
      const dy = last ? last.y - y : 0;
      const fraction = last ? Math.min(0.5, ctx.lineWidth / Math.hypot(dx, dy)) : 0;
      const p = {x, y, endX:x + dx * fraction, endY:y + dy * fraction};
      drawSample(ctx, last, p);
      points.push(p);
      right = Math.max(right, Math.min(x, rect.width / scale));
      bottom = Math.max(bottom, Math.min(y, rect.height / scale));
    };
    for (const e of event.getCoalescedEvents?.() || []) append(e);
    append(event);
  }

  canvas.onpointerdown = event => {
    if (active !== null || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    active = event.pointerId;
    checkExpiry();
    if (strokes.length) expire();
    else update(true, !!discarded);
    strokes.push([]);
    sample(event);
  };
  canvas.onpointermove = event => {
    if (active === event.pointerId) sample(event);
  };
  canvas.onpointerup = event => {
    if (active !== event.pointerId) return;
    sample(event);
    finish();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = event => {
    if (active === event.pointerId) finish();
  };
  canvas.oncontextmenu = event => event.preventDefault();
  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey) event.preventDefault();
  }, {passive:false});
  for (const name of ['gesturestart','gesturechange']) {
    canvas.addEventListener(name, event => event.preventDefault(), {passive:false});
  }
  window.addEventListener('blur', finish);
  new ResizeObserver(resize).observe(canvas);
  resize();

  function clear() {
    if (!strokes.length) return;
    checkExpiry();
    finish();
    // Clearing the stray dot must not overwrite or extend the original backup.
    if (!discarded) {
      discarded = {strokes, right, bottom, until: Date.now() + UNDO_MS};
      timeout = setTimeout(expire, UNDO_MS);
    }
    strokes = [];
    right = bottom = 0;
    resize();
    update(false, true);
  }

  function undo() {
    // Timers can be delayed in a background tab. Recheck before restoring.
    checkExpiry();
    if (!discarded) return;
    active = null;
    ({strokes, right, bottom} = discarded);
    forget();
    resize();
    update(true, false);
  }

  window.addEventListener('pageshow', checkExpiry);
  window.addEventListener('focus', checkExpiry);
  return {clear, undo};
}

// Touch browsers can suppress a click immediately after a handwriting gesture.
// Handle a primary touch on release inside the same button, and keep keyboard clicks.
function onPress(button, action) {
  button.onpointerup = event => {
    if (event.pointerType === 'touch' && event.isPrimary && !button.disabled &&
        button.contains(document.elementFromPoint(event.clientX, event.clientY))) action();
  };
  button.onclick = event => {
    if (event.pointerType !== 'touch' && !button.disabled) action();
  };
}

function start() {
  const el = id => document.getElementById(id);
  const trash = el('trash');
  const undo = el('undo');
  const paper = setupPaper(el('paper'), (hasInk, canUndo) => {
    trash.disabled = !hasInk;
    undo.disabled = !canUndo;
  });
  onPress(trash, paper.clear);
  onPress(undo, paper.undo);
  const language = el('language');
  const key = 'webNotePaper.language';
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(key)); } catch {}
  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    trash.title = t.discard;
    undo.title = t.undo;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const node of document.querySelectorAll('[data-label]')) {
      node.setAttribute('aria-label', t[node.dataset.label]);
    }
    for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  }
  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(key, choice);
      else localStorage.removeItem(key);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  const help = el('help');
  const guide = el('guideBox');
  function openHelp() {
    if (!guide.open) {
      guide.showModal();
      guide.scrollTop = 0;
    }
  }
  onPress(help, openHelp);
  translate();
}

if (typeof module !== 'undefined') module.exports = { setupPaper, MM, INK };
else start();
