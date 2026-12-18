'use strict';

const prefix = 'webNotePaper.';
const key = id => prefix + 'note.' + id;
const colors = ['yellow', 'pink', 'green', 'blue', 'purple'];

function fresh() {
  return {id: crypto.getRandomValues(new Uint32Array(4)).join('-'), created: Date.now(), color: 0, text: ''};
}

// Each sheet has a separate key. A failed write leaves its editable draft in memory.
class Pad {
  constructor(store) {
    this.notes = [];
    this.dirty = new Set();
    this.saved = new Map();
    this.store = store;
    try {
      const active = store.getItem(prefix + 'active');
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (!k?.startsWith(key(''))) continue;
        const raw = store.getItem(k);
        let note;
        try { note = JSON.parse(raw); } catch { continue; }
        if (!note || key(note.id) !== k || typeof note.text !== 'string' ||
            !Number.isFinite(note.created) || !colors[note.color]) continue;
        this.notes.push(note);
        this.saved.set(note.id, raw);
      }
      this.notes.sort((a,b) => a.created - b.created);
      this.current = this.notes.find(n => n.id === active);
    } catch { this.unavailable = true; }
    if (!this.notes.length) this.notes.push(fresh());
    this.current ||= this.notes.at(-1);
    this.select(this.current);
  }
  get index() { return this.notes.indexOf(this.current); }
  select(note) {
    this.current = note;
    try { this.store.setItem(prefix + 'active', note.id); }
    catch { this.unavailable = true; }
  }
  save() {
    const note = this.current;
    try {
      const before = this.saved.get(note.id);
      // If another tab edited or removed the original, keep our edit as a new copy.
      if (before && before !== this.store.getItem(key(note.id))) {
        this.saved.delete(note.id);
        this.dirty.delete(note.id);
        note.id = fresh().id;
        this.select(note);
      }
      const raw = JSON.stringify(note);
      this.store.setItem(key(note.id), raw);
      this.saved.set(note.id, raw);
      this.dirty.delete(note.id);
    } catch { this.dirty.add(note.id); }
  }
  add() {
    if (!this.current.text.trim()) return;
    let blank = this.notes.find(n => n.text === '');
    if (!blank) {
      blank = fresh();
      this.notes.push(blank);
    }
    this.select(blank);
    if (!this.saved.has(blank.id)) this.save();
  }
  remove() {
    const {id} = this.current;
    if (this.saved.has(id)) {
      try {
        if (this.store.getItem(key(id)) !== this.saved.get(id)) return false;
        this.store.removeItem(key(id));
      } catch { return false; }
    }
    this.saved.delete(id);
    this.dirty.delete(id);
    const index = this.index;
    this.notes.splice(index, 1);
    if (!this.notes.length) this.notes.push(fresh());
    this.select(this.notes[index] || this.notes.at(-1));
    return true;
  }
}

function start() {
  const el = id => document.getElementById(id);
  const language = el('language');
  const editor = el('note');
  const library = el('library');
  const search = el('search');
  const palette = el('palette');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  let store;
  try {
    store = localStorage;
    choice ||= matchLanguage(store.getItem(prefix + 'language'));
  } catch {}
  const pad = new Pad(store);
  let t, code, feedback;
  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [lang, text] of Object.entries(messages)) language.add(new Option(text.name, lang));

  function translate() {
    code = choice || detectLanguage(navigator.languages, navigator.language);
    t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const node of document.querySelectorAll('[data-label]')) {
      node.title = t[node.dataset.label];
      node.setAttribute('aria-label', node.title);
    }
    for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
    editor.placeholder = t.note;
    search.placeholder = t.search;
    render();
    if (library.open) overview();
  }

  function status(message, warning = false) {
    clearTimeout(feedback);
    if (message) feedback = setTimeout(() => status(), 3000);
    const unsafe = pad.unavailable || pad.dirty.size > 0;
    const label = message || (unsafe ? t.failed : pad.saved.has(pad.current.id) ? t.saved : t.autoSave);
    const output = el('status');
    if (output.textContent !== label) output.textContent = label;
    output.classList.toggle('warning', message ? warning : unsafe);
  }
  const narrow = matchMedia('(max-width: 420px)');
  narrow.addEventListener('change', () => { el('date').textContent = date(pad.current); });
  function date(note) {
    return new Date(note.created).toLocaleDateString(code, narrow.matches ? {dateStyle:'short'} : {year:'numeric', month:'short', day:'numeric'});
  }
  function controls() {
    el('copy').disabled = !editor.value;
    el('remove').disabled = !editor.value && pad.notes.length === 1 && !pad.current.color;
    status();
  }
  function render() {
    const note = pad.current;
    if (editor.value !== note.text) editor.value = note.text;
    document.querySelector('.paper').dataset.color = note.color;
    el('date').textContent = date(note);
    el('number').textContent = (pad.index + 1) + ' / ' + pad.notes.length;
    el('prev').disabled = pad.index === 0;
    el('next').disabled = pad.index === pad.notes.length - 1;
    [...palette.children].forEach((button, i) => button.setAttribute('aria-pressed', i === note.color));
    controls();
  }
  function openNote(note) {
    pad.select(note);
    render();
    editor.scrollTop = 0;
    editor.setSelectionRange(0, 0);
  }
  function overview() {
    const list = el('list');
    list.replaceChildren();
    const query = search.value.trim().toLocaleLowerCase(code);
    for (const note of [...pad.notes].reverse()) {
      if (!note.text.toLocaleLowerCase(code).includes(query)) continue;
      const button = document.createElement('button');
      button.dataset.color = note.color;
      if (note === pad.current) button.setAttribute('aria-current', 'true');
      const stamp = document.createElement('time');
      stamp.textContent = date(note);
      const sample = document.createElement('span');
      sample.dir = 'auto';
      sample.textContent = note.text.trim().slice(0, 250) || t.blank;
      button.append(stamp, sample);
      button.onclick = () => {
        library.close();
        openNote(note);
      };
      list.append(button);
    }
    if (!list.childElementCount) list.textContent = t.none;
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) store.setItem(prefix + 'language', choice);
      else store.removeItem(prefix + 'language');
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null,'',url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => el('guideBox').showModal();
  for (const [i, name] of colors.entries()) {
    const button = document.createElement('button');
    button.dataset.color = i;
    button.dataset.label = name;
    button.onclick = () => {
      pad.current.color = i;
      pad.save();
      render();
    };
    palette.append(button);
  }
  editor.oninput = () => {
    pad.current.text = editor.value;
    pad.save();
    controls();
  };
  el('prev').onclick = () => openNote(pad.notes[pad.index - 1]);
  el('next').onclick = () => openNote(pad.notes[pad.index + 1]);
  el('add').onclick = () => {
    pad.add();
    render();
    editor.focus();
  };
  el('all').onclick = () => {
    search.value = '';
    overview();
    library.showModal();
    library.scrollTop = 0;
  };
  search.oninput = overview;
  el('remove').onclick = () => {
    el('sample').textContent = pad.current.text.slice(0, 250) || t.blank;
    el('confirm').showModal();
  };
  el('delete').onclick = () => {
    if (!pad.remove()) return status(t.deleteFailed, true);
    openNote(pad.current);
  };
  el('copy').onclick = async () => {
    const note = pad.current;
    try {
      await navigator.clipboard.writeText(note.text);
      if (note === pad.current) status(t.copied);
    } catch {
      if (note !== pad.current) return;
      editor.select();
      status(t.manual, true);
    }
  };
  window.addEventListener('beforeunload', event => {
    if (pad.dirty.size) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  // Safari may resize only the visual viewport when the keyboard opens.
  function resize() {
    const view = window.visualViewport;
    if (!view || view.scale !== 1) return;
    const root = document.documentElement;
    root.style.setProperty('--height', view.height + 'px');
    root.classList.toggle('compact', view.height < 480 && innerHeight > 570);
    root.classList.toggle('typing', view.height < 280 && document.activeElement === editor);
  }
  window.visualViewport?.addEventListener('resize', resize);
  editor.addEventListener('focus', resize);
  editor.addEventListener('blur', resize);
  resize();
  translate();
}

if (typeof module !== 'undefined') module.exports = { Pad };
else start();
