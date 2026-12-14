// web-home round 18 (5 Dec, the team after the feedback session): layout work on B3 (the chosen base), every part behind
// a query parameter, so ?layout=B3 alone stays exactly as it was. B family only (B, B3, B4).
//   ?picker=line              one quiet button for the boxes instead of the row of names: they slide out in a row,
//                             price order, each box with its colour, name and price; on a phone a sheet from the bottom.
//                             (round 19: the team picked the line; the dial and corner versions are gone)
//   ?quiet=1|50|68            "In this box" (was "What's inside") and the header's recent hits dimmed until hover or
//                             focus (1 = the critics' pick); the watch row starts compact (small pictures, no text) and
//                             grows over its own space on hover or focus (a tap on a phone), the scene never moves
//   ?frame=0                  no browser focus frame on the box: a hand cursor and the room's faint leather sheen on
//                             hover; for keyboard users only, a soft floor glow in the room's colour after Tab, the
//                             arrows, Enter or Space (never after a shortcut with Ctrl, Alt, Shift or Cmd); and no key
//                             with a modifier triggers anything on the page
//   ?r18=1                    all three at the picks (the parameters above still override), plus round 19 (r19 below)
// round 19 (7 Dec, after the feedback session and the team daily; ?r18=1 only): "In this box" floats over the scene, out of
// the page flow (the first screen is exactly the window); more air in the centre stack and a smaller desktop UI (r18.css,
// layouts.js); the banner in the brand's gold, and closing it settles the top bar up without touching the scene; the
// recent pulls in the header arrive one at a time from the right
// Runs after layouts.js and before web.js (it only adds the room's hover parameter there); the rest waits for the page.
(() => {
  const Q = new URLSearchParams(location.search), B = document.body;
  if (!B.classList.contains('L-bt')) return;
  const ALL = Q.get('r18') === '1';
  const PICK = 'line', DIMPICK = 0.68;   // the critics' picks (round 18, critic 1: line 8, corner 7, dial 6; 68 % reads calm, 50 % disabled)
  const PK = Q.get('picker') === 'line' || ALL ? PICK : null;
  const QV = Q.get('quiet'), DIM = QV === '50' ? 0.5 : QV === '68' ? 0.68 : QV === '1' || (ALL && QV !== '0') ? DIMPICK : null;
  const FR = Q.get('frame') === '0' || (ALL && Q.get('frame') !== '1');
  if (!PK && DIM == null && !FR) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => innerWidth <= 760;
  const zoom = () => parseFloat(getComputedStyle(B).getPropertyValue('--z')) || 1;
  const web = () => { try { return $('#room').contentWindow.__web || null; } catch { return null; } };
  B.classList.add('r18'); if (ALL) B.classList.add('r19');
  // round 19: nothing on the page scrolls itself into view, and the browser never anchors the scroll to a moving part
  document.documentElement.style.overflowAnchor = 'none';

  // ---- keys: a press with Ctrl, Alt, Shift or Cmd never does anything on the page (browser shortcuts still work) ----
  // and the page tells a real keyboard user (Tab, arrows, Enter, Space, Home, End, Esc) from a shortcut
  let kbd = false; const kSet = new Set();
  const setK = (v) => { if (kbd === v) return; kbd = v; B.classList.toggle('r18k', v); kSet.forEach((f) => f()); };
  if (FR || PK) {
    addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.altKey || e.metaKey, sh = e.shiftKey;
      if (!mod && !sh && /^(Tab|Arrow|Enter$| $|Home$|End$|Escape$)/.test(e.key)) setK(true);
      else if (!mod && sh && e.key === 'Tab') setK(true);   // Shift+Tab is moving back, not a shortcut
      if ((mod || sh) && /^(Enter$| $|Arrow)/.test(e.key) && !e.target.closest('input, textarea, select, [contenteditable]')) {
        e.stopImmediatePropagation();   // nothing on the page reacts (Alt+Left still goes back: no preventDefault for it)
        if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button, [role="button"], [role="option"]')) e.preventDefault();   // no click on a focused button
      }
    }, true);
    addEventListener('pointerdown', () => setK(false), true);
  }

  // ---- 3: the frame around the box -------------------------------------------------------------------------------
  if (FR) {
    B.classList.add('r18f');
    if (window.LAYOUT) window.LAYOUT.roomQ = { ...(window.LAYOUT.roomQ || {}), hov: '1' };   // the room's own faint sheen on hover (main.js ?hov=1)
    addEventListener('DOMContentLoaded', () => {
      const hit = $('#hit'), hero = $('#hero'); if (!hit) return;
      const glow = el('<div class="r18-glow" aria-hidden="true"></div>'); hit.before(glow);
      const place = () => { const s = hit.style, x = parseFloat(s.left), y = parseFloat(s.top), w = parseFloat(s.width), h = parseFloat(s.height);
        if (!isFinite(x + y + w + h)) return; const pad = 18, bw = w - 2 * pad, bh = h - 2 * pad, gw = bw * 1.25, gh = Math.max(26, bh * 0.3);
        Object.assign(glow.style, { left: x + pad + bw / 2 - gw / 2 + 'px', top: y + pad + bh - gh * 0.55 + 'px', width: gw + 'px', height: gh + 'px' }); };
      const show = () => glow.classList.toggle('on', kbd && document.activeElement === hit);
      new MutationObserver(place).observe(hit, { attributes: true, attributeFilter: ['style'] }); place();
      hit.addEventListener('focus', show); hit.addEventListener('blur', show); kSet.add(show);
      // hover: the hand cursor (CSS) and the room's sheen on the leather; off while dragging
      let over = false;
      hit.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; over = true; const w = web(); w && w.hover && w.hover(true); hero.classList.add('r18-hov'); });
      hit.addEventListener('pointerleave', () => { if (!over) return; over = false; const w = web(); w && w.hover && w.hover(false); hero.classList.remove('r18-hov'); });
    });
  }

  // ---- 2: quieter watch sections ----------------------------------------------------------------------------------
  let closeQ = () => {}; addEventListener('resize', () => closeQ());   // registered before web.js: the box band is measured closed
  if (DIM != null) {
    B.classList.add('r18q'); B.style.setProperty('--r18dim', DIM);
    addEventListener('DOMContentLoaded', () => {
      const sh = $('.sheet'), cards = $('#cards'), tab = $('.tabs [data-t="inside"]'), more = $('.sheet .more');
      if (tab) tab.textContent = 'In this box';
      if (more) { more.firstChild.textContent = 'See all '; }
      // each card: the tier line and the name and price in their own folds, so the card grows by exactly what it shows
      const wrap = () => $$('.card', cards).forEach((c) => { if (c.querySelector('.r18-tx')) return;
        const ph = c.querySelector('.ph'), n = c.querySelector('.n'), p = c.querySelector('.p'); if (!n || !p) return;
        const f1 = el('<div class="r18-fold"><div></div></div>'), f2 = el('<div class="r18-fold r18-tx"><div></div></div>');
        if (ph) { c.insertBefore(f1, ph); f1.firstChild.append(ph); } c.append(f2); f2.firstChild.append(n, p); });
      wrap(); new MutationObserver(wrap).observe(cards, { childList: true });
      // round 19 (the team, live at 2000 x 745: the footer peeked in under the row, and the row sometimes stayed up): the
      // section floats over the scene, anchored to the bottom of the first screen and out of the page flow. Opening grows
      // it upward only, inside the screen; nothing below it moves, the page never changes height or scrolls, and closing
      // always lands it on the same spot (no lift or margin to undo). layouts.js reads its closed height for the box band.
      const hero = $('#hero'); hero.appendChild(sh); sh.classList.add('r18float', 'r19L');
      // round 19 (master: the row must always come back, on a busy machine too): two fixed layers instead of one row that
      // re-lays itself out. .r19full is the open row, laid out once and kept; .r19mini is a still copy of the compact
      // row (pictures only). Opening and closing only crossfade and slide them (opacity and transform on their own
      // layers, driven by time, never by the room's frames), and the mouse is followed by CSS :hover with a 0.18 s close
      // delay, so no timer, no transitionend and no layout read decides where the row ends up.
      const full = el('<div class="r19full"></div>'); full.append(...sh.childNodes); sh.append(full);
      const mini = el('<div class="r19mini" aria-hidden="true"></div>'); sh.append(mini);
      const copy = () => { wrap(); const t = $('.sh', full).cloneNode(true), c = cards.cloneNode(true); c.removeAttribute('id');
        $$('[id]', t).forEach((e) => e.removeAttribute('id'));
        for (const e of [...$$('a, button, [tabindex]', t), ...$$('a, button, [tabindex]', c)]) { e.tabIndex = -1; e.removeAttribute('href'); } mini.replaceChildren(t, c); };
      copy(); new MutationObserver(copy).observe(cards, { childList: true }); new MutationObserver(copy).observe($('.tabs', full), { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
      // round 20 (the team: a fancier hover, the close in particular): the open row grows out of the compact one. Each open
      // card's picture starts exactly on its compact picture and glides to its open place; the panel's ground grows up from
      // the pill (clip-path); card frames, chips, names (word by word), prices and the line under the tabs arrive in a short
      // stagger; closing folds the words and frames away first and flies the pictures back into the pill. All of it is CSS
      // transitions on transform, opacity and clip-path (r18.css, round 20); this only measures where the compact pieces
      // sit relative to the open ones, from layout offsets (transforms never count), at load, on resize and when the cards
      // change, never during a motion.
      const words = (p) => { const t = p.textContent; if (p.dataset.w === t) return; let k = 0;
        p.replaceChildren(...t.split(/(\s+)/).filter(Boolean).map((w) => /^\s+$/.test(w) ? document.createTextNode(w) : Object.assign(document.createElement('span'), { className: 'w', textContent: w, style: `--w:${k++}` })));
        p.dataset.w = t; };
      const sub = $('.sub', full);
      const morph = () => { if (!sub) return; words(sub); $$('.card .n', full).forEach(words);
        const z = parseFloat(getComputedStyle(sh).zoom) || 1, at = (e, L) => { let x = 0, y = 0; while (e && e !== L) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
        const fR = full.getBoundingClientRect(), mR = mini.getBoundingClientRect(), ox = (mR.left - fR.left) / z, oy = (mR.top - fR.top) / z;
        const fc = $$('.card', full), mc = $$('.card', mini), fS = $('.cards', full), mS = $('.cards', mini);
        fc.forEach((c, i) => { const a = $('img', c), m = mc[i] && $('img', mc[i]); if (!a || !m) return;
          const [fx, fy] = at(a, full), [mx, my] = at(m, mini), s = m.offsetHeight / (a.offsetHeight || 1);
          const dx = ox + (mx - mS.scrollLeft) + m.offsetWidth / 2 - (fx - fS.scrollLeft + a.offsetWidth / 2), dy = oy + my + m.offsetHeight / 2 - (fy + a.offsetHeight / 2);
          a.style.setProperty('--mx', dx.toFixed(1) + 'px'); a.style.setProperty('--my', dy.toFixed(1) + 'px'); a.style.setProperty('--ms', s.toFixed(3)); });
        const ft = $('.tabs', full), mt = $('.tabs', mini); if (ft && mt) { const [a1, b1] = at(ft, full), [a2, b2] = at(mt, mini); ft.style.setProperty('--tx', (ox + a2 - a1).toFixed(1) + 'px'); ft.style.setProperty('--ty', (oy + b2 - b1).toFixed(1) + 'px'); }
        const gs = getComputedStyle(sh, '::before'), gt = parseFloat(gs.top) || 0, gb = parseFloat(gs.bottom) || 0, gH = sh.offsetHeight - gt - gb;
        sh.style.setProperty('--r20s', gH > 0 ? Math.min(1, (mini.offsetHeight - gb) / gH).toFixed(4) : '1');
        const gW = sh.offsetWidth - (parseFloat(gs.left) || 0) - (parseFloat(gs.right) || 0), m0 = mc[0], m1 = mc[mc.length - 1];
        sh.style.setProperty('--r20x', m0 && gW > 0 ? Math.min(1, (m1.offsetLeft + m1.offsetWidth - m0.offsetLeft + 56) / gW).toFixed(4) : '1'); };   // ... and narrowed to the pill   // the ground rests scaled down onto the pill
      let tM = 0; const morphSoon = () => { clearTimeout(tM); tM = setTimeout(morph, 60); };
      morphSoon(); addEventListener('resize', morphSoon); new MutationObserver(morphSoon).observe(cards, { childList: true }); if (sub) new MutationObserver(morphSoon).observe(sub, { childList: true, characterData: true, subtree: true });
      { const t = setInterval(() => { if (B.classList.contains('ready')) { clearInterval(t); morph(); setTimeout(morph, 800); } }, 150); }
      let open = false, tC = 0;
      // phone: if the open row would reach the Win line, it opens downward by the rest (into the screen's bottom edge)
      const drop = () => { if (!phone() || !open) return 0; const r0 = mini.getBoundingClientRect(), h1 = full.getBoundingClientRect().height; let lim = 0;
        $$('#hero [data-modal="odds"], #hero .win, #hero .l-vals').forEach((e) => { const r = e.getBoundingClientRect(); if (r.height && r.bottom < r0.top + 4) lim = Math.max(lim, r.bottom); });
        // never past the screen's bottom: the open cards end 8 px inside it (the open layer is measured at rest, 14 px down)
        const room = innerHeight - 8 - (cards.getBoundingClientRect().bottom - 14);
        return lim ? Math.max(0, Math.min(room, (h1 - r0.height) - (r0.top - lim - 6))) : 0; };
      // what the open layer would partly cover (Open, the Win line) fades while it is open (r18.css [data-r19cov]): measured
      // at rest, on resize and on the way in, never during the room's frames
      const cover = (d = 0) => { const z = parseFloat(getComputedStyle(sh).zoom) || 1, g = parseFloat(getComputedStyle(sh, '::before').top) || 0;
        const top = sh.getBoundingClientRect().top + Math.min(0, g) * z + d;   /* where the open row's ground begins, its fade included */ for (const e of $$('#cta, #hero .l-vals')) e.toggleAttribute('data-r19cov', e.getBoundingClientRect().bottom > top + 2); };
      let tCv = 0; addEventListener('resize', () => { clearTimeout(tCv); tCv = setTimeout(() => cover(), 250); });
      { const t = setInterval(() => { if (B.classList.contains('ready')) { clearInterval(t); setTimeout(() => cover(), 400); } }, 150); }
      mini.addEventListener('pointerenter', () => cover());
      const set = (v) => { if (v === open) return; open = v; sh.classList.toggle('r18o', v); const d = v ? drop() : 0; if (v) cover(d); sh.style.setProperty('--r19drop', (d / zoom()).toFixed(1) + 'px'); };
      // the mouse: CSS :hover opens and closes it (r18.css, .r19L); a mouse never sets the class, so nothing can hold it up
      // round 19 follow-up (the team: the mouse often runs off the bottom of the browser and the row closed): leaving the
      // window through its bottom edge from the row holds it open (the same r18o layer the keyboard uses: classes only, no
      // per-frame work). Back in the page on the row: plain hover again; anywhere else: closes after the usual 0.18 s.
      // Escape, a tab switch or the window losing focus let go too. The left, right and top edges close as before.
      let held = false;
      const release = (now) => { if (!held) return; held = false; clearTimeout(tC); if (now) set(false); else tC = setTimeout(() => { if (!sh.matches(':hover')) set(false); }, 180); };
      document.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse' || e.relatedTarget || !sh.contains(e.target)) return;
        if (e.clientY >= innerHeight - 6 && e.clientX > 0 && e.clientX < innerWidth) { held = true; clearTimeout(tC); set(true); } });
      document.addEventListener('pointerover', (e) => { if (!held || e.pointerType !== 'mouse') return;
        if (sh.contains(e.target)) { held = false; clearTimeout(tC); set(false); } else release(false); });   // on the row, :hover holds it from here
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') release(true); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) release(true); });
      sh.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse' || held) return; clearTimeout(tC); tC = setTimeout(() => { if (!kbd || !sh.contains(document.activeElement)) set(false); }, 180); });
      sh.addEventListener('focusin', (e) => { if (!kbd) return; clearTimeout(tC); set(true); });
      sh.addEventListener('focusout', () => { setTimeout(() => { if (!sh.contains(document.activeElement) && !sh.matches(':hover')) set(false); }, 0); });
      // touch: a tap opens it (a tap on a tab still switches the tab), a tap outside closes it
      sh.addEventListener('click', (e) => { if (!matchMedia('(hover: none)').matches) return; if (!open) { set(true); if (!e.target.closest('.tabs, .more')) e.preventDefault(); } });
      document.addEventListener('pointerdown', (e) => { if (open && e.pointerType !== 'mouse' && !sh.contains(e.target)) set(false); });
      closeQ = () => { if (!open) return; B.classList.add('r18m'); set(false); void sh.offsetHeight; B.classList.remove('r18m'); };
      // the pointer can leave without a pointerleave (a scroll under a still mouse, a window switch): check where it is
      addEventListener('scroll', () => { if (open && !(kbd && sh.contains(document.activeElement))) { clearTimeout(tC); tC = setTimeout(() => { if (!sh.matches(':hover')) set(false); }, 120); } }, { passive: true });
      addEventListener('blur', () => { held = false; if (open) set(false); });
      document.documentElement.addEventListener('pointerleave', () => { if (open && !held && !(kbd && sh.contains(document.activeElement))) set(false); });
      if (Q.get('qopen') === '1') { const t = setInterval(() => { if (B.classList.contains('ready')) { clearInterval(t); setTimeout(() => set(true), 300); } }, 100); }   // stills: held open
    });
  }

  // ---- round 19: the banner and the recent pulls (?r18=1) -------------------------------------------------------------
  if (ALL) addEventListener('DOMContentLoaded', () => {
    // 10 (Lazar: closing the banner pushed the boxes to the right): the close never re-fits the room. The banner fades up
    // and the top bar and the box button settle up into its place on one curve; the boxes and the room stay exactly put.
    // (The room fit after a close re-measured a box mid-hop.) The next resize fits the page without the banner as usual.
    document.addEventListener('click', (e) => { const x = e.target.closest('.l-strip .x'); if (!x) return; e.stopPropagation(); e.preventDefault();
      const st = x.parentNode; if (st.classList.contains('gone')) return; st.classList.add('gone'); B.classList.add('r19-nostrip');
      setTimeout(() => { st.hidden = true; }, RM ? 0 : 420); }, true);
    // 13: the recent pulls arrive one at a time: a new pull slides in at the right, the row moves left by one, the oldest
    // leaves at the left. Demo data on a gentle random timer (6-12 s); only transforms and opacity animate, the scene
    // never moves; no motion with reduced motion (the row just changes)
    const track = $('#hits'); if (!track || !track.children.length) return;
    B.classList.add('r19pulls');
    const pool = [...track.children].filter((c) => !c.hasAttribute('aria-hidden')).map((c) => c.cloneNode(true));
    let n = 0; const shownChips = () => [...track.children].filter((c) => c.offsetParent !== null && !c.classList.contains('r19ghost'));
    const E = 'cubic-bezier(.3,0,.2,1)';   // critic: the old ease-out had it all over by 240 ms
    // round 20 (the team: "not smooth"; found: the oldest faded out first and left a gap, then the row started 90 ms later
    // and the new pull slid 24 px while the others slid ~95 px, so the row moved, stopped and moved at two speeds; no
    // layout shift, no late image). Now one motion: the new pull's picture is decoded first; the whole row glides one slot
    // left as a single transform on the track, the oldest slides out and fades on the left with it, the new one fades up
    // at the right as the row arrives. One layout read before and one after the swap, none during the motion.
    let busy = false;
    const step = async () => {
      const vis = shownChips(); if (busy || vis.length < 2 || document.hidden || B.classList.contains('offhero')) return later();
      busy = true;
      const fresh = pool[(vis.length + n++) % pool.length].cloneNode(true); fresh.removeAttribute('aria-hidden');
      const im = fresh.querySelector('img'); if (im && im.decode) { try { await im.decode(); } catch (e) {} }
      await new Promise((r) => requestAnimationFrame(r));
      const now = shownChips(); if (now.length < 2) { busy = false; return later(); }
      const old = now[0], ro = old.getBoundingClientRect(), a0 = now[1].getBoundingClientRect().left;
      now[now.length - 1].after(fresh); old.remove(); track.appendChild(old); old.setAttribute('aria-hidden', 'true');   // the oldest goes to the back of the (hidden) queue
      if (!RM && fresh.animate) {
        const dx = a0 - now[1].getBoundingClientRect().left, D = 400;
        const host = track.parentNode, tr = host.getBoundingClientRect(), g = old.cloneNode(true); g.classList.add('r19ghost'); g.setAttribute('aria-hidden', 'true');
        Object.assign(g.style, { position: 'absolute', left: ro.left - tr.left + 'px', top: ro.top - tr.top + 'px', margin: '0', pointerEvents: 'none' }); host.appendChild(g);   // beside the row (inside it, the hidden-queue rule would hide it)
        g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-Math.abs(dx) * 0.55}px) scale(.94)` }], { duration: D * 0.4, easing: E, fill: 'forwards' }).onfinish = () => g.remove();
        if (Math.abs(dx) > 0.5) track.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration: D, easing: E });   // translate, not transform: B3 pins the track's transform (layouts.css)
        fresh.animate([{ opacity: 0, transform: 'translateY(6px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: D * 0.75, delay: 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
        fresh.classList.add('r19new'); setTimeout(() => fresh.classList.remove('r19new'), 700);   // the ring: in at 0.2 s, fades over 0.4 s from 0.7 s
      }
      busy = false; later(); };
    const later = () => setTimeout(step, 3000 + Math.random() * 3000);   // the team 8 Dec: twice as often (was 6-12 s)
    if (!Q.has('still')) later();
    window.__r19pull = step;   // tests: one arrival on demand
  });

  // ---- 1: the box picker (the line; round 19: the only one) -----------------------------------------------------------
  if (!PK) return;
  B.classList.add('r18p', 'r18-line');
  addEventListener('DOMContentLoaded', () => {
    const row = $('#row');
    const data = () => $$('#row .bx').map((b) => ({ k: +b.dataset.k, name: [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(),
      col: b.querySelector('.sw').style.background, price: ((b.querySelector('.p') || {}).textContent || '').trim() || 'Seasonal' }));
    const curK = () => { const b = $('#row .bx[data-cur="1"]') || $('#row .bx[aria-selected="true"]'); return b ? +b.dataset.k : 0; };
    const btn = el(`<button class="pk-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="pk-sw" aria-hidden="true"></span><span class="pk-t"><b></b><span class="pk-dt" aria-hidden="true"> · </span><span class="pk-n"></span></span><span class="pk-ic" aria-hidden="true"><svg viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>`);
    ($('.l-tabs') || $('#hero')).appendChild(btn);
    // round 19: the name on the button changes the moment a move commits (web.js marks the named box on #row), in a 0.2 s
    // cross-fade; the ring in the open row follows at once
    let shown = -1;
    const label = () => { const D = data(), k = row.dataset.named != null ? +row.dataset.named : curK(), b = D.find((x) => x.k === k) || D[0]; if (!b) return;
      const t = btn.querySelector('.pk-t'), put = () => { btn.querySelector('b').textContent = b.name; btn.querySelector('.pk-n').textContent = `${D.indexOf(b) + 1} of ${D.length}`; };
      if (shown >= 0 && shown !== k && !RM && t.animate && btn.offsetParent) { t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'cubic-bezier(0.4,0,1,1)' }).onfinish = () => { put(); t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'cubic-bezier(0,0,0.2,1)' }); }; }
      else put();
      shown = k; btn.style.setProperty('--c', b.col);
      btn.setAttribute('aria-label', `Box: ${b.name}, ${b.price}, ${D.indexOf(b) + 1} of ${D.length}. Choose a box`);
      $$('.pk-o', fan).forEach((o) => { const on = +o.dataset.k === k; o.setAttribute('aria-selected', on); o.classList.toggle('cur', on); }); };
    const sizeBtn = () => { if (phone()) { btn.style.removeProperty('--pks'); return; } const o = $('.o-btn'); if (!o || !btn.offsetHeight) return;
      btn.style.removeProperty('--pks'); const zf = btn.getBoundingClientRect().height / btn.offsetHeight || 1, oh = o.getBoundingClientRect().height;
      btn.style.setProperty('--pks', Math.max(1, Math.min(1.7, oh * 0.6 / zf / 34)).toFixed(3)); };
    addEventListener('resize', () => setTimeout(sizeBtn, 120)); { const t = setInterval(() => { if (B.classList.contains('ready')) { clearInterval(t); sizeBtn(); setTimeout(sizeBtn, 800); } }, 150); }
    new MutationObserver(label).observe(row, { subtree: true, attributes: true, attributeFilter: ['data-cur', 'aria-selected', 'data-named'] });

    // the row: a scrim (a click on it closes) and the boxes in price order (the order of the box row: Glass $1 ... Onyx
    // $2,500, then the seasonal Christmas box); on a phone a sheet from the bottom
    const scrim = el('<div class="pk-scrim" hidden></div>'), fan = el(`<div class="pk-fan pk-line" role="listbox" aria-label="Boxes, by price" hidden><div class="pk-bg" aria-hidden="true"></div><div class="pk-sh" aria-hidden="true"><i></i><span>Choose a box</span></div></div>`);
    document.body.append(scrim, fan);
    data().forEach((b) => fan.appendChild(el(`<button class="pk-o" role="option" type="button" tabindex="-1" data-k="${b.k}" aria-label="${b.name} Box, ${b.price}" style="--c:${b.col}"><span class="pk-gem"></span><span class="pk-nm">${b.name}</span><span class="pk-pr num">${b.price}</span></button>`)));
    label();
    const opts = () => $$('.pk-o', fan);
    let isOpen = false;
    // geometry: where each box goes, and where it comes from (the button)
    function lay() {
      const r = btn.getBoundingClientRect(), z = zoom(), W = innerWidth, H = innerHeight, os = opts(), n = os.length, ph = phone();
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, mode = ph ? 'sheet' : 'line';
      fan.dataset.m = mode; fan.style.setProperty('--pz', ph ? 1 : z);
      const bg = $('.pk-bg', fan), P = [];
      if (mode === 'line') {
        const iw = 90 * z, gap = 4 * z, pad = 10 * z, wd = n * iw + (n - 1) * gap + 2 * pad, ht = 92 * z;
        const x0 = Math.max(12, Math.min(W - wd - 12, cx - wd / 2)), y0 = Math.max(8, r.top - 12 * z);   // level with the button (critic 1: clear of the lid)
        Object.assign(bg.style, { left: x0 + 'px', top: y0 + 'px', width: wd + 'px', height: ht + 'px', borderRadius: 24 * z + 'px' });
        os.forEach((o, i) => P.push([x0 + pad + i * (iw + gap) + iw / 2, y0 + ht / 2]));
      } else {   // sheet: three columns from the bottom (five on a short phone)
        const T = (($('#style') || btn).getBoundingClientRect().bottom + 10), head = 48, foot = 16, rowsOf = (c) => Math.ceil(n / c);   // master: never over Safe / Normal / High
        let cols = 3, rh = 84; if (rowsOf(3) * rh + head + foot > H - T) cols = 5;
        if (rowsOf(cols) * rh + head + foot > H - T) rh = Math.max(62, (H - T - head - foot) / rowsOf(cols));
        const pad = cols === 5 ? 8 : 16, cw = (W - 2 * pad) / cols, ht = rowsOf(cols) * rh + head + foot; fan.dataset.c = cols;
        Object.assign(bg.style, { left: 0, top: H - ht + 'px', width: W + 'px', height: ht + 20 + 'px', borderRadius: '26px 26px 0 0' });
        os.forEach((o, i) => P.push([pad + (i % cols) * cw + cw / 2, H - ht + head + Math.floor(i / cols) * rh + rh / 2 - 4]));
        Object.assign($('.pk-sh', fan).style, { top: H - ht + 'px' });
      }
      os.forEach((o, i) => { const [x, y] = P[i]; o.style.setProperty('--x', x + 'px'); o.style.setProperty('--y', y + 'px');
        o.style.setProperty('--x0', (mode === 'sheet' ? x : cx) + 'px'); o.style.setProperty('--y0', (mode === 'sheet' ? innerHeight + 40 : cy) + 'px');
        o.style.setProperty('--d', (RM ? 0 : (mode === 'sheet' ? i * 14 : Math.abs(i - (n - 1) / 2) * 22)) + 'ms'); });
    }
    function openFan(focusK) {
      if (isOpen) return; isOpen = true; lay(); label();
      scrim.hidden = false; fan.hidden = false; btn.setAttribute('aria-expanded', 'true'); B.classList.add('pk-open');
      void fan.offsetWidth; fan.classList.add('on'); scrim.classList.add('on');
      const k = focusK != null ? focusK : curK(), o = opts().find((x) => +x.dataset.k === k) || opts()[0];
      opts().forEach((x) => (x.tabIndex = x === o ? 0 : -1)); if (kbd || focusK != null) o.focus({ preventScroll: true });
    }
    function closeFan(back) {
      if (!isOpen) return; isOpen = false; fan.classList.remove('on'); scrim.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); B.classList.remove('pk-open');
      setTimeout(() => { if (!isOpen) { fan.hidden = true; scrim.hidden = true; } }, RM ? 0 : 260);
      if (back) btn.focus({ preventScroll: true });
    }
    const pick = (k) => { const b = $(`#row .bx[data-k="${k}"]`); closeFan(true); if (b && +k !== curK()) b.click(); };
    btn.addEventListener('click', () => { isOpen ? closeFan(false) : openFan(); });
    fan.addEventListener('click', (e) => { const o = e.target.closest('.pk-o'); if (o) pick(+o.dataset.k); });
    scrim.addEventListener('pointerdown', (e) => { e.preventDefault(); closeFan(false); });
    // keys inside the row: arrows (and Home / End) move, Enter or Space picks (the native button), Esc and Tab close
    fan.addEventListener('keydown', (e) => {
      const os = opts(), i = os.indexOf(document.activeElement); if (i < 0) return;
      const nx = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (nx || e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopPropagation();
        const j = e.key === 'Home' ? 0 : e.key === 'End' ? os.length - 1 : Math.max(0, Math.min(os.length - 1, i + nx));
        os.forEach((o, q) => (o.tabIndex = q === j ? 0 : -1)); os[j].focus({ preventScroll: true }); return; }
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closeFan(true); }
    });
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || (e.key === 'ArrowUp' && phone())) { e.preventDefault(); e.stopPropagation(); openFan(curK()); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) closeFan(true); });
    addEventListener('resize', () => closeFan(false)); addEventListener('scroll', () => closeFan(false), { passive: true });
    if (Q.get('pkopen') === '1') { const t = setInterval(() => { if (B.classList.contains('ready')) { clearInterval(t); openFan(); } }, 100); }   // stills: open at load
  });
})();

// ---- round 21 (8 Dec, the team: the first load): the page arrives in two steps ------------------------------------------
// html.r21 is set in the head (B3 + r18=1, ?r21=0 turns it off). Step 1, as soon as the scripts have placed them: the top
// bar, the banner, the box name and the picker over the room's still. Step 2, once the live room is ready: the risk
// switch, Open, the Win line, "In this box", the recent pulls and the arrows, in one short stagger (WAAPI on opacity and
// translate, so their own transitions stay untouched). Meanwhile a quiet cue under the name shows the room is coming.
// A box picked (picker, keys) before that is queued in web.js and played once the room is live.
// Live = the page's ready (the room drew its first frame at the fitted size) AND, once the room engine exposes it, its own
// "live" (window event 'lux:room-live' or the frame's __roomLive === true; progress from the frame's __roomProgress, 0-1).
// Test flag: ?r21delay=ms holds "live" until that long after the page started (the still stays, the room stays hidden).
(() => {
  const H = document.documentElement; if (!H.classList.contains('r21')) return;
  const Q = new URLSearchParams(location.search), B = document.body, $ = (s) => document.querySelector(s);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, DELAY = Math.max(0, +Q.get('r21delay') || 0);
  const CUE = /^(line|caption)$/.test(Q.get('r21cue')) ? Q.get('r21cue') : 'line';   // critic 1: line 8, caption 6, shimmer 2 (gone)
  const R = window.__r21 = { live: false, p: 0, t0: performance.now(), tA: 0, tRoom: 0, tLive: 0 };
  const fw = () => { try { return $('#room').contentWindow; } catch { return null; } };
  let engineLive = false; addEventListener('lux:room-live', () => { engineLive = true; });
  B.classList.add('r21wait', 'r21cue-' + CUE);
  addEventListener('DOMContentLoaded', () => {
    // step 1 once the fonts have set the name (at most 0.6 s), so nothing re-flows after it shows
    const cue = document.createElement('span'); cue.className = 'r21cue'; cue.setAttribute('aria-hidden', 'true'); cue.innerHTML = '<i></i><em>Preparing the room</em>';
    const lab = $('.label'); if (lab) lab.appendChild(cue);
    const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]) : Promise.resolve();
    fonts.then(() => requestAnimationFrame(() => { B.classList.add('r21a'); R.tA = performance.now(); setTimeout(() => B.classList.add('r21b'), 1200); }));
    const HELD = ['.panel > .seg', '#cta', '.l-vals', '.sheet', '.hits', '#prev', '#next', '#peekL', '#peekR'];
    const STEP = { '.panel > .seg': 110, '#cta': 160, '.l-vals': 210, '.sheet': 250, '.hits': 210, '#prev': 300, '#next': 300, '#peekL': 300, '#peekR': 300 };   // the switch waits for the cue to leave (0.12 s)
    const tick = () => {
      const w = fw(), now = performance.now(), hasEngine = !!(w && '__roomLive' in w), eng = engineLive || (w && w.__roomLive === true);
      const ready = B.classList.contains('ready') && (!hasEngine || eng) && now - R.t0 >= DELAY;
      // progress: the engine's own value when it gives one, else an honest ease that never claims done before it is
      const ep = w && typeof w.__roomProgress === 'number' ? w.__roomProgress : null, span = Math.max(DELAY, 4000);
      R.p = ready ? 1 : Math.min(0.92, ep != null ? ep : 0.92 * (1 - Math.exp(-(now - R.t0) / (span * 0.45))));
      B.style.setProperty('--r21p', R.p.toFixed(3));
      if (!ready) { setTimeout(tick, 100); return; }
      // the room's first frames can stall the page for most of a second (shaders, uploads): the parts come in only once it
      // draws smoothly again (8 frames in a row under 25 ms, at most 2.5 s after ready), so the stagger is actually seen
      // and showing the live room is itself what stalls (its first composited frames): the room is shown first, then the
      // parts wait for 20 smooth frames in a row (under 25 ms each), at most 3 s
      if (!R.smooth) { if (!R.sm) { B.classList.remove('r21wait'); R.tRoom = now;
          const s = R.sm = { n: 0, last: 0, t: now }; const f = (t) => { s.n = s.last && t - s.last < 25 ? s.n + 1 : 0; s.last = t;
          if (s.n >= 20 || t - s.t > 3000) R.smooth = true; else requestAnimationFrame(f); }; requestAnimationFrame(f); }
        setTimeout(tick, 40); return; }
      // the held parts' pictures are decoded while the room loads (they were never painted), so showing them costs nothing
      if (!R.dec) { R.dec = 1; Promise.all(HELD.flatMap((q) => [...document.querySelectorAll(q + ' img')]).map((i) => (i.decode ? i.decode().catch(() => {}) : 0)))
        .then(() => requestAnimationFrame(() => { R.dec = 2; })); }
      if (R.dec !== 2) { setTimeout(tick, 40); return; }
      // step 2: everything held comes in at once, in one stagger; the same frame turns visibility back on and starts the fade
      R.live = true; R.tLive = now;
      const els = HELD.flatMap((s) => [...document.querySelectorAll(s)].map((e) => [s, e]));
      B.classList.add('r21live');
      // a mouse already resting where "In this box" lands must not open it: hover counts only after the pointer moves (or
      // any press); touch screens have no resting pointer, so they never get the guard
      if (matchMedia('(hover: hover)').matches) { B.classList.add('r21nohov');
        const off = () => { B.classList.remove('r21nohov'); removeEventListener('pointermove', mv, true); removeEventListener('pointerdown', off, true); };
        const mv = (e) => { if (e.pointerType !== 'mouse' || Math.abs(e.movementX) + Math.abs(e.movementY) > 0) off(); };
        addEventListener('pointerdown', off, true); setTimeout(() => addEventListener('pointermove', mv, true), 120); }
      for (const [s, e] of els) {
        const op = getComputedStyle(e).opacity;
        e.animate(RM ? [{ opacity: 0 }, { opacity: op }] : [{ opacity: 0, translate: s === '#prev' || s === '#next' || s.startsWith('#peek') ? '0 0' : '0 8px' }, { opacity: op, translate: '0 0' }],
          { duration: RM ? 200 : 340, delay: RM ? 0 : STEP[s], easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      }
      setTimeout(() => { B.classList.add('r21done'); window.__page && window.__page.flush && window.__page.flush(); }, RM ? 0 : 260);
    };
    tick();
  });
})();
