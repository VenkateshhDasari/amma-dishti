// The Customise screens:  #/custom   #/custom/method/<id|new>   #/import/<code>
// Each one draws itself into `app` and returns a teardown function.

import { UI, LINES } from './data.js';
import {
  PERSONS,
  THEMES,
  SKINS,
  HAIRS,
  ROUNDS,
  LINE_KEYS,
  getCustom,
  setCustom,
  resetCustom,
  allMethods,
  isBuiltin,
  newMethodId,
  raw,
  shareLink,
  readShared,
} from './custom.js';
import { mountFigure } from './ritual.js';
import { BG_KEY, hasAmma, refreshAmmaKeys, forgetAmma, forgetBackground, decodeAndTune, unlockAudio } from './sound.js';
import { putClip, deleteClip } from './voicestore.js';

const MAX_BG_SECONDS = 300;

export function customise(app, route, { t, bi, esc, go, getSettings, updateSettings, photo }) {
  let alive = true;

  const pressed = (on) => `aria-pressed="${!!on}"`;
  const swatches = (key, colors, label) => `
  <div class="row">
    <span class="label">${esc(t(label))}</span>
    <span class="swatches">${colors
      .map(
        (c, i) =>
          `<button class="swatch" style="--c:${c}" data-set="${key}" data-value="${c}" ${pressed(getCustom()[key] === c)} aria-label="${esc(t(label))} ${i + 1}"></button>`,
      )
      .join('')}</span>
  </div>`;
  const colorPick = (key, label, fallback) => `
  <div class="row">
    <label class="label" for="c-${key}">${esc(t(label))}</label>
    <span class="color-pick"><input type="color" id="c-${key}" data-color="${key}" value="${getCustom()[key] || fallback}" /></span>
  </div>`;

  function draw() {
    const c = getCustom();
    const css = getComputedStyle(document.documentElement);
    const methods = allMethods();
    const lang = getSettings().lang;

    app.innerHTML = `
<section class="screen still customise">
  <div class="topbar">
    <button class="chip-btn" data-act="home">← ${esc(t(UI.back))}</button>
    <span></span>
  </div>
  <h1 class="setup-head bi center">${bi(UI.customise)}<span class="sec">${esc(t(UI.customiseSub))}</span></h1>
  <div class="preview"><div class="stage"></div></div>

  <section class="card">
    <h2>${esc(t(UI.who))}</h2>
    <div class="chips">${Object.entries(PERSONS)
      .map(([id, p]) => `<button data-person="${id}" ${pressed(c.person === id)}>${esc(p[lang])}</button>`)
      .join('')}</div>
    <div class="field">
      <label for="c-name">${esc(t(UI.ammaNameLabel))}</label>
      <input id="c-name" data-name maxlength="24" autocomplete="off" placeholder="${esc(PERSONS[c.person][lang])}" value="${esc(getSettings().ammaName)}" />
    </div>
    <div class="row">
      <span class="label">${esc(t(UI.outfit))}</span>
      <div class="seg" role="group">${['saree', 'kurta']
        .map((o) => `<button data-set="outfit" data-value="${o}" ${pressed(c.outfit === o)}>${esc(t(UI[o]))}</button>`)
        .join('')}</div>
    </div>
  </section>

  <section class="card">
    <h2>${esc(t(UI.look))}</h2>
    <div class="chips" role="group" aria-label="${esc(t(UI.theme))}">${Object.entries(THEMES)
      .map(
        ([id, th]) =>
          `<button data-set="theme" data-value="${id}" ${pressed(c.theme === id)}><span class="dot" style="--c:${th.main}"></span>${esc(t(th.name))}</button>`,
      )
      .join('')}</div>
    ${colorPick('dress', UI.dressColor, THEMES[c.theme].main)}
    ${c.outfit === 'saree' ? colorPick('blouse', UI.blouseColor, css.getPropertyValue('--rose').trim()) : ''}
    ${swatches('skin', SKINS, UI.skinColor)}
    ${swatches('hair', HAIRS, UI.hairColor)}
  </section>

  <section class="card">
    <h2>${esc(t(UI.rounds))}</h2>
    <p class="sub">${esc(t(UI.roundsSub))}</p>
    <div class="seg" role="group">${ROUNDS.map(
      (n) => `<button data-set="rounds" data-value="${n}" ${pressed(c.rounds === n)}>${n}</button>`,
    ).join('')}</div>
  </section>

  <section class="card">
    <h2>${esc(t(UI.methods))}</h2>
    <p class="sub">${esc(t(UI.methodsSub))}</p>
    <ul class="method-list">${methods
      .map((m, i) => {
        const name = esc(t(m.name));
        const off = c.hidden.includes(m.id);
        return `
      <li class="${off ? 'off' : ''}">
        <span class="m-emoji" aria-hidden="true">${esc(m.emoji)}</span>
        <span class="m-name">${name}</span>
        <button class="cue-btn" data-up="${m.id}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t(UI.moveUp))}: ${name}">↑</button>
        <button class="cue-btn" data-edit="${m.id}" aria-label="${esc(t(UI.edit))}: ${name}">✎</button>
        <input type="checkbox" class="switch" data-show="${m.id}" ${off ? '' : 'checked'} aria-label="${esc(t(UI.show))}: ${name}" />
      </li>`;
      })
      .join('')}</ul>
    <button class="small-btn" data-act="add">+ ${esc(t(UI.addMethod))}</button>
  </section>

  <section class="card">
    <h2>${esc(t(UI.words))}</h2>
    <p class="sub">${esc(t(UI.wordsSub))}</p>
    ${LINE_KEYS.map(
      (k) => `<div class="field">
      <label for="l-${k}">${esc(t(LINE_LABELS[k]))}</label>
      <input id="l-${k}" data-line="${k}" maxlength="200" autocomplete="off" placeholder="${esc(t(LINES[k]))}" value="${esc(c.lines[k])}" />
    </div>`,
    ).join('')}
    <div class="field">
      <label for="l-blessing">${esc(t(UI.blessing))}</label>
      <input id="l-blessing" data-blessing maxlength="200" autocomplete="off" placeholder="${esc(t(UI.doneBody))}" value="${esc(c.blessing)}" />
    </div>
  </section>

  <section class="card">
    <h2>${esc(t(UI.bgTitle))}</h2>
    <p class="sub">${esc(t(UI.bgSub))}</p>
    <input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus" id="bg-file" hidden />
    <div class="btn-row">
      <button class="small-btn" data-act="bg">📁 ${esc(t(UI.upload))}</button>
      ${hasAmma(BG_KEY) ? `<button class="small-btn danger" data-act="bg-del">${esc(t(UI.remove))}</button>` : ''}
    </div>
    <p class="status" data-bg-status>${esc(t(hasAmma(BG_KEY) ? UI.bgSet : UI.bgNone))}</p>
  </section>

  <div class="actions">
    <button class="btn" data-act="share"><span class="bi center">${bi(UI.share)}</span></button>
    <p class="status" data-share-status role="status"></p>
    <p class="note center">${esc(t(UI.shareNote))}</p>
    <button class="small-btn danger" data-act="reset">${esc(t(UI.resetAll))}</button>
  </div>
</section>`;
    preview();
  }

  const preview = () => mountFigure(app.querySelector('.preview .stage'), photo);

  /** Redraws after a tap, keeping the scroll position and keyboard focus. */
  function redraw(focus) {
    const y = window.scrollY;
    draw();
    window.scrollTo(0, y);
    if (focus) app.querySelector(focus)?.focus({ preventScroll: true });
  }

  function status(sel, msg, bad = false) {
    const el = app.querySelector(sel);
    if (!alive || !el) return;
    el.textContent = msg;
    el.classList.toggle('bad', bad);
  }

  async function share() {
    const url = shareLink();
    if (navigator.share) {
      try {
        return await navigator.share({ title: t(UI.appName), url });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status('[data-share-status]', t(UI.copied));
    } catch {
      prompt(t(UI.copyThis), url);
    }
  }

  async function onBackground(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    status('[data-bg-status]', '…');
    try {
      const data = await file.arrayBuffer();
      const { tuned, duration } = await decodeAndTune(data);
      if (duration > MAX_BG_SECONDS) return status('[data-bg-status]', t(UI.bgLong), true);
      if (!tuned) return status('[data-bg-status]', t(UI.audioSilent), true);
      await putClip(BG_KEY, data, file.type || 'audio/*');
      await refreshAmmaKeys();
      forgetBackground();
      if (alive) redraw('[data-act="bg"]');
    } catch {
      status('[data-bg-status]', t(UI.audioBad), true);
    }
  }

  const onClick = async (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    unlockAudio();
    const d = el.dataset;
    if (d.person) {
      const { outfit, hair } = PERSONS[d.person];
      updateSettings({ ammaName: '' });
      setCustom({ person: d.person, outfit, hair });
      return redraw(`[data-person="${d.person}"]`);
    }
    if (d.set) {
      const patch = { [d.set]: d.set === 'rounds' ? Number(d.value) : d.value };
      if (d.set === 'theme') Object.assign(patch, { dress: '', blouse: '' }); // follow the new theme
      setCustom(patch);
      return redraw(`[data-set="${d.set}"][data-value="${d.value}"]`);
    }
    if (d.up) {
      const ids = allMethods().map((m) => m.id);
      const i = ids.indexOf(d.up);
      [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
      setCustom({ order: ids });
      return redraw(`[data-up="${d.up}"]`);
    }
    if (d.edit) return go(`#/custom/method/${d.edit}`);
    switch (d.act) {
      case 'home':
        return go('#/');
      case 'add':
        return go('#/custom/method/new');
      case 'bg':
        return app.querySelector('#bg-file').click();
      case 'bg-del':
        if (!confirm(t(UI.removeConfirm))) return;
        await deleteClip(BG_KEY);
        await refreshAmmaKeys();
        forgetBackground();
        if (alive) redraw('[data-act="bg"]');
        return;
      case 'share':
        return share();
      case 'reset':
        if (!confirm(t(UI.resetAllConfirm))) return;
        updateSettings({ ammaName: '' });
        resetCustom();
        return redraw();
    }
  };

  const onChange = (e) => {
    const d = e.target.dataset;
    if (e.target.id === 'bg-file') return onBackground(e.target);
    if ('name' in d) {
      updateSettings({ ammaName: e.target.value.trim() });
      return;
    }
    if (d.line) setCustom({ lines: { ...getCustom().lines, [d.line]: e.target.value } });
    if ('blessing' in d) setCustom({ blessing: e.target.value });
    if (d.show) {
      const hidden = getCustom().hidden.filter((id) => id !== d.show);
      if (!e.target.checked) hidden.push(d.show);
      // Keep at least one method on the home screen.
      if (hidden.length < allMethods().length) setCustom({ hidden });
      redraw(`[data-show="${d.show}"]`);
    }
  };

  const onInput = (e) => {
    const key = e.target.dataset.color;
    if (key) setCustom({ [key]: e.target.value }); // live, through CSS variables
  };

  app.addEventListener('click', onClick);
  app.addEventListener('change', onChange);
  app.addEventListener('input', onInput);
  draw();

  return () => {
    alive = false;
    app.removeEventListener('click', onClick);
    app.removeEventListener('change', onChange);
    app.removeEventListener('input', onInput);
  };
}

const LINE_LABELS = {
  welcome: { te: 'పిలుపు', en: 'Welcome' },
  ready: { te: 'నిలబడే ముందు', en: 'Before you stand' },
  around: { te: 'తల చుట్టూ', en: 'Around the head' },
  left: { te: 'ఎడమ వైపు', en: 'Left side' },
  right: { te: 'కుడి వైపు', en: 'Right side' },
  spit: { te: 'ఉమ్మేటప్పుడు', en: 'Spit step' },
  done: { te: 'అయిపోయాక', en: 'When it is done' },
};

// ------------------------------------------------------------- one method --

export function methodForm(app, { id }, { t, bi, esc, go }) {
  const isNew = id === 'new';
  const m = isNew ? null : allMethods().find((x) => x.id === id);
  if (!isNew && !m) {
    go('#/custom');
    return () => {};
  }
  const builtin = !isNew && isBuiltin(id);
  const changed = builtin && Object.hasOwn(getCustom().methods, id);

  // What each box starts with, so untouched text keeps both its languages.
  const shown = {
    name: m ? t(m.name) : '',
    holding: m ? t(m.holding) : '',
    finish: m ? t(m.finish) : '',
  };
  const lines = (arr) => (arr || []).map((x) => t(x)).join('\n');

  const input = (key, label, max) => `
  <div class="field">
    <label for="f-${key}">${esc(t(label))}</label>
    <input id="f-${key}" maxlength="${max}" autocomplete="off" value="${esc(shown[key])}" />
  </div>`;
  const area = (key, label, value) => `
  <div class="field">
    <label for="f-${key}">${esc(t(label))}</label>
    <textarea id="f-${key}" rows="4">${esc(value)}</textarea>
  </div>`;

  app.innerHTML = `
<section class="screen">
  <div class="topbar">
    <button class="chip-btn" data-act="back">← ${esc(t(UI.back))}</button>
    <span></span>
  </div>
  <h1 class="setup-head bi center">${bi(isNew ? UI.addMethod : UI.editMethod)}</h1>

  ${input('name', UI.fName, 60)}
  <p class="error" hidden>${esc(t(UI.needName))}</p>
  <div class="field">
    <label for="f-emoji">${esc(t(UI.fEmoji))}</label>
    <input id="f-emoji" maxlength="16" autocomplete="off" value="${esc(m ? m.emoji : '🧿')}" />
  </div>
  ${input('holding', UI.fHolding, 160)}
  ${area('items', UI.fItems, lines(m?.items))}
  ${
    builtin
      ? `<section class="card safe" style="margin-top:18px"><h2 class="bi">${bi(UI.careful)}</h2>
    <ul class="safe-list">${m.safety.map((s) => `<li><span class="bi">${bi(s)}</span></li>`).join('')}</ul></section>`
      : area('safety', UI.fSafety, lines(m?.safety))
  }
  ${area('finish', UI.fFinish, shown.finish)}
  <div class="row">
    <label class="label" for="f-spit">${esc(t(UI.fSpit))}</label>
    <input type="checkbox" class="switch" id="f-spit" ${!m || m.spit ? 'checked' : ''} />
  </div>

  <div class="actions">
    <button class="btn" data-act="save"><span class="bi center">${bi(UI.save)}</span></button>
    ${changed ? `<button class="small-btn" data-act="restore">${esc(t(UI.resetMethod))}</button>` : ''}
    ${!isNew && !builtin ? `<button class="small-btn danger" data-act="delete">${esc(t(UI.deleteMethod))}</button>` : ''}
  </div>
</section>`;

  const val = (key) => app.querySelector('#f-' + key).value.trim();
  const one = (key) => (m && val(key) === shown[key].trim() ? m[key] : raw(val(key)));
  const many = (key) =>
    val(key)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => m?.[key].find((x) => t(x).trim() === s) || raw(s));

  function save() {
    const error = app.querySelector('.error');
    error.hidden = !!val('name');
    if (!val('name')) return app.querySelector('#f-name').focus();
    const key = isNew ? newMethodId() : id;
    const next = {
      emoji: val('emoji'),
      name: one('name'),
      holding: one('holding'),
      items: many('items'),
      safety: builtin ? [] : many('safety'),
      finish: one('finish'),
      spit: app.querySelector('#f-spit').checked,
    };
    setCustom({ methods: { ...getCustom().methods, [key]: next } });
    go('#/custom');
  }

  function drop() {
    const { [id]: _gone, ...methods } = getCustom().methods;
    setCustom({ methods });
  }

  const onClick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') go('#/custom');
    if (act === 'save') save();
    if (act === 'restore' && confirm(t(UI.resetMethodConfirm))) {
      drop();
      go('#/custom');
    }
    if (act === 'delete' && confirm(t(UI.deleteMethodConfirm))) {
      drop();
      await deleteClip('finish_' + id);
      forgetAmma('finish_' + id);
      await refreshAmmaKeys();
      go('#/custom');
    }
  };
  app.addEventListener('click', onClick);
  return () => app.removeEventListener('click', onClick);
}

// ---------------------------------------------------------- a shared link --

export function importShared(app, { code }, { t, bi, esc, go, updateSettings }) {
  const shared = readShared(code);
  const name = shared && (shared.name || t(PERSONS[shared.custom.person]));

  app.innerHTML = `
<section class="screen done">
  <div class="big-emoji" style="font-size:3.6rem" aria-hidden="true">${shared ? '🎁' : '🔗'}</div>
  <h1 class="bi center">${bi(shared ? UI.importTitle : UI.importBad)}</h1>
  ${
    shared
      ? `<div class="chips" style="justify-content:center">
    <span class="pill">${esc(name)}</span>
    <span class="pill">${esc(t(THEMES[shared.custom.theme].name))}</span>
    <span class="pill">${esc(t(UI.methods))}: ${Object.keys(shared.custom.methods).length ? '✎' : '✓'}</span>
  </div>
  <p class="bi center">${bi(UI.importBody)}</p>`
      : ''
  }
  <div class="actions">
    ${shared ? `<button class="btn" data-act="yes"><span class="bi center">${bi(UI.importYes)}</span></button>` : ''}
    <button class="btn ghost" data-act="no"><span class="bi center">${bi(shared ? UI.importNo : UI.goHome)}</span></button>
  </div>
</section>`;

  const onClick = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'yes') {
      updateSettings({ ammaName: shared.name });
      setCustom(shared.custom);
    }
    if (act) go('#/');
  };
  app.addEventListener('click', onClick);
  return () => app.removeEventListener('click', onClick);
}
