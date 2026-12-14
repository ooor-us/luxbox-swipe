// Per-frame look (f-neon): f-world's ring, camera and 1:1 tracking solve (js/look.js of f-world, round 4), unchanged,
// with the room light replaced by the Neon Rain pipeline (js/neon.js): every frame the boxes are placed, neon.update()
// blends the eight themes for the finger position, the floor's mirror pass is drawn, then the scene goes through the
// AgX tone pass. Eight boxes on the ring, 45 degrees apart (spacing A, camera Mid).
import * as THREE from 'three';
// f-world: N stops (boxes.json rows, or p1's four in ?parity=p1); FILL and tints come from each row's theme
// (js/themes.js, values identical to p1's). Ring step = 360/N degrees. Nothing else differs from p1 round 4.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (x, n) => ((x % n) + n) % n;
const HYST = 0.02;
const DEG = Math.PI / 180;
const SHADOW_OUT = 0.12, SHADOW_IN = 0.35;   // s: cast shadow fades out when the boxes start moving, in at rest

export function createLook({ stage, room, neon, renderer, scene, camera, tone, boxes, Q, rows }) {
  const n = rows.length, W = stage.width, H = stage.height, STEP = 2 * Math.PI / n;
  const PAGE_TINTS = rows.map((r) => r.themeDef.ui);
  const R = room.cfg.ring.r, CX = room.cfg.ring.cx, CZ = room.cfg.ring.cz;
  const MID = +(Q.get('mid') || 1.0), YF = +(Q.get('yaw') || 0.06);
  const P0 = new THREE.Vector3(...(Q.get('cam') ? Q.get('cam').split(',').map(Number) : [9.6, 2.0, 0]));
  const T0 = new THREE.Vector3(...(Q.get('tgt') ? Q.get('tgt').split(',').map(Number) : [0.6, -0.5, 0]));
  const DIR = P0.clone().sub(T0), D0 = DIR.length(); DIR.normalize();
  const dollyOf = (u) => 1 - (1 - MID) * Math.pow(Math.sin(Math.PI * u), 2);
  function setCamera(s) { camera.position.copy(T0).addScaledVector(DIR, D0 / s); camera.lookAt(T0); camera.updateMatrixWorld(); }

  // ---- the 1:1 solve -------------------------------------------------------------------------------------------
  const CLASP = new THREE.Vector3(1.197, 0.30, 0), tmp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const placeOf = (a, out) => out.set(CX + R * Math.cos(a), 0, CZ - R * Math.sin(a));
  function claspX(a, s) {
    setCamera(s);
    placeOf(a, tmp); const c = CLASP.clone().applyAxisAngle(Y, a * YF).add(tmp).project(camera);
    return (c.x + 1) / 2 * W;
  }
  const S_PAGE = W / 2 - claspX(-STEP, 1);   // pt per page
  const LUT_N = 200, LUT = new Float32Array(LUT_N + 1);
  for (let k = 0; k <= LUT_N; k++) {
    const u = k / LUT_N, s = dollyOf(u), want = W / 2 - S_PAGE * u;
    let lo = 0, hi = STEP;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (claspX(-m, s) > want) lo = m; else hi = m; }
    LUT[k] = Math.max((lo + hi) / 2, k ? LUT[k - 1] : 0);
  }
  LUT[0] = 0; LUT[LUT_N] = STEP;
  // Near the side of the ring the clasp's screen x is almost flat in angle, so the 1:1 solve stalls (~64 deg at
  // u = 0.995) and the last LUT step jumped to 90 deg: neighbours rotated ~30 deg in one frame at the start of a
  // swipe and at every page crossing. Past u0 the curve is a monotone cubic that reaches 90 deg with the same slope
  // the next page starts with (theta'(0)), so the ring angle is continuous and smooth (C1) across page seams.
  if (Q.get('lutfix') !== '0') {
    const d = (k) => (LUT[Math.min(LUT_N, k + 1)] - LUT[Math.max(0, k - 1)]) / ((Math.min(LUT_N, k + 1) - Math.max(0, k - 1)) / LUT_N);
    const mB = (LUT[1] - LUT[0]) * LUT_N, B = STEP;
    // latest start whose cubic stays monotone and never turns faster than MAXS (rad per page; ?lutmax= in deg/page)
    const MAXS = +(Q.get('lutmax') || 150) * DEG;
    let k0 = -1;
    for (let k = Math.round(LUT_N * 0.95); k >= LUT_N * 0.3; k--) {
      const h = 1 - k / LUT_N, A = LUT[k], mA = d(k);
      let ok = mA >= 0, prev = A;
      for (let j = 1; ok && j <= 40; j++) {
        const s = j / 40, s2 = s * s;
        const v = (2 * s2 * s - 3 * s2 + 1) * A + (s2 * s - 2 * s2 + s) * h * mA + (-2 * s2 * s + 3 * s2) * B + (s2 * s - s2) * h * mB;
        if (v < prev - 1e-9 || (v - prev) / (h / 40) > Math.max(MAXS, mA * 1.02)) ok = false;
        prev = v;
      }
      if (ok) { k0 = k; break; }
    }
    if (k0 > 0) {
      const A = LUT[k0], mA = d(k0), h = 1 - k0 / LUT_N;
      for (let k = k0 + 1; k < LUT_N; k++) {
        const s = (k - k0) / (LUT_N - k0), s2 = s * s, s3 = s2 * s;
        LUT[k] = (2 * s3 - 3 * s2 + 1) * A + (s3 - 2 * s2 + s) * h * mA + (-2 * s3 + 3 * s2) * B + (s3 - s2) * h * mB;
      }
    }
  }
  const theta = (u) => { const x = u * LUT_N, k = Math.min(LUT_N - 1, Math.floor(x)), f = x - k; return LUT[k] + (LUT[k + 1] - LUT[k]) * f; };
  const angleOf = (rel) => { const a = Math.abs(rel), fl = Math.floor(a); return Math.sign(rel) * (fl * STEP + theta(a - fl)); };
  const GAIN = W / S_PAGE;

  // ---- boxes: opaque unless fading at the back of the ring; contact decals ---------------------------------------
  const decals = boxes.map(() => { const d = room.contactDecal(); scene.add(d); return d; });
  const boxMats = boxes.map((o) => { const a = []; o.traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) { mt.transparent = true; mt.depthWrite = true; a.push([mt, mt.envMapIntensity, m]); } }); return a; });
  const boxState = boxes.map(() => ({ a: 0, fade: 1 }));

  const S = { pos: 0, i: 0, t: 0, lower: 0, side: 0, pairKey: null, rm: { shown: null, target: null, dis: -1 },
    shadowI: 0, shadowPos: NaN };

  function step(f) {
    const pos = f.position, lower = Math.floor(pos), t = pos - lower;
    S.pos = pos; S.t = t; S.lower = lower; S.i = mod(lower, n);
    if (f.frozen || S.pairKey !== lower) { S.side = t >= 0.5 ? 1 : 0; S.pairKey = lower; }
    else S.side = S.side === 0 ? (t > 0.5 + HYST ? 1 : 0) : (t < 0.5 - HYST ? 0 : 1);
  }

  let tapT = 1;

  function placeBoxes(pos, dolly, forceHero = null, heroFade = null) {
    setCamera(dolly);
    boxes.forEach((o, k) => {
      let a, fade;
      if (forceHero !== null) { a = 0; fade = heroFade[k]; }
      else { const rel = mod(k - pos + n / 2, n) - n / 2; a = angleOf(rel); fade = 1 - smooth(91 * DEG, 112 * DEG, Math.abs(a)); }
      placeOf(a, o.position); o.rotation.y = a * YF;
      const vis = fade > 0.002;
      o.visible = vis;
      const env = 0.82 + 0.18 * Math.max(0, Math.cos(a));
      const sk = fade.toFixed(3) + '|' + env.toFixed(2);   // quantised: material writes only on visible steps
      if (boxState[k].key !== sk) {   // material writes only when they change
        boxState[k].key = sk;
        const tr = fade < 0.999;   // opaque (early-z, no blending) unless fading
        for (const [m, b, mesh] of boxMats[k]) { m.opacity = tr ? fade : 1; m.transparent = tr; m.envMapIntensity = b * env; mesh.castShadow = fade > 0.5 && mesh.userData.caster; }
      }
      const d = decals[k]; d.visible = vis; d.position.x = o.position.x; d.position.z = o.position.z; d.rotation.y = o.rotation.y;
      d.material.uniforms.uOpacity.value = fade;
      boxState[k].a = a; boxState[k].fade = fade;
    });
  }

  // cast shadow: frozen while anything moves (faded out), re-rendered once at rest and faded in
  // Default now: the shadow map is re-rendered every moving frame and stays at full strength (fading it out made the
  // neighbour box flash brighter the moment a swipe began). ?shadowfade=1 restores the old budget path.
  const SHADOW_FADE = Q.get('shadowfade') === '1';
  function shadows(f, still) {
    if (!SHADOW_FADE) {
      S.shadowTick = (S.shadowTick || 0) + 1;   // f-neon budget: while moving, the shadow map refreshes every second frame
      if ((!still && (Q.get('shadowhalf') !== '1' || (S.shadowTick & 1))) || (still && S.shadowPos !== f.position)) { renderer.shadowMap.needsUpdate = true; S.shadowPos = f.position; }
      neon.spot.shadow.intensity = 1; return;
    }
    if (still) {
      if (S.shadowPos !== f.position) { renderer.shadowMap.needsUpdate = true; S.shadowPos = f.position; if (f.frozen) S.shadowI = 1; }
      S.shadowI = Math.min(1, S.shadowI + f.dt / SHADOW_IN);
    } else S.shadowI = Math.max(0, S.shadowI - f.dt / SHADOW_OUT);
    neon.spot.shadow.intensity = smooth(0, 1, S.shadowI);
  }

  function applyScene(f) {
    const pos = f.position, p = mod(pos, n), t = p - Math.floor(p);
    placeBoxes(pos, dollyOf(t));
    neon.update(f);
    shadows(f, !f.moving);
  }

  // ---- UI: derived from S in the same frame -------------------------------------------------------------------
  // The name stays centred and is handed over whole at the midpoint (critic r3: no off-centre drift).
  const liveOverride = (st) => {
    const near = PAGE_TINTS[S.side ? mod(st.upper, n) : mod(st.lower, n)];
    return {
      nameOut: { ...st.nameOut, opacity: S.side ? 0 : 1, dx: 0 },
      nameIn: { ...st.nameIn, opacity: S.side ? 1 : 0, dx: 0 },
      tint: { ...st.tint, viewAllA: near.viewAllA, viewAllB: near.viewAllB }, viewAllInk: near.viewAllInk,
    };
  };
  stage.ui.setOverride(liveOverride);

  // ---- reduced motion ------------------------------------------------------------------------------------------
  // Nothing travels: no dolly, no ring. On a commit the box dissolves in place into the next one (0.5 s) while the
  // room's hour changes over 0.8 s and the next screen slides slowly into the window. The name changes at the middle.
  const RM_DIS = 0.5, RM_HOUR = 0.8;
  function frameRM(f) {
    const target = mod(Math.round(f.position), n), rm = S.rm;
    if (rm.shown === null || f.frozen) { rm.shown = target; rm.target = target; rm.dis = -1; rm.from = target; rm.h = 1; }
    else if (target !== rm.target) { rm.from = rm.shown; rm.target = target; rm.dis = 0; rm.h = 0; }
    const fades = boxes.map(() => 0);
    if (rm.dis >= 0) {
      rm.dis += f.dt; const x = smooth(0, RM_DIS, rm.dis);
      fades[rm.from] = 1 - x; fades[rm.target] = Math.max(fades[rm.target], x);
      if (rm.dis >= RM_DIS / 2) rm.shown = rm.target;
      if (rm.dis >= RM_DIS) rm.dis = -1;
    } else fades[rm.shown] = 1;
    placeBoxes(0, 1, 0, fades);
    rm.h = Math.min(1, rm.h + f.dt / RM_HOUR);
    neon.updateRM(rm.from, rm.target, smooth(0, 1, rm.h), f);
    shadows(f, rm.dis < 0 && rm.h >= 1);
    if (look.beforeDraw) look.beforeDraw(f);
    neon.renderMirror();
    tone.render(scene, camera);
    stage.ui.setPosition(rm.shown);
  }
  const rmOverride = (st) => {
    const tint = PAGE_TINTS[S.rm.shown];
    return { tint: { ...tint }, inks: Object.fromEntries(Object.keys(st.inks).map((r) => [r, tint])), flipped: {},
      viewAllInk: tint.viewAllInk, plusInk: tint.plusInk, swipe: { lower: tint.swipe, upper: tint.swipe, amount: 0, flip: false, useUpper: false } };
  };

  // dev probe: mean scene luminance of each drawn frame
  let probeBuf = null;
  function probeFrame(f) {
    const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (!probeBuf || probeBuf.length !== w * h * 4) probeBuf = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, probeBuf);
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    let s = 0, c = 0;
    for (let k = 0; k < probeBuf.length; k += 4 * 37) { s += 0.2126 * lin(probeBuf[k]) + 0.7152 * lin(probeBuf[k + 1]) + 0.0722 * lin(probeBuf[k + 2]); c++; }
    look.samples.push({ time: f.time, pos: f.position, lum: s / c });
  }
  let rmWas = null;
  const look = {
    S, GAIN, S_PAGE, LUT, STEP, boxState, angleOf, dollyOf, PAGE_TINTS, n,
    tap() { tapT = 0; },
    camera,
    screenBoxes() {
      const lo = [-1.499, -0.452, -1.078], hi = [1.197, 1.053, 1.088];
      return boxes.map((o, k) => {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let c = 0; c < 8; c++) {
          const v = new THREE.Vector3(c & 1 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 4 ? hi[2] : lo[2]).applyAxisAngle(Y, o.rotation.y).add(o.position).project(camera);
          const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        const vw = boxState[k].fade > 0.002 ? Math.max(0, Math.min(W, x1) - Math.max(0, x0)) : 0;
        return { k, x0, x1, y0, y1, fade: boxState[k].fade, visibleW: vw, visibleFrac: vw / (x1 - x0), hero: Math.abs(boxState[k].a) < 1e-3 };
      });
    },
    clasps() { return boxes.map((o) => { const c = CLASP.clone().applyAxisAngle(Y, o.rotation.y).add(o.position).project(camera); return +((c.x + 1) / 2 * W).toFixed(1); }); },
    frame(f) {
      if (tapT < 1) tapT += f.dt / 0.32;
      if (f.reducedMotion) {
        if (rmWas !== true) { rmWas = true; S.rm.shown = null; stage.ui.setOverride(rmOverride); }
        frameRM(f); return;
      }
      if (rmWas === true) { rmWas = false; S.pairKey = null; stage.ui.setOverride(liveOverride); }
      step(f);
      applyScene(f);
      if (this.beforeDraw) this.beforeDraw(f);   // plug-ins update here
      neon.renderMirror();
      tone.render(scene, camera);
      if (this.probe) probeFrame(f);
      stage.ui.setPosition(f.position);
    },
  };
  look.samples = [];
  return look;
}
