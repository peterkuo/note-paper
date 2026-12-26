'use strict';

const INK = '#183fa7';
const SCHEMA_VERSION = 1;
const META_KEY = 'webNotePaper.meta.v1';
const SHARE_URL = 'https://peterkuo.github.io/note-paper/';
const PEN_COLORS = { blue: INK, black: '#1f2421', red: '#b82e24' };
const COLOR_CODE = { blue: 0, black: -1, red: -2 };
const CODE_COLOR = { 0: INK, '-1': '#1f2421', '-2': '#b82e24' };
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
const MAX_UNDO = 20;
const TAP_RADIUS = 12; // CSS pixels from the first contact, independent of screen density.

const DEFAULT_ERASER = 5;
const MAX_ERASER = 30;
const ERASER_OPTIONS = [2, 5, 10, 20, 30];
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const LONG_PRESS_MS = 400;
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

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function pointAt(x, y, last, lineWidth) {
  const dx = last ? last.x - x : 0;
  const dy = last ? last.y - y : 0;
  const fraction = last ? Math.min(0.5, lineWidth / Math.hypot(dx, dy)) : 0;
  return {x, y, endX:x + dx * fraction, endY:y + dy * fraction};
}

// Store only coordinates and tool codes/widths. Rebuild the smoothed path at load time.
function encodeStroke(stroke) {
  if (!stroke.encoded) {
    const values = [stroke.eraseMM, stroke.lineWidth];
    for (const {x, y} of stroke.points) values.push(x, y);
    stroke.encoded = JSON.stringify(values);
  }
  return stroke.encoded;
}

function safeStorageGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeStorageSet(k, v) {
  try { localStorage.setItem(k, v); return true; } catch { return false; }
}
function safeStorageRemove(k) {
  try { localStorage.removeItem(k); return true; } catch { return false; }
}
function readJsonSafe(k, fallback) {
  const raw = safeStorageGet(k);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function decodeSheet(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw Error('Invalid sheet');
  }
  const data = Array.isArray(parsed)
    ? parsed
    : (parsed && typeof parsed === 'object' && parsed.schemaVersion === SCHEMA_VERSION && Array.isArray(parsed.sheet)
      ? parsed.sheet
      : null);
  if (!Array.isArray(data)) throw Error('Invalid sheet');
  const [right, bottom, ...rows] = data;
  if (![right, bottom].every(n => Number.isFinite(n) && n >= 0)) throw Error('Invalid bounds');
  const strokes = rows.map(row => {
    if (!Array.isArray(row) || row.length < 4 || row.length % 2 || !row.every(Number.isFinite)) {
      throw Error('Invalid points');
    }
    const [eraseMM, lineWidth] = row;
    if (!Number.isInteger(eraseMM) || eraseMM < -2 || eraseMM > MAX_ERASER || lineWidth <= 0) {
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
                    width = () => DEFAULT_ERASER, store = null, opts = {}) {
  const ctx = canvas.getContext('2d');
  let strokes = [];
  let active = null;
  const touches = new Map();
  let multi = false;
  let released = [];
  let eraserVisible = false;
  let mouseErasing = false;
  let zoomable = Boolean(opts.zoomable);
  let pinch = null;
  let dragPan = null;
  let spaceHeld = false;
  let scale = 1;
  let panX = 0, panY = 0;
  let overview = false;
  let right = 0, bottom = 0;
  let discarded = null;
  let undoSteps = 0;
  let redoStack = [];
  let timeout;
  let lastSaved = null;
  let unsaved = false;

  function canUndo() {
    return Boolean(discarded) || (undoSteps > 0 && strokes.length > 0);
  }

  function canRedo() {
    return zoomable && redoStack.length > 0;
  }

  function syncButtons() {
    update(strokes.length > 0, canUndo(), canRedo(), Boolean(discarded));
  }

  function recalcBounds() {
    right = 0;
    bottom = 0;
    for (const s of strokes) {
      if (s.eraseMM > 0) continue;
      for (const p of s.points) {
        if (p.x > right) right = p.x;
        if (p.y > bottom) bottom = p.y;
      }
    }
  }

  function setEraserHint(visible) {
    if (visible === eraserVisible) return;
    eraserVisible = visible;
    showEraser(visible);
  }

  function notifyView() {
    opts.onView?.(scale, overview, panY, zoomable);
  }

  function contentBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const inkStrokes = strokes.filter(s => s.eraseMM <= 0);
    const list = inkStrokes.length ? inkStrokes : strokes;
    for (const s of list) {
      for (const p of s.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    return Number.isFinite(minX) ? {minX, minY, maxX, maxY} : null;
  }

  function setTool(eraseMM, storedWidth) {
    if (eraseMM > 0) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = storedWidth ?? (eraseMM * MM / scale);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = ctx.fillStyle = CODE_COLOR[eraseMM] || INK;
      ctx.lineWidth = storedWidth ?? (MM / scale);
    }
  }

  function save() {
    if (!store) return;
    try {
      const r = Math.max(0, right), b = Math.max(0, bottom);
      const raw = strokes.length ? '[' + [r, b, ...strokes.map(encodeStroke)].join(',') + ']' : null;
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
    if (!store || active !== null || touches.size || dragPan || unsaved) return;
    try {
      const raw = store.read();
      if (raw === lastSaved) return;
      const sheet = raw === null ? {right:0, bottom:0, strokes:[]} : decodeSheet(raw);
      forget();
      ({strokes, right, bottom} = sheet);
      undoSteps = 0;
      redoStack = [];
      lastSaved = raw;
      resize();
      syncButtons();
      store.warn(false);
    } catch {
      forget();
      strokes = [];
      right = bottom = 0;
      undoSteps = 0;
      redoStack = [];
      resize();
      syncButtons();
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
    syncButtons();
  }

  function checkExpiry() {
    if (discarded && Date.now() >= discarded.until) expire();
  }

  function finish() {
    if (active === null) return;
    const {points} = strokes.at(-1);
    if (points.length > 1) drawSample(ctx, points.at(-1), null);
    active = null;
    if (mouseErasing) {
      mouseErasing = false;
      setEraserHint(false);
    }
    undoSteps = Math.min(MAX_UNDO, undoSteps + 1);
    save();
    syncButtons();
  }

  function resetPointers() {
    finish();
    mouseErasing = false;
    touches.clear();
    released = [];
    multi = false;
    pinch = null;
    if (dragPan) {
      dragPan = null;
      canvas.classList?.remove('panning-active');
    }
    setEraserHint(false);
  }

  function render() {
    const {width: cssW, height: cssH} = canvas.getBoundingClientRect();
    if (!cssW || !cssH || !canvas.width || !canvas.height) return;
    const densityX = canvas.width / cssW;
    const densityY = canvas.height / cssH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sx = densityX * scale;
    const sy = densityY * scale;
    ctx.setTransform(sx, 0, 0, sy, densityX * panX, densityY * panY);
    ctx.lineWidth = MM / scale;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle = INK;
    const minInkWorld = 1 / sx; // Floor at 1 device pixel when zoomed out.
    for (const {points, eraseMM, lineWidth} of strokes) {
      if (zoomable) {
        const w = eraseMM > 0 ? lineWidth : Math.max(lineWidth, minInkWorld);
        setTool(eraseMM, w);
      } else {
        setTool(eraseMM);
      }
      for (let i = 0; i < points.length; i++) drawSample(ctx, points[i - 1], points[i]);
      if (points.length > 1) drawSample(ctx, points.at(-1), null);
    }
    notifyView();
  }

  function resize() {
    const {width: cssW, height: cssH} = canvas.getBoundingClientRect();
    if (!cssW || !cssH) return;
    resetPointers();
    const density = Math.min(window.devicePixelRatio || 1, Math.sqrt(12000000 / (cssW * cssH)));
    canvas.width = Math.round(cssW * density);
    canvas.height = Math.round(cssH * density);
    if (!zoomable) {
      const bounds = contentBounds();
      if (bounds && (bounds.minX < 0 || bounds.minY < 0)) {
        const pad = MM / 2;
        const bw = Math.max(bounds.maxX - bounds.minX, 1);
        const bh = Math.max(bounds.maxY - bounds.minY, 1);
        scale = Math.min(1, Math.max(cssW - pad * 2, 1) / bw, Math.max(cssH - pad * 2, 1) / bh);
        panX = (cssW - bw * scale) / 2 - bounds.minX * scale;
        panY = (cssH - bh * scale) / 2 - bounds.minY * scale;
      } else {
        panX = 0;
        panY = 0;
        // On a smaller viewport keep all handwriting in view without stretching it.
        scale = Math.min(1, Math.max(cssW - MM / 2, 1) / (right || 1),
          Math.max(cssH - MM / 2, 1) / (bottom || 1));
      }
    }
    render();
  }

  function sample(event) {
    const rect = canvas.getBoundingClientRect();
    const stroke = strokes.at(-1);
    const {points} = stroke;
    const append = e => {
      const x = (e.clientX - rect.left - panX) / scale;
      const y = (e.clientY - rect.top - panY) / scale;
      // Let one stray touch leave a visible dot without losing the old page.
      if (discarded && points.length &&
          Math.hypot(x - points[0].x, y - points[0].y) * scale >= TAP_RADIUS) expire();
      const last = points.at(-1);
      if (last && x === last.x && y === last.y) return;
      const p = pointAt(x, y, last, ctx.lineWidth);
      drawSample(ctx, last, p);
      points.push(p);
      if (stroke.eraseMM > 0) return;
      if (zoomable) {
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      } else {
        right = Math.max(right, Math.min(x, (rect.width - panX) / scale));
        bottom = Math.max(bottom, Math.min(y, (rect.height - panY) / scale));
      }
    };
    for (const e of event.getCoalescedEvents?.() || []) append(e);
    append(event);
  }

  function begin(event, erase) {
    let eraseMM;
    if (zoomable) {
      const tool = opts.getTool ? opts.getTool() : 'blue';
      const isEraser = erase || tool === 'eraser';
      if (isEraser && !strokes.length) return;
      eraseMM = isEraser ? width() : (COLOR_CODE[tool] ?? 0);
    } else {
      if (erase && !strokes.length) return;
      eraseMM = erase ? width() : 0;
    }
    opts.onDrawStart?.();
    active = event.pointerId;
    checkExpiry();
    redoStack = [];
    if (strokes.length) expire();
    else update(true, !!discarded, false, !!discarded);
    const strokeWidth = (eraseMM > 0 ? eraseMM : 1) * MM / scale;
    setTool(eraseMM, strokeWidth);
    strokes.push({points:[], eraseMM, lineWidth:strokeWidth});
    // Stored touch events can contain older coalesced samples. Begin at the exact contact.
    sample({clientX:event.clientX, clientY:event.clientY});
  }

  function contact(event) {
    const {left, top, width: w, height: h} = canvas.getBoundingClientRect();
    const x = event.clientX - left, y = event.clientY - top;
    const edge = Math.min(x, w - x, y, h - y) < EDGE;
    const down = Date.now();
    // Judge a recontact when it lands, even if it takes time to lift again.
    released = released.filter(p => down < p.until);
    const bounce = released.reduce((limit,p) =>
      distance(event,p) < p.radius ? Math.max(limit,p.ignore) : limit, 0);
    const side = x < EDGE_SIDE ? 1 : w - x < EDGE_SIDE ? -1 : 0;
    const topEdge = y < EDGE_TOP, bottomEdge = h - y < EDGE_BOTTOM;
    const rim = side || topEdge || bottomEdge
      ? {side, top:topEdge, bottom:bottomEdge, last:event, length:0, swiping:false} : null;
    return {start:event, last:event, pending:[], edge, down, ready:down, bounce, anchor:false, rim};
  }

  function startPinch() {
    const [a, b] = [...touches.values()];
    const rect = canvas.getBoundingClientRect();
    const ax = a.last.clientX - rect.left, ay = a.last.clientY - rect.top;
    const bx = b.last.clientX - rect.left, by = b.last.clientY - rect.top;
    const midX = (ax + bx) / 2, midY = (ay + by) / 2;
    const dist = Math.max(Math.hypot(bx - ax, by - ay), 1);
    pinch = {
      dist, scale,
      wx: (midX - panX) / scale,
      wy: (midY - panY) / scale
    };
  }

  function updatePinch() {
    if (!pinch || touches.size < 2) return;
    const [a, b] = [...touches.values()];
    const rect = canvas.getBoundingClientRect();
    const ax = a.last.clientX - rect.left, ay = a.last.clientY - rect.top;
    const bx = b.last.clientX - rect.left, by = b.last.clientY - rect.top;
    const midX = (ax + bx) / 2, midY = (ay + by) / 2;
    const dist = Math.max(Math.hypot(bx - ax, by - ay), 1);
    scale = clamp(pinch.scale * (dist / pinch.dist), MIN_ZOOM, MAX_ZOOM);
    panX = midX - pinch.wx * scale;
    panY = midY - pinch.wy * scale;
    overview = false;
    render();
  }

  canvas.onpointerdown = event => {
    const finger = event.pointerType === 'touch';
    if (!zoomable && !finger && event.button === 2 && !touches.size && active === null && !dragPan) {
      event.preventDefault();
      if (!strokes.length) return;
      canvas.setPointerCapture(event.pointerId);
      mouseErasing = true;
      setEraserHint(true);
      return begin(event, true);
    }
    if (zoomable && !finger && !touches.size && active === null &&
        (event.button === 1 || event.button === 2 || (event.button === 0 && spaceHeld))) {
      event.preventDefault();
      opts.onDrawStart?.();
      canvas.setPointerCapture(event.pointerId);
      dragPan = {pointerId:event.pointerId, startX:event.clientX, startY:event.clientY, panX, panY};
      canvas.classList?.add('panning-active');
      return;
    }
    if (event.button !== 0 || (!event.isPrimary && !touches.size) ||
        (!finger && touches.size) || (active !== null && !touches.size) || dragPan) return;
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
      if (zoomable) {
        opts.onDrawStart?.();
        startPinch();
      } else {
        setEraserHint(true);
      }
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
    if (dragPan) {
      if (event.pointerId === dragPan.pointerId) {
        panX = dragPan.panX + (event.clientX - dragPan.startX);
        panY = dragPan.panY + (event.clientY - dragPan.startY);
        overview = false;
        render();
      }
      return;
    }
    const touch = touches.get(event.pointerId);
    if (touch) touch.last = event;
    if (zoomable && multi) {
      if (!ending && touches.size >= 2) updatePinch();
      return;
    }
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
    if (dragPan && event.pointerId === dragPan.pointerId) {
      dragPan = null;
      canvas.classList?.remove('panning-active');
      return;
    }
    if (active === event.pointerId) finish();
    const touch = touches.get(event.pointerId);
    if (!touch) return;
    touches.delete(event.pointerId);
    if (multi) {
      if (zoomable) {
        if (touches.size < 2) pinch = null;
      } else {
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
    }
    if (!touches.size) {
      multi = false;
      pinch = null;
    }
  }
  canvas.onpointerup = event => {
    move(event, true);
    lift(event);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = lift;
  canvas.oncontextmenu = event => event.preventDefault();
  canvas.addEventListener('wheel', event => {
    if (zoomable) {
      event.preventDefault();
      opts.onDrawStart?.();
      const rect = canvas.getBoundingClientRect();
      const sx = event.clientX - rect.left;
      const sy = event.clientY - rect.top;
      const wx = (sx - panX) / scale;
      const wy = (sy - panY) / scale;
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015));
      scale = clamp(scale * factor, MIN_ZOOM, MAX_ZOOM);
      panX = sx - wx * scale;
      panY = sy - wy * scale;
      overview = false;
      render();
    } else if (event.ctrlKey) {
      event.preventDefault();
    }
  }, {passive:false});
  for (const name of ['gesturestart','gesturechange']) {
    canvas.addEventListener(name, event => event.preventDefault(), {passive:false});
  }
  window.addEventListener('keydown', event => {
    if (!zoomable || event.code !== 'Space' || event.repeat) return;
    const tag = event.target?.tagName;
    if (tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || event.target?.closest?.('dialog')) return;
    event.preventDefault();
    spaceHeld = true;
    canvas.classList?.add('panning');
  });
  window.addEventListener('keyup', event => {
    if (event.code !== 'Space') return;
    spaceHeld = false;
    canvas.classList?.remove('panning');
  });
  window.addEventListener('blur', () => {
    spaceHeld = false;
    canvas.classList?.remove('panning');
    resetPointers();
  });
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
    undoSteps = 0;
    redoStack = [];
    right = bottom = 0;
    if (zoomable) {
      scale = 1;
      panX = panY = 0;
      overview = false;
    }
    save();
    resize();
    syncButtons();
    opts.onClear?.();
  }

  function undo() {
    // Timers can be delayed in a background tab. Recheck before restoring.
    checkExpiry();
    if (discarded) {
      active = null;
      ({strokes, right, bottom} = discarded);
      forget();
      redoStack = [];
      undoSteps = Math.min(MAX_UNDO, strokes.length);
      save();
      resize();
      syncButtons();
      return;
    }
    if (undoSteps <= 0 || !strokes.length || active !== null) return;
    const popped = strokes.pop();
    redoStack.push(popped);
    if (redoStack.length > MAX_UNDO) redoStack.shift();
    undoSteps--;
    recalcBounds();
    save();
    render();
    syncButtons();
  }

  function redo() {
    checkExpiry();
    if (!zoomable || !redoStack.length || active !== null) return;
    if (discarded) expire();
    const stroke = redoStack.pop();
    strokes.push(stroke);
    undoSteps = Math.min(MAX_UNDO, undoSteps + 1);
    recalcBounds();
    save();
    render();
    syncButtons();
  }

  function setZoomable(next) {
    const target = Boolean(next);
    if (target === zoomable) return;
    resetPointers();
    zoomable = target;
    overview = false;
    redoStack = [];
    undoSteps = Math.min(MAX_UNDO, strokes.length);
    if (!zoomable) {
      resize();
    } else {
      render();
    }
    syncButtons();
  }

  function exportPNG() {
    if (!strokes.length || typeof document === 'undefined') return null;
    const {width: cssW, height: cssH} = canvas.getBoundingClientRect();
    const rootStyle = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
    const ruleGap = parseFloat(rootStyle?.getPropertyValue('--rule-gap')) || 44;
    let outW, outH, drawScale, ox, oy;
    if (zoomable) {
      const bounds = contentBounds();
      const pad = 36;
      const bw = bounds ? Math.max(bounds.maxX - bounds.minX + pad * 2, cssW || 600) : (cssW || 600);
      const bh = bounds ? Math.max(bounds.maxY - bounds.minY + pad * 2, cssH || 400) : (cssH || 400);
      const maxDim = 2400;
      const density = Math.min(2, maxDim / Math.max(bw, bh, 1));
      outW = Math.max(1, Math.round(bw * density));
      outH = Math.max(1, Math.round(bh * density));
      drawScale = density;
      ox = bounds ? (bw - (bounds.maxX - bounds.minX)) / 2 - bounds.minX : 0;
      oy = bounds ? (bh - (bounds.maxY - bounds.minY)) / 2 - bounds.minY : 0;
    } else {
      const w = Math.max(cssW || 360, 1);
      const h = Math.max(cssH || 640, 1);
      const density = Math.min(2, 2400 / Math.max(w, h));
      outW = Math.round(w * density);
      outH = Math.round(h * density);
      drawScale = density * scale;
      ox = panX / scale;
      oy = panY / scale;
    }
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    octx.fillStyle = '#fff4bd';
    octx.fillRect(0, 0, outW, outH);
    const step = ruleGap * (zoomable ? drawScale : (outW / Math.max(cssW || 360, 1)));
    if (step >= 12) {
      octx.fillStyle = 'rgba(127, 121, 100, 0.1686)';
      for (let y = step; y < outH; y += step) {
        octx.fillRect(0, Math.round(y), outW, Math.max(1, Math.round(outW / Math.max(cssW || 360, 1))));
      }
    }
    const inkLayer = document.createElement('canvas');
    inkLayer.width = outW;
    inkLayer.height = outH;
    const ictx = inkLayer.getContext('2d');
    ictx.setTransform(drawScale, 0, 0, drawScale, ox * drawScale, oy * drawScale);
    ictx.lineCap = 'round';
    const minInkWorld = 1 / drawScale;
    for (const {points, eraseMM, lineWidth} of strokes) {
      if (eraseMM > 0) {
        ictx.globalCompositeOperation = 'destination-out';
        ictx.lineWidth = zoomable ? lineWidth : (eraseMM * MM / scale);
      } else {
        ictx.globalCompositeOperation = 'source-over';
        ictx.strokeStyle = ictx.fillStyle = CODE_COLOR[eraseMM] || INK;
        ictx.lineWidth = zoomable ? Math.max(lineWidth, minInkWorld) : (MM / scale);
      }
      for (let i = 0; i < points.length; i++) drawSample(ictx, points[i - 1], points[i]);
      if (points.length > 1) drawSample(ictx, points.at(-1), null);
    }
    octx.drawImage(inkLayer, 0, 0);
    return out;
  }

  function toggleFit() {
    if (!zoomable) return;
    const {width: cssW, height: cssH} = canvas.getBoundingClientRect();
    if (!cssW || !cssH) return;
    const bounds = contentBounds();
    if (overview || !bounds) {
      scale = 1;
      if (bounds) {
        const cx = (bounds.minX + bounds.maxX) / 2;
        const cy = (bounds.minY + bounds.maxY) / 2;
        panX = cssW / 2 - cx;
        panY = cssH / 2 - cy;
      } else {
        panX = panY = 0;
      }
      overview = false;
    } else {
      const padX = 24, padTop = 52, padBottom = 74;
      const availW = Math.max(cssW - padX * 2, 40);
      const availH = Math.max(cssH - padTop - padBottom, 40);
      const bw = Math.max(bounds.maxX - bounds.minX, MM * 4);
      const bh = Math.max(bounds.maxY - bounds.minY, MM * 4);
      scale = clamp(Math.min(1, availW / bw, availH / bh), MIN_ZOOM, 1);
      const cx = (bounds.minX + bounds.maxX) / 2;
      const cy = (bounds.minY + bounds.maxY) / 2;
      panX = cssW / 2 - cx * scale;
      panY = padTop + availH / 2 - cy * scale;
      overview = true;
    }
    render();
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
  return {clear, undo, redo, setZoomable, toggleFit, exportPNG, getView: () => ({scale, panX, panY, overview, zoomable})};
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
  const redo = el('redo');
  const eraserWidth = el('eraserWidth');
  const paperModeSwitch = el('paperModeSwitch');
  const toolDock = el('toolDock');
  const eraserPopover = el('eraserPopover');
  const dockEraserSize = el('dockEraserSize');
  const zoomFit = el('zoomFit');
  const emptyHint = el('emptyHint');
  const savePng = el('savePng');
  const paperEl = el('paper');
  const main = document.querySelector('main');

  const eraserKey = 'webNotePaper.eraserWidth';
  const zoomKey = 'webNotePaper.zoomable';
  const penKey = 'webNotePaper.penColor';

  const meta = readJsonSafe(META_KEY, null);
  if (!meta || meta.schemaVersion !== SCHEMA_VERSION) {
    safeStorageSet(META_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION }));
  }

  for (const n of ERASER_OPTIONS) eraserWidth.add(new Option(n + ' mm', n));
  eraserWidth.value = DEFAULT_ERASER;
  const saved = Number(safeStorageGet(eraserKey));
  if (Number.isInteger(saved) && saved >= 1 && saved <= MAX_ERASER) {
    if (!ERASER_OPTIONS.includes(saved)) eraserWidth.add(new Option(saved + ' mm', saved));
    eraserWidth.value = String(saved);
  }

  let zoomable = safeStorageGet(zoomKey) === '1';
  const hashPaper = new URLSearchParams(location.hash.replace(/^#/, '')).get('paper');
  if (hashPaper === 'zoomable') zoomable = true;
  else if (hashPaper === 'fixed') zoomable = false;

  function syncModeSwitchUI() {
    if (!paperModeSwitch) return;
    for (const btn of paperModeSwitch.querySelectorAll('button[data-mode]')) {
      btn.setAttribute('aria-pressed', String((btn.dataset.mode === 'zoomable') === zoomable));
    }
  }
  syncModeSwitchUI();

  function syncHomeIcon(isZoomable) {
    if (location.protocol === 'file:') return;
    document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href',
      isZoomable ? './icons/canvas-180.png' : './icons/app-180.png');
    document.querySelector('link[rel="icon"]')?.setAttribute('href',
      isZoomable ? './icons/canvas-192.png' : './icons/app-192.png');
  }

  let lastPen = 'blue';
  const savedPen = safeStorageGet(penKey);
  if (savedPen === 'blue' || savedPen === 'black' || savedPen === 'red') lastPen = savedPen;
  let currentTool = lastPen; // Never start in eraser mode on page open.

  function syncEraserUI() {
    const val = eraserWidth.value;
    el('eraserSize').textContent = val + ' mm';
    dockEraserSize.textContent = val;
    for (const btn of eraserPopover.querySelectorAll('button[data-width]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.width === val));
    }
  }

  function setEraserValue(val) {
    const n = Number(val);
    if (!Number.isInteger(n) || n < 1 || n > MAX_ERASER) return;
    eraserWidth.value = String(n);
    syncEraserUI();
    safeStorageSet(eraserKey, String(n));
  }

  function syncToolUI() {
    for (const btn of toolDock.querySelectorAll('.pen-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.tool === currentTool));
    }
    el('eraser').hidden = !(zoomable && currentTool === 'eraser');
  }

  function selectTool(tool) {
    currentTool = tool;
    if (tool !== 'eraser') {
      lastPen = tool;
      safeStorageSet(penKey, tool);
    }
    syncToolUI();
  }

  function closePopover() {
    eraserPopover.hidden = true;
  }

  function updateRules(viewScale, isOverview, viewY, isZoomable) {
    if (!isZoomable) {
      main.style.removeProperty('--rule-step');
      main.style.removeProperty('--rule-offset');
      main.style.removeProperty('--rule-alpha');
      return;
    }
    const rootStyle = getComputedStyle(document.documentElement);
    const baseLine = parseFloat(rootStyle.getPropertyValue('--rule-gap')) || parseFloat(rootStyle.getPropertyValue('--line')) || 44;
    const step = Math.max(baseLine * viewScale, 4);
    const alpha = viewScale >= 0.5 ? 0.1686 : viewScale <= 0.3 ? 0 : 0.1686 * (viewScale - 0.3) / 0.2;
    const mod = ((48 + viewY) % step + step) % step;
    main.style.setProperty('--rule-step', step.toFixed(2) + 'px');
    main.style.setProperty('--rule-offset', `calc(var(--top) + ${mod.toFixed(2)}px)`);
    main.style.setProperty('--rule-alpha', alpha.toFixed(4));
    zoomFit.textContent = Math.round(viewScale * 100) + '%';
    zoomFit.setAttribute('aria-pressed', String(isOverview));
  }

  syncEraserUI();
  eraserWidth.onchange = () => {
    setEraserValue(eraserWidth.value);
  };

  const inkKey = 'webNotePaper.ink.v1' + (location.protocol === 'file:' ? ':' + location.pathname : '');
  const inkStore = {
    key: inkKey,
    read: () => safeStorageGet(inkKey),
    write(raw) {
      const ok = raw === null ? safeStorageRemove(inkKey) : safeStorageSet(inkKey, raw);
      if (!ok) throw Error('Storage unavailable');
    },
    warn(failed) { el('saveWarning').hidden = !failed; }
  };

  let lastHasInk = false;
  let lastCanUndo = false;
  let lastDiscardUndo = false;

  function syncUndoVisibility() {
    undo.disabled = !lastCanUndo;
    undo.hidden = !zoomable && !lastCanUndo;
    const t = messages[document.documentElement.lang] || messages.en;
    const label = lastDiscardUndo ? t.undo : t.undoStroke;
    undo.title = label;
    undo.setAttribute('aria-label', label);
    if (emptyHint) emptyHint.hidden = lastHasInk || lastDiscardUndo;
    if (savePng) savePng.disabled = !lastHasInk;
  }

  let notifyCleared = () => {};

  const paper = setupPaper(paperEl, (hasInk, canUndo, canRedo = false, isDiscardUndo = false) => {
    lastHasInk = hasInk;
    lastCanUndo = canUndo;
    lastDiscardUndo = isDiscardUndo;
    trash.disabled = !hasInk;
    redo.disabled = !canRedo;
    syncUndoVisibility();
  }, visible => {
    if (!zoomable) el('eraser').hidden = !visible;
  }, () => Number(eraserWidth.value), inkStore, {
    zoomable,
    getTool: () => currentTool,
    onDrawStart: closePopover,
    onView: updateRules,
    onClear: () => notifyCleared()
  });

  function syncModeInstructions() {
    const t = messages[document.documentElement.lang] || messages.en;
    for (const p of document.querySelectorAll('#instructions [data-mode]')) {
      p.hidden = (p.dataset.mode === 'zoomable') !== zoomable;
    }
    if (paperEl) {
      paperEl.setAttribute('aria-label', zoomable ? `${t.guide} ${t.autoSave} ${t.zoomGuide}` : t.paperGuide);
    }
    if (emptyHint) {
      emptyHint.textContent = zoomable ? t.emptyHintZoom : t.emptyHintFixed;
    }
  }

  function applyZoomable(next) {
    zoomable = next;
    toolDock.hidden = !zoomable;
    redo.hidden = !zoomable;
    syncModeSwitchUI();
    closePopover();
    if (!zoomable) el('eraser').hidden = true;
    else syncToolUI();
    syncHomeIcon(zoomable);
    paper.setZoomable(zoomable);
    syncUndoVisibility();
    syncModeInstructions();
    safeStorageSet(zoomKey, zoomable ? '1' : '0');
  }

  toolDock.hidden = !zoomable;
  redo.hidden = !zoomable;
  syncHomeIcon(zoomable);
  syncToolUI();

  if (paperModeSwitch) {
    for (const btn of paperModeSwitch.querySelectorAll('button[data-mode]')) {
      btn.onclick = () => applyZoomable(btn.dataset.mode === 'zoomable');
    }
  }

  for (const id of ['penBlue', 'penBlack', 'penRed']) {
    const btn = el(id);
    onPress(btn, () => {
      closePopover();
      selectTool(btn.dataset.tool);
    });
  }

  // Eraser button: short tap toggles eraser, long press (or right-click) opens width picker.
  const penEraser = el('penEraser');
  let holdTimer = null;
  let longPressed = false;
  function clearHold() {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
  penEraser.onpointerdown = event => {
    if (event.button !== 0) return;
    longPressed = false;
    clearHold();
    holdTimer = setTimeout(() => {
      longPressed = true;
      selectTool('eraser');
      eraserPopover.hidden = false;
    }, LONG_PRESS_MS);
  };
  penEraser.onpointerup = event => {
    clearHold();
    if (longPressed) {
      longPressed = false;
      return;
    }
    if (event.pointerType === 'touch' && event.isPrimary &&
        penEraser.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      closePopover();
      selectTool(currentTool === 'eraser' ? lastPen : 'eraser');
    }
  };
  penEraser.onpointercancel = penEraser.onpointerleave = clearHold;
  penEraser.onclick = event => {
    if (event.pointerType === 'touch') return;
    if (longPressed) { longPressed = false; return; }
    closePopover();
    selectTool(currentTool === 'eraser' ? lastPen : 'eraser');
  };
  penEraser.oncontextmenu = event => {
    event.preventDefault();
    clearHold();
    selectTool('eraser');
    eraserPopover.hidden = !eraserPopover.hidden;
  };

  for (const btn of eraserPopover.querySelectorAll('button[data-width]')) {
    onPress(btn, () => {
      setEraserValue(btn.dataset.width);
      selectTool('eraser');
      closePopover();
    });
  }

  document.addEventListener('pointerdown', event => {
    if (!eraserPopover.hidden && !eraserPopover.contains(event.target) && !penEraser.contains(event.target)) {
      closePopover();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !eraserPopover.hidden) closePopover();
    if (event.altKey || el('guideBox')?.open) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        if (zoomable) paper.redo();
      } else {
        paper.undo();
      }
    } else if (zoomable && (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      paper.redo();
    }
  });

  onPress(zoomFit, () => {
    closePopover();
    paper.toggleFit();
  });

  onPress(trash, paper.clear);
  onPress(undo, paper.undo);
  onPress(redo, paper.redo);

  const language = el('language');
  const key = 'webNotePaper.language';
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  choice ||= matchLanguage(safeStorageGet(key));
  el('release').textContent = RELEASE;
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
    redo.title = t.redo;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const node of document.querySelectorAll('[data-label]')) {
      node.setAttribute('aria-label', t[node.dataset.label]);
    }
    for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
    syncUndoVisibility();
    syncModeInstructions();
  }
  language.onchange = () => {
    choice = matchLanguage(language.value);
    if (choice) safeStorageSet(key, choice);
    else safeStorageRemove(key);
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
  const toast = el('toast');
  let toastTimer = null;
  let toastHideTimer = null;
  function showToast(text) {
    if (!toast) return;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toast.textContent = text;
    toast.hidden = false;
    try {
      if (typeof toast.showPopover === 'function' && !toast.matches(':popover-open')) {
        toast.showPopover();
      }
    } catch { /* Fallback to fixed positioning */ }
    void toast.offsetWidth;
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toastHideTimer = setTimeout(() => {
        try {
          if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) {
            toast.hidePopover();
          }
        } catch { /* Ignore */ }
        toast.hidden = true;
      }, 220);
    }, 1800);
  }
  notifyCleared = () => {
    const t = messages[document.documentElement.lang] || messages.en;
    showToast(t.clearedToast);
  };
  if (savePng) {
    savePng.onclick = () => {
      const exported = paper.exportPNG();
      if (!exported) return;
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const filename = `note-paper-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.png`;
      const triggerDownload = url => {
        const a = document.createElement('a');
        a.setAttribute('href', url);
        a.download = filename;
        document.body.append(a);
        a.click();
        a.remove();
      };
      const t = messages[document.documentElement.lang] || messages.en;
      if (typeof exported.toBlob === 'function') {
        exported.toBlob(blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          triggerDownload(url);
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          showToast(t.pngSaved);
        }, 'image/png');
      } else {
        triggerDownload(exported.toDataURL('image/png'));
        showToast(t.pngSaved);
      }
    };
  }
  function fallbackCopy(text) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px;top:0';
      (guide.open ? guide : document.body).append(area);
      area.select();
      const ok = document.execCommand?.('copy');
      area.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }
  const shareApp = el('shareApp');
  if (shareApp) {
    shareApp.onclick = async () => {
      const lang = document.documentElement.lang;
      const t = messages[lang] || messages.en;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: document.title, url: SHARE_URL });
          return;
        } catch (error) {
          if (error?.name === 'AbortError') return;
        }
      }
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(SHARE_URL);
          showToast(t.shareCopied);
          return;
        }
      } catch { /* Fallback copy below. */ }
      if (fallbackCopy(SHARE_URL)) showToast(t.shareCopied);
      else showToast(t.shareCopyFailed + ' ' + SHARE_URL);
    };
  }
  function openHelp() {
    closePopover();
    if (!guide.open) {
      guide.showModal();
      guide.scrollTop = 0;
    }
  }
  onPress(help, openHelp);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '?' && !guide.open) {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      event.preventDefault();
      openHelp();
    }
  });

  // Global error escape hatch: surface a calm recovery bar without wiping ink.
  const errorBanner = el('errorBanner');
  function showRecovery(reason) {
    if (!errorBanner) return;
    const msg = String(reason?.message || reason || '');
    if (/ResizeObserver loop|AbortError/i.test(msg)) return;
    errorBanner.hidden = false;
  }
  window.addEventListener('error', event => showRecovery(event.error || event.message));
  window.addEventListener('unhandledrejection', event => showRecovery(event.reason));
  const errorReload = el('errorReload');
  const errorReset = el('errorReset');
  if (errorReload) onPress(errorReload, () => location.reload());
  if (errorReset) onPress(errorReset, () => {
    for (const k of [META_KEY, eraserKey, zoomKey, penKey, key]) safeStorageRemove(k);
    location.reload();
  });
  translate();
}

if (typeof module !== 'undefined') module.exports = { setupPaper, decodeSheet, MM, INK, PEN_COLORS };
else start();
