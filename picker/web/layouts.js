// web-home round 11 (3 Dec): four layout versions behind ?layout=a|b|c|d. Without the parameter nothing here runs and
// the page is round 10. Common to all four (the team's call): a box about half today's size with a cap, a symmetric
// scene (the carousel, its light and the UI centred, no panel over a box), the room full screen, the ring as it is.
//   a  Console   the details as one glass bar under the box name (style, values, Open, the boxes as swatches);
//                a floating announcement pill; the watch row in the first screen
//   b  Big Open  a big centred click-to-open button with a key hint; the boxes as short tabs at the top; an
//                announcement strip as the page's dynamic header; edge fade with a light blur; the watch row
//   c  Hold      hold to open (pointer or Space) on the same button; min and max flank the name; the header's
//                middle rotates the announcements; sans-only type (the serif questioned); the watch row
// round 14 (the team): A is the favourite; a3 is A with Open dead centre (the bar as two matching wings around it).
// D and the fade on A and C are gone; b2 (B with the edge fade) stays.
// This file runs before web.js: it marks the body, adds the few elements a version needs, and gives web.js the box's
// band (window.LAYOUT.band) and the panel's place under the name (window.LAYOUT.after).
(() => {
  // ?layout=a | a3 | b | b2 | c. b2 is B with the stage (the edge fade, below; round 12-13). Round 15: a3i is A3 polished
  // with the impeccable skill, bt is B polished with the taste skill; each is its original plus a class (L-a3i, L-bt)
  // whose rules sit in their own block at the end of layouts.css, so A3 and B themselves stay as they are.
  // team names (comparison page): A = a3i, B = bt, B2 = b2t (B2's edge fade on BT's polish), C = c; capitals only, so the
  // older lower-case values (a, b, b2 ...) keep meaning what they did
  const ALIAS = { A: 'a3i', B: 'bt', B2: 'b2t', B3: 'b3', B4: 'b4', C: 'c' }, Q = new URLSearchParams(location.search), QL = Q.get('layout') || '';
  const M = /^(a3i|a3|a|b2t|b2|b3|b4|bt|b|c)$/.exec(ALIAS[QL] || QL.toLowerCase());
  if (!M) return;
  const L = M[1][0], FADE = M[1].startsWith('b2'), A3 = M[1].startsWith('a3'), A3I = M[1] === 'a3i', BT = /^(bt|b2t|b3|b4)$/.test(M[1]);
  // round 16: B3 = B (bt) with the room fading to darkness past 16:9; B4 = B3 with two quiet columns in the room
  const DARK = M[1] === 'b3' || M[1] === 'b4', COLS = M[1] === 'b4';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const B = document.body; B.classList.add('L', 'L-' + L); if (FADE) B.classList.add('L-fade'); if (A3) B.classList.add('L-a3'); if (A3I) B.classList.add('L-a3i'); if (BT) B.classList.add('L-bt'); if (DARK) B.classList.add('L-dark');
  const hero = $('#hero'), panel = $('#panel'), label = $('#label'), top = $('.top');
  // ---- round 16: the dark edge fade (B3, B4). Only the part of a wide screen beyond a 16:9 view of the same height
  // darkens: a long eased ramp from just inside that 16:9 edge to near-black at the screen edge, so the boxes (inside
  // the 16:9 view) stay fully lit. Its strength grows with the width past 16:9 (none at 16:9, full from 2.4:1), so a
  // regular screen sees nothing. Pure darkening (black at an alpha), so the room's colour never turns grey.
  if (DARK) {
    const dk = document.createElement('div'); dk.className = 'l-dark'; dk.setAttribute('aria-hidden', 'true');
    const pw = $('.pwrap', hero); (pw || hero.firstChild).after(dk);
    // critic r1: a longer, gentler ramp (from the outer edge of the side boxes to 3 % from the screen edge, smootherstep,
    // at most 88 % dark so the floor's texture survives), each room's own shadow tone (never one shared brown), and a
    // gentler strength at 21:9 (about 70 % of the 2.7:1 one)
    const sm = (x) => x * x * (3 - 2 * x), ss = (x) => x * x * x * (x * (6 * x - 15) + 10), N = 20;
    const TONE = { glass: '#0D1013', pearl: '#0F1113', quartz: '#140A0D', ruby: '#1B0509', sapphire: '#060A17', emerald: '#04120C', amethyst: '#110A19', onyx: '#0D0905' };
    const paint = () => { const w = hero.clientWidth, h = Math.min(hero.clientHeight, innerHeight), A = w / Math.max(1, h);
      const k = sm(Math.min(1, Math.max(0, (A - 16 / 9) / (2.7 - 16 / 9)))), amax = 0.88 * k;
      if (amax < 0.005) { dk.style.background = 'none'; return; }
      const e = Math.max(0, (w - h * 16 / 9) / 2), xin = Math.min(w * 0.5, e + 0.085 * w), xo = 0.03 * w;   // ramp from xin (0) to xo (full)
      const st = []; for (let i = 0; i <= N; i++) { const u = i / N; st.push([xin + (xo - xin) * u, amax * ss(u)]); }
      const c = (a) => `color-mix(in srgb, var(--l-dk) ${(a * 100).toFixed(1)}%, transparent)`;
      const L = [[0, amax], ...st.slice().reverse()].map(([x, a]) => `${c(a)} ${x.toFixed(1)}px`), R = [...st, [0, amax]].map(([x, a]) => `${c(a)} calc(100% - ${x.toFixed(1)}px)`);
      dk.style.background = `linear-gradient(90deg, ${L.join(', ')}, ${R.join(', ')})`; };
    paint(); addEventListener('resize', paint);
    // the Christmas room keeps its locked frost window exactly as it is: the fade eases out there and back elsewhere
    // round 18 (the colour shifted after the switch had ended): the tone is set at the midpoint with the room (web.js sets
    // data-box) and eases over 0.45 s, as a registered colour, from this fixed per-room table; never read from the render
    try { CSS.registerProperty({ name: '--l-dk', syntax: '<color>', inherits: false, initialValue: '#0B0A0A' }); } catch {}
    dk.style.transition = 'opacity .45s cubic-bezier(0.45, 0, 0.55, 1), --l-dk .45s cubic-bezier(0.45, 0, 0.55, 1)';
    const xm = () => { const w = hero.dataset.box || (hero.getAttribute('aria-label') || '').split(' ')[0].toLowerCase(); dk.classList.toggle('off', w === 'christmas' || w === 'xmas'); if (TONE[w]) dk.style.setProperty('--l-dk', TONE[w]); };
    xm(); new MutationObserver(xm).observe(hero, { attributes: true, attributeFilter: ['data-box', 'aria-label'] });
  }
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const phone = () => innerWidth <= 760;

  // ---- header: the rail's links move into the header's middle (a) or a menu (b, c); the rail is gone -----------
  const links = $$('.rail a').slice(0, 5).map((a) => `<a href="#" data-soon${a.classList.contains('on') ? ' class="on" aria-current="page"' : ''}>${[...a.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()}${a.querySelector('.badge') ? `<span class="badge">${a.querySelector('.badge').textContent}</span>` : ''}</a>`).join('');
  top.insertBefore(el(`<button class="menu" data-soon aria-label="Menu"><i></i><i></i><i></i></button>`), top.firstChild);
  if (L === 'a') top.insertBefore(el(`<nav class="tnav" aria-label="Main">${links}</nav>`), $('.acct'));

  // ---- announcements ----------------------------------------------------------------------------------------------
  const ANN = [['101% buyback', 'on every box from $50. Sell back any watch at 101% of its value.'],
    ['The Christmas box is here', 'for the holidays only, with a gold Datejust on top.'],
    ['Live: $2,900 Nautilus pull', 'from a $1,000 Amethyst box, 4 min ago.']];
  if (L === 'a') hero.appendChild(el(`<div class="l-ban" role="note"><span class="ic-gift" aria-hidden="true"></span><p><b>${ANN[0][0]}</b> <span>on every box from $50.</span></p><a href="#" class="u" data-soon>See rewards</a><button class="x" aria-label="Dismiss"></button></div>`));
  if (L === 'b') hero.insertBefore(el(`<div class="l-strip" role="note"><span class="tag">Limited time</span><p><b>${ANN[0][0]}</b> <span>${ANN[0][1]}</span></p><a href="#" class="u" data-soon>See rewards</a><button class="x" aria-label="Dismiss"></button></div>`), hero.firstChild);
  if (L === 'c') { const d = el(`<div class="l-dyn" aria-live="polite"><span class="dot" aria-hidden="true"></span><p></p></div>`); top.insertBefore(d, $('.acct'));
    let i = 0; const put = () => { const [b, s] = ANN[i % ANN.length]; d.querySelector('p').innerHTML = `<b>${b}</b> <span>${s}</span>`; };
    put(); if (!RM && !Q.has('still')) setInterval(() => { d.classList.add('out'); setTimeout(() => { i++; put(); d.classList.remove('out'); }, 260); }, 5200); }
  $$('.l-ban .x, .l-strip .x').forEach((x) => x.addEventListener('click', () => { x.parentNode.classList.add('gone'); setTimeout(() => { x.parentNode.hidden = true; window.__page && window.__page.layout(); }, 260); }));

  // ---- the tagline as a centred hint (a, b, c); d keeps the room without words ------------------------------------
  hero.appendChild(el(`<p class="l-hint">Every box holds an authenticated watch<span aria-hidden="true"> · </span><span class="l2">100% fair</span></p>`));

  // ---- the details ------------------------------------------------------------------------------------------------
  // the panel's own parts stay (web.js fills them); each version places and trims them with CSS
  const row = $('#row');
  if (L === 'a') { panel.appendChild(el('<div class="l-sep" aria-hidden="true"></div>')); panel.appendChild(row); }
  // a3 (round 14, the team: Open off-centre in A's bar unbalanced the room): the bar as two matching wings with Open in
  // the middle, on the screen's centre line. Left: the box style and min / max; right: the boxes and the odds. The
  // wings are equal columns of one grid (layouts.css), each set toward Open, so Open sits dead centre at any width.
  if (A3) { const wl = el('<div class="w-l"></div>'), wr = el('<div class="w-r"></div>'), cta = $('#cta');
    wl.append($('.seg', panel), $('.vals', panel)); wr.append(row, $('.ph.mt .lnk', panel));
    panel.insertBefore(wl, cta); panel.insertBefore(wr, cta.nextSibling);
    // phone: View odds sits beside the values, as in A (critic 1: its own row pushed the cards down)
    const lnk = $('.lnk', wr), mq = matchMedia('(max-width: 760px)'), place = () => mq.matches ? wl.append(lnk) : wr.append(lnk);
    place(); mq.addEventListener('change', place); }
  if (L === 'b') { const t = el('<div class="l-tabs"></div>'); hero.appendChild(t); t.appendChild(row); }
  if (L === 'c') { label.insertAdjacentHTML('afterbegin', '<div class="l-flank l"><p class="k">Min value</p><p class="v num" data-mirror="vmin"></p></div><div class="l-flank r"><p class="k">Max value</p><p class="v num" data-mirror="vmax"></p></div>'); }
  if (L === 'c') { const t = el('<div class="l-chips"></div>'); hero.appendChild(t); t.appendChild(row); }
  if (L === 'b') { hero.appendChild(el('<div class="l-edge l" aria-hidden="true"></div>')); hero.appendChild(el('<div class="l-edge r" aria-hidden="true"></div>')); }
  addEventListener('DOMContentLoaded', () => {
    $$('#row .bx').forEach((b) => { b.dataset.name = b.textContent.replace(/\s+/g, ' ').trim(); b.title = b.dataset.name; });
  });
  // a key hint (b, c): Enter or Space opens, the arrows browse
  const K = (k) => `<kbd>${k}</kbd>`;
  const hint = L === 'c' ? `Hold the button or ${K('Space')} to open · ${K('←')} ${K('→')} browse` : `${K('Enter')} to open · ${K('←')} ${K('→')} browse`;
  // b, d (critic): the values and the odds stay in the first screen, as one quiet line
  if (L === 'b') panel.appendChild(el(`<p class="l-vals"><span>Win</span> <b class="num" data-mirror="vmin"></b> <span>to</span> <b class="num max" data-mirror="vmax"></b><span class="dt" aria-hidden="true"> · </span><button class="lnk" data-modal="odds">View odds</button></p>`));
  if (L !== 'a') panel.appendChild(el(`<p class="l-keys" aria-hidden="true">${hint}</p>`));
  else panel.querySelector('.hint').textContent = 'Click or press Enter to open.';
  // min/max mirrors for c (the flanks beside the name)
  { const mo = new MutationObserver(() => $$('[data-mirror]').forEach((m) => { const s = $('#' + m.dataset.mirror); if (s && m.textContent !== s.textContent) m.textContent = s.textContent; }));
    addEventListener('DOMContentLoaded', () => { for (const id of ['vmin', 'vmax']) mo.observe($('#' + id), { childList: true, characterData: true, subtree: true }); mo.takeRecords(); $$('[data-mirror]').forEach((m) => { m.textContent = $('#' + m.dataset.mirror).textContent; }); }); }

  // ---- opening (round 14): Open is a button, not a swipe --------------------------------------------------------------
  // The box's own material face stays (web/cta, one per box, crossfaded through a swipe by web.js); its knob is gone and
  // one real <button> lies over it with one label for every box. "Open" stays still and only the price changes, once,
  // quickly, at the middle of a swipe (round 13 and before: the two boxes' labels crossfaded, two prices on top of each
  // other). a, b: a click (or Enter / Space) opens. c: hold to open, a fill that grows while held (1 s).
  // Three click treatments to compare, ?btn=1|2|3 (default: the pick below):
  //   1 Sheen   the client's light crossing the face every 8 s (lux.box BoxDetails), polished: it crosses at once on
  //             hover, the face brightens a touch, and the press sinks 1 px
  //   2 Depth   a raised capsule: a top highlight and a soft shadow; hover lifts it 1 px with one short light sweep;
  //             the press sinks it into the panel (inner shadow) with the label a touch smaller
  //   3 Quiet   no light at rest; a strong, springy press, and the box in the room gives a small hop on the click
  //             (critic r2: the hop joins 2 too)
  // critic r1 (7.5 vs 6 and 6.5): 2 Depth, with a stronger press and the spring of 3 on the release
  const BTN = ['1', '2', '3'].includes(Q.get('btn')) ? +Q.get('btn') : 2;
  const slot = $('#cta'), HOLD = L === 'c';
  B.classList.add(HOLD ? 'btn-hold' : 'btn-' + BTN);   // c keeps its hold (no hover light, no click press)
  const ob = el(`<button class="o-btn" type="button"><span class="o-fill" aria-hidden="true"></span><span class="o-sheen" aria-hidden="true"></span>
    <span class="o-done" aria-hidden="true">Opening…</span><span class="o-lab"><span class="l1"><span class="o-w">${HOLD ? 'Hold to open' : 'Open'}</span><span class="dt"> · </span><span class="o-pr num"></span></span><span class="l2"></span></span></button>`);
  slot.appendChild(ob);
  const pr = $('.o-pr', ob), l2 = $('.l2', ob), sheen = $('.o-sheen', ob);
  const active = () => $('#cta > .cta[data-on="1"]:not([style*="opacity"])') || $('#cta > .cta[data-on="1"]');
  // the label follows the box the swipe is nearest to (the face with the highest opacity), from the box's own label
  let cur = null, swapT = 0;
  function domin() { const nk = slot.dataset.named; if (nk) { const c = $$('#cta > .cta').find((x) => x.dataset.key === nk); if (c) return c; }   // round 19: the committed box
    let best = null, bo = -1; for (const c of $$('#cta > .cta[data-on="1"]')) { const o = c.style.opacity === '' ? 1 : +c.style.opacity; if (o > bo) { bo = o; best = c; } } return best; }
  function sync(force) {
    const c = domin(); if (!c || (c === cur && !force)) return; const first = !cur; cur = c;
    const src = c.querySelector('.cta-label:not(.cta-label--done)'); if (!src) return;
    const price = (src.querySelector('.num') || {}).textContent || '', line = (src.querySelector('.l2') || {}).textContent || '';
    const name = (c.querySelector('.cta-knob') || {}).getAttribute ? c.querySelector('.cta-knob').getAttribute('aria-label') || '' : '';
    ob.setAttribute('aria-label', (HOLD ? 'Hold to open' : 'Open') + name.replace(/^Open/, '').replace(/\. Drag.*$/, ''));
    // every digit in a slot of one width (the face's font has no tabular figures): "Open" stays put from $100 to $200
    const put = () => { pr.innerHTML = price.replace(/[&<>]/g, '').replace(/\d/g, (d) => `<i>${d}</i>`); l2.textContent = line; ob.classList.toggle('one', !line); };
    if (first || RM) { put(); return; }
    // the change: the old price slips up and out (90 ms), the new one comes up from below (140 ms); never two at once
    clearTimeout(swapT); ob.classList.remove('in'); ob.classList.add('out');
    swapT = setTimeout(() => { put(); ob.classList.remove('out'); ob.classList.add('in'); void ob.offsetWidth; ob.classList.remove('in'); }, 90);
  }
  new MutationObserver(() => sync()).observe(slot, { subtree: true, attributes: true, attributeFilter: ['style', 'data-on', 'data-named'] });
  new MutationObserver(() => sync(true)).observe(slot, { childList: true });
  // done (critic r1): the face keeps its full colour (no swipe completion: the old path lifted it pale, as if disabled);
  // the label leaves first (90 ms), then "Opening…" rises in with the light running across, while the demo toast runs.
  // is-done on the face is what web.js listens to for the toast.
  const hop = () => { try { const w = $('#room').contentWindow.__web; w && w.hop && w.hop(); } catch {} };
  let doneT = 0;
  const open = () => { const c = active(); if (!c || ob.classList.contains('done') || c.classList.contains('is-done')) return; if (BTN >= 2) hop();   // critic r2: the box's hop on the click joins 2 as well
    clearTimeout(swapT); ob.classList.remove('out', 'in'); ob.classList.add('done'); c.classList.add('is-done');
    if (A3I) { const lv = $('#live'), n = $('#name'); if (lv) lv.textContent = 'Opening the ' + (n ? n.textContent.trim() : 'box') + '…'; }
    clearTimeout(doneT); doneT = setTimeout(() => { c.classList.remove('is-done'); ob.classList.remove('done'); }, 1800); };
  // the light: 1 crosses at once on hover (then keeps its 8 s round), 2 crosses once on hover
  const sweep = () => { if (RM || BTN === 3) return; sheen.classList.remove('go'); void sheen.offsetWidth; sheen.classList.add('go'); };
  ob.addEventListener('pointerenter', sweep);
  ob.addEventListener('focus', () => ob.matches(':focus-visible') && sweep());
  if (!HOLD) ob.addEventListener('click', open);
  // c: hold to open. The fill grows while the button is held (1 s, eased); let go early and it drains back.
  if (HOLD) {
    let t0 = 0, raf = 0, on = false;
    const setP = (x) => ob.style.setProperty('--hp', x.toFixed(4));
    const stop = (done) => { cancelAnimationFrame(raf); raf = 0; if (!on) return; on = false; ob.classList.remove('holding'); if (!done) setP(0); };
    const start = () => { const c = active(); if (on || !c || c.classList.contains('is-done')) return; on = true; t0 = performance.now(); ob.classList.add('holding');
      const f = (now) => { if (!on) return; const x = Math.min(1, (now - t0) / 1000), e = x * x * (3 - 2 * x); setP(e);
        if (x >= 1) { stop(true); open(); setTimeout(() => setP(0), 60); return; } raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    ob.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); ob.setPointerCapture(e.pointerId); start(); });
    ob.addEventListener('pointerup', () => stop(false)); ob.addEventListener('pointercancel', () => stop(false));
    ob.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('input, textarea, button:not(.o-btn), a, [role="slider"], [role="tab"]')) { e.preventDefault(); start(); } });
    document.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(false); });
  }
  // Enter or Space opens from the page itself (a, b)
  document.addEventListener('keydown', (e) => {
    // a3i (impeccable P0): no page-wide key opens a paid box; Space is the page's scroll key. Open opens from its own
    // focused button (a native button: Enter and Space), nothing else.
    // bt keeps its shown "Enter to open" accelerator but gives Space back to scrolling
    if (HOLD || A3I || (BT && e.key === ' ') || e.repeat ||e.target.closest('input, textarea, select, a, button, [role="slider"], [role="tab"]')) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  addEventListener('DOMContentLoaded', () => setTimeout(() => sync(true), 0));

  // ---- the box's band and the panel's place -------------------------------------------------------------------------
  // The UI grows on big screens (zoom); the box is about a quarter of the height, capped at 300 CSS px x the zoom, and
  // the group (box, name, details) is centred between the top UI and the watch row.
  // round 19 (Santi: the desktop UI felt like a phone app made big): the UI's zoom is the CSS one (--z, r18.css sets a
  // smaller desktop scale under ?r18=1); the box keeps its own size steps (ZB), so a smaller UI never shrinks the box
  const ZB = () => { const w = innerWidth, h = innerHeight; return w >= 3400 && h >= 1900 ? 1.7 : w >= 2200 && h >= 1300 ? 1.3 : 1; };
  let zC = 0; addEventListener('resize', () => { zC = 0; });
  const Z = () => zC || (zC = parseFloat(getComputedStyle(B).getPropertyValue('--z')) || ZB());
  const rect = (s) => { const e = typeof s === 'string' ? $(s) : s; if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.height ? r : null; };
  const below = $('#below');
  function overlap() {   // how much of the watch row (tabs + one row of cards) is pulled up into the first screen
    const sh = $('.sheet'), cards = $('#cards'); if (!sh || !cards) return 0;
    // round 19: "In this box" floats over the scene (r18.js moves it into the hero, anchored to its bottom): it takes its
    // own closed height from the bottom of the screen and never moves the page. Measured closed even while it is open.
    const mini = sh.querySelector('.r19mini'); if (mini) { below.style.marginTop = ''; return Math.round(mini.getBoundingClientRect().height); }   // two layers: the compact one is the rest
    if (sh.classList.contains('r18float')) { const o = sh.classList.contains('r18o'); if (o) { B.classList.add('r18m'); sh.classList.remove('r18o'); }
      const h = sh.getBoundingClientRect().height; if (o) { sh.classList.add('r18o'); void sh.offsetHeight; B.classList.remove('r18m'); }
      below.style.marginTop = ''; return Math.round(h); }
    const hr = sh.getBoundingClientRect(), cr = cards.getBoundingClientRect();
    const o = Math.round(cr.bottom - hr.top + (phone() ? 18 : 22 * Z()));
    below.style.marginTop = -o / Z() + 'px'; return o;   // the row is zoomed: its own lengths count in unzoomed px
  }
  function band() {
    const hr = hero.getBoundingClientRect(), W = hero.clientWidth, H = hero.clientHeight, z = Z(), ph = phone();
    let y = 0; for (const s of ['.top', '.l-strip', '.l-ban', '.l-hint', '.l-tabs']) { const r = rect(s); if (r) y = Math.max(y, r.bottom - hr.top); }
    const rowTop = H - overlap();
    const lh = label.getBoundingClientRect().height, pr = panel.getBoundingClientRect(), FL = !!$('.sheet.r18float'), zb = ZB();
    // round 19 (more air in the centre stack, under ?r18=1): name -> switch x1.5, switch -> Open x1.7, Open -> Win x1.3, all
    // on the UI's scale; the extra comes out of the free space first and gives way before the box ever would (--r19k)
    const AIR = B.classList.contains('r19'), k0 = AIR ? parseFloat(B.style.getPropertyValue('--r19k') || '1') : 0;
    const xP = AIR ? 14 * z * k0 : 0, pH = pr.height - xP;   // the panel's own extra air (r18.css: Open +10, Win +4, times --r19k)
    const BIG1 = AIR && !ph && Q.get('r19big') !== '0' ? Math.max(0, Math.min(1, (H - 1100) / 300)) : 0;   // round 19 combined (critic): the bigger box on a tall screen gets a little more air above its name
    const g1 = ph ? 10 : 18 * z * (1 + 0.5 * BIG1), g2 = ph ? 12 : 18 * z, gT = ph ? 14 : (AIR ? 30 : 22) * z,   /* r19 critic: the lids kept 18 px under the picker on short windows */ gB = ph ? 14 : 20 * z;
    const extra = rect('.l-chips'), eH = extra ? extra.height + g2 : 0;
    let avail = rowTop - gB - y - gT - (g1 + lh + g2 + pH + eH);
    // round 19 combined (master: a tall empty band between the Win line and "In this box" at 2560/3440 x 1440): on a tall
    // screen the box's px caps (300 / 380 x ZB) left it ~22-25 % of the height while the 1080 screen gets ~26 %, and the
    // rest of the height went into two empty bands. From 1100 to 1400 px of height the caps ease over to the height's own
    // share (box 30 % of the height, width 40 % of it and at most 21 % of the stage, so the side boxes keep ~8 % from the screen's edges), so a 1440 or 2160 screen keeps the 1080 screen's proportions; up to
    // 1100 px nothing changes. ?r19big=0: the old caps.
    const BIG = AIR && !ph && Q.get('r19big') !== '0' ? Math.max(0, Math.min(1, (H - 1100) / 300)) : 0;
    const capB0 = ph ? (B.classList.contains('r18q') ? Math.min(W * 0.5, H * 0.27) : Math.min(W * 0.42, H * 0.22)) : Math.min(H * 0.27, 300 * zb);
    const capB = BIG ? capB0 + Math.max(0, H * 0.30 - capB0) * BIG : capB0;
    // a short wide window (2000 x 745): the air is paid for by the band between the Win line and "In this box" (gB down
    // to 6 px), never by the box
    let air = 0; if (AIR) { const E = (ph ? 6 : 9 * z) + 14 * z, spare = avail - Math.max(ph ? 100 : 120, capB), fund = gB - 6 * (ph ? 1 : z);
      const k = Math.max(0, Math.min(1, (spare + fund) / E)); air = E * k; const take = Math.max(0, Math.min(fund, air - spare));
      avail += take - air; if (Math.abs(k - k0) > 0.01) B.style.setProperty('--r19k', k.toFixed(3)); }
    // round 12: on a short wide screen (2000 x 740) the row came up over the details; it now rises only as far as the
    // box's minimum leaves room (the row's tabs and the top of the cards still show)
    const hMin = ph ? 100 : 120 * Math.min(zb, 1.15);
    if (avail < hMin && !FL) { const o = parseFloat(below.style.marginTop || '0') * -Z(), give = Math.min(o, hMin - avail);
      below.style.marginTop = -(o - give) / Z() + 'px'; avail += give; }
    const Ws = stage() || W;   // round 12: on a wide screen the caps follow the stage
    // round 18 (?quiet): the compact watch row leaves room; on a phone the box takes it (critic: an empty gap above the row)
    const cap = capB;
    const h = Math.max(ph ? 100 : 120, Math.min(avail, cap));   // (rowTop below is only used for the free space)
    const free = Math.max(0, avail - h), y0 = y + gT + free * (0.5 + 0.08 * BIG - 0.03 * Math.max(0, Math.min(1, (H - 1440) / 720)));   // d: the box near the middle of the screen (round 19 combined: on a tall screen a little lower, so the band under the Win line matches the one over the lids)
    // round 18 (?quiet, master): on a phone the compact row comes up under the Win line (the lower half of the free space)
    if (ph && free > 0 && B.classList.contains('r18q') && !FL) below.style.marginTop = parseFloat(below.style.marginTop || '0') - free * 0.5 / z + 'px';
    if (FL) $('.sheet.r18float').style.setProperty('--r19up', (ph && free > 0 ? free * 0.5 / z : 0).toFixed(1) + 'px');   // phone: the row under the Win line, still out of the flow
    B.style.setProperty('--l-g1', g1 + 'px');
    const g2b = AIR ? g2 + (ph ? 6 : 9 * z) * (air / Math.max(1e-6, (ph ? 6 : 9 * z) + 14 * z)) : g2;
    return { x: W / 2, l: ph ? 0 : 24 * z, r: W - (ph ? 0 : 24 * z), top: y0, bottom: y0 + h, maxW: ph ? W * (B.classList.contains('r18q') ? 0.68 : 0.56) : Math.min(Ws * 0.3, 380 * zb + Math.max(0, Math.min(H * 0.4, Ws * 0.21) - 380 * zb) * BIG), maxH: h, g2: g2b, eH };
  }
  // under the name: the details (all), then d's dots
  function after() {
    const hr = hero.getBoundingClientRect(), lr = label.getBoundingClientRect(), b = LAYOUT._b || band();
    const y = lr.bottom - hr.top + b.g2; panel.style.top = (y / Z()).toFixed(1) + 'px';
    const d = $('.l-chips'); if (d) d.style.top = ((y + panel.getBoundingClientRect().height + b.g2) / Z()).toFixed(1) + 'px';
  }

  // ---- round 12-13: the stage (Lazar's edge gradient). On a screen wider than 16:9 the room is drawn in a centred
  // area; its left and right edges fade out over a long soft gradient into margins of the room's own deepest tone (a
  // column of colour from the wall down to the floor, measured from the room by tools/edges.mjs into web/edges.js;
  // slightly darker toward the screen edge).
  // The boxes and the UI stay centred in that area. 16:9 and narrower screens are unchanged. Only b2; ?stage=0: off.
  const STAGE = FADE && Q.get('stage') !== '0', SA = +(Q.get('stagea') || 1.85), MT = +(Q.get('mtone') || 130), MFP = +(Q.get('mfp') || 0.115);
  // round 13: the stage is 1.85:1 (critic: a narrower one put the side boxes into the fade), so all three boxes stay
  // in full light with room to spare before the fade; on a screen up to 1.85:1 + 24 px nothing changes
  // critic r2: never narrower than the UI (1500 px zoomed: A's control bar, the header), so on a short wide screen
  // (2000 x 740) the UI stays inside the stage
  const stage = () => { if (!STAGE || phone()) return 0; const W = hero.clientWidth, w = Math.round(Math.max(hero.clientHeight * SA, 1500 * Z())); return w < W - 24 ? w : 0; };
  const KEYS = { christmas: 'xmas' }, keyNow = () => { const w = (hero.getAttribute('aria-label') || '').split(' ')[0].toLowerCase(); return KEYS[w] || w; };
  const mar = el('<div class="l-mar" aria-hidden="true"><i></i><i></i></div>'); if (STAGE) hero.insertBefore(mar, hero.firstChild);
  const EDGES = window.ROOM_EDGES || {}; let marOn = 0, marKey = '';
  function paintMar(k) {
    const e = EDGES[k]; if (!e || k === marKey) return; marKey = k;
    // both margins the same colour (the darker side's, row by row: a sunlit wall made one side cream)
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const dk = e.l.map((c, j) => (lum(c) <= lum(e.r[j]) ? c : e.r[j]));
    // round 13 (critic: near-black margins read as "off", the wall's shading as a radial vignette): the margin is one
    // calm colour, the floor's own hue (its most saturated row in the lower half) at a deep lightness: under half the
    // floor's, between 7 % (Ruby, Onyx) and 22 % (the pale rooms), and very slightly deeper toward the bottom
    const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
      if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; };
    const fl = dk.slice(12).map(hsl), best = fl.reduce((a, c) => (c[1] * Math.min(1, c[2] * 8) > a[1] * Math.min(1, a[2] * 8) ? c : a));
    // critic r2-r3: the floor's lightness, deepened (Ruby, Onyx 13 %; critic r3: a pale room's margin is a light tone of its floor, not grey), and into the page's own night at the foot (no
    // seam beside the watch row); over it a faint continuation of the room's edge colour, fading out into the margin
    const Lf = fl.reduce((a, c) => a + c[2], 0) / fl.length, Lm = Lf > 0.35 ? Lf * 0.78 : Math.max(MT / 1000, Lf * 0.52), S = Math.min(Lf > 0.35 ? 0.22 : 0.7, best[1]);
    const cs = (l) => `hsl(${best[0].toFixed(0)} ${(S * 100).toFixed(0)}% ${(l * 100).toFixed(1)}%)`;
    const rows = (e.l.map((c, j) => [0, 1, 2].map((i) => Math.round((c[i] + e.r[j][i]) / 2))));
    const cont = `linear-gradient(180deg, ${rows.map(([r, g, b], j) => `rgba(${r},${g},${b},.14) ${((j + 0.5) / rows.length * 100).toFixed(1)}%`).join(', ')})`;
    const lay = mar.children[marOn ^ 1];
    lay.style.background = `${cont}, linear-gradient(180deg, ${cs(Lm * 1.04)}, ${cs(Lm)} 50%, ${cs(Lm * 0.8)} 78%, var(--night))`;
    lay.classList.add('on'); mar.children[marOn].classList.remove('on'); marOn ^= 1;
  }
  addEventListener('DOMContentLoaded', () => paintMar(keyNow()));
  let mfOn = 0; const XFADE = Q.get('xfade') === '1';
  const applyMf = () => { const f = mfOn && (XFADE || keyNow() !== 'xmas') ? mfOn : 0; $('#room').style.setProperty('--mf', f + 'px'); };
  new MutationObserver(() => { paintMar(keyNow()); applyMf(); }).observe(hero, { attributes: true, attributeFilter: ['aria-label'] });
  function staged(x0, w) {
    const W = hero.clientWidth, on = w < W - 1 && x0 > 0, frame = $('#room');
    B.classList.toggle('l-staged', on); B.style.setProperty('--stx', on ? x0 + 'px' : '0px'); B.style.setProperty('--stw', on ? w + 'px' : W + 'px');
    // round 13: the header spans the stage, at least 1440 px (zoomed): on a short
    // wide screen (2000 x 740) a narrow stage ran the balance into the price chips; they then reach into the margins
    B.style.setProperty('--sth', on ? Math.max(0, x0 - Math.max(0, (1440 * Z() - w) / 2)) + 'px' : '0px');
    // the fade: round 13, 11.5 % of the stage each side on a smootherstep ramp (layouts.css): the room's light eases
    // out and settles into the margin's deep tone, clear of the side boxes; none in the Christmas room, whose window frost already softens its
    // edges (the frost is never changed; ?xfade=1 fades it too, for comparison)
    mfOn = on ? Math.max(90, Math.round(w * MFP)) : 0; applyMf();
  }

  // ---- round 12: the swatch names (a) as one tooltip on the page, kept inside the screen (inside the bar they
  // were cut by the panel's paint containment)
  if (L === 'a') {
    const tip = el('<div class="l-tip" role="tooltip" aria-hidden="true"></div>'); document.body.appendChild(tip);
    const show = (b) => { const t = b.dataset.tip || b.dataset.name || b.textContent.trim(); tip.textContent = b.dataset.tip || /\$/.test(t) ? t : t + ' · Seasonal'; tip.classList.add('on'); B.classList.add('l-tipon');
      const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 8;
      let x = (r.left + r.right) / 2 - w / 2; x = Math.max(m, Math.min(innerWidth - w - m, x));
      let y = r.top - h - 10; if (y < m) y = r.bottom + 10;
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
    const hide = () => { tip.classList.remove('on'); B.classList.remove('l-tipon'); };
    addEventListener('DOMContentLoaded', () => $$('#row .bx').forEach((b) => { b.removeAttribute('title');
      b.addEventListener('pointerenter', () => show(b)); b.addEventListener('pointerleave', hide);
      b.addEventListener('focus', () => b.matches(':focus-visible') && show(b)); b.addEventListener('blur', hide); b.addEventListener('click', hide); }));
    addEventListener('scroll', hide, { passive: true });
    // a3i: each box style says what it changes (the odds sheet's own words), and each dot carries its name for a
    // screen reader (the tooltip itself is aria-hidden)
    if (A3I) addEventListener('DOMContentLoaded', () => {
      const SUB = { safe: 'More small wins, a lower top prize', normal: 'The balanced spread', high: 'Fewer wins, a much higher top prize' };
      $$('#style button').forEach((b) => { b.dataset.tip = SUB[b.dataset.s] || '';
        b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(b)); b.addEventListener('pointerleave', hide);
        b.addEventListener('focus', () => b.matches(':focus-visible') && show(b)); b.addEventListener('blur', hide); b.addEventListener('click', hide); });
      $$('#row .bx').forEach((b) => { const n = b.dataset.name || b.textContent.trim(); if (n) b.setAttribute('aria-label', /\$/.test(n) ? n.replace(/ \$/, () => ', $') + ' box' : n + ' box, seasonal'); });
    });
  }
  // ---- round 15, a3i: the audit's structure fixes, a3i only -----------------------------------------------------------
  if (BT) B.classList.add('l-h1');   // bt: the page's h1 (the promise) in the outline too (taste: copy-headline)
  if (BT) addEventListener('keydown', (e) => { if (/^(Tab|Arrow|Enter)/.test(e.key)) B.classList.add('l-kbd'); }, { capture: true });   // bt: the key hint after the first key
  if (A3I) addEventListener('DOMContentLoaded', () => {
    // one h1: the page's promise stays in the outline (visually hidden, as .sr) instead of display: none
    B.classList.add('l-h1');
    // the banner comes right after the header in the tab order (it was appended after the bar)
    const ban = $('.l-ban'), tp = $('.top'); if (ban && tp) tp.after(ban);
    // the tabs say what they control
    const cards = $('#cards'); $$('.tabs [role="tab"]').forEach((t, i) => { if (!t.id) t.id = 'l-tab' + i; t.setAttribute('aria-controls', 'cards'); });
    if (cards) { cards.setAttribute('role', 'tabpanel'); const t0 = $('.tabs [role="tab"]'); if (t0) cards.setAttribute('aria-labelledby', t0.id); }
    // the nine dots are one tab stop (the chosen box), arrows move between them, as the Safe / Normal / High radios do
    const row = $('#row'), dots = () => $$('#row .bx');
    const rove = () => dots().forEach((b) => b.tabIndex = b.dataset.cur === '1' ? 0 : -1);
    rove(); new MutationObserver(rove).observe(row, { subtree: true, attributes: true, attributeFilter: ['data-cur'] });
    row.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const d = dots(), i = d.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); e.stopPropagation(); const n = d[(i + (e.key === 'ArrowRight' ? 1 : -1) + d.length) % d.length]; n.tabIndex = 0; d[i].tabIndex = -1; n.focus(); });
  });
  const LAYOUT = window.LAYOUT = { roomQ: COLS ? { cols: '1' } : null, id: L, fade: FADE, band: () => (LAYOUT._b = band()), after, gap: () => (phone() ? 6 : 14 * Z()), stage, staged };
  addEventListener('resize', () => { LAYOUT._b = null; });
})();
