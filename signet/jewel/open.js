// Jewelry box prototypes: the lid opens on the swipe-to-open commit. Added to the theme COPIES by build_mobile.py.
// The theme pages say "prototype: nothing opens"; for the jewelry boxes the team wants to see the lid work, so on
// fw:open the hero box's lid swings up about its hinge (the Lid node sits on the hinge, as on the watch box), holds
// while the prize would show, and closes again: Keep/Sell would end the prize and close the box. The pose is applied
// just before every draw (the page's own motion code may also pose the lid during a hop).
// lid angle when open: the Capsule's curved shell stops at 80 degrees (it shows its curve and clears the top of the
// screen), the Ecrin's flat lid at 95
const OPEN_OF = (b) => (/capsule/.test((b.row && b.row.glb) || '') ? 80 : 95) * Math.PI / 180;
const T_OPEN = 0.95, T_HOLD = 2.4, T_CLOSE = 0.75, T_DELAY = 0.12;

const ready = () => new Promise((r) => { const t = () => (window.__jw && window.__jw.renderer ? r(window.__jw) : setTimeout(t, 120)); t(); });
const ctx = await ready();
const T = ctx.THREE, Z = new T.Vector3(0, 0, 1), q = new T.Quaternion();
const runs = new Map();

// open: quick start, a soft settle past the stop and back (a hinge with a little spring); close: eased, a tiny bounce on the seat
const easeOutBack = (x) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeInCubic = (x) => x * x * x;
function amount(t) {
  if (t < T_DELAY) return 0;
  t -= T_DELAY;
  if (t < T_OPEN) return easeOutBack(t / T_OPEN);
  t -= T_OPEN;
  if (t < T_HOLD) return 1;
  t -= T_HOLD;
  if (t < T_CLOSE) return 1 - easeInCubic(t / T_CLOSE);
  t -= T_CLOSE;
  if (t < 0.18) return 0.018 * Math.sin(Math.PI * t / 0.18);   // seats with a soft tap
  return -1;   // done
}

function start(id) {
  const b = ctx.box ? ctx.box(id) : null;
  if (!b || !b.lid) return;
  const prev = runs.get(b.id);
  if (prev) return;   // one opening at a time: a second commit while it plays does nothing
  runs.set(b.id, { b, t0: performance.now(), q0: b.lid.quaternion.clone(), open: OPEN_OF(b) });
}
addEventListener('fw:open', (e) => start(e.detail && e.detail.id));
// the host page's "Open the box" button opens the box in front
let hero = null;
window.__jwOpen = () => { if (hero) start(hero); };

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function pose() {
  const now = performance.now();
  for (const [id, r] of runs) {
    const k = amount((now - r.t0) / 1000);
    if (k < 0) { r.b.lid.quaternion.copy(r.q0); runs.delete(id); continue; }
    q.setFromAxisAngle(Z, r.open * (reduce ? (k > 0.5 ? 1 : 0) : k));
    r.b.lid.quaternion.copy(q).multiply(r.q0);
  }
}
const render = ctx.renderer.render.bind(ctx.renderer);
// window.__jwPaused: the host page keeps every theme x box loaded at once and shows one; the hidden ones skip drawing
// (their canvas keeps its last frame) so only the phone on screen costs GPU time
// window.__jwSlow: draws over 40 ms (a check reads them to find what freezes the page while the hidden phones load)
window.__jwSlow = []; let nDraw = 0;
// Warm-up without blocking: the first frames after this script starts only hand each draw (its scene, camera and the render
// target set at that moment, which is what a shader depends on) to compileAsync and draw nothing; the page draws once all
// of those shaders are ready (window.__jwWarmed, the host waits for it). The page's own pre-warm misses the passes its loop
// adds (reflection, render targets), and their first real draw froze the whole page for about 1.5 s while a hidden phone
// loaded behind the visible one.
let warming = !!ctx.renderer.compileAsync; const warmJobs = [];
window.__jwWarmed = !warming;
if (warming) {
  let n = 0; const tick = () => { if (++n < 4) { requestAnimationFrame(tick); return; }
    Promise.all(warmJobs).then(() => { warming = false; window.__jwWarmed = true; }); };
  requestAnimationFrame(tick);
}
ctx.renderer.render = (s, c) => { if (warming) { warmJobs.push(ctx.renderer.compileAsync(s, c).catch(() => {})); return; }
  if (window.__jwPaused) return; if (runs.size) pose(); const t = performance.now(); const r = render(s, c); const ms = performance.now() - t; nDraw++;
  if (ms > 40 && window.__jwSlow.length < 50) window.__jwSlow.push({ ms: Math.round(ms), draw: nDraw, at: Math.round(t), target: c && c.isCamera ? (ctx.renderer.getRenderTarget() ? 'rt' : 'screen') : '?' }); return r; };
// which box is the hero: the one nearest the middle of the screen (the ring turns boxes away to the sides)
{ const v = new T.Vector3();
  setInterval(() => { let best = null, bd = 1e9;
    for (const b of ctx.boxes) { if (!b.root || !b.root.visible) continue; b.root.getWorldPosition(v); v.project(ctx.camera);
      const d = Math.abs(v.x) + (v.z > 1 ? 9 : 0); if (d < bd) { bd = d; best = b.id; } }
    hero = best; }, 150); }
window.__jwState = () => ({ hero, opening: [...runs.keys()] });

// The rooms' contact shadow under each box is a decal baked for the watch box's footprint (about 2.7 deep x 2.2 wide).
// The jewelry boxes are shallower, so the decal's dark core showed in front of them: fit each decal to its own box.
{ const WATCH = { d: 2.70, w: 2.18 };
  const decals = ctx.scene.children.filter((o) => o.isMesh && o.renderOrder === 1 && o.material && o.material.uniforms && o.material.uniforms.uOpacity);
  if (decals.length === ctx.boxes.length) ctx.boxes.forEach((b, i) => {
    if (!b.root) return;
    const q0 = b.root.quaternion.clone(), p0 = b.root.position.clone(); b.root.quaternion.identity(); b.root.position.set(0, 0, 0); b.root.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(b.base || b.root); b.root.quaternion.copy(q0); b.root.position.copy(p0); b.root.updateMatrixWorld(true);
    const d = bb.max.x - bb.min.x, w = bb.max.z - bb.min.z;
    decals[i].scale.set(Math.min(1, d / WATCH.d) * 0.98, 1, Math.min(1.25, w / WATCH.w) * 0.98);
  });
  window.__jwDecals = decals.length; }
