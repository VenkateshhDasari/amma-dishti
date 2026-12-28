// Customisation: who does the dishti, how they look, the methods, the words
// and the number of rounds. Saved in localStorage; can be shared as a link.
// Links come from other people, so everything passes through sanitize().

import { SITE } from './config.js';
import { UI, METHODS, LINES, COUNTS, COUNT_KEYS } from './data.js';
import { getSettings } from './store.js';

const KEY = 'ad.custom';

export const PERSONS = {
  amma: { te: 'అమ్మ', en: 'Amma', outfit: 'saree', hair: '#2a1f1a' },
  nanna: { te: 'నాన్న', en: 'Nanna', outfit: 'kurta', hair: '#2a1f1a' },
  ammamma: { te: 'అమ్మమ్మ', en: 'Ammamma', outfit: 'saree', hair: '#8d8782' },
  nanamma: { te: 'నానమ్మ', en: 'Nanamma', outfit: 'saree', hair: '#8d8782' },
  thatha: { te: 'తాతయ్య', en: 'Thathayya', outfit: 'kurta', hair: '#8d8782' },
  akka: { te: 'అక్క', en: 'Akka', outfit: 'saree', hair: '#2a1f1a' },
};

// Only the colours that differ from :root in styles.css.
export const THEMES = {
  peacock: { name: { te: 'నెమలి', en: 'Peacock' }, main: '#0f7c77', vars: {} },
  kumkum: {
    name: { te: 'కుంకుమ', en: 'Kumkum' },
    main: '#b3224a',
    vars: { '--teal': '#b3224a', '--teal-deep': '#85163a', '--teal-soft': '#fde8ee', '--rose': '#c2410c', '--rose-soft': '#fff0e6' },
  },
  pasupu: {
    name: { te: 'పసుపు', en: 'Turmeric' },
    main: '#a15c00',
    vars: { '--teal': '#a15c00', '--teal-deep': '#744200', '--teal-soft': '#fff1d6' },
  },
  leaf: {
    name: { te: 'మామిడాకు', en: 'Mango leaf' },
    main: '#2b7a3f',
    vars: { '--teal': '#2b7a3f', '--teal-deep': '#1d5a2d', '--teal-soft': '#e6f6ec' },
  },
  brinjal: {
    name: { te: 'వంకాయ', en: 'Brinjal' },
    main: '#6b3fa0',
    vars: { '--teal': '#6b3fa0', '--teal-deep': '#4c2a78', '--teal-soft': '#efe7f9' },
  },
};

export const SKINS = ['#f0c8a0', '#dda577', '#c98b62', '#a86d47', '#7d4e32'];
export const HAIRS = ['#2a1f1a', '#5a3a28', '#8d8782', '#e2ded8'];
export const ROUNDS = [3, 5, 7, 9];
export const LINE_KEYS = Object.keys(LINES);

const BUILTIN = new Map(METHODS.map((m) => [m.id, m]));
const MAX_OWN_METHODS = 12;
const DEFAULT_SAFETY = [
  {
    te: 'మంట వాడితే జుట్టు, బట్టలు, కర్టెన్లకి దూరంగా ఉంచు. తిప్పేటప్పుడు ఏదీ వెలిగించకు.',
    en: 'If you use a flame, keep it away from hair, clothes and curtains. Never circle anything that is lit.',
  },
];

export const isBuiltin = (id) => BUILTIN.has(id);
const validId = (id) => typeof id === 'string' && (BUILTIN.has(id) || /^my-[a-z0-9]{1,12}$/.test(id));
export const newMethodId = () => 'my-' + Date.now().toString(36);

// ------------------------------------------------------------ cleaning --

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);

/** Words typed by a person: shown as they are, the same in both languages. */
export const raw = (s) => ({ te: s, en: s, raw: true });

function text(v, max) {
  if (typeof v === 'string') v = raw(v);
  const te = str(obj(v).te, max);
  const en = str(obj(v).en, max);
  if (!te && !en) return null;
  return { te: te || en, en: en || te, ...(v.raw === true ? { raw: true } : {}) };
}
const texts = (v, max) => list(v).slice(0, 12).map((x) => text(x, max)).filter(Boolean);

function cleanMethod(id, v) {
  v = obj(v);
  const base = BUILTIN.get(id);
  const name = text(v.name, 60) || base?.name;
  if (!name) return null;
  const items = texts(v.items, 120);
  const safety = texts(v.safety, 300);
  return {
    id,
    emoji: str(v.emoji, 16) || base?.emoji || '🧿',
    name,
    holding: text(v.holding, 160) || base?.holding || name,
    items: items.length ? items : base?.items || [name],
    // The built-in methods always keep their own safety notes.
    safety: base ? base.safety : safety.length ? safety : DEFAULT_SAFETY,
    spit: typeof v.spit === 'boolean' ? v.spit : base ? base.spit : true,
    finish: text(v.finish, 400) || base?.finish || UI.defaultFinish,
  };
}

export function sanitize(input) {
  const v = { ...SITE, ...obj(input) };
  const pick = (x, options, fallback) => (options.includes(x) ? x : fallback);
  const methods = {};
  let own = 0;
  for (const [id, m] of Object.entries(obj(v.methods))) {
    if (!validId(id) || (!BUILTIN.has(id) && ++own > MAX_OWN_METHODS)) continue;
    const clean = cleanMethod(id, m);
    if (clean) methods[id] = clean;
  }
  const lines = {};
  for (const k of LINE_KEYS) {
    const s = str(obj(v.lines)[k], 200);
    if (s) lines[k] = s;
  }
  const ids = (x) => [...new Set(list(x).filter((id) => validId(id) && (BUILTIN.has(id) || Object.hasOwn(methods, id))))];
  return {
    person: pick(v.person, Object.keys(PERSONS), 'amma'),
    outfit: pick(v.outfit, ['saree', 'kurta'], 'saree'),
    theme: pick(v.theme, Object.keys(THEMES), 'peacock'),
    dress: color(v.dress),
    blouse: color(v.blouse),
    skin: color(v.skin) || '#c98b62',
    hair: color(v.hair) || '#2a1f1a',
    rounds: pick(v.rounds, ROUNDS, 3),
    hidden: ids(v.hidden),
    order: ids(v.order),
    methods,
    lines,
    blessing: str(v.blessing, 200),
  };
}

// ------------------------------------------------------------- storage --

function read() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    return sanitize({});
  }
}

let custom = read();
export const getCustom = () => custom;

export function setCustom(patch) {
  custom = sanitize({ ...custom, ...patch });
  try {
    localStorage.setItem(KEY, JSON.stringify(custom));
  } catch {}
  applyLook();
}

export function resetCustom() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  custom = sanitize({});
  applyLook();
}

// --------------------------------------------------------------- words --

export function personName() {
  const p = PERSONS[custom.person];
  const own = (getSettings().ammaName || '').trim();
  return { te: own || p.te, en: own || p.en };
}

/** The text to show: fills in the chosen person's name and the number of rounds. */
export function txt(o, lang) {
  const s = o[lang];
  if (o.raw) return s;
  const name = personName()[lang];
  const n = COUNTS[custom.rounds - 1][lang];
  return s
    .replace(/{n}/g, () => (lang === 'en' ? n.toLowerCase() : n))
    .replace(lang === 'te' ? /అమ్మ/g : /\bAmma\b/g, () => name);
}

// ------------------------------------------------------------- methods --

/** Every method in the chosen order, including hidden ones. */
export function allMethods() {
  const known = [...BUILTIN.keys(), ...Object.keys(custom.methods).filter((id) => !BUILTIN.has(id))];
  const ids = [...new Set([...custom.order, ...known])];
  return ids.map((id) => (Object.hasOwn(custom.methods, id) ? custom.methods[id] : BUILTIN.get(id)));
}

export function visibleMethods() {
  const shown = allMethods().filter((m) => !custom.hidden.includes(m.id));
  return shown.length ? shown : allMethods();
}

// --------------------------------------------------------------- voice --

export const lineText = (key) => (custom.lines[key] ? raw(custom.lines[key]) : LINES[key]);

/** Every line that can be recorded: { cue key: { te, en } } */
export function voiceScript() {
  const script = {};
  for (const k of LINE_KEYS) script[k] = lineText(k);
  for (let i = 0; i < custom.rounds; i++) script[COUNT_KEYS[i]] = COUNTS[i];
  for (const m of visibleMethods()) script['finish_' + m.id] = m.finish;
  return script;
}

/** The same lines, grouped by when they are heard. */
export function voiceGroups() {
  return [
    { title: UI.groupStart, keys: ['welcome', 'ready'] },
    { title: UI.groupRitual, keys: ['around', 'left', 'right', ...COUNT_KEYS.slice(0, custom.rounds), 'spit'] },
    { title: UI.groupFinish, keys: visibleMethods().map((m) => 'finish_' + m.id) },
    { title: UI.groupEnd, keys: ['done'] },
  ];
}

// ---------------------------------------------------------------- look --

const darker = (hex, k = 0.72) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const ALL_VARS = [...new Set(Object.values(THEMES).flatMap((th) => Object.keys(th.vars)))];

/** Puts the theme and figure colours on <html>, where styles.css picks them up. */
export function applyLook() {
  const style = document.documentElement.style;
  const { vars, main } = THEMES[custom.theme];
  for (const name of ALL_VARS) style.removeProperty(name);
  for (const [name, value] of Object.entries(vars)) style.setProperty(name, value);
  const set = (name, value) => (value ? style.setProperty(name, value) : style.removeProperty(name));
  set('--dress', custom.dress);
  set('--dress-dark', custom.dress && darker(custom.dress));
  set('--blouse', custom.blouse);
  set('--skin', custom.skin);
  set('--hair', custom.hair);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', main);
}

// --------------------------------------------------------------- share --

/** A link carrying the customisation and the name. Never the photo or any recording. */
export function shareLink() {
  const base = sanitize({});
  const diff = {};
  for (const [k, v] of Object.entries(custom)) if (JSON.stringify(v) !== JSON.stringify(base[k])) diff[k] = v;
  const name = (getSettings().ammaName || '').trim();
  if (name) diff.name = name;
  const bytes = new TextEncoder().encode(JSON.stringify(diff));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const code = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}#/import/${code}`;
}

/** Reads the code from a shared link. Returns { custom, name } or null. */
export function readShared(code) {
  try {
    if (!code || code.length > 60000) return null;
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return { custom: sanitize(data), name: str(data.name, 24) };
  } catch {
    return null;
  }
}
