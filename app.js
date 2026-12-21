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

const DEFAULT_ERASER = 5;
const PEN_START = 12; // CSS px. Buffer a settling finger until it writes or lifts.
const ERASER_START = 6;
const EDGE = 32; // CSS px. A hint, never a non-writable margin.
// Home indicator and app switching get more room than the side and top gestures.
const EDGE_BOTTOM = 44, EDGE_TOP = 24, EDGE_SIDE = 16;
const EDGE_START_MS = 180;
const HOLD_MS = 350;
const REST_RADIUS = 24;
const SWIPE_SPEED = 0.15; // CSS px per ms from the start of this pass.
const ANCHOR_RETURN_MS = 380;
const BOUNCE_MS = 140;
const BOUNCE_RADIUS = 18;

function distance(a, b) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

function pointAt(x, y, last, lineWidth) {
  const dx = last ? last.x - x : 0;
  const dy = last ? last.y - y : 0;
  const fraction = last ? Math.min(0.5, lineWidth / Math.hypot(dx, dy)) : 0;
  return {x, y, endX:x + dx * fraction, endY:y + dy * fraction};
}

// Store only coordinates and tool widths. Rebuild the smoothed path at load time.
function encodeStroke(stroke) {
  if (!stroke.encoded) {
    const values = [stroke.eraseMM, stroke.lineWidth];
    for (const {x, y} of stroke.points) values.push(x, y);
    stroke.encoded = JSON.stringify(values);
  }
  return stroke.encoded;
}

function decodeSheet(raw) {
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw Error('Invalid sheet');
  const [right, bottom, ...rows] = data;
  if (![right, bottom].every(n => Number.isFinite(n) && n >= 0)) throw Error('Invalid bounds');
  const strokes = rows.map(row => {
    if (!Array.isArray(row) || row.length < 4 || row.length % 2 || !row.every(Number.isFinite)) {
      throw Error('Invalid points');
    }
    const [eraseMM, lineWidth] = row;
    if (!Number.isInteger(eraseMM) || eraseMM < 0 || eraseMM > 10 || lineWidth <= 0) {
      throw Error('Invalid tool');
    }
    const points = [];
    for (let i = 2; i < row.length; i += 2) {
      points.push(pointAt(row[i], row[i+1], points.at(-1), lineWidth));
    }
    return {points, eraseMM, lineWidth, encoded:JSON.stringify(row)};
  });
  return {right, bottom, strokes};
}

function setupPaper(canvas, update = () => {}, showEraser = () => {},
                    width = () => DEFAULT_ERASER, store = null) {
  const ctx = canvas.getContext('2d');
  let strokes = [];
  let active = null;
  const touches = new Map();
  let multi = false;
  let released = [];
  let eraserVisible = false;

  function setEraserHint(visible) {
    if (visible === eraserVisible) return;
    eraserVisible = visible;
    showEraser(visible);
  }

  function setTool(eraseMM) {
    ctx.globalCompositeOperation = eraseMM ? 'destination-out' : 'source-over';
    ctx.lineWidth = (eraseMM || 1) * MM / scale;
  }
  let scale = 1;
  let right = 0, bottom = 0;
  let discarded = null;
  let timeout;
  let lastSaved = null;
  let unsaved = false;

  function save() {
    if (!store) return;
    try {
      const raw = strokes.length ? '[' + [right, bottom, ...strokes.map(encodeStroke)].join(',') + ']' : null;
      store.write(raw);
      lastSaved = raw;
      unsaved = false;
    } catch {
      unsaved = true;
    }
    store.warn(unsaved);
  }

  function restore() {
    checkExpiry();
    if (!store || active !== null || touches.size || unsaved) return;
    try {
      const raw = store.read();
      if (raw === lastSaved) return;
      const sheet = raw === null ? {right:0, bottom:0, strokes:[]} : decodeSheet(raw);
      forget();
      ({strokes, right, bottom} = sheet);
      lastSaved = raw;
      resize();
      update(strokes.length > 0, false);
      store.warn(false);
    } catch {
      store.warn(true);
    }
  }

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
    const {points} = strokes.at(-1);
    if (points.length > 1) drawSample(ctx, points.at(-1), null);
    active = null;
    save();
  }

  function resetPointers() {
    finish();
    touches.clear();
    released = [];
    multi = false;
    setEraserHint(false);
  }

  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    resetPointers();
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
    for (const {points, eraseMM} of strokes) {
      setTool(eraseMM);
      for (let i = 0; i < points.length; i++) drawSample(ctx, points[i - 1], points[i]);
      if (points.length > 1) drawSample(ctx, points.at(-1), null);
    }
  }

  function sample(event) {
    const rect = canvas.getBoundingClientRect();
    const {points} = strokes.at(-1);
    const append = e => {
      const x = (e.clientX - rect.left) / scale;
      const y = (e.clientY - rect.top) / scale;
      // Let one stray touch leave a visible dot without losing the old page.
      if (discarded && points.length &&
          Math.hypot(x - points[0].x, y - points[0].y) * scale >= TAP_RADIUS) expire();
      const last = points.at(-1);
      if (last && x === last.x && y === last.y) return;
      const p = pointAt(x, y, last, ctx.lineWidth);
      drawSample(ctx, last, p);
      points.push(p);
      if (strokes.at(-1).eraseMM) return;
      right = Math.max(right, Math.min(x, rect.width / scale));
      bottom = Math.max(bottom, Math.min(y, rect.height / scale));
    };
    for (const e of event.getCoalescedEvents?.() || []) append(e);
    append(event);
  }

  function begin(event, erase) {
    if (erase && !strokes.length) return;
    active = event.pointerId;
    checkExpiry();
    if (strokes.length) expire();
    else update(true, !!discarded);
    const eraseMM = erase ? width() : 0;
    setTool(eraseMM);
    strokes.push({points:[], eraseMM, lineWidth:ctx.lineWidth});
    // Stored touch events can contain older coalesced samples. Begin at the exact contact.
    sample({clientX:event.clientX, clientY:event.clientY});
  }

  function contact(event) {
    const {left, top, width, height} = canvas.getBoundingClientRect();
    const x = event.clientX - left, y = event.clientY - top;
    const edge = Math.min(x, width - x, y, height - y) < EDGE;
    const down = Date.now();
    // Judge a recontact when it lands, even if it takes time to lift again.
    released = released.filter(p => down < p.until);
    const bounce = released.reduce((limit,p) =>
      distance(event,p) < p.radius ? Math.max(limit,p.ignore) : limit, 0);
    const side = x < EDGE_SIDE ? 1 : width - x < EDGE_SIDE ? -1 : 0;
    const topEdge = y < EDGE_TOP, bottomEdge = height - y < EDGE_BOTTOM;
    const rim = side || topEdge || bottomEdge
      ? {side, top:topEdge, bottom:bottomEdge, last:event, length:0, swiping:false} : null;
    return {start:event, last:event, pending:[], edge, down, ready:down, bounce, anchor:false, rim};
  }

  canvas.onpointerdown = event => {
    const finger = event.pointerType === 'touch';
    if (event.button !== 0 || (!event.isPrimary && !touches.size) ||
        (!finger && touches.size) || (active !== null && !touches.size)) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if (!finger) return begin(event, false);

    // Track both the initial and latest positions. Pre-eraser movement is never
    // part of the eraser path, and must not produce a saved blue dot.
    touches.set(event.pointerId, contact(event));
    if (touches.size === 2) {
      finish();
      multi = true;
      for (const touch of touches.values()) {
        touch.start = touch.last;
        touch.ready = Date.now();
        touch.pending.length = 0;
      }
      setEraserHint(true);
    }
  };

  // Only a single finger starting at the rim can be a system gesture.
  // Keep its samples out of both the canvas and storage until it shows
  // writing intent. A pause *after* a quick swipe can be the app switcher.
  function edgeSwipe(touch, event, held, ending) {
    const {rim, start} = touch;
    if (!rim) return false;
    const check = point => {
      if (!touch.rim) return;
      const dx = point.clientX - start.clientX, dy = point.clientY - start.clientY;
      const travel = Math.hypot(dx, dy);
      const step = distance(point, rim.last);
      // Ignore stationary jitter, but always test the actual displacement.
      if (step >= 3) {
        rim.length += step;
        rim.last = point;
      }
      if (!rim.swiping && travel >= PEN_START) {
        const inward = rim.bottom && dy <= Math.abs(dx) * 0.5 ||
          rim.top && dy >= Math.abs(dx) ||
          rim.side && rim.side * dx >= Math.abs(dy);
        const elapsed = Number.isFinite(point.timeStamp - start.timeStamp)
          ? point.timeStamp - start.timeStamp : held;
        // A busy first frame can hide the start of a flick. For an unusually
        // large first jump, use the next distinct sample to judge its speed.
        const late = elapsed > EDGE_START_MS;
        if (rim.bottom && inward && late && !rim.jump && travel >= REST_RADIUS * 2) {
          rim.jump = {point, elapsed};
          return;
        }
        if (rim.jump && distance(point, rim.jump.point) < PEN_START) return;
        const fastFollow = rim.jump && elapsed - rim.jump.elapsed <= 100 &&
          distance(point, rim.jump.point) >= (elapsed - rim.jump.elapsed) * 0.5;
        if (!inward || (late && !fastFollow)) {
          touch.rim = null;
          return;
        }
        rim.swiping = true;
      }
      // A substantial turn or retrace is handwriting. Replay the whole path.
      if (rim.length - travel > Math.max(12, travel * 0.15)) touch.rim = null;
    };
    for (const point of event.getCoalescedEvents?.() || []) check(point);
    check(event);
    if (!touch.rim) return false;
    if (!rim.swiping) return !!rim.jump && !ending;
    return rim.bottom || distance(event, start) >= REST_RADIUS || rim.length >= REST_RADIUS;
  }

  function move(event, ending = false) {
    const touch = touches.get(event.pointerId);
    if (touch) touch.last = event;
    if (active !== null) {
      if (active === event.pointerId) sample(event);
      else if (touch) touch.start = event;
      return;
    }
    if (!touch || (multi && touches.size < 2)) return;
    const {start, pending, edge, down, bounce} = touch;
    const travel = distance(event, start);
    const now = Date.now();
    const held = now - down;
    if (multi) {
      // Once a pass identifies the support finger, it cannot take over on
      // the next pass. The moving finger may lift and get a new pointer ID.
      if (touch.anchor) return;
      const fast = travel >= (now - touch.ready) * SWIPE_SPEED;
      const others = [...touches.values()].filter(other => other !== touch);
      const supported = others.some(other => other.anchor);
      const resting = t => t.edge || t.ready - t.down >= 120;
      let threshold = PEN_START;
      if (supported) threshold = ERASER_START;
      else if (resting(touch) || !fast) threshold = REST_RADIUS;
      else if (others.some(resting)) threshold = ERASER_START;
      if (travel < threshold) return;
      for (const other of others) other.anchor = true;
    } else {
      if (edgeSwipe(touch, event, held, ending)) {
        if (!ending) pending.push(event);
        return;
      }
      // Give a slow or edge contact room to settle. Replay a short, deliberate
      // stroke on lift, but don't turn a resting thumb into a dot.
      const settling = edge || bounce || travel < held * SWIPE_SPEED;
      if (travel < (settling ? REST_RADIUS : PEN_START)) {
        if (!ending) {
          pending.push(event);
          return;
        }
        if (held >= HOLD_MS || travel < bounce) return;
      }
    }
    begin(start, multi);
    if (active !== null) {
      for (const point of pending) sample(point);
      pending.length = 0;
      sample(event);
    }
  }
  canvas.onpointermove = event => move(event);
  function lift(event) {
    if (active === event.pointerId) finish();
    const touch = touches.get(event.pointerId);
    if (!touch) return;
    touches.delete(event.pointerId);
    if (multi) {
      const {clientX, clientY} = touch.last;
      const now = Date.now();
      released = released.filter(p => now < p.until);
      released.push({clientX, clientY,
        until:now + (touch.anchor ? ANCHOR_RETURN_MS : BOUNCE_MS),
        radius:touch.anchor ? REST_RADIUS : BOUNCE_RADIUS,
        ignore:touch.anchor ? REST_RADIUS : PEN_START});
      if (touches.size < 2) {
        finish();
        // End the path, not the hint, between passes. Before the first
        // qualifying movement either finger may still be the support.
        const remaining = touches.values().next().value;
        if (!remaining || (touch.anchor && !remaining.anchor)) setEraserHint(false);
      }
    }
    if (!touches.size) multi = false;
  }
  canvas.onpointerup = event => {
    move(event, true);
    lift(event);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = lift;
  canvas.oncontextmenu = event => event.preventDefault();
  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey) event.preventDefault();
  }, {passive:false});
  for (const name of ['gesturestart','gesturechange']) {
    canvas.addEventListener(name, event => event.preventDefault(), {passive:false});
  }
  window.addEventListener('blur', resetPointers);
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
    save();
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
    save();
    resize();
    update(true, false);
  }

  window.addEventListener('pagehide', resetPointers);
  window.addEventListener('pageshow', restore);
  window.addEventListener('focus', restore);
  if (store) {
    window.addEventListener('storage', event => {
      if (event.key === store.key || event.key === null) restore();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetPointers();
      else restore();
    });
    restore();
  }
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
  const eraserWidth = el('eraserWidth');
  const eraserKey = 'webNotePaper.eraserWidth';
  for (let n = 1; n <= 10; n++) eraserWidth.add(new Option(n + ' mm', n));
  eraserWidth.value = DEFAULT_ERASER;
  try {
    const saved = localStorage.getItem(eraserKey);
    if (/^([1-9]|10)$/.test(saved)) eraserWidth.value = saved;
  } catch {}
  function displayWidth() {
    el('eraserSize').textContent = eraserWidth.value + ' mm';
  }
  displayWidth();
  eraserWidth.onchange = () => {
    displayWidth();
    try { localStorage.setItem(eraserKey, eraserWidth.value); } catch {}
  };
  const inkKey = 'webNotePaper.ink.v1' + (location.protocol === 'file:' ? ':' + location.pathname : '');
  const inkStore = {
    key: inkKey,
    read: () => localStorage.getItem(inkKey),
    write(raw) {
      if (raw === null) localStorage.removeItem(inkKey);
      else localStorage.setItem(inkKey, raw);
    },
    warn(failed) { el('saveWarning').hidden = !failed; }
  };
  const paper = setupPaper(el('paper'), (hasInk, canUndo) => {
    trash.disabled = !hasInk;
    undo.disabled = !canUndo;
  }, visible => { el('eraser').hidden = !visible; }, () => Number(eraserWidth.value), inkStore);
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
    updateInstallName(code);
    const shortcut = el('getShortcut');
    if (shortcut) {
      // The signed workflow has no fixed name. Suggest the spoken name via its filename.
      const name = code === 'zh-CN' ? '便条纸' : homeNames[code];
      shortcut.download = name + '.shortcut';
      el('shortcutName').textContent = name;
      el('shareName').textContent = name;
      el('shortcutCopied').hidden = el('shortcutURL').hidden = true;
      const phrase = t.useShortcut.replace('{name}', name);
      el('sayShortcut').textContent = phrase;
      // Keep translated word order and isolate the filename in RTL languages.
      function highlight(id, template, key, value) {
        const [before, after] = template.split(key);
        const strong = document.createElement('strong');
        const text = document.createElement('bdi');
        text.textContent = value;
        strong.append(text);
        el(id).replaceChildren(before, strong, after);
      }
      highlight('siriIntro', t.siriIntro, '{phrase}', phrase);
      highlight('installShortcut', t.installShortcut, '{file}', shortcut.download);
    }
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
