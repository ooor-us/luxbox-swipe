// Swipe-to-open control, Neon Rain direction (task 7). Plain DOM + SVG, no three.js, so any stage can host it.
//   const btn = createButton(slotEl, { version: 'a' | 'b', onCommit(), onState(s) });
//   btn.setBox({ id, name, priceText, price, neon: [colA, colB, colC?], tier: 'cheap' | 'mid' | 'top' }, mix?)
//   btn.frame(dt)  (call every frame)   btn.reset()   btn.destroy()
// Only the drag to the end commits (onCommit); a tap on the control does nothing but a small press.
// Versions:
//   a  Ladder: cheap boxes a light marquee of bulbs along the track; mid boxes softer bulbs with a smooth fill; top
//      boxes no bulbs, a fine neon edge, a sheen and a light that follows the finger.
//   b  Neon tube: the track's outline is a neon tube that lights from the start up to the knob as you drag; cheap boxes
//      with a short neon start-up flicker, top boxes smooth with a gold-white hot point at the finger.
// Nothing escalates per use and nothing refers to odds: the same light on every box of a tier, every time.
import { FAMILY, clamp01, smooth, easeOutCubic } from './timings.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 351, H = 60, R = 30, KN = 40, PAD = 10;           // design units (the kit's slot)
const X0 = PAD + KN / 2, X1 = W - PAD - KN / 2;             // knob centre travel
const B = FAMILY.button;

const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const hexRgb = (h) => { const v = parseInt(h.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const mixHex = (a, b, t) => { const A = hexRgb(a), Bv = hexRgb(b); return `rgb(${A.map((x, i) => Math.round(x + (Bv[i] - x) * t)).join(',')})`; };
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };

// write only when a value changes (most frames change a handful of values, not all ~200)
const CACHE = new WeakMap();
const setA = (e, k, v) => { let c = CACHE.get(e); if (!c) CACHE.set(e, c = {}); if (c[k] !== v) { c[k] = v; e.setAttribute(k, v); } };
const setS = (e, k, v) => { let c = CACHE.get(e); if (!c) CACHE.set(e, c = {}); const kk = 's:' + k; if (c[kk] !== v) { c[kk] = v; e.style[k] = v; } };
let styleDone = false;
function style() {
  if (styleDone) return; styleDone = true;
  const s = document.createElement('style');
  s.textContent = `
  .lbb { position: absolute; inset: 0; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; pointer-events: auto; }
  .lbb .glass { position: absolute; inset: 0; border-radius: ${R}px; background: rgba(20,12,18,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08);
    -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); overflow: hidden; }
  .lbb svg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; pointer-events: none; }
  .lbb .op { transition: opacity .15s ease; }
  .lbb .t { position: absolute; top: 0; height: ${H}px; line-height: ${H}px; margin: 0; white-space: nowrap; color: #F6F0E8; pointer-events: none;
    text-shadow: 0 1px 2px rgba(0,0,0,.55), 0 0 10px rgba(0,0,0,.45); will-change: transform, opacity; }
  .lbb .lbl { font: 500 16px/${H}px 'Arial', system-ui, sans-serif; }
  .lbb .prc { font: 600 17px/${H}px 'Arial', system-ui, sans-serif; }
  .lbb .knob { position: absolute; top: ${PAD}px; left: 0; width: ${KN}px; height: ${KN}px; border-radius: 50%; will-change: transform;
    background: radial-gradient(circle at 34% 26%, #F3DDA0 0%, #DDBB72 34%, #B8893F 78%, #9A7032 100%);
    box-shadow: 0 2px 6px rgba(0,0,0,.5), inset 0 0 0 1.5px #6E4A22, inset 2px 3px 2px -1px rgba(255,248,226,.7), inset 0 -2px 3px rgba(60,38,8,.3); display: grid; place-items: center; }
  .lbb .knob svg { position: static; width: 18px; height: 18px; }
  .lbb .halo { position: absolute; top: ${PAD - 18}px; left: 0; width: ${KN + 36}px; height: ${KN + 36}px; border-radius: 50%; pointer-events: none; opacity: 0; will-change: transform, opacity; }`;
  document.head.appendChild(s);
}

// rounded-rect outline path, inset by d
const outline = (d) => { const r = R - d, x0 = d, y0 = d, x1 = W - d, y1 = H - d;
  return `M ${x0 + r} ${y0} H ${x1 - r} A ${r} ${r} 0 0 1 ${x1 - r} ${y1} H ${x0 + r} A ${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`; };

export function createButton(slot, opts = {}) {
  style();
  const version = opts.version === 'b' ? 'b' : 'a';
  const root = document.createElement('div'); root.className = 'lbb';
  root.setAttribute('role', 'slider'); root.setAttribute('aria-label', 'Swipe to open'); root.setAttribute('aria-valuemin', '0'); root.setAttribute('aria-valuemax', '100');
  const glass = document.createElement('div'); glass.className = 'glass'; root.appendChild(glass);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }); root.appendChild(svg);
  const defs = el('defs', {}, svg);
  const uid = Math.random().toString(36).slice(2, 7);
  // gradients and masks
  const gradLit = el('linearGradient', { id: `g${uid}`, x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  const gs0 = el('stop', { offset: '0' }, gradLit), gs1 = el('stop', { offset: '1' }, gradLit);
  // arrival wipe (version B, f-neon): the arriving box's colour draws along the tube with a hot point at its head
  const wipeG = el('linearGradient', { id: `wg${uid}`, x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  const ws = [0, 1, 2, 3, 4, 5].map(() => el('stop', { offset: '0' }, wipeG));
  const wipeG2 = el('linearGradient', { id: `wd${uid}`, x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);   // cheap: the second dot colour
  const ws2 = [0, 1, 2, 3, 4, 5].map(() => el('stop', { offset: '0' }, wipeG2));
  const maskG = el('linearGradient', { id: `mg${uid}`, x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  const ms0 = el('stop', { offset: '0', 'stop-color': '#fff' }, maskG), ms1 = el('stop', { offset: '0', 'stop-color': '#fff' }, maskG), ms2 = el('stop', { offset: '0', 'stop-color': '#000' }, maskG);
  const mask = el('mask', { id: `m${uid}`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: W + 40, height: H + 40 }, defs);
  el('rect', { x: -20, y: -20, width: W + 40, height: H + 40, fill: `url(#mg${uid})` }, mask);
  const fillG = el('linearGradient', { id: `fg${uid}`, x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  const fs0 = el('stop', { offset: '0', 'stop-color': '#000' }, fillG), fs1 = el('stop', { offset: '0', 'stop-color': '#fff' }, fillG), fs2 = el('stop', { offset: '0', 'stop-color': '#000' }, fillG);
  const fmask = el('mask', { id: `fm${uid}`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: W + 40, height: H + 40 }, defs);
  el('rect', { x: -20, y: -20, width: W + 40, height: H + 40, fill: `url(#fg${uid})` }, fmask);
  const sheenG = el('linearGradient', { id: `sh${uid}`, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': 0 }, sheenG); el('stop', { offset: '.5', 'stop-color': '#fff', 'stop-opacity': 0.16 }, sheenG); el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': 0 }, sheenG);
  const clip = el('clipPath', { id: `c${uid}` }, defs); el('path', { d: outline(0) }, clip);

  // fill under the lit part (kept dark enough for the text)
  const fill = el('rect', { x: 0, y: 0, width: W, height: H, rx: R, fill: `url(#g${uid})`, mask: `url(#fm${uid})`, opacity: 0 }, svg);
  // sheen (top tier, version a)
  const edgeMask = el('mask', { id: `em${uid}`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: W + 40, height: H + 40 }, defs);
  el('path', { d: outline(1.5), fill: 'none', stroke: '#fff', 'stroke-width': 5 }, edgeMask);
  const sheen = el('rect', { x: -120, y: -10, width: 18, height: H + 20, fill: '#FFF1D6', mask: `url(#em${uid})`, opacity: 0 }, svg);
  // tube: dim base, lit glow (wide, faint) and lit core (thin), masked to the left of the knob
  const tubeBase = el('path', { d: outline(1.5), fill: 'none', 'stroke-width': 1.6, opacity: 0 }, svg);
  const tubeDots2 = el('path', { d: outline(1.5), fill: 'none', 'stroke-width': 2.6, 'stroke-dasharray': '0.1 6', 'stroke-dashoffset': 3, 'stroke-linecap': 'round', opacity: 0 }, svg);
  const tubeGlow = el('path', { d: outline(1.5), fill: 'none', stroke: `url(#g${uid})`, 'stroke-width': 7, opacity: 0, mask: `url(#m${uid})`, 'stroke-linejoin': 'round' }, svg);
  const tubeCore = el('path', { d: outline(1.5), fill: 'none', stroke: `url(#g${uid})`, 'stroke-width': 1.8, opacity: 0, mask: `url(#m${uid})` }, svg);
  // bulbs (version a, cheap / mid)
  // bulbs (version a): cheap 25 per edge (~11.5 apart, glow 6), mid 13 per edge (~23 apart, smaller)
  const mkBulbs = (n, rg, rc) => { const a = []; for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    const x = 34 + i * ((W - 68) / (n - 1)), y = row ? H - 5.5 : 5.5;
    const g = el('circle', { cx: x, cy: y, r: rg, opacity: 0 }, svg), c = el('circle', { cx: x, cy: y, r: rc, opacity: 0 }, svg);
    a.push({ x, row, i, g, c, n }); } return a; };
  const bulbsCheap = mkBulbs(25, 3.0, 1.1), bulbsMid = mkBulbs(9, 4.0, 1.5);
  const label = document.createElement('p'); label.className = 't lbl'; label.textContent = 'Swipe to open'; root.appendChild(label);
  const opening = document.createElement('p'); opening.className = 't lbl op'; opening.textContent = 'Opening'; opening.style.opacity = '0'; root.appendChild(opening);
  const price = document.createElement('p'); price.className = 't prc'; root.appendChild(price);
  const halo = document.createElement('div'); halo.className = 'halo'; root.appendChild(halo);
  halo.style.background = 'radial-gradient(circle, rgba(236,200,122,.55) 0%, rgba(217,180,106,.16) 36%, rgba(0,0,0,0) 62%)';
  const gold = document.createElement('div'); gold.className = 'halo'; root.appendChild(gold);
  gold.style.background = 'radial-gradient(circle, rgba(0,0,0,0) 34%, rgba(240,206,130,.9) 40%, rgba(217,180,106,.35) 50%, rgba(0,0,0,0) 66%)';   // a ring just outside the knob
  const knob = document.createElement('div'); knob.className = 'knob';
  knob.innerHTML = '<svg viewBox="0 0 18 18"><path d="M7 4.5 11.5 9 7 13.5" fill="none" stroke="#3A2A12" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  root.appendChild(knob);
  const check = '<svg viewBox="0 0 18 18"><path d="M4.5 9.4 7.6 12.4 13.5 5.8" fill="none" stroke="#3A2A12" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const chev = knob.innerHTML;
  slot.appendChild(root);

  // state
  const S = { p: 0, v: 0, target: 0, drag: false, press: 0, committed: false, commitT: -1, t: 0, idleT: 0, lastUp: -9, box: null, mix: 0, flick: 0, arr: 0, arrFrom: null, arrTo: null,
    labelW: 110, priceW: 40, openW: 64, priceX: null, lblA: 1, checkT: -1 };
  let pid = null, x0 = 0, p0 = 0, scale = 1, lastX = 0, lastT = 0, vel = 0, lastMove = 0;
  const measure = () => { S.labelW = label.offsetWidth || 110; S.priceW = price.offsetWidth || 40; S.openW = opening.offsetWidth || 64; };
  const x1 = () => W - 20 - S.priceW - 14 - KN / 2;   // knob centre at the end of travel: just before the price
  const toP = (clientX) => { const r = root.getBoundingClientRect(); scale = r.width / W || 1; return clamp01(p0 + (clientX - x0) / scale / (x1() - X0)); };

  root.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    if (S.committed) { reset(); return; }   // prototype: a tap on the committed control sets it back
    pid = e.pointerId; root.setPointerCapture(pid); x0 = e.clientX; p0 = S.p; S.drag = true; lastX = e.clientX; lastT = performance.now(); vel = 0;
    opts.onState && opts.onState('down');
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !S.drag) return; e.stopPropagation();
    const now = performance.now(); const dtm = Math.max(1, now - lastT); vel = 0.7 * vel + 0.3 * ((e.clientX - lastX) / scale / (x1() - X0)) / (dtm / 1000); lastX = e.clientX; lastT = now; lastMove = now;
    S.target = S.p = toP(e.clientX);
    if (S.p >= 0.995) commit();
  });
  const up = (e) => {
    if (e.pointerId !== pid) return; e.stopPropagation(); pid = null;
    if (!S.drag) return; S.drag = false; S.lastUp = S.t;
    if (performance.now() - lastMove > 70) vel = 0;   // a finger that stopped before lifting carries no fling (iOS br1)
    if (!S.committed && (S.p > B.commitAt || (S.p > 0.6 && S.p + vel * 0.15 > B.commitAt))) { commit(); S.v = Math.max(0, vel); }
    else if (!S.committed) { S.target = 0; S.v = Math.min(-1.0, vel); opts.onState && opts.onState(S.p > 0.02 ? 'release' : 'tap'); }
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  for (const ev of ['click', 'touchstart']) root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });

  function commit() {
    if (S.committed) return;
    S.committed = true; S.commitT = -1; S.drag = false; S.target = 1; pid = null;   // the open call fires on arrival
  }
  function reset() {
    S.committed = false; S.commitT = -1; S.target = 0; S.p = 0; S.v = 0; S.drag = false; knob.innerHTML = chev; S.priceX = null; S.checkT = -1;
    opts.onState && opts.onState('reset');
  }

  // f-neon: the home swipe's arrival (0..1, finger-driven, reverses on a spring-back) from one box to the next;
  // from/to = { neon, tier }. a = 0 (or no call) is the plain resting tube.
  function setArrival(a, from, to) { S.arr = a > 0.001 && a < 0.999 && from && to ? a : 0; S.arrFrom = from; S.arrTo = to; }
  const dotCol = (b) => (b.tier === 'cheap' ? b.neon[1] : tubeCol(b));
  const tubeCol = (b) => (b.tier === 'top' ? mixHex(desat(b.neon[0], 0.2), desat(b.neon[1], 0.2), 0.5) : b.neon[0]);
  function setBox(box, mix = 0) {
    if (!S.box || S.box.id !== box.id) { price.textContent = box.priceText; S.box = box; measure(); if (S.committed) reset(); }
    S.mix = mix;
  }

  // ---- per frame ---------------------------------------------------------------------------------------------
  const desat = (h, k) => { const [r, g, b] = hexRgb(h), l = 0.3 * r + 0.59 * g + 0.11 * b; const m = (x) => Math.round(x + (l - x) * k);
    return '#' + [m(r), m(g), m(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  function frame(dt) {
    dt = Math.min(dt || 0.016, 0.05); S.t += dt;
    const box = S.box; if (!box) return;
    // spring back with a light overshoot (~3 pt), the family's release
    if (!S.drag) {
      const a = -B.spring * (S.p - S.target) - B.damp * S.v; S.v += a * dt; S.p += S.v * dt;
      if (Math.abs(S.p - S.target) < 0.0005 && Math.abs(S.v) < 0.01) { S.p = S.target; S.v = 0; }
    } else S.v = 0;
    S.press += ((S.drag ? 1 : 0) - S.press) * (1 - Math.exp(-dt / 0.045));   // ~90 ms
    const praw = S.p, p = clamp01(praw);
    const tier = box.tier, top = tier === 'top', cheap = tier === 'cheap', mid = tier === 'mid';
    // top boxes: the neon at ~80 % saturation (restraint reads as premium)
    const A = top ? desat(box.neon[0], 0.2) : box.neon[0], Bc = top ? desat(box.neon[1], 0.2) : box.neon[1], Cc = box.neon[2] && top ? desat(box.neon[2], 0.2) : null;
    if (S.committed && S.commitT < 0 && S.p >= 0.995) {   // the knob has arrived: now it opens (iOS br3)
      S.commitT = S.t; knob.innerHTML = check; S.checkT = S.t;
      opts.onCommit && opts.onCommit(); opts.onState && opts.onState('commit');
    }
    const ct = S.committed && S.commitT >= 0 ? S.t - S.commitT : -1;
    // commit: one gold pulse (80 ms ease-out up, 400 ms down), smaller on cheaper boxes; the neon holds its drag level
    const pulse = ct >= 0 ? (ct < 0.08 ? easeOutCubic(ct / 0.08) : 1 - smooth((ct - 0.08) / 0.4)) * (cheap ? 0.6 : mid ? 0.8 : 1) : 0;
    // arrival: a 4.5-unit catch past the end settling back in 160 ms, with a 60 ms squeeze
    const arrive = ct >= 0 && ct < 0.16 ? Math.sin(Math.PI * ct / 0.16) : 0;
    const squeeze = ct >= 0 && ct < 0.06 ? Math.sin(Math.PI * ct / 0.06) : 0;
    const X1b = W - 20 - S.priceW - 14 - KN / 2;                  // the end of travel: 14 units before the price
    const kx = X0 + (X1b - X0) * praw + 3 * arrive;
    const lit = S.committed && ct >= 0 ? p * (1 - 0.6 * smooth((ct - 0.16) / 0.3)) : p;
    const sc = 1 - 0.09 * S.press;
    const ck = knob.firstElementChild; if (ck) { const c = S.checkT >= 0 ? 0.6 + 0.4 * easeOutCubic((S.t - S.checkT) / 0.14) : 1; setS(ck, 'transform', `scale(${c.toFixed(3)})`); setS(ck, 'opacity', S.checkT >= 0 ? clamp01((S.t - S.checkT) / 0.08).toFixed(3) : '1'); }
    setS(knob, 'transform', `translateX(${(kx - KN / 2).toFixed(2)}px) scale(${(sc * (1 - 0.08 * squeeze)).toFixed(3)}, ${sc.toFixed(3)})`);
    // press halo: gold on every box (the family's gold, as on the tap shudder); the commit pulse is gold too
    setS(halo, 'opacity', (0.42 * S.press).toFixed(3));
    setS(halo, 'transform', `translateX(${(kx - (KN + 36) / 2).toFixed(2)}px)`);
    setS(gold, 'opacity', (0.6 * (pulse > 0 ? pulse / (cheap ? 0.6 : mid ? 0.8 : 1) : 0)).toFixed(3));
    setS(gold, 'transform', `translateX(${(kx - (KN + 36) / 2).toFixed(2)}px) scale(${(1 + 0.25 * (1 - pulse)).toFixed(3)})`);

    // text: the price never moves (it is where the knob goes); the label sits right of the knob, fades out over the 30
    // units before its right edge comes within 12 of the price (fully gone at 12), and fades back in over ~120 ms
    const prX = W - 20 - S.priceW;
    setS(price, 'transform', `translateX(${prX.toFixed(1)}px)`);
    // the label rides just right of the knob, fully readable, and steps out (~80 ms) only when it would reach the price
    const lblX = Math.max(PAD + KN + 14, kx + KN / 2 + 12), cut = (lblX + S.labelW + 12) - prX;
    // fully readable until the knob reaches it, then out in ~80 ms (a step, never half-visible or a word fragment)
    const want = S.committed || cut > 0 ? 0 : 1;
    S.lblA += (want - S.lblA) * (1 - Math.exp(-dt / (want ? 0.06 : 0.025)));
    setS(label, 'transform', `translateX(${lblX.toFixed(1)}px)`); setS(label, 'opacity', S.lblA.toFixed(3));
    setS(opening, 'transform', `translateX(${(kx - KN / 2 - 12 - S.openW).toFixed(1)}px)`);
    setS(opening, 'opacity', S.committed && ct > 0.05 ? '1' : '0');
    setA(root, 'aria-valuenow', String(Math.round(p * 100)));

    setA(gs0, 'stop-color', A); setA(gs1, 'stop-color', Cc || Bc);
    // masks: the light reaches the knob and stops there, also when committed (the commit adds no neon)
    setA(ms1, 'offset', clamp01((kx - 18) / W).toFixed(4)); setA(ms2, 'offset', clamp01((kx + 6) / W).toFixed(4));
    setA(fs1, 'offset', clamp01((kx - 14) / W).toFixed(4)); setA(fs2, 'offset', clamp01((kx + 4) / W).toFixed(4));

    // idle life, only at rest, never a constant flash
    const atRest = !S.drag && p < 0.002 && !S.committed;
    if (atRest) S.idleT += dt; else S.idleT = 0;
    const per = top ? B.idleTop : B.idleCheap, ip = (S.idleT % per) / per;
    const pass = atRest && !S.arr && S.idleT > 1.0 ? clamp01((ip - 0.55) / 0.45) : -1;
    const breathe = 0.5 + 0.5 * Math.sin(S.t * 2 * Math.PI / 3.0);   // 3 s

    const activeBulbs = version === 'a' && !top ? (cheap ? bulbsCheap : bulbsMid) : null;   // only the unused set is zeroed
    for (const b of [...bulbsCheap, ...bulbsMid]) if (!activeBulbs || !activeBulbs.includes(b)) { setA(b.g, 'opacity', '0'); setA(b.c, 'opacity', '0'); }
    if (version === 'a') {
      setA(tubeBase, 'stroke-dasharray', 'none'); setA(tubeCore, 'stroke-dasharray', 'none');
      setA(fill, 'opacity', (lit * (top ? 0.12 : cheap ? 0.1 : 0.08)).toFixed(3));   // clean ramp, max 0.12
      setA(tubeBase, 'stroke', mixHex(A, Bc, 0.5)); setA(tubeBase, 'stroke-width', top ? '1.5' : '1');
      setA(tubeBase, 'opacity', top ? '0.42' : mid ? (0.14 + 0.06 * breathe).toFixed(3) : '0');
      setA(tubeCore, 'stroke-width', top ? '1.5' : '1');
      setA(tubeGlow, 'opacity', top ? (0.12 + 0.18 * lit).toFixed(3) : '0');
      setA(tubeCore, 'opacity', top ? (0.45 + 0.4 * lit).toFixed(3) : mid ? (0.55 * lit).toFixed(3) : '0');
      if (top) {
        const sx = pass >= 0 ? -40 + (W + 80) * easeOutCubic(pass) : kx - 12;
        setA(sheen, 'x', sx.toFixed(1)); setA(sheen, 'fill', pass >= 0 ? '#FFFFFF' : '#E8C47A');
        setA(sheen, 'opacity', (pass >= 0 ? 0.12 * Math.sin(Math.PI * pass) : 0.5 * S.press * (S.committed ? 0 : 1)).toFixed(3));
      } else setA(sheen, 'opacity', '0');
      if (!top) {
        const set = cheap ? bulbsCheap : bulbsMid, NB = set[0].n;
        const chase = cheap && !S.committed ? S.t * 6 : 0;
        const settle = S.committed ? smooth((ct - 0.3) / 0.3) : 0;   // after the commit the bulbs go back to their base
        for (const b of set) {
          const on = b.x < kx - 8;
          const base = cheap ? (S.drag || p > 0.002 ? 0.2 : 0.35) : 0.38 + 0.12 * breathe;   // ahead of the knob dimmer while dragging
          let a = base;
          if (on) a = cheap ? ((Math.floor(b.i - chase) % 3 + 3) % 3 === 0 ? 0.95 : 0.65) : 0.8;
          if (S.committed) a = Math.min(a, 0.7) * (1 - settle) + (cheap ? 0.35 : base) * settle;
          if (pass >= 0 && cheap && b.row === 0) { const d = pass * (NB + 3) - b.i; if (d >= 0 && d < 4) a = Math.max(a, 1 - d * 0.2); }
          const col = cheap ? ((b.i + b.row) % 2 ? A : Bc) : A;   // mid: one colour
          setA(b.g, 'fill', col); setA(b.c, 'fill', on && !S.committed ? '#FFF4E2' : col);
          setA(b.g, 'opacity', (a * 0.55).toFixed(3)); setA(b.c, 'opacity', a.toFixed(3));
        }
      }
    } else {
      setA(sheen, 'opacity', '0');
      // tiers at rest: cheap a dashed marquee tube creeping slowly, mid a lit tube in the box colour breathing, top a
      // soft desaturated tube with a glimmer
      if (cheap) { setA(tubeBase, 'stroke-dasharray', '0.1 6'); setA(tubeCore, 'stroke-dasharray', '0.1 6'); setA(tubeBase, 'stroke-linecap', 'round'); setA(tubeCore, 'stroke-linecap', 'round'); setA(tubeDots2, 'opacity', (cheap ? 0.5 : 0).toFixed(2)); }
      else { setA(tubeBase, 'stroke-dasharray', 'none'); setA(tubeCore, 'stroke-dasharray', 'none'); setA(tubeBase, 'stroke-linecap', 'butt'); setA(tubeCore, 'stroke-linecap', 'butt'); setA(tubeDots2, 'opacity', '0'); }
      setA(tubeDots2, 'stroke', Bc);
      setA(tubeBase, 'stroke-width', top ? '1.5' : cheap ? '2.6' : '1'); setA(tubeCore, 'stroke-width', top ? '1.5' : cheap ? '2.6' : '1');
      setA(tubeBase, 'stroke', cheap || mid ? A : mixHex(A, Bc, 0.5));
      const restOp = cheap ? 0.5 : mid ? 0.32 + 0.1 * breathe : 0.5 + 0.08 * (atRest ? Math.sin(S.idleT * 2 * Math.PI / 4.2) * 0.5 + 0.5 : 1);
      setA(tubeBase, 'opacity', restOp.toFixed(3));
      // arrival: a colour wipe from the right (where the next box enters) in step with the arriving box's own neon, a hot point at its head; at both
      // ends it is exactly the resting tube of the box on screen, so nothing pops when the swipe settles or springs back
      const wipe = S.arr > 0 && atRest && version === 'b';
      if (wipe) {
        const a = S.arr, x = 1 - a, head = Math.sin(Math.PI * a), cT = tubeCol(S.arrTo), cF = tubeCol(S.arrFrom);
        const offs = [0, Math.max(0, x - 0.02), x, x, Math.min(1, x + 0.06), 1];
        const cols = [cF, cF, cF, mixHex(cT, '#FFFFFF', 0.55), cT, cT];
        ws.forEach((st, k) => { setA(st, 'offset', offs[k].toFixed(4)); setA(st, 'stop-color', cols[k]); });
        setA(tubeBase, 'stroke', `url(#wg${uid})`);
        setA(tubeBase, 'opacity', Math.min(1, restOp + 0.4 * head).toFixed(3));
        const dT = dotCol(S.arrTo), dF = dotCol(S.arrFrom), cols2 = [dF, dF, dF, mixHex(dT, '#FFFFFF', 0.55), dT, dT];
        ws2.forEach((st, k) => { setA(st, 'offset', offs[k].toFixed(4)); setA(st, 'stop-color', cols2[k]); });
        setA(tubeDots2, 'stroke', `url(#wd${uid})`);
      }
      if (S.drag && S.flick === 0 && p > 0.03) S.flick = 0.0001;
      if (!S.drag && p < 0.01) S.flick = 0;
      let fl = 1;
      if (cheap && S.flick > 0 && S.flick < 0.12) { S.flick += dt; const f = S.flick; fl = f < 0.03 ? 0.3 : f < 0.06 ? 1 : f < 0.09 ? 0.45 : 1; }
      else if (S.flick > 0) S.flick += dt;
      const litA = smooth(lit / 0.05) * fl * (top ? 0.4 + 0.6 * Math.max(S.press, S.committed ? 1 : 0) : 1);
      setA(tubeGlow, 'opacity', (litA * (top ? 0.34 : mid ? 0 : 0.3)).toFixed(3));
      setA(tubeCore, 'opacity', (litA * 0.9).toFixed(3));
      setA(fill, 'opacity', (lit * (top ? 0.12 : 0.08) * fl).toFixed(3));
      setA(ms0, 'stop-color', top && pass >= 0 ? '#000' : '#fff'); setA(ms0, 'offset', top && pass >= 0 ? clamp01(pass - 0.08).toFixed(4) : '0');
      if (top && pass >= 0) { setA(ms1, 'offset', clamp01(pass - 0.03).toFixed(4)); setA(ms2, 'offset', clamp01(pass + 0.02).toFixed(4));
        setA(tubeCore, 'opacity', (0.5 * Math.sin(Math.PI * pass)).toFixed(3)); setA(tubeGlow, 'opacity', (0.16 * Math.sin(Math.PI * pass)).toFixed(3)); }
    }
  }

  return {
    el: root, setBox, setArrival, frame, reset, commit,
    get state() { return { p: S.p, drag: S.drag, committed: S.committed }; },
    // tools: hold a drag position (0..1) without a finger, or null to release
    hold(v) { if (v == null) { S.drag = false; S.target = 0; } else { S.drag = true; S.p = S.target = clamp01(v); S.press = 1; } },
    destroy() { root.remove(); },
  };
}

// Neon pairs from the approved Neon Rain stills (Figma 21.5/21.6, f-neon/concepts/m3-sheet.jpg). Keyed by the box's
// colour key: Cherry and Citrine have no campaign IDs yet (f-neon NOTES); the six known boxes also match by ID.
export const NEON = {
  cherry: ['#FF2E7E', '#2AE6FF'],
  citrine: ['#9A4DFF', '#FFB51E'],
  ivory: ['#FF5FB2', '#3EF0DE'],
  rosewood: ['#FF8A5C', '#1FD3C4'],
  gilded: ['#71C9FF', '#F2D08C'],
  emerald: ['#2EE88A', '#E9C46C', '#C9FF33'],
  amethyst: ['#8B3DFF', '#FF45D2', '#FFC27A'],
  obsidian: ['#86BEFF', '#E9A84C', '#8C4DFF'],
};
const ID_KEY = { 'box-pine-50': 'ivory', 'box-silver-100': 'rosewood', 'box-steam-200': 'gilded', 'box-gilded-400': 'emerald', 'box-ice-1000': 'amethyst', 'box-obsidian-2500': 'obsidian' };
export const neonFor = (id, key) => NEON[ID_KEY[id]] || NEON[key] || ['#FFB35C', '#5CE1FF'];
export const tierFor = (price) => (price <= 5 ? 'cheap' : price < 400 ? 'mid' : 'top');
