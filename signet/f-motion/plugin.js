// f-motion plug-in for f-world (CONTRACT.md v1). Milestone 1: eight tap-jump options.
//
// Product contract: a tap animates the box and never opens it. Nothing here calls ctx.requestOpen.
// Options are the row field `jump` (a..h, see jumps.js). '' or 'none' = no jump: with no jump on any row this
// plug-in adds nothing to the scene, so World's own page is unchanged.
//
// URL switches (all optional):
//   ?jump=d                     option for every box (World's override; or jump.<id>=d per box)
//   ?autohop=0                  no automatic hops (arrival hop and the hop every 5 s at rest)
//   ?fasttap=queue|restart|ignore   a tap while the box is in the air: queue one more jump (default), start the
//                               next jump at once from where it is, or ignore it
//   ?swipetap=ignore|after      a tap while the boxes are still moving: ignore (default) or play once they settle
//   ?mpick=0                    hide the option picker
import { FAMILY, clamp01, smooth, easeOutCubic, easeInOutSine, bell, decay, flash, damped, heightAt, airTime } from './timings.js';
import { JUMPS, ORDER } from './jumps.js';
import { createFx } from './fx.js';
import { createButton, neonFor, tierFor } from './button.js';

// ---- swipe-to-open button (task 7): row field `button` ('a' | 'b'; '' = World's temporary control) ----------------
let btn = null, btnBox = null, btnVersion = '';
const btnOf = (b) => { const v = (b && b.settings.button || '').trim().toLowerCase(); return v === 'a' || v === 'b' ? v : ''; };
function mountButton(ctx, v) {
  if (btn) btn.destroy();
  btnVersion = v; btnBox = null;
  if (!v) { btn = null; ctx.ui.control.hideTemporary(false); return; }
  ctx.ui.control.hideTemporary(true);
  btn = createButton(ctx.ui.control.slot, { version: v, onCommit() { if (btnBox) ctx.requestOpen(btnBox); } });   // only the drag to the end opens
}
// the button's neon: ?neon.<id>=key, else the stage's own window colours (f-neon passes [colour 1, colour 2, accent]
// in colours.neon), else the Neon Rain table (f-world)
function btnNeon(r) {
  const nk = C.Q.get('neon.' + r.id);
  if (nk) return neonFor('', nk);
  const n = r.colours && r.colours.neon;
  return Array.isArray(n) && n.length >= 2 ? n : neonFor(r.id, r.key);
}
function updateButton(s) {
  if (!btn) return;
  const r = C.box(s.hero); if (!r) return;
  if (btnBox !== r.id) { btnBox = r.id; btn.setBox({ id: r.id, name: r.row.name, price: r.row.price, priceText: '$' + Number(r.row.price).toLocaleString('en-US'),
    neon: btnNeon(r), tier: tierFor(r.row.price) }); }
  // f-neon: light the tube in step with the arriving box's signature (optional; absent on f-world)
  const ns = typeof C.neonState === 'function' ? C.neonState() : (window.__fneon && window.__fneon.neon && window.__fneon.neon.S);
  if (ns && typeof ns.arrive === 'number' && C.boxes[ns.i] && C.boxes[ns.j]) {
    const from = C.boxes[ns.i], to = C.boxes[ns.j];
    btn.setArrival(ns.arrive, { neon: btnNeon(from), tier: tierFor(from.row.price) }, { neon: btnNeon(to), tier: tierFor(to.row.price) });
  } else btn.setArrival(0);
  btn.frame(s.dt || 1 / 60);
}

let decals = [];
let prewarm = false;
let C = null, T = null, fx = null, picker = null, styleEl = null;
let enabled = false;
const per = new Map();   // box id -> jump state
const OPT = {};
const M = {};            // scratch math objects

const optOf = (b) => { const k = (b.settings.jump || '').trim().toLowerCase(); return JUMPS[k] ? k : null; };
// the auto hop's reaction for a box: the top-box idle at or above the price threshold, else the idle, else the tap reaction
const idleOf = (b) => (OPT.idleTop && (+b.row.price || 0) >= OPT.topMin ? OPT.idleTop : OPT.idle) || optOf(b);

export function mount(ctx) {
  C = ctx; T = ctx.THREE;
  const bv = btnOf(ctx.boxes.find(btnOf)); if (bv) mountButton(ctx, bv);
  window.__btn = { get btn() { return btn; } };
  C = ctx; T = ctx.THREE;
  const Q = ctx.Q;
  // idle (2026-11-23): the auto hop plays its own reaction (?idle=e), and boxes priced at or above ?topmin (default
  // 1000: Amethyst, Onyx) play ?idletop (t, u, v); without them the auto hop plays the tap reaction, as before
  OPT.idle = JUMPS[Q.get('idle')] ? Q.get('idle') : null; OPT.idleTop = JUMPS[Q.get('idletop')] ? Q.get('idletop') : null;
  OPT.topMin = Q.has('topmin') ? +Q.get('topmin') : 1000;
  OPT.auto = Q.get('autohop') === '1';   // off by default (the team 2026-11-11: no unnecessary motion); ?autohop=1 brings it back
  OPT.fast = ['queue', 'restart', 'ignore'].includes(Q.get('fasttap')) ? Q.get('fasttap') : 'queue';
  OPT.shadow = ['follow', 'freeze', 'hard'].includes(Q.get('mshadow')) ? Q.get('mshadow') : 'follow';
  OPT.swipe = Q.get('swipetap') === 'after' ? 'after' : 'ignore';
  enabled = ctx.boxes.some(optOf);
  window.__motion = { enabled, opt: OPT, per, jumps: JUMPS, log: [], get fx() { return fx; } };
  // live switch for an embedding page (tap-all, 2026-11-20): no reload when the reaction changes
  window.__motion.setJump = setJump; window.__motion.setAuto = (on) => { OPT.auto = !!on; };
  window.__motion.setIdle = (k, top) => { OPT.idle = JUMPS[k] ? k : null; OPT.idleTop = JUMPS[top] ? top : null; };
  window.__motion.idleOf = (b) => idleOf(b || (per.get(lastHero) || per.values().next().value).b);
  if (!enabled) return;
  Object.assign(M, { m0: new T.Matrix4(), d: new T.Matrix4(), tmp: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(0, 0, 0, 'YXZ'),
    v: new T.Vector3(), v2: new T.Vector3(), s: new T.Vector3(), p: new T.Vector3(), zAxis: new T.Vector3(0, 0, 1), yAxis: new T.Vector3(0, 1, 0), w: new T.Matrix4(), qa: new T.Quaternion(), qb: new T.Quaternion() });
  fx = createFx(T, ctx.scene);
  for (const b of ctx.boxes) {
    const bb = new T.Box3();
    if (b.base && b.base.geometry) { b.base.geometry.computeBoundingBox(); bb.copy(b.base.geometry.boundingBox).applyMatrix4(b.base.matrix); }
    else bb.setFromObject(b.root);
    const hinge = b.lid ? b.lid.position.clone() : new T.Vector3(bb.min.x, 0.38, 0);
    // lid parts that are not children of the lid (wordmarks parented to the base) turn with it about the hinge
    const extra = (b.lidParts || []).filter((o) => o !== b.lid && !isUnder(o, b.lid)).map((o) => ({ o, p: o.position.clone(), q: o.quaternion.clone() }));
    const cover = (b.clasp || []).find((o) => o.name === 'LOCK_cover') || null;
    const top = new T.Box3().setFromObject(b.root).max.y - b.root.position.y;   // the closed box's top (bb is the base only)
    // the brass corner caps (idle u), box-local centres in the order front left, front right, back left, back right
    const caps = []; b.root.updateMatrixWorld(true); const inv = b.root.matrixWorld.clone().invert();
    for (const nm of ['FL', 'FR', 'BL', 'BR']) { let o = null; b.root.traverse((x) => { if (!o && x.isMesh && x.name.startsWith('Corner_Cap_' + nm + '_fold')) o = x; });
      if (o) { o.geometry.computeBoundingBox(); caps.push(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv).getCenter(new T.Vector3())); } }
    per.set(b.id, {
      b, bb, hinge, extra, floorY: bb.min.y, centre: new T.Vector3((bb.min.x + bb.max.x) / 2, 0, (bb.min.z + bb.max.z) / 2),
      foot: new T.Vector2((bb.max.x - bb.min.x) / 2, (bb.max.z - bb.min.z) / 2),
      lid0: b.lid ? { p: b.lid.position.clone(), q: b.lid.quaternion.clone() } : null,
      cover, cover0: cover ? cover.quaternion.clone() : null,
      clasp: new T.Vector3(bb.max.x + 0.02, 0.36, 0), top, caps: caps.length === 4 ? caps : null,
      // jump state
      on: false, t: 0, level: 0, h: 0, auto: false, queued: 0, dir: 1, n: 0, lastLand: -99, spec: null, tl: null, touched: false,
    });
  }
  // World's contact decals (soft dark footprint under each box), created in box order by look.js. CONTRACT v1 has no
  // handle for them; we only scale their opacity down while a box is in the air (World resets it every frame).
  decals = ctx.scene.children.filter((o) => o.isMesh && o.renderOrder === 1 && o.material && o.material.uniforms && o.material.uniforms.uOpacity);
  if (decals.length !== ctx.boxes.length) decals = [];
  // the seam band follows whichever box jumps; built from the first box (all six share the model)
  const p0 = per.get(ctx.boxes[0].id);
  fx.buildSeam(p0.bb, p0.hinge.y);
  // show every effect (at zero strength) through World's pre-warm compile, so the first tap compiles nothing
  ctx.scene.add(fx.seam);   // compiled during World's pre-warm without joining any box (as a child of box 0 it was swept into that box's material handling: a broad band on Ivory)
  for (const o of [fx.floor, fx.blob, fx.dust, fx.glint, fx.seam]) o.visible = true;
  fx.light.intensity = 0.0001;
  prewarm = true;
  if (Q.get('mpick') !== '0' && Q.get('tag') !== '0') buildPicker();
}

// switch every box to reaction k at once (the picker and window.__motion.setJump)
function setJump(k) {
  if (!JUMPS[k] || !C) return;
  for (const bx of C.boxes) bx.settings.jump = k;
  for (const J of per.values()) { if (J.on) { J.on = false; restPose(J); } }
  if (fx) fx.reset();
}

function isUnder(o, root) { let p = o.parent; while (p) { if (p === root) return true; p = p.parent; } return false; }

// ---- timeline -------------------------------------------------------------------------------------------------
function plan(J, spec, level, auto) {
  if (spec.react) { const d = spec.react.dur; return { h: 0, antic: 0, air: 0, land: 0, rh: 0, rair: 0, takeoff: 0, landAt: 0, reAt: spec.react.reAt, end: d, fxEnd: d + 0.3 }; }   // p, q (18 Nov)
  if (spec.shake) {   // no-jump reactions (m, n): the box stays on the table; the same on every tap
    const d = spec.shake.dur;
    return { h: 0, antic: 0, air: 0, land: 0, rh: 0, rair: 0, takeoff: 0, landAt: 0, reAt: d, end: d, fxEnd: d + 0.15 };
  }
  const h = heightAt(spec.h1, spec.h5, level) * (auto ? FAMILY.auto.scale : 1);
  const G = spec.gravity || FAMILY.gravity, at = (x) => 2 * Math.sqrt(2 * x / G);
  const antic = FAMILY.antic * (spec.antic || 1), air = at(h), land = FAMILY.land;
  const rh = level >= 4 && !auto ? 0 : h * FAMILY.rebound, rair = rh > 0 ? at(rh) : 0;
  const tl = { h, antic, air, land, rh, rair, takeoff: antic, landAt: antic + air, reAt: antic + air + land, end: antic + air + land + rair + FAMILY.settle + 0.25 };
  tl.fxEnd = tl.landAt + FAMILY.fxFade * 2.2 + 0.2 + (spec.fxTail || 0);   // idle extras (t, u, v) outlive the seam light
  return tl;
}

function start(J, level, auto, now) {
  J.spec = JUMPS[auto ? idleOf(J.b) : optOf(J.b)];
  J.moteSet = false;
  J.level = level; J.auto = auto; J.t = 0; J.on = true; J.nudgeT = null; J.skipPress = false; J.noGlow = false; J.n++; J.dir = J.n % 2 ? 1 : -1;
  J.tl = plan(J, J.spec, level, auto);
  if (J.spec.react && (J.fxT == null || J.fxT >= 0.9 || J.fxIdle)) { J.fxT = 0; J.fxIdle = false; }
  J.started = now;
  window.__motion.log.push({ id: J.b.id, level, auto, t: +now.toFixed(3) });
  if (window.__motion.log.length > 60) window.__motion.log.shift();
}

// Pose at time t of the current jump: lift (m), squash (y scale), twist, roll, pitch, lid angle, clasp angle.
// No-jump pose (m, n; the team 2026-11-11: "a heavy, expensive object reacting, not a toy bouncing").
// m Shudder: a small press into the table, then a short, low, damped shudder (twist and a millimetre slide), the lid
// trembling on its hairline, the clasp ticking and catching the light. (n Settle removed again 2026-11-20.)
// glow (critics mn2): eases up with no flat hold, then a long, slow decay
function shakeEnv(S, t) { const a = S.glowAt, u = t - a; if (u <= 0) return 0; return easeOutCubic(u / S.glowIn) * (1 - easeInOutSine((u - S.glowIn - S.glowHold) / S.glowOut)); }
// cubic Hermite through keys [[t, value, slope], ...]; 0 outside
function hermite(K, t) {
  if (t <= K[0][0] || t >= K[K.length - 1][0]) return 0;
  let i = 0; while (t > K[i + 1][0]) i++;
  const [t0, p0, m0] = K[i], [t1, p1, m1] = K[i + 1], h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * m1;
}
function shakePose(J, t, out) {
  const S = J.spec.shake, k = J.auto ? 0.6 : 1, w = t - S.delay;
  // anticipation (motion mn1): ease into the press, dwell, then release into the movement
  // the press starts on the tap's own frame, fast then easing (iOS mn1: answer within 1-2 frames), then a short dwell
  const pe = (J.skipPress ? 0 : 1) * easeOutCubic(t / S.pressIn) * (1 + (S.pressCreep || 0) * smooth((t - S.pressIn) / (S.pressHold || 1e-3))) * (1 - (S.mode === 'settle' ? smooth : easeInOutSine)((t - S.pressIn - (S.pressHold || 0)) / S.pressOut));
  let sy = 1 - S.press * k * pe, tw = 0, dz = 0, clasp = 0, roll = 0;
  if (S.mode === 'beats') {
    // (motion m1) two keyed, heavy beats and a smooth settle: the box rocks on its bottom edge (roll about the edge that
    // stays down), a little twist for life, a small slide; no third reversal
    const v = hermite(S.keys, t);
    roll = S.roll * k * v; tw = S.yaw * k * v; dz = S.slide * k * v;
  } else if (S.mode === 'settle') {
    tw = S.yaw * k * Math.sin(2 * Math.PI * S.hz * Math.max(0, w)) * decay(w, S.len) * smooth(w / 0.06);
    // (motion mn3) a visible settle late in the sway
    if (S.settle) sy = Math.min(sy, 1 - S.settle * k * bell(clamp01((t - S.settleAt) / S.settleLen)));
    roll = S.roll * k * Math.sin(2 * Math.PI * S.hz * Math.max(0, w) + 1.2) * decay(w, S.len) * smooth(w / 0.06);
  } else {
    // (motion mn3) the box takes a moment to get going: beat 1 at ~70 % of beat 2, then a slow decay
    const ramp = (S.ramp0 ?? 0.6) + (1 - (S.ramp0 ?? 0.6)) * smooth(w / (0.75 / S.hz));
    // (motion q1) a heavy object stops by friction: after the main beats the motion is damped out, no ringing tail
    const stop = S.stopAt ? 1 - smooth((t - S.stopAt) / S.stopLen) : 1;
    const attack = smooth(w / 0.035);   // eases into the first beat over ~2 frames (iOS q1: no single-frame kick)
    tw = S.yaw * k * damped(w, S.hz, S.len) * ramp * stop * attack;
    dz = S.slide * k * damped(w + 0.012, S.hz, S.len) * ramp * stop * attack;
  }
  clasp = S.clasp * k * damped(w - 0.03, S.claspHz || S.hz * 1.35, S.claspLen || S.len * 0.8);   // the clasp ticks on its own, lagging the body
  // the lid rises with the light and is closed ~100 ms before the light has gone (iOS mn2: no snap, light outlasts the lid)
  const e0 = shakeEnv(S, t), e = t < S.glowAt + S.glowIn ? e0 : shakeEnv(S, t + 0.1);
  const trem = S.tremble ? S.tremble * k * Math.abs(damped(w - 0.02, S.trembleHz, S.len * 0.7)) : 0;
  const lid = S.crack * k * e + trem;
  // (iOS mn2) a heavy box doesn't squash: the press is a slight sink and a forward lean, the shape unchanged
  const pr = (1 - sy) / Math.max(1e-6, S.press);   // 0..1 press envelope
  out.y = -(S.sink || 0.006) * pr; out.sy = 1; out.tw = tw; out.roll = roll; out.pitch = -(S.lean || 0.006) * pr; out.lid = lid; out.clasp = clasp; out.dx = 0; out.dz = dz;
  out.pz = S.mode === 'beats' ? Math.sign(roll) * J.foot.y : 0;   // pivot on the bottom edge that stays down
  if (J.nudgeT != null && t - J.nudgeT >= 0 && t - J.nudgeT < 0.16) out.y -= 0.008 * bell((t - J.nudgeT) / 0.16);
  return out;
}

function pose(J, t, out) {
  out.dx = 0; out.dz = 0; out.pz = 0;
  if (J.spec.shake) return shakePose(J, t, out);
  if (J.spec.react) return reactPose(J, t, out);
  const s = J.spec, tl = J.tl, L = s.flat ? 3 : J.level, k = J.auto ? 0.6 : 1;   // flat: the same jump on every tap
  const sq = s.squash * (0.8 + 0.05 * L) * k, st = s.stretch * k, sl = s.landSquash * (0.8 + 0.06 * L) * k;
  let y = 0, sy = 1, tw = 0, roll = 0, pitch = 0, lid = 0, clasp = 0;
  const G = s.gravity || FAMILY.gravity, v0 = Math.sqrt(2 * G * tl.h);
  if (t < tl.takeoff) {                          // anticipation
    const x = easeInOutSine(t / tl.antic); sy = 1 - sq * x; pitch = -(s.pitch || 0) * x * 0.6;
  } else if (t < tl.landAt) {                    // arc
    const u0 = t - tl.takeoff, f0 = u0 / tl.air, hg = s.hang ?? FAMILY.hang;
    const u = (f0 + hg * Math.sin(2 * Math.PI * f0) / (2 * Math.PI)) * tl.air;   // slower over the top, same air time
    const vel = v0 - G * u;
    y = Math.max(0, v0 * u - 0.5 * G * u * u);
    const str = 1 + st * (vel > 0 ? vel / v0 : 0.5 * vel / -v0);
    sy = (1 - sq) + (str - (1 - sq)) * smooth(u / 0.07);
    const f = u0 / tl.air;
    if (s.spin) tw = J.dir * s.spin * easeInOutSine(u0 / Math.max(0.1, tl.air - 0.08));   // square to you 80 ms before landing
    else tw = J.dir * (s.twist || 0) * bell(s.twistPeak ? Math.pow(f, Math.log(0.5) / Math.log(s.twistPeak)) : f) * (J.auto ? 0.5 : 1);
    roll = J.dir * (s.roll || 0) * Math.sin(Math.PI * 2 * f) * 0.7;
    pitch = (s.pitch || 0) * Math.sin(Math.PI * f);
    lid = (s.lid || 0) * k * (0.6 + 0.1 * L) * bell(clamp01(u / (tl.air * 0.55)));
    clasp = -(s.clasp || 0) * 0.35 * k * bell(clamp01(u / (tl.air * 0.6)));
  } else {                                       // landing, rebound, settle
    const u = t - tl.landAt;
    if (u < tl.land) { const x = u / tl.land; sy = 1 - sl * bell(x) + (1 - smooth(x / 0.4)) * st * 0.4; }
    else if (tl.rair > 0 && u < tl.land + tl.rair) {
      const w = u - tl.land, rv0 = Math.sqrt(2 * G * tl.rh);
      y = Math.max(0, rv0 * w - 0.5 * G * w * w); sy = 1 + st * 0.3 * bell(w / tl.rair);
    } else { const w = u - tl.land - tl.rair; sy = 1 - sl * 0.35 * bell(clamp01(w / 0.12)); }
    roll = J.dir * (s.roll || 0) * damped(u, 2.2, 0.55) * 0.8;
    pitch = -(s.pitch || 0) * damped(u, 2.0, 0.5);
    if (s.spin) tw = J.dir * s.spin;           // full turn = same pose
    lid = (s.lid || 0) * k * 0.5 * Math.max(0, damped(u - 0.02, 7, 0.32));
    clasp = (s.clasp || 0) * k * damped(u, 3.2, 0.7);
  }
  // Seam glow option: the lid cracks open on the way up and stays ajar through the landing glow
  if (s.seamCrack) {
    const [c1, c5] = s.seamCrack, c = (c1 + (c5 - c1) * (L - 1) / 4) * k;
    lid = c * smooth((t - tl.takeoff) / (tl.air * 0.4)) * (1 - smooth((t - tl.landAt - 0.15) / 0.45));
  }
  // Rattle option: clasp flicks open at takeoff, snaps shut on landing; lid chatter and a shiver after
  if (s.rattle) {
    const r = s.rattle, u = t - tl.landAt;
    const open = smooth((t - tl.takeoff + 0.02) / 0.07) * (1 - smooth(u / 0.06));
    clasp = r.clasp * k * open + (u > 0 ? -r.clasp * 0.25 * k * damped(u - 0.05, 5, 0.35) : 0);
    if (u > 0.05) {
      const w = u - 0.05;
      lid = r.chatter * k * Math.max(0, Math.sin(2 * Math.PI * r.chatterHz * w)) * decay(w, r.chatterLen) * (w < 3 / r.chatterHz ? 1 : 0.3);
      roll = r.shiver * k * damped(w, r.shiverHz, r.shiverLen);
    }
  }
  // options i, j: the lid opens a hairline just ahead of the running seam light and closes just after it
  const gs = s.fx && s.fx.glowSweep;
  if (gs) { const p = glowPhase(J, t); lid = Math.max(lid, gs.crack * k * smooth((p + 0.12) / 0.22) * (1 - smooth((p - 0.6) / 0.25))); }   // shut by p 0.85
  if (!s.rattle) clasp = Math.max(-0.15, Math.min(0.15, clasp));
  if (J.nudgeT != null && t - J.nudgeT >= 0 && t - J.nudgeT < 0.14) { const x = (t - J.nudgeT) / 0.14; sy *= 1 - 0.05 * bell(x); }
  // options k, l: the lid eases a hairline while the box is in the air (k: steady; l: with the height of the jump)
  const ish = s.fx && s.fx.innerShine;
  // the lid leads the light by 30 ms on the way in, and is shut by the time the light is gone (iOS kl2: no dark slit)
  if (ish) { const e1 = shineEnv(J, t + 0.03), e0 = shineEnv(J, t); lid = Math.max(lid, ish.crack * k * Math.min(1, (e1 > e0 ? e1 : Math.pow(shineEnv(J, t + 0.05), 1.5)) * 1.2)); }   // shut 50 ms before the light is gone (iOS kl3)
  out.y = y; out.sy = sy; out.tw = tw; out.roll = roll; out.pitch = pitch; out.lid = lid; out.clasp = clasp;
  return out;
}

// ---- p Rattle and q Press pulse (2026-11-18): no jump, no seam light ------------------------------------------------
// Price ladder: lighter on Glass and Quartz, heavier and richer on Amethyst and Onyx. A quick streak (taps within the
// reaction or just after it) builds the amplitude a little (+5 % a tap, at most +20 %); effects never grow with taps.
function ladder(b) { const p = +b.row.price || 0; return p <= 5 ? { m: 0.8, fx: 0.45, r: 0.7 } : p >= 1000 ? { m: 1.15, fx: 1.4, r: 1.3 } : { m: 1, fx: 1, r: 1 }; }   // r2: a clearer ladder in q
const streakK = (J) => 1 + 0.05 * (Math.min(5, J.level || 1) - 1);
// the rattle: one smooth decaying wave (critics r1: half-sine knocks kinked at every join), eased in over ~2 frames
// and stopped by friction after the third knock
function knocks(S, t) { const w = t - S.at; if (w <= 0) return 0; return Math.sin(2 * Math.PI * S.hz * w) * smooth(w / 0.03) * Math.exp(-4.6 * w / S.len) * (1 - smooth((t - S.stopAt) / S.stopLen)); }
function reactPose(J, t, out) {
  const S = J.spec.react, L = ladder(J.b), k = (J.auto ? 0.6 : 1) * L.m * streakK(J);
  out.y = 0; out.sy = 1; out.tw = 0; out.roll = 0; out.pitch = 0; out.lid = 0; out.clasp = 0; out.dx = 0; out.dz = 0; out.pz = 0;
  if (S.mode === 'rattle') {
    // the press: a sink on the tap's own frame, released into the first knock
    const pe = (J.skipPress ? 0 : 1) * easeOutCubic(t / 0.05) * (1 - smooth((t - 0.06) / 0.12));   // no new sink on a streak restart (motion r2)
    out.y = -S.press * pe * Math.min(1.1, k); out.pitch = -S.lean * pe;
    // rocking side to side on the bottom edges (the edge that stays down is the pivot), a small slide and twist
    const sd = J.rdir || 1;   // the first tap always rocks the same way; within a quick streak the side alternates (motion r2: no buzz)
    out.roll = sd * S.roll * k * knocks(S, t); out.pz = Math.sign(out.roll) * J.foot.y;
    out.dz = sd * S.slide * k * knocks(S, t - 0.012); out.tw = sd * S.yaw * k * knocks(S, t - 0.02);
    // the clasp tugs up against the lock and catches (a small bounce), the lid strains a hairline and drops back
    const cu = smooth((t - S.claspAt) / 0.05) * (1 - smooth((t - S.catchAt) / 0.035));
    out.clasp = S.clasp * Math.min(1.1, k) * cu - S.clasp * 0.18 * damped(t - S.catchAt - 0.035, 14, 0.2);
    const lu = smooth((t - S.lidAt + 0.04) / 0.05) * (1 - smooth((t - S.dropAt) / 0.03));
    const pale = (+J.b.row.price || 0) <= 50 ? 0.5 : 1;   // art r3: on pale leathers the gap shows as a bright line
    out.lid = pale * S.lid * Math.min(1.1, k) * lu + (t > S.dropAt + 0.03 ? S.clack * Math.abs(damped(t - S.dropAt - 0.03, 16, 0.18)) : 0);
  } else {
    // q: a firm press into the table (the leather gives over a heavy core), a recoil with one small overshoot, then a
    // tiny wobble towards you
    // (critics r1) the press eases in (weight), holds a moment at the bottom, and the release is the quick part: a
    // well-damped spring that starts with zero speed (no kink) and overshoots under 0.5 %
    const sq = S.squash * k, u = t - S.pressIn - S.hold, a = S.recoilDamp, om = 2 * Math.PI * S.recoilHz;
    let pr;
    if (t < S.pressIn) pr = 1 - Math.pow(1 - t / S.pressIn, 2.2);   // answers on the first frame, settles into the bottom
    else if (u < 0) pr = 1;
    else pr = Math.exp(-a * u) * (Math.cos(om * u) + (a / om) * Math.sin(om * u));
    out.sy = 1 - sq * pr; out.y = -S.sink * k * Math.max(0, pr);
    out.pitch = -S.rock * k * damped(u - 0.01, S.rockHz, S.rockLen);
  }
  if (J.nudgeT != null && t - J.nudgeT >= 0 && t - J.nudgeT < 0.14) { const x = (t - J.nudgeT) / 0.14; if (S.mode === 'press') out.sy *= 1 - 0.012 * bell(x); else out.y -= 0.005 * bell(x); }
  return out;
}
// the room's own light colour (q's floor pulse, p's dust): Soft Neon B's table ring, Sunlit Window's sun, else warm white
function roomCol(b) {
  const td = b.row && b.row.themeDef;
  if (td && td.ring) { const c = new T.Color(td.ring); return [c.r, c.g, c.b]; }
  const s = b.colours && b.colours.sun && b.colours.sun.col;
  if (s) return [(0.55 + 0.45 * s[0]) * 1.0, (0.5 + 0.45 * s[1]) * 0.9, (0.45 + 0.45 * s[2]) * 0.72];   // warm daylight, not a white line (art r1)
  return [1, 0.9, 0.78];
}
function reactFx(J, t0) {
  const t = J.fxT ?? t0;   // effects run on their own clock: under fast taps they fire at most once per 0.9 s (motion r1)
  const f = J.spec.fx || {}, o = J.b.root, L = ladder(J.b), k = (J.auto ? 0.45 : 1) * L.fx;
  const wc = M.p.set(J.centre.x, J.floorY, J.centre.z).applyAxisAngle(M.yAxis, J.yaw).add(J.bp);
  let used = false;
  if (fx.seam) fx.seam.visible = false;
  // p: a faint breath of dust off the table at the first knock (dull, the colour of the lit floor)
  fx.dust.visible = false;
  if (f.dust && (+J.b.row.price || 0) >= (f.dust.minPrice || 0)) {
    const tt = t - f.dust.at, du = fx.dustMat.uniforms;
    if (tt > 0 && tt < 1.2) {
      used = true; fx.dust.visible = true;
      du.uT.value = tt; du.uAmp.value = f.dust.amp * k; du.uC.value.set(wc.x, wc.y, wc.z); du.uFoot.value.copy(J.foot);
      du.uPx.value = C.renderer.getPixelRatio() * C.stage.height / (2 * Math.tan(C.camera.fov * Math.PI / 360));
      const c = roomCol(J.b), g = 0.13 + 0.07 * (c[0] + c[1] + c[2]) / 3; du.uCol.value.setRGB(g + 0.08 * c[0], g + 0.07 * c[1], g + 0.05 * c[2]);   // a dull grey of the lit floor, no white points (art r2)
    }
  }
  // p: a small warm glint where the clasp catches (soft, no star)
  fx.glint.visible = false;
  if (f.glint) {
    const gi = flash(t - f.glint.at, 0.03, 0.22) * f.glint.i * k;
    if (gi > 0.01) {
      used = true; fx.glint.visible = true; fx.glintMat.opacity = Math.min(1, gi);
      M.v.copy(J.clasp).setY(0.40).applyMatrix4(M.w.compose(o.position, o.quaternion, o.scale));
      fx.glint.position.copy(M.v); fx.glint.scale.setScalar(0.22 + 0.25 * gi);
    }
  }
  // q: a ring of the room's light runs out across the floor from the box as it bottoms out, a soft pool under it
  let li = 0;
  fx.floor.visible = false;
  if (f.pulse) {
    const P0 = f.pulse, u = t - P0.at, fu = fx.floorMat.uniforms;
    const x = clamp01(u / P0.len), r1 = P0.r1 * L.r;
    const sunK = J.b.row.themeDef && J.b.row.themeDef.ring ? 1 : 1.35;   // iOS/art r3: low contrast over Sunlit Window's bright floors
    const ring = u > 0 ? sunK * P0.i * k * Math.pow(1 - x, 2) * smooth(u / 0.05) : 0;
    const pool = (P0.pool ?? 0.32) * k * flash(u, 0.04, 0.36);
    if (ring > 0.002 || pool > 0.002) {
      used = true; fx.floor.visible = true;
      fu.uRingR.value = 1.15 + (r1 - 1.15) * easeOutCubic(x); fu.uRingW.value = (P0.w0 ?? 0.1) + (P0.w1 ?? 0.28) * x; fu.uPoolR.value = 1.1;
      fu.uPool.value = pool; fu.uRing.value = ring; fu.uC.value.set(wc.x, wc.z); fu.uFoot.value.copy(J.foot); fu.uFrontKeep.value = P0.front || 0; fu.uRingEdge.value = P0.edge || 1;
      fx.floor.position.set(wc.x, wc.y + 0.006, wc.z);
      const c = roomCol(J.b); fu.uCol.value.setRGB(c[0], c[1], c[2]);
      li = (P0.under || 0) * k * flash(u, 0.04, 0.3);
      if (li > 0.01) { fx.light.distance = 1.1; fx.light.color.setRGB(c[0], c[1], c[2]); M.v.set(J.clasp.x + 0.35, J.floorY + 0.12, 0).applyMatrix4(M.w.compose(o.position, o.quaternion, o.scale)); fx.light.position.copy(M.v); }
    }
  }
  fx.light.intensity = li > 0.01 ? li : 0;
  return used;
}

// progress of the running seam light (i, j): 0 at its start, 1 at its end (in the air, before the landing)
// fixed in seconds from takeoff, so it is identical on every tap and ends before even the lowest jump lands (critics r1)
function glowPhase(J, t) { const g = J.spec.fx.glowSweep; return (t - J.tl.takeoff - (J.tl.air / 2 - g.len / 2)) / g.len; }   // centred on the top of the arc (motion r2)

// steady inner shine (k, l), 0..1: k holds while the box is in the air (in 90 ms after takeoff, out by 120 ms before
// landing); l follows the height (brighter as it rises and the lid lifts, easing back as it comes down). Same every tap.
// Timed in fixed seconds from takeoff, so it is identical on every tap and ends before even the lowest jump lands
// (critics kl1): it starts 30 ms before takeoff, at the end of the crouch (the lid eases first).
// k: eases in over 160 ms, holds, eases out to zero by 0.29 s. l: one swell, sin² over 0.32 s, peaking near the apex.
function shineEnv(J, t) {
  const g = J.spec.fx.innerShine, u = t - J.tl.takeoff + 0.03;
  if (u <= 0 || u >= 0.44) return 0;
  // l (critics kl2): a slow rise that peaks just after the apex, trailing the lid, then a quicker ease back,
  // still faintly lit as the box comes down, out ~60 ms before it lands (the k/l jump is the same every tap)
  // (kl3) starts a little later, rises over 200 ms to peak at the apex, eases back over 180 ms (as long as the rise)
  if (g.mode === 'motion') { const st = 0.03, pk = 0.26, end = 0.44; if (u < st) return 0; return u < pk ? easeInOutSine((u - st) / (pk - st)) : 1 - easeInOutSine((u - pk) / (end - pk)); }
  // k: eased in over 120 ms, a steady hold, eased out over 100 ms
  return easeInOutSine(u / 0.16) * (1 - easeInOutSine((u - 0.27) / 0.15));   // softer onset and a longer tail (motion kl3)
}

// ---- apply the pose on top of World's ---------------------------------------------------------------------------
const P = {};
function applyPose(J, p) {
  const o = J.b.root;
  // World has just set position and rotation.y; we compose  M0 * T(lift) * Tc * R * S * Tc^-1  around the base centre
  M.e.set(0, o.rotation.y, 0, 'YXZ'); M.q.setFromEuler(M.e);
  M.m0.compose(o.position, M.q, M.s.set(1, 1, 1));
  const c = J.centre, fy = J.floorY;
  M.e.set(p.roll, p.tw, p.pitch, 'YXZ'); M.qa.setFromEuler(M.e);
  const sxz = 1 / Math.sqrt(Math.max(0.5, p.sy));
  const pz = p.pz || 0;   // optional pivot offset along z (rocking on a bottom edge)
  M.d.makeTranslation(c.x + (p.dx || 0), fy + p.y, c.z + (p.dz || 0) + pz)
    .multiply(M.tmp.makeRotationFromQuaternion(M.qa))
    .multiply(M.tmp.makeScale(sxz, p.sy, sxz))
    .multiply(M.tmp.makeTranslation(-c.x, -fy, -c.z - pz));
  M.m0.multiply(M.d);
  M.m0.decompose(o.position, o.quaternion, o.scale);
  J.touched = true;
  // lid about its hinge (world z in box space; the Lid node's own frame is flipped)
  if (J.lid0) {
    M.qa.setFromAxisAngle(M.zAxis, p.lid);
    J.b.lid.quaternion.copy(M.qa).multiply(J.lid0.q);
    for (const x of J.extra) {
      x.o.position.copy(x.p).sub(J.hinge).applyQuaternion(M.qa).add(J.hinge);
      x.o.quaternion.copy(M.qa).multiply(x.q);
    }
  }
  if (J.cover) { M.qb.setFromAxisAngle(M.zAxis, -p.clasp); J.cover.quaternion.copy(M.qb).multiply(J.cover0); }
}
function restPose(J) {
  if (!J.touched) return;
  const o = J.b.root; o.scale.set(1, 1, 1); o.rotation.x = 0; o.rotation.z = 0;
  if (J.lid0) { J.b.lid.quaternion.copy(J.lid0.q); for (const x of J.extra) { x.o.position.copy(x.p); x.o.quaternion.copy(x.q); } }
  if (J.cover) J.cover.quaternion.copy(J.cover0);
  J.touched = false;
}

// a soft shadow of our own while the box is off the floor (World's contact decal is fully dark and hard-edged)
function groundShadow(J, y) {
  const b = fx.blob, u = fx.blobMat.uniforms;
  if (y <= 0.001) { if (blobOwner === J) { b.visible = false; blobOwner = null; } return; }
  blobOwner = J; b.visible = true;
  const x = clamp01(y / 0.6);
  const c = M.p.set(J.centre.x + 0.45 * y, J.floorY, J.centre.z).applyAxisAngle(M.yAxis, J.yaw).add(J.bp);   // falls a little toward the camera, as the sun is behind
  b.position.set(c.x, c.y + 0.004, c.z);
  u.uC.value.set(c.x, c.z); u.uYaw.value = J.yaw; u.uFoot.value.set(J.foot.x * (1 - 0.06 * x), J.foot.y * (1 - 0.06 * x));
  u.uSoft.value = 0.08 + 0.26 * x; u.uA.value = 0.85 * (1 - 0.30 * x) * smooth(y / 0.04 + 0.5);
}
let blobOwner = null;

// ---- effects ---------------------------------------------------------------------------------------------------
function sunColour(b, gold) {
  const s = b.colours.sun && b.colours.sun.col ? b.colours.sun.col : [1, 0.8, 0.6];
  const g = [1.0, 0.78, 0.48];   // #C9A56E family, lifted
  const w = gold ? 0.85 : 0.35;  // room light keeps mostly the theme colour; the seam is gold
  return [s[0] * (1 - w) + g[0] * w, s[1] * (1 - w) + g[1] * w, s[2] * (1 - w) + g[2] * w];
}
function effects(J, t) {
  if (J.spec.react) return reactFx(J, t);
  const s = J.spec, f = s.fx || {}, tl = J.tl, o = J.b.root, u = t - tl.landAt, k = J.auto ? 0.45 : 1;
  const wc = M.p.set(J.centre.x, J.floorY, J.centre.z).applyAxisAngle(M.yAxis, J.yaw).add(J.bp);
  let used = false, flashSpill = 0;
  // floor pool and ring
  const fu = fx.floorMat.uniforms;
  let pool = 0, ring = 0;
  if (f.pool) {
    const env = f.pool.gold ? flash(t - tl.takeoff - tl.air * 0.3, tl.air * 0.7, FAMILY.fxFade * 1.3) * (1 + s.fx.seam.grow * (J.level - 1)) : flash(u, 0.05, f.pool.fade || FAMILY.fxFade);
    pool = f.pool.i * env * k * (f.pool.gold ? 0.6 : 1);
    fu.uPoolR.value = f.pool.r0 + (f.pool.r1 - f.pool.r0) * easeOutCubic(clamp01(u / (f.pool.fade || FAMILY.fxFade)));
  }
  if (f.ring && u > 0) {
    const x = clamp01(u / (f.ring.len || 0.55));
    fu.uRingR.value = 1.2 + (f.ring.r1 - 1.2) * easeOutCubic(x); fu.uRingW.value = 0.10 + 0.25 * x;
    ring = f.ring.i * (1 - x) * (1 - x) * k * 0.9;
    pool = Math.max(pool, 0.25 * flash(u, 0.03, 0.25) * k);
    fu.uPoolR.value = 1.2;
  }
  if (pool > 0.002 || ring > 0.002) {
    used = true; fx.floor.visible = true; fu.uFrontKeep.value = 0; fu.uRingEdge.value = 1;
    fu.uPool.value = pool; fu.uRing.value = ring; fu.uC.value.set(wc.x, wc.z); fu.uFoot.value.copy(J.foot);
    fx.floor.position.set(wc.x, wc.y + 0.006, wc.z);
    const c = sunColour(J.b, f.pool && f.pool.gold); fu.uCol.value.setRGB(c[0], c[1], c[2]);
  } else { fx.floor.visible = false; }
  // dust
  if (f.dust) {
    const du = fx.dustMat.uniforms;
    let amp = 0, tt = 9;
    if (u > -0.01) { amp = (f.dust.n || 1) * clamp01(tl.h / (FAMILY.unitBox * 0.6)) * k; tt = Math.max(0, u); }
    else if (f.dust.puff && t > tl.takeoff - 0.02) { amp = 0.25 * k; tt = t - tl.takeoff + 0.02; }
    if (amp > 0 && tt < 2.0) {
      used = true; fx.dust.visible = true;
      du.uT.value = tt; du.uAmp.value = amp; du.uC.value.set(wc.x, wc.y, wc.z); du.uFoot.value.copy(J.foot);
      du.uPx.value = C.renderer.getPixelRatio() * C.stage.height / (2 * Math.tan(C.camera.fov * Math.PI / 360));
      const c = C.box(J.b.id).colours.sun.col || [1, 0.85, 0.7]; du.uCol.value.setRGB(0.30 + 0.35 * c[0], 0.28 + 0.33 * c[1], 0.26 + 0.30 * c[2]);   // dull, near the lit floor
    } else fx.dust.visible = false;
  }
  // seam band
  if (f.seam && fx.seam) {
    const su = fx.seamMat.uniforms; su.uSweepOn.value = 0; su.uSoft.value = 0; su.uShine.value = 0; su.uTaper.value = 0; su.uCol.value.set('#FFC46E'); fx.seamOver(false);
    const g = 1 + f.seam.grow * (J.level - 1);
    const env = smooth((t - tl.takeoff - tl.air * 0.15) / (tl.air * 0.5)) * (1 - smooth((u - 0.1) / (FAMILY.fxFade * 1.6)));
    const land = flash(u, 0.04, 0.5);
    const I = f.seam.i * g * k * (0.75 * env + (f.seam.land ?? 0.6) * land) * ((f.seam.per && f.seam.per[J.b.key]) ?? 1);   // s: less after landing, lower on Onyx
    if (I > 0.003) {
      used = true;
      if (fx.seam.parent !== o) o.add(fx.seam);
      fx.seam.visible = true; fx.seamMat.uniforms.uI.value = I; fx.seamMat.uniforms.uOpen.value = clamp01(env);
    } else fx.seam.visible = false;
  }
  // e-style seam glow for the no-jump reactions (m, n): brief, the same on every tap (no growth with taps)
  if (f.seamFlash && fx.seam && s.shake) {
    const S = s.shake, env = J.noGlow ? 0 : shakeEnv(S, t);
    // a new tap carries the current glow over and lets it fade (no cut to zero mid-glow; iOS mn2)
    const gain = 1;
    let I = Math.max(f.seamFlash.i * k * env * gain, (J.glowCarry || 0) * (1 - smooth((t - S.glowAt - S.glowIn * 0.5) / 0.15)));   // carried glow holds until the new one takes over (iOS mn3: no strobe)
    if (I < 0.01) I = 0;
    fx.seamMat.uniforms.uI.value = I;   // no stale value when hidden
    J.glowNow = I;
    if (I > 0.003) {
      used = true;
      if (fx.seam.parent !== o) o.add(fx.seam);
      const su = fx.seamMat.uniforms; su.uSweepOn.value = 0; su.uSoft.value = 0; su.uShine.value = 0; const iv = J.b.key === 'ivory';   // on pale leather bright gold tone-maps to the leather's own cream: a deeper amber, less HDR
      su.uCol.value.set(iv ? '#B8701C' : J.b.key === 'amethyst' ? '#E2B470' : '#D9A85A'); su.uTaperGain.value = iv ? 2.6 : 3.2;   // gold, not cream; capped below white (art m1)   // champagne gold in both rooms (critics mn3)   // a lighter, champagne-leaning gold on Amethyst (art mn2)   // e's gold, a touch deeper on Emerald, warmer on Amethyst (art mn1)
      su.uI.value = I; su.uOpen.value = 0.3 * env; su.uTaper.value = 1; fx.seam.visible = true;
      fx.seamOver(true);
      flashSpill = f.seamFlash.spill * env * k;
    } else fx.seam.visible = false;
  }
  // steady inner shine (k, l): the whole seam glows softly from inside, no travelling window
  let shineKiss = 0;
  if (f.innerShine && fx.seam) {
    const g = f.innerShine, env = shineEnv(J, t), I = g.i * k * env * 0.88 * (J.b.key === 'amethyst' ? 0.95 : 1);   // clearly visible at phone size in both rooms (master), 12 % under round 3 (iOS kl3)
    if (I > 0.003) {
      used = true;
      if (fx.seam.parent !== o) o.add(fx.seam);
      const su = fx.seamMat.uniforms, am = J.b.key === 'amethyst';   // violet leather: a yellower, shorter fall (iOS kl2-kl3)
      su.uSweepOn.value = 0; su.uSoft.value = 1; su.uShine.value = 1; su.uTaper.value = 0; fx.seamOver(false); su.uFall.value = (g.fall || 0.065) * (am ? 0.8 : 1); su.uLine.value = g.line ?? 0.25;
      su.uCol.value.set(am ? '#E2B474' : '#E8AE6A'); su.uCol2.value.set(am ? '#C8AE60' : '#D49A48');   // deeper amber, low blue: warms purple instead of turning it pink
      shineKiss = 0.14 * env * k;   // a faint warm kiss on the underside of the clasp
      su.uI.value = I; su.uOpen.value = 0.3 * env;
      fx.seam.visible = true;
    } else fx.seam.visible = false;
  }
  // running seam light (i, j): a soft window travels along the front seam, a short warm light follows it on the leather
  let gsLight = 0;
  if (f.glowSweep && fx.seam) {
    const g = f.glowSweep, p = glowPhase(J, t);
    const tt = p * g.len;   // seconds into the glow: 60 ms in, 100 ms out (art critic r2)
    const env = (p > 0 && p < 1) ? smooth(tt / 0.05) * (1 - smooth((tt - (g.len - 0.08)) / 0.08)) : 0;
    const I = g.i * k * env * 0.85;
    if (I > 0.003) {
      used = true;
      if (fx.seam.parent !== o) o.add(fx.seam);
      const su = fx.seamMat.uniforms, x = clamp01(p);
      const pos = 0.22 + 0.56 * easeInOutSine(x);   // an even run from side to side (motion r2), over the middle 56 % (art r3: breathe, not scan)
      su.uSweep.value = 1 - pos;   // always the same way (iOS r2: identical on every tap)
      su.uSweepW.value = 0.14; su.uSweepOn.value = 1; su.uSoft.value = 1; su.uShine.value = 0; su.uTaper.value = 0; su.uFall.value = 0.045; fx.seamOver(false); su.uLine.value = 0.32;
      su.uCol.value.set('#FFE0B0'); su.uCol2.value.set('#E89A4A');   // warm 2700 K line and halo, the same in every room
      su.uI.value = I; su.uOpen.value = 0.35 * env;
      fx.seam.visible = true;
      const zA = J.bb.max.z, zB = J.bb.min.z;
      const nearClasp = 0.5 + 0.5 * smooth((Math.abs(su.uSweep.value - 0.5) - 0.06) / 0.08);
      gsLight = 0;   // no light on the leather: it took the leather's colour (iOS r2: pink on Amethyst)   // a faint warm graze on the base rim just below the seam
      M.v.set(J.clasp.x + 0.10, J.hinge.y - 0.07, zA + (zB - zA) * su.uSweep.value);
    } else fx.seam.visible = false;
  }
  // idle extras (2026-11-23): motes from the seam (t) or embers off the floor (v, Onyx), a glow on the wall (u), sand (v, Amethyst)
  const rb = f.room ? (f.room[J.b.key] || f.room.default) : null;
  const fm = f.motes || (rb && rb.motes);
  fx.motes.visible = false;
  if (fm) {
    const t0 = fm.from === 'floor' ? tl.landAt + (fm.at || 0) : tl.takeoff + tl.air * (fm.at ?? 0.5), tt = t - t0;
    if (tt >= 0 && tt < fm.life * 1.3 + fm.stag) {
      const mu = fx.motesMat.uniforms;
      if (!J.moteSet) {   // the emitter stays where it was released (the motes don't ride down with the box)
        J.moteSet = true; o.updateMatrixWorld();
        if (fm.from === 'floor') { mu.uMode.value = 1; mu.uO.value.set(wc.x, wc.y, wc.z); mu.uFoot.value.copy(J.foot); mu.uN.value.set(1, 0, 0); }
        else {
          mu.uMode.value = 0;
          mu.uO.value.set(J.bb.max.x + 0.005, J.hinge.y, J.centre.z).applyMatrix4(o.matrixWorld);
          mu.uAx.value.set(0, 0, (J.bb.max.z - J.bb.min.z) / 2).transformDirection(o.matrixWorld).multiplyScalar((J.bb.max.z - J.bb.min.z) / 2 * o.scale.z);
          mu.uN.value.set(1, 0, 0).transformDirection(o.matrixWorld);
        }
      }
      used = true; fx.motes.visible = true;
      mu.uT.value = tt; mu.uAmp.value = fm.i * k / 0.45; mu.uRise.value = fm.rise; mu.uDrift.value = fm.drift || 0; mu.uLife.value = fm.life;
      mu.uStag.value = fm.stag; mu.uCount.value = fm.n; mu.uSize.value = fm.size; mu.uSpread.value = fm.spread || 0; mu.uSpan.value = fm.span ?? 0.92; mu.uGap.value = fm.gap || 0; mu.uVary.value = fm.vary ?? 1.3; mu.uCore.value = fm.core ? 1 : 0; mu.uSides.value = fm.sides ? 1 : 0; mu.uWob.value = fm.wob ?? 0.04;
      mu.uPx.value = C.renderer.getPixelRatio() * C.stage.height / (2 * Math.tan(C.camera.fov * Math.PI / 360));
      mu.uCol.value.setRGB(fm.col[0], fm.col[1], fm.col[2]);
    }
  }
  // u: the brass corners catch the light one after another (top left, top right, bottom left, bottom right; the
  // order flips with the hop's side), each a soft glint riding with the box
  if (f.corners) {
    const G0 = f.corners, ord = J.dir > 0 ? [0, 1, 3, 2] : [1, 0, 2, 3];   // front pair, then the back pair, the way round flips each hop
    for (let i = 0; i < 4; i++) {
      const sp = fx.corners[ord[i]], ci = ord[i], gi = flash(t - tl.takeoff - tl.air * G0.at - i * G0.step, G0.rise ?? 0.06, G0.len) * G0.i * (k / 0.45);
      if (gi > 0.01) {
        used = true; sp.visible = true; sp.material.opacity = Math.min(1, gi);
        if (J.caps) sp.position.copy(J.caps[ci]); else sp.position.set(ci < 2 ? J.bb.max.x : J.bb.min.x, J.top - 0.05, ci % 2 ? J.bb.min.z : J.bb.max.z);
        sp.position.applyMatrix4(M.w.compose(o.position, o.quaternion, o.scale)); if (G0.col) sp.material.color.setRGB(G0.col[0], G0.col[1], G0.col[2]);
        sp.scale.setScalar(G0.size * (0.8 + 0.2 * gi / G0.i));
      } else sp.visible = false;
    }
  } else for (const sp of fx.corners) sp.visible = false;
  fx.sand.visible = false;
  if (rb && rb.sand) {
    const sd = rb.sand, u2 = t - tl.landAt - (sd.at || 0);
    if (u2 > -0.01 && u2 < 2.0) {
      const du = fx.sandMat.uniforms; used = true; fx.sand.visible = true; du.uSz.value = sd.size ?? 1; du.uAlpha.value = sd.alpha ?? 0.4; du.uUp.value = sd.up ?? 1;
      du.uT.value = Math.max(0, u2); du.uAmp.value = sd.i * (k / 0.45); du.uLen.value = sd.len; du.uC.value.set(wc.x, wc.y, wc.z); du.uFoot.value.copy(J.foot);
      du.uPx.value = C.renderer.getPixelRatio() * C.stage.height / (2 * Math.tan(C.camera.fov * Math.PI / 360));
      du.uCol.value.setRGB(sd.col[0], sd.col[1], sd.col[2]);
    }
  }
  // point light: under (landing), seam spill, sweep
  let li = 0;
  const lp = M.v;
  if (flashSpill > 0.01) { li = flashSpill; fx.light.distance = 0.9; fx.light.color.setRGB(1.0, 0.78, 0.45); lp.set(J.clasp.x + 0.30, J.hinge.y - 0.05, 0); fx.light.distance = 0.5; }   // the clasp catches the seam's light
  if (shineKiss > 0.004) { li = shineKiss; fx.light.distance = 0.3; fx.light.color.setRGB(1.0, 0.66, 0.36); M.v.set(J.clasp.x + 0.12, J.hinge.y - 0.10, 0); }
  if (gsLight > 0.005) { li = gsLight; fx.light.distance = 0.35; fx.light.color.setRGB(1.0, 0.74, 0.46); }
  if (f.under) {
    const e = f.seam ? flash(t - tl.takeoff - tl.air * 0.3, tl.air * 0.7, FAMILY.fxFade) * (1 + 0.3 * (J.level - 1)) : flash(u, 0.04, FAMILY.fxFade * 0.9);
    li = f.under * e * k; fx.light.distance = 1.15;   // short reach: lights the box face, not the floor under the box name
    lp.set(J.clasp.x + 0.38, f.seam ? 0.36 : J.floorY + 0.42, 0);
    const c = sunColour(J.b, !!f.seam); fx.light.color.setRGB(c[0], c[1], c[2]);
  }
  if (f.sweep) {
    const at = f.sweep.at ?? 0.5, sl = f.sweep.len ?? 0.30;   // g: a 300 ms pass centred on the top of the arc; s: earlier, on the rise
    const x = clamp01((t - tl.takeoff - tl.air * at + sl / 2) / sl);
    const sp = (f.sweep.per && f.sweep.per[J.b.key]) || {};   // s: per box (black leather shows a point light as a disc)
    const e = bell(x) * f.sweep.i * (sp.i ?? 1) * k;
    if (f.under && e > 0.001) {
      // s (2026-11-20): one light that slides from the sweep into the seam spill, so the two read as one moment (no hand-off pop)
      const se = 3.2 * e, w = se / (se + li + 1e-6), cl = fx.light.color;
      lp.lerp(M.v2.set(J.clasp.x + (sp.off ?? f.sweep.off ?? 0.42), 0.45, J.dir * (1.5 - 3.0 * x)), w);   // off: further from the face = a broader, softer graze
      cl.setRGB(cl.r + (1.0 - cl.r) * w, cl.g + (0.90 - cl.g) * w, cl.b + (0.76 - cl.b) * w);   // warm, never pure white
      fx.light.distance = 1.15 + ((sp.dist ?? f.sweep.dist ?? 1.25) - 1.15) * w; li += se;
    } else if (e > li / 6) {
      li = 3.2 * e; fx.light.distance = 1.25;
      lp.set(J.clasp.x + 0.42, 0.45, J.dir * (1.5 - 3.0 * x));
      fx.light.color.setRGB(1.0, 0.95, 0.88);
    }
  }
  if (li > 0.01) {
    used = true;
    lp.applyMatrix4(M.w.compose(o.position, o.quaternion, o.scale));
    fx.light.position.copy(lp); fx.light.intensity = li;
  } else fx.light.intensity = 0;
  // glint on the clasp: at the apex (room light), when the sweep passes (sweep)
  if (f.glint) {
    let gi = 0;
    if (f.sweep) gi = flash(t - tl.takeoff - tl.air * (f.sweep.at ?? 0.5), 0.05, FAMILY.glint);
    else gi = flash(t - tl.takeoff - tl.air * 0.45, 0.05, FAMILY.glint);
    gi *= f.glint * k;
    if (gi > 0.01) {
      used = true; fx.glint.visible = true; fx.glintMat.opacity = Math.min(1, gi);
      M.v.copy(J.clasp).setY(0.42).applyMatrix4(M.w.compose(o.position, o.quaternion, o.scale));
      fx.glint.position.copy(M.v); fx.glint.position.x += 0.06;
      fx.glint.scale.setScalar(0.35 + 0.45 * gi);
    } else fx.glint.visible = false;
  }
  return used;
}

// ---- frame -----------------------------------------------------------------------------------------------------
let wasMoving = false, quietUntil = -1, lastHero = null, arriveAt = -1, idleNext = -1, pendingAfter = null, fxOwner = null;
export function update(s) {
  updateButton(s);
  if (!enabled) return;
  const now = s.time;
  if (prewarm) { prewarm = false; fx.reset(); }
  if (!update.first) { update.first = 1; arriveAt = now + 0.8; idleNext = now + FAMILY.auto.every; }
  if (s.moving) { quietUntil = now + FAMILY.auto.quiet; }
  // arrival: the hero changed and the stage settled
  if (wasMoving && !s.moving) { if (s.hero !== lastHero) arriveAt = now + FAMILY.auto.arrive; idleNext = now + FAMILY.auto.every; }
  wasMoving = s.moving; lastHero = s.hero;

  const hero = per.get(s.hero);
  // tools: window.__motion.hold = { level, t, auto } holds the hero's jump (auto: the idle hop) at time t (stills); null releases it
  const H = window.__motion.hold;
  if (H && hero) { const hk = H.level + (H.auto ? 'a' : ''); if (!hero.on || hero.level !== H.level || hero.holdKey !== hk) { start(hero, H.level, !!H.auto, now); hero.holdKey = hk; } hero.t = H.t - s.dt; if (hero.fxT != null) hero.fxT = H.t - s.dt; }
  // taps
  for (const tp of s.taps) {
    const J = per.get(tp.id);
    if (!J || !optOf(J.b) || !onBox(tp)) continue;
    if (s.moving) { if (OPT.swipe === 'after') pendingAfter = tp.id; continue; }
    tapBox(J, now);
  }
  if (pendingAfter && !s.moving) { const J = per.get(pendingAfter); pendingAfter = null; if (J && J.b.id === s.hero) tapBox(J, now); }
  // automatic hops (never count as a tap)
  if (OPT.auto && hero && optOf(hero.b) && !s.moving && !s.reducedMotion) {
    if (arriveAt > 0 && now >= arriveAt) { arriveAt = -1; if (!hero.on) start(hero, 1, true, now); idleNext = now + FAMILY.auto.every; }
    else if (idleNext > 0 && now >= idleNext) {
      idleNext = now + FAMILY.auto.every;
      if (!hero.on && now >= quietUntil && now - hero.lastLand > FAMILY.auto.every - 0.5) start(hero, 1, true, now);
    }
  }

  let anyMoving = false, fxUsed = false, maxLift = 0;
  for (const J of per.values()) {
    if (!J.on) { if (J.touched) restPose(J); continue; }
    J.t += s.dt; if (J.fxT != null) J.fxT += s.dt;
    // a swipe away from a jumping box: let the pose fade out quickly instead of snapping
    const leaving = J.b.id !== s.hero || s.moving;
    if (leaving) { J.fade = Math.max(0, (J.fade ?? 1) - s.dt / 0.15); } else J.fade = 1;
    if (J.t >= J.tl.landAt && !J.landed) { J.landed = true; J.lastLand = now; }
    if (J.queued && J.spec.react && J.t >= J.tl.reAt) { J.queued = 0; J.blendSrc = { ...P }; start(J, Math.min(FAMILY.levels, J.level + 1), false, now); J.skipPress = true; J.rdir = 1; }
    if (J.queued && J.t >= J.tl.reAt - 0.02) { J.queued = 0; const lv = Math.min(FAMILY.levels, J.level + 1 + (J.bonus || 0)); J.bonus = 0; J.landed = false; start(J, lv, false, now); }
    if (J.t >= J.tl.fxEnd || J.fade <= 0) { J.on = false; J.lastEnd = now; J.fxIdle = true; restPose(J); if (fxOwner === J) { fx.reset(); fxOwner = null; } if (blobOwner === J) blobOwner = null; continue; }
    if (s.reducedMotion) {   // nothing travels: only the light effects, as fades
      restPose(J);
      J.yaw = J.b.root.rotation.y; J.bp = (J.bp || new T.Vector3()).copy(J.b.root.position);
      fxOwner = J; fxUsed = effects(J, J.t) || fxUsed; continue;
    }
    pose(J, Math.min(J.t, J.tl.end), P);
    if (J.blendSrc && J.t < 0.08) { const f = smooth(J.t / 0.08), B = J.blendSrc; for (const key of ['y', 'sy', 'tw', 'roll', 'pitch', 'lid', 'clasp', 'dx', 'dz']) P[key] = (B[key] || (key === 'sy' ? 1 : 0)) * (1 - f) + (P[key] || (key === 'sy' ? 1 : 0)) * f; }
    if (J.fade < 1) { const f = smooth(J.fade); P.y *= f; P.sy = 1 + (P.sy - 1) * f; P.tw = (P.tw % (Math.PI * 2)) * f; P.roll *= f; P.pitch *= f; P.lid *= f; P.clasp *= f; }
    J.yaw = J.b.root.rotation.y; J.bp = (J.bp || new T.Vector3()).copy(J.b.root.position);
    applyPose(J, P); maxLift = Math.max(maxLift, P.y); J.lastY = P.y;
    const dc = decals[J.b.index]; if (dc && P.y > 0) dc.material.uniforms.uOpacity.value *= 1 - smooth(P.y / 0.10);
    groundShadow(J, P.y);
    if (J.t < J.tl.end) anyMoving = true;
    fxOwner = J; fxUsed = effects(J, J.t) || fxUsed;
  }
  if (!fxUsed && fxOwner === null) fx.reset();
  // the box's cast shadow follows it (World re-renders the shadow map only when the swipe position changes)
  // ?mshadow=follow (default): the shadow follows and softens with height; freeze: left where it was at rest
  if (OPT.shadow !== 'freeze' && (anyMoving || anyMoving !== update.was)) C.renderer.shadowMap.needsUpdate = true;
  if (OPT.shadow === 'follow' && maxLift > 0) C.key.spot.shadow.intensity *= 1 - 0.5 * smooth(maxLift / 0.45);
  update.was = anyMoving;
  if (picker) picker.sync(s.hero);
}

function tapBox(J, now) {
  // no-jump reactions (m, n; iOS mn1): every tap restarts from the beginning, blending out of the current pose over
  // 80 ms; nothing queues, so the box is still within ~0.5 s of the last tap
  // p, q (18 Nov): a tap during the reaction's first part queues one more (further taps just answer with a nudge); a
  // later tap restarts it, blending from the current pose; a streak builds the amplitude a little
  if (JUMPS[optOf(J.b)] && JUMPS[optOf(J.b)].react) {
    const R = J.spec && J.spec.react;
    // q (motion r2): a tap while the box is still pressed or releasing presses it again from where it is and holds;
    // the box stays down under a streak and releases once, shortly after the last tap
    if (J.on && R && R.mode === 'press' && J.t < R.pressIn + R.hold + 0.25) {
      J.blendSrc = { ...P }; J.t = 0;   // the 80 ms blend carries it from the current pose
      J.level = Math.min(FAMILY.levels, (J.level || 1) + 1); return;
    }
    if (J.on && R && J.t < J.tl.reAt) { if (!J.queued) J.queued = 1; J.nudgeT = J.t; return; }
    const chained = J.on && J.t < J.tl.end + 0.2;   // a streak only while the box is still moving (slow taps are all the same)
    J.blendSrc = J.on && J.touched ? { ...P } : null;
    J.queued = 0; J.bonus = 0; start(J, chained ? Math.min(FAMILY.levels, (J.level || 1) + 1) : 1, false, now);
    J.rdir = 1; J.skipPress = chained; return;   // motion r3: no side flip (at a restart the old wave already heads the new knock's way)
  }
  if (J.spec && J.spec.shake || JUMPS[optOf(J.b)] && JUMPS[optOf(J.b)].shake) {
    // (iOS m1) a tap during the first two beats lets the reaction play on (rewinding there read as a 4 Hz twitch);
    // a later tap starts it again
    // absorbed taps still answer: a small press-only nudge, no glow (iOS m2)
    if (J.on && J.spec && J.spec.shake && J.t < (J.spec.shake.mode === 'beats' ? 0.63 : 0.5)) { J.nudgeT = J.t; return; }
    if (J.on && J.touched) J.blendSrc = { ...P }; else J.blendSrc = null;
    J.glowCarry = J.on ? 0.35 * (J.glowNow || 0) : 0;   // carried glow at most 60 %: the seam can't stay lit under fast taps
    J.skipPress = J.on && J.t < 0.3;   // a box that is still pressed is not pressed again (iOS mn3)
    const noGlow = J.glowStart != null && now - J.glowStart < 0.85;   // the glow fires at most once per reaction length (0.85 s; iOS m2), so taps 0.9 s apart all glow
    J.queued = 0; J.bonus = 0; const sp = J.skipPress; start(J, 1, false, now); J.skipPress = sp; J.noGlow = noGlow; if (!noGlow) J.glowStart = now; return;
  }
  if (!J.on || J.t >= J.tl.end - FAMILY.settle) {
    const chained = !J.auto && J.level && now - J.lastLand < FAMILY.chainWindow;
    J.landed = false; J.nudgeT = null; start(J, chained ? Math.min(FAMILY.levels, J.level + 1) : 1, false, now); return;
  }
  if (OPT.fast === 'ignore') return;
  if (OPT.fast === 'restart') { J.landed = false; start(J, Math.min(FAMILY.levels, J.level + 1), false, now); return; }
  // queue one jump; further taps in the air raise its level instead of queuing more (iOS r3: no hopping long after the finger stops)
  if (J.queued) J.bonus = Math.min(FAMILY.levels, (J.bonus || 0) + 1); else J.queued = 1;
  J.nudgeT = J.t;   // a tap in the air still answers: a small squash pulse (iOS kl2)
}

// Only taps on or near the hero box count (a tap on the open control or the rows is not a box tap).
function onBox(tp) {
  if (tp.x == null || !window.__p1 || !window.__p1.screenBoxes) return true;
  const r = window.__p1.screenBoxes().find((b) => b.hero);
  if (!r) return true;
  const sc = C.stage.el.getBoundingClientRect().width / C.stage.width || 1;
  const x = tp.x / sc, y = tp.y / sc, pad = 28;
  // not the top row above, not the box name below (iOS critic)
  return x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - 20 && y < r.y1 - 2;
}

export function destroy() {
  if (btn) btn.destroy();
  for (const J of per.values()) restPose(J);
  if (fx) fx.dispose();
  if (picker) picker.el.remove();
  if (styleEl) styleEl.remove();
  per.clear(); enabled = false;
}

// ---- option picker (the team: switch options on the phone) -------------------------------------------------------
function buildPicker() {
  const TAG = { m: 'no jump · shudder', p: 'no jump · rattle', q: 'no jump · press', a: 'jump', e: 'jump + seam glow', l: 'jump + shine', s: 'jump + seam + sweep', t: 'idle · motes', u: 'idle · corners', v: 'idle · room' };
  styleEl = document.createElement('style');
  styleEl.textContent = `
  .fm-pick { position: absolute; left: 50%; top: 92px; transform: translateX(-50%); z-index: 9; display: flex; flex-direction: column; align-items: center; gap: 8px;
    font: 500 13px/1.2 system-ui, -apple-system, sans-serif; color: rgba(255,255,255,.9); touch-action: manipulation; -webkit-user-select: none; user-select: none; }
  :where(.fm-pick button) { all: unset; cursor: pointer; box-sizing: border-box; }
  .fm-pill { height: 28px; padding: 0 14px; line-height: 28px; border-radius: 999px; white-space: nowrap; font-weight: 600; font-size: 12px;
    background: rgba(0,0,0,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  .fm-panel { width: 264px; padding: 6px; border-radius: 18px; background: rgba(12,10,10,.88); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12), 0 12px 40px rgba(0,0,0,.45);
    -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); }
  .fm-panel[hidden] { display: none; }
  .fm-opt { display: flex; align-items: center; gap: 10px; width: 100%; height: 40px; padding: 0 10px; border-radius: 12px; white-space: nowrap; }
  .fm-opt .k { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 600;
    background: rgba(255,255,255,.12); flex: none; }
  .fm-opt .n { flex: 1; font-weight: 500; font-size: 14px; }
  .fm-opt .t { font-size: 11px; color: rgba(255,255,255,.5); }
  .fm-panel { max-height: calc(100vh - 140px); overflow-y: auto; -webkit-overflow-scrolling: touch; }
  .fm-ret { padding: 8px 10px 2px; font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.45); }
  .fm-opt.r { height: auto; min-height: 44px; padding-top: 6px; padding-bottom: 6px; align-items: flex-start; white-space: normal; }
  .fm-opt.r .n { display: flex; flex-direction: column; gap: 1px; font-size: 13px; }
  .fm-opt.r .n small { font-size: 11px; font-weight: 400; line-height: 1.25; color: rgba(255,255,255,.55); }
  .fm-opt.r[aria-pressed="true"] .n small { color: rgba(0,0,0,.55); }
  .fm-opt[aria-pressed="true"] { background: rgba(255,255,255,.95); color: #111; }
  .fm-opt[aria-pressed="true"] .k { background: #111; color: #fff; }
  .fm-opt[aria-pressed="true"] .t { color: rgba(0,0,0,.5); }
  .fm-sep { height: 1px; margin: 6px 8px; background: rgba(255,255,255,.12); }
  .fm-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 38px; padding: 0 4px 0 10px; white-space: nowrap; }
  .fm-row > span { font-size: 13px; color: rgba(255,255,255,.7); }
  .fm-seg { display: flex; padding: 2px; border-radius: 10px; background: rgba(255,255,255,.1); }
  .fm-seg button { height: 28px; padding: 0 10px; line-height: 28px; border-radius: 8px; font-size: 12px; color: rgba(255,255,255,.8); }
  .fm-seg button[aria-pressed="true"] { background: rgba(255,255,255,.95); color: #111; font-weight: 600; }`;
  document.head.appendChild(styleEl);
  const el = document.createElement('div'); el.className = 'fm-pick';
  const pill = document.createElement('button'); pill.className = 'fm-pill';
  const panel = document.createElement('div'); panel.className = 'fm-panel'; panel.hidden = true;
  // settings change live (no reload); the address keeps them so a reload or a shared link opens the same way
  const setURL = (fn) => { const q = new URLSearchParams(location.search); fn(q); history.replaceState(null, '', '?' + q.toString()); };
  // current options first; the retired ones (2026-11-20, for the team's review) under a small label, each with a line
  // (2026-11-23) the top-box idle concepts get their own label between the current and the retired ones
  const order = [...ORDER.filter((k) => !JUMPS[k].retired && !JUMPS[k].idle), ...ORDER.filter((k) => JUMPS[k].idle), ...ORDER.filter((k) => JUMPS[k].retired)];
  const opts = order.map((k) => {
    const J0 = JUMPS[k];
    if (J0.idle && !panel.querySelector('.fm-ret.i')) { const h = document.createElement('div'); h.className = 'fm-ret i'; h.textContent = 'idle · top boxes'; panel.appendChild(h); }
    if (J0.retired && !panel.querySelector('.fm-ret.x')) { const h = document.createElement('div'); h.className = 'fm-ret x'; h.textContent = 'retired'; panel.appendChild(h); }
    const b = document.createElement('button'); b.className = 'fm-opt' + (J0.retired || J0.idle ? ' r' : ''); b.dataset.k = k;
    b.innerHTML = J0.retired || J0.idle ? `<span class="k">${k}</span><span class="n">${J0.name}<small>${J0.short || ''}</small></span>`
      : `<span class="k">${k}</span><span class="n">${J0.name}</span><span class="t">${TAG[k] || ''}</span>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      setJump(k);
      setURL((q) => { for (const key of [...q.keys()]) if (key.startsWith('jump.')) q.delete(key); q.set('jump', k); });
      picker.shown = null; panel.hidden = true;
    });
    panel.appendChild(b); return b;
  });
  const seg = (label, items, get, set) => {
    const r = document.createElement('div'); r.className = 'fm-row';
    const t = document.createElement('span'); t.textContent = label; r.appendChild(t);
    const g = document.createElement('div'); g.className = 'fm-seg';
    const bs = items.map(([v, l]) => { const b = document.createElement('button'); b.textContent = l;
      b.addEventListener('click', (e) => { e.stopPropagation(); set(v); bs.forEach((x, i) => x.setAttribute('aria-pressed', String(items[i][0] === get()))); }); g.appendChild(b); return b; });
    bs.forEach((x, i) => x.setAttribute('aria-pressed', String(items[i][0] === get())));
    r.appendChild(g); panel.appendChild(r);
  };
  seg('Button', [['', 'Plain'], ['a', 'A'], ['b', 'B']], () => btnVersion, (v) => { for (const bx of C.boxes) bx.settings.button = v; mountButton(C, v); setURL((q) => { for (const key of [...q.keys()]) if (key.startsWith('button.')) q.delete(key); if (v) q.set('button', v); else q.delete('button'); }); });
  pill.addEventListener('click', (e) => { e.stopPropagation(); panel.hidden = !panel.hidden; });
  for (const x of [el, pill, panel]) x.addEventListener('pointerdown', (e) => e.stopPropagation());
  // a tap anywhere else closes the list
  const close = (e) => { if (!panel.hidden && !el.contains(e.target)) panel.hidden = true; };
  C.stage.el.addEventListener('pointerdown', close, true);
  el.append(pill, panel); C.stage.el.appendChild(el);
  picker = {
    el, hero: null, shown: null,
    sync(hero) {
      this.hero = hero; const k = optOf(C.box(hero)) || 'none';
      if (k === this.shown) return; this.shown = k;
      pill.textContent = k === 'none' ? 'Tap · none  ▾' : `Tap ${k} · ${JUMPS[k].name}  ▾`;
      opts.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    },
  };
}
