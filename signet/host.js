// Host page: Theme / Box / Colour switches around one live phone.
// Load once, switch on the spot: every theme x box (2 x 2) is its own iframe of a theme prototype COPY (see
// build_mobile.py), all stacked inside the phone. The one asked for loads first; the others load behind it, one after
// another. A switch snaps the hidden page to the same box slot, wakes it, and cross-fades it in; hidden pages skip
// drawing (window.__jwPaused, jewel/open.js). Colour glides the field in the phone on screen.
// The choice lives in the address (?box=&colour=&theme=) so a link opens the same view.
(() => {
  const D = window.JM, Q = new URLSearchParams(location.search);
  const pick = (list, k, d) => (list.some((x) => x.key === k) ? k : d);
  const S = { box: pick(D.boxes, Q.get('box'), 'signet'), colour: pick(D.colours, Q.get('colour'), 'onyx'), theme: pick(D.themes, Q.get('theme'), D.themes[0].key) };

  const $ = (s) => document.querySelector(s);
  const phone = $('#phone'), loading = $('#loading'), msg = $('#loading-msg'), retry = $('#retry'), openBtn = $('#open'), now = $('#now');
  const colourOf = (k) => D.colours.find((c) => c.key === k);
  const key = () => S.theme + '/' + S.box;

  // ---- switches: radio groups with one Tab stop each; arrows move the choice
  function radio(el, items, cur, html, onPick) {
    el.innerHTML = '';
    for (const it of items) {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.key = it.key; b.innerHTML = html(it);
      b.addEventListener('click', () => onPick(it.key)); el.appendChild(b);
    }
    mark(el, cur);
    el.addEventListener('keydown', (e) => {
      if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return;
      const bs = [...el.querySelectorAll('button')], i = bs.indexOf(document.activeElement); if (i < 0) return;
      const j = (i + (/Right|Down/.test(e.key) ? 1 : -1) + bs.length) % bs.length; bs[j].focus(); e.preventDefault(); onPick(bs[j].dataset.key);
    });
  }
  function mark(el, cur) { el.querySelectorAll('button').forEach((b) => { const on = b.dataset.key === cur; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); }
  const gBox = $('.boxes'), gCol = $('.swatches'), gTheme = $('.themes');
  radio(gTheme, D.themes, S.theme, (t) => `<b>${t.label}</b><small>${t.note}</small>`, (k) => set({ theme: k }));
  radio(gCol, D.colours, S.colour, (c) => `<i style="--c:${c.hex}"></i><span>${c.name}</span>`, (k) => set({ colour: k }));
  gBox.innerHTML = `<img alt="Signet with a stepped lid and cut corners" src="jewel/img/signet-${S.colour}.jpg">`;

  // ---- the stacked phones
  const F = {};   // 'theme/box' -> { el, src, ready, failed }
  for (const t of D.themes) for (const b of D.boxes) {
    const el = document.createElement('iframe'); el.title = `${t.label}, ${b.label}`; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true');
    F[t.key + '/' + b.key] = { el, theme: t, box: b, src: `./${t.folder}/?rows=../jewel/rows/${t.key}-${b.key}.json&start=${colourOf(S.colour).first}&full=1&tag=0${Q.has('lite') ? '&q=low&dpr=0.4' : ''}`, ready: false, started: false, timer: 0 };
    phone.insertBefore(el, loading);
  }
  const win = (f) => { try { return f.el.contentWindow; } catch (e) { return null; } };
  const motion = (f) => { const w = win(f); return w && w.__proto && w.__proto._motion; };
  let shown = null, wanted = key(), queue = [];

  // ask for every file this phone will need at once (list recorded by preload.mjs), so on a cold CDN the misses overlap
  // instead of following the page's own chain of imports and fetches; the phone page then finds them in the HTTP cache
  function warm(f) {
    if (f.warmed) return; f.warmed = true;
    for (const u of ((window.JPRE || {})[f.theme.key + '/' + f.box.key] || []).slice(1)) fetch(u).then((r) => r.arrayBuffer()).catch(() => {});
  }
  function startLoad(f) {
    warm(f);
    f.started = true; f.ready = false; f.failed = false; f.el.src = f.src;
    f.el.onload = () => {
      const poll = setInterval(() => {
        const w = win(f); if (!w || !w.__proto || !w.__proto.ready || !w.__jw || !w.__jwWarmed) return;
        clearInterval(poll); clearTimeout(f.timer); f.ready = true;
        if (f !== F[wanted]) w.__jwPaused = true;
        if (F[wanted] === f && shown !== f) reveal(f);
        if (f.bgAfter !== false) next();
      }, 100);
      f.poll = poll;
    };
    clearTimeout(f.timer);
    f.timer = setTimeout(() => { if (f.ready) return; clearInterval(f.poll); f.failed = true;
      if (F[wanted] === f) { loading.classList.add('failed'); msg.textContent = 'This room did not load.'; retry.hidden = false; }
      next(); }, firstShown ? 150000 : 45000);
  }
  // load the rest behind the first, one at a time, and only while the phone on screen is idle: it is not being swiped, no
  // lid is opening, the field has settled and the page has a quiet moment (requestIdleCallback). The first background load
  // waits 2 s after the first phone shows; each later one 1 s after the previous is ready.
  let firstShown = 0, bgTimer = 0;
  function busy() {
    const m = shown && motion(shown), w = shown && win(shown);
    return !!(m && (m.dragging || m.needsFrames)) || !!(w && w.__jwState && w.__jwState().opening.length);
  }
  function next(delay = 1000) {
    clearTimeout(bgTimer);
    if (!queue.some((g) => !g.started)) return;
    bgTimer = setTimeout(function tryLoad() {
      if (!firstShown || busy()) { bgTimer = setTimeout(tryLoad, 400); return; }
      const go = () => { const f = queue.find((g) => !g.started); if (!f) return; queue = queue.filter((g) => g !== f); if (!busy()) startLoad(f); else { queue.unshift(f); next(400); } };
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else go();
    }, delay);
  }

  function reveal(f) {
    const w = win(f), m = motion(f); if (!w || !m) return;
    // keep the same box slot as the phone on screen (or the chosen colour's first slot on the first show)
    const om = shown && motion(shown);
    const slot = om ? om.selectedIndex : colourOf(S.colour).first;
    if (!m.dragging) m.position = slot;
    w.__jwPaused = false;
    // two frames in the woken page so it has drawn the new slot before it fades in
    w.requestAnimationFrame(() => w.requestAnimationFrame(() => {
      if (F[wanted] !== f) { w.__jwPaused = true; return; }
      const prev = shown; shown = f;
      for (const g of Object.values(F)) { const on = g === f; g.el.classList.toggle('on', on); g.el.tabIndex = on ? 0 : -1; g.el.toggleAttribute('aria-hidden', !on); g.el.inert = !on; }
      if (prev && prev !== f) setTimeout(() => { if (shown !== prev) { const pw = win(prev); if (pw) pw.__jwPaused = true; } }, 320);
      loading.classList.add('done'); openBtn.disabled = false;
      document.querySelectorAll('.panel button.pending').forEach((b) => { b.classList.remove('pending'); b.removeAttribute('aria-busy'); });
      if (!firstShown) {
        firstShown = performance.now(); window.__firstShownMs = Math.round(firstShown); next(2000);
        // the other phones' files, network only (no drawing, no setup): later switches then wait only for setup
        setTimeout(() => Object.values(F).forEach((g) => { if (!g.started) warm(g); }), 1200);
      }
    }));
  }

  function show(group = 'theme') {
    wanted = key(); const f = F[wanted];
    if (f.ready) { reveal(f); return; }
    // not loaded yet (only in the first seconds): the phone on screen stays, the pressed switch shows a small loading state,
    // and the phone switches the moment it is ready. It jumps the background queue.
    // (before the very first phone shows, the loader over the phone already says so: no spinner on the switch)
    document.querySelectorAll('.panel button.pending').forEach((b) => { b.classList.remove('pending'); b.removeAttribute('aria-busy'); });
    const pressed = shown && (group === 'theme' ? gTheme : gBox).querySelector(`button[data-key="${S[group]}"]`);
    if (pressed) { pressed.classList.add('pending'); pressed.setAttribute('aria-busy', 'true'); }
    if (!f.started) { queue = queue.filter((g) => g !== f); startLoad(f); }
    else if (f.failed) startLoad(f);
  }

  function label() {
    const b = D.boxes.find((x) => x.key === S.box), t = D.themes.find((x) => x.key === S.theme);
    now.textContent = `${colourOf(S.colour).name} ${b.label} · ${t.label}`;
    gBox.querySelectorAll('img').forEach((im, i) => { const s = `jewel/img/${D.boxes[i].key}-${S.colour}.jpg`; if (!im.src.endsWith(s)) im.src = s; });
    history.replaceState(null, '', '?' + new URLSearchParams({ theme: S.theme, box: S.box, colour: S.colour }).toString());
  }
  function set(p) {
    const before = key(); Object.assign(S, p);
    mark(gBox, S.box); mark(gCol, S.colour); mark(gTheme, S.theme); label();
    if (key() !== before) show('box' in p ? 'box' : 'theme');
    else if (p.colour) { const m = shown && motion(shown); if (m) m.select(colourOf(S.colour).first); }
  }

  // swiping in the phone moves the colour too: keep the Colour switch in step with the box in front
  setInterval(() => {
    const m = shown && motion(shown); if (!m) return;
    const c = D.slots[m.selectedIndex]; if (c && c !== S.colour) { S.colour = c; mark(gCol, c); label(); }
  }, 250);

  retry.addEventListener('click', () => { const f = F[wanted]; loading.classList.remove('failed'); retry.hidden = true; msg.textContent = 'Loading this room'; startLoad(f); });
  openBtn.addEventListener('click', () => {
    const w = shown && win(shown); if (!w || !w.__jwOpen) return;
    w.__jwOpen(); openBtn.disabled = true; setTimeout(() => { openBtn.disabled = false; }, 4400);
  });

  // fit the phone to the window (the frame keeps the scaled size, so nothing is cut off)
  function fit() {
    const narrow = innerWidth <= 900;
    const k = narrow ? Math.min(1, (innerHeight * 0.64) / 844, (innerWidth - 40) / 390) : Math.min(1, (innerHeight - 96) / 844, (innerWidth - 40) / 390);
    document.documentElement.style.setProperty('--k', k.toFixed(4));
  }
  addEventListener('resize', fit); fit();

  // the chosen view first, then its other box, then the other theme
  const order = Object.values(F).sort((a, b) => (b.theme.key === S.theme) - (a.theme.key === S.theme) || (b.box.key === S.box) - (a.box.key === S.box));
  queue = order.slice(1);
  label(); openBtn.disabled = true; order[0].bgAfter = false; startLoad(order[0]);
  window.__host = { F, state: () => ({ S: { ...S }, shown: shown && shown.theme.key + '/' + shown.box.key, ready: Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f.ready])), started: Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f.started])), pending: [...document.querySelectorAll('.panel button.pending')].map((b) => b.dataset.key) }) };
})();
