// Neon Rain lighting (f-neon), round 2 (2026-11-16, the team: one light source, as in p1 Window Light).
// One fixed neon window lights the night room: a SpotLight whose map is a 512 render target drawn here. The window
// is the same for every box and stays put; the boxes slide through its beams, so the light rakes across each box as
// it passes. Each box gives the window its own character (js/themes.js `win`): panes, diagonal slats, water light, a
// fan of rays, or thin slats inside a gold-lined frame; two colours plus one accent.
//
// Hand-over, driven by the finger (nothing is timed):
//  - the window changes first: the next box's light fills it from the side the box comes from, column by column
//    (jittered, never one straight line), and the next window's own arrival plays inside it (panes switching on,
//    water light coming on after a ripple line, rays fanning open, a gold line tracing the frame);
//  - the room follows a beat later: floor reflection colour, wetness, wash, wall tint and haze use a lagged weight;
//  - the box's own neon arrives with it (js/signs.js reveal: tubes drawing on, flickering on, bulbs chasing in), and
//    everything reverses if the finger springs back; a landing gives a short settle bloom.
// Living motion at rest only (water light, rain on the glass, haze drift, neon breathing, bulb chase): its own clock
// runs while settled on a box and eases to a stop when a swipe starts. Reduced motion: crossfade in place.
import * as THREE from 'three';
import { THEMES, lin, SCENES, SCENE_OF } from './themes.js';
import { signTexture, signMaterial, bulbMaterial } from './signs.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (x, n) => ((x % n) + n) % n;
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

const GOBO_FRAG = `precision highp float;
varying vec2 vUv;
uniform vec3 uA[3], uB[3]; uniform vec4 uWA, uWB;   // window: kind, count, gain, flat
uniform float uGap, uFeather, uStrip;
uniform float uT, uDir, uTime, uLT, uRainA, uRainB, uArrB, uAltA, uAltB, uLiveA, uLiveB;
const float PI = 3.14159265;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float drops(vec2 uv, float t, vec2 g, float seed) {
  vec2 id = floor(uv * g); vec2 f = fract(uv * g); float h = hash2(id + seed);
  float cx = 0.25 + 0.5 * fract(h * 13.1); float y = 1.0 - fract(h * 7.3 + t * (0.16 + 0.3 * fract(h * 3.7)));
  vec2 d = (f - vec2(cx, y)) * vec2(1.0, 0.55);
  float drop = smoothstep(0.16, 0.04, length(d));
  float trail = smoothstep(0.035, 0.0, abs(f.x - cx)) * step(y, f.y) * smoothstep(1.0, y, f.y) * 0.55;
  return max(drop, trail) * step(0.35, h);
}
// one window: q is 0..1 inside the aperture; arr 0..1 is how far its arrival has played (1 = fully on)
vec3 win(vec4 W, vec3 C0, vec3 C1, vec3 C2, float alt, float arr, float live, vec2 q) {
  float kind = W.x, n = W.y, gain = W.z, flt = W.w;
  vec3 col = mix(C0, C1, smoothstep(0.0, 1.0, q.y));
  float m = 0.0; vec3 extra = vec3(0.0);
  float lead = uDir > 0.0 ? q.x : 1.0 - q.x;
  if (kind < 0.5) {            // panes with mullions and a transom; arrival: panes switch on one by one, with a flicker
    float s = q.x * n, k = floor(s), f = fract(s); float fy = fract(q.y * 3.0 + 0.04);
    m = smoothstep(0.07, 0.11, f) * smoothstep(0.93, 0.89, f) * smoothstep(0.05, 0.09, fy) * smoothstep(0.95, 0.91, fy);
    if (alt > 0.5) col = mod(k, 2.0) < 0.5 ? mix(C0, C0 * 0.8 + C1 * 0.2, q.y) : mix(C1, C1 * 0.8 + C0 * 0.2, q.y);
    float o = (uDir > 0.0 ? k : n - 1.0 - k) / n;
    m *= smoothstep(o, o + 0.22, arr * 1.22);   // panes light up one after another, smoothly
    // living light (Gilded): a soft band of brighter light drifts slowly through the panes
    float band = 0.5 + 0.5 * sin((q.x * 1.6 - q.y * 0.8) * 3.14159 - uLT * 0.35);
    float band2 = 0.5 + 0.5 * sin((q.x * 2.4 + q.y * 0.6) * 3.14159 - uLT * 1.1);
    m *= 1.0 + live * (1.6 * band * band * band + 0.7 * band2 - 0.65);
  } else if (kind < 1.5) {     // diagonal slats; arrival: the slats sweep in from the leading side
    float x = q.x + (q.y - 0.5) * 0.7; float f = fract(x * n);
    m = smoothstep(0.5, 0.36, abs(f - 0.5));
    m *= smoothstep(lead - 0.2, lead, arr * 1.2);
    col = mix(C0, C1, step(0.5, fract(floor(x * n) * 0.5)));
  } else if (kind < 2.5) {     // water light; arrival: one wave line ripples across, then the water light comes on
    float tt = uLT * 0.45; vec2 p = q * vec2(8.0, 5.5);   // the light clock: already moving when the box arrives
    float c1 = sin(p.x + 1.4 * sin(p.y * 1.3 + tt) + tt * 0.6), c2 = sin(p.y * 1.1 + 1.6 * sin(p.x * 0.9 - tt * 0.8) - tt * 0.4);
    float c = pow(1.0 - abs(c1 * c2), 7.0);
    col = mix(C0, C1, c);
    m = (0.16 + 1.9 * c) * smoothstep(0.55, 0.95, arr);
    float wy = 0.5 + 0.07 * sin(q.x * 13.0 - uLT * 2.0 - arr * 9.0);
    float line = smoothstep(0.022, 0.004, abs(q.y - wy)) * smoothstep(lead - 0.08, lead, arr * 1.25);
    extra = C2 * line * (2.6 - 1.7 * smoothstep(0.75, 1.0, arr));
  } else if (kind < 3.5) {     // a fan of rays rising from below the window; arrival: the fan opens
    vec2 d = q - vec2(0.5, -0.12); float ang = atan(d.x, d.y);
    float span = 1.2 * smoothstep(0.0, 0.9, arr) + 0.001;
    float rays = smoothstep(0.32, 0.16, abs(fract(ang / span * n * 0.5 + 0.5) - 0.5));
    float shim = 0.5 + 0.5 * sin(length(d) * 16.0 - uLT * 2.6 + ang * 2.0);
    float shim2 = 0.5 + 0.5 * sin(length(d) * 7.0 - uLT * 1.5 - ang * 3.0);
    m = (rays * (1.4 + live * (2.0 * shim * shim2 - 0.6)) + 0.1 + live * 0.25 * shim2) * smoothstep(span + 0.02, span - 0.06, abs(ang));
    col = mix(C0, C1, smoothstep(0.2, 1.1, length(d)));
    extra = C2 * smoothstep(0.08, 0.0, abs(length(d) - 0.24)) * smoothstep(span, span - 0.1, abs(ang)) * 1.2;
  } else if (kind < 4.5) {     // thin slats inside a gold-lined frame; arrival: the gold line traces the frame, then the slats
    float x = q.x + (q.y - 0.5) * 0.35; float f = fract(x * n);
    vec2 sp = q * vec2(3.0, 2.2) + vec2(uLT * 0.5, -uLT * 0.3);
    float smoke = sin(sp.x * 2.1 + sin(sp.y * 1.7 + uLT * 0.8) * 1.8) * sin(sp.y * 2.6 - sin(sp.x * 1.3 - uLT * 0.65) * 1.5);
    smoke = smoothstep(-0.2, 1.0, smoke);
    float slats = smoothstep(0.5, 0.42, abs(f - 0.5));
    m = (slats * (1.0 + live * (1.4 * smoke - 0.55)) * 1.15 + (0.06 + live * 0.6 * smoke * smoke)) * smoothstep(0.5, 1.0, arr);
    float de = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
    float pp = fract(0.375 - atan(q.y - 0.5, q.x - 0.5) / (2.0 * PI));
    float frame = smoothstep(0.016, 0.004, de) * smoothstep(pp - 0.02, pp, arr * 1.05);
    extra = C2 * frame * 3.0;
  } else if (kind < 5.5) {     // f-dusk Citrine: sun through citrus leaves; dappled spots that sway on the light clock
    vec2 p = q * vec2(5.0, 4.0);
    float sway = sin(uLT * 0.9 + q.y * 2.0) * 0.18 + sin(uLT * 0.37) * 0.1;
    p.x += sway * live;
    float n1 = sin(p.x * 1.7 + sin(p.y * 1.3 + 0.7) * 1.6) * sin(p.y * 1.9 - sin(p.x * 1.1 + 1.3) * 1.4);
    float n2 = sin(p.x * 3.3 - 1.0 + sin(p.y * 2.7) * 0.9) * sin(p.y * 3.1 + 0.4 + sin(p.x * 2.3) * 0.8);
    float leaf = smoothstep(0.12, 0.26, n1 * 0.65 + n2 * 0.35);   // 1 = light through a gap in the leaves
    m = (0.06 + 1.5 * leaf) * smoothstep(0.0, 0.6, arr);
    col = mix(C0, C1, smoothstep(0.2, 0.9, q.y)) * (0.85 + 0.3 * leaf);
  } else {                     // f-dusk Ivory: a sheer curtain in the window, its folds billowing slowly
    float b = sin(uLT * 0.55 + q.y * 1.6) * 0.5 + sin(uLT * 0.23 + 1.7) * 0.35;
    float folds = 0.5 + 0.5 * sin((q.x * n + b * live * 0.9 + 0.35 * sin(q.y * 3.0 + uLT * 0.4)) * 3.14159 * 2.0);
    m = (0.16 + 1.25 * folds * folds * folds) * smoothstep(0.0, 0.6, arr);
    col = mix(C0, C1, folds * 0.6 + q.y * 0.3);
  }
  return col * m * gain * (1.0 - flt * 0.45) + col * flt * 0.32 * gain * smoothstep(0.0, 0.5, arr) + extra;
}
void main() {
  vec2 uv = vUv;
  vec2 q = (uv - vec2(0.07, 0.07)) / vec2(0.86, 0.86);
  float inside = step(0.0, q.y) * step(q.y, 1.0);
  // f-dusk: Window Light's filmstrip (p1 / f-world light.js). The boxes' windows hang side by side like slides; the
  // finger slides the strip through the opening 1:1, so the light on the floor and on the box travels with the swipe:
  // halfway, the room shows the trailing half of one window and the leading half of the next, with the pier's shadow
  // between them. Nothing is timed; it reverses with the finger.
  float x = uStrip > 0.0 ? q.x : 1.0 - q.x;
  float si = x + uT * (1.0 + uGap), sj = si - 1.0 - uGap;
  vec3 c = vec3(0.0);
  if (si > 0.0 && si < 1.0) {
    vec2 qa = vec2(uStrip > 0.0 ? si : 1.0 - si, q.y);
    c += win(uWA, uA[0], uA[1], uA[2], uAltA, 1.0, uLiveA, qa) * smoothstep(0.0, uFeather, si) * smoothstep(1.0, 1.0 - uFeather, si);
  }
  if (sj > 0.0 && sj < 1.0) {
    vec2 qb = vec2(uStrip > 0.0 ? sj : 1.0 - sj, q.y);
    c += win(uWB, uB[0], uB[1], uB[2], uAltB, uArrB, uLiveB, qb) * smoothstep(0.0, uFeather, sj) * smoothstep(1.0, 1.0 - uFeather, sj);
  }
  // f-softneon-b: rain on the glass (Neon Rain's drops), riding with the strip's hand-over; slow, soft drops
  float rain = mix(uRainA, uRainB, smoothstep(0.2, 0.8, uT));
  if (rain > 0.001) {
    float d = max(drops(uv, uTime * 0.6, vec2(26.0, 9.0), 0.0), drops(uv + 0.37, uTime * 0.5, vec2(41.0, 13.0), 5.0) * 0.7);
    c *= 1.0 - rain * 0.55 * d;
    c += c * rain * 0.3 * smoothstep(0.3, 0.6, d) * (1.0 - smoothstep(0.6, 0.9, d));
  }
  c *= inside * smoothstep(0.0, 0.03, q.y) * smoothstep(1.0, 0.97, q.y);
  gl_FragColor = vec4(c, 1.0);
}`;

const HAZE_VERT = 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const HAZE_FRAG = `uniform sampler2D tGobo, tGrain; uniform mat4 uSpotMat; uniform float uK, uTime; varying vec3 vWp;
void main(){ vec4 p = uSpotMat * vec4(vWp, 1.0); vec3 c = vec3(0.0);
  if (p.w > 0.0) { vec2 uv = p.xy / p.w; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = texture2D(tGobo, uv).rgb; }
  float n = texture2D(tGrain, vWp.zy * 0.10 + vec2(uTime * 0.035, 0.0)).r * 0.6 + texture2D(tGrain, vWp.zy * 0.045 - vec2(uTime * 0.012, uTime * 0.02)).r * 0.4;
  float h = smoothstep(-0.6, 0.0, vWp.y) * smoothstep(1.3, 0.35, vWp.y);   // shafts at box height, never behind the header row
  gl_FragColor = vec4(c * uK * (0.35 + 1.1 * n * n) * h, 0.0); }`;

export function createNeon({ renderer, scene, camera, room, rows, boxes, Q, boxSpotK = null }) {
  const n = rows.length, TH = rows.map((r) => r.themeDef);
  const LOW = Q.get('q') === 'low';
  // f-dusk: neon is an accent only; one dose for every sign (?neon=0..1)
  const DOSE = +(Q.get('neon') ?? 0.8);   // f-softneon-b: neon signs are the room's character, at a softer dose than Neon Rain (1.0)
  const TIDE = +(Q.get('tide') ?? -1);   // -1: the shoreline enters from the screen's right
  const FILL = +(Q.get('fill') ?? 1.3);   // f-softneon-b: a cool night fill, the room stays readable   // f-dusk: the warm sky fill, brighter than Neon Rain (the client: closer to Window Light)
  // per-box numeric state, linear colours
  const KIND = { panes: 0, slats: 1, water: 2, fan: 3, frame: 4, leaves: 5, curtain: 6 };
  const SCN = rows.map((r) => (SCENE_OF[r.key] ? SCENES[SCENE_OF[r.key]] : null));
  const ST = TH.map((t) => ({
    cols: [0, 1, 2].map((k) => V3(lin(t.win.cols[k]))), alt: t.win.alt ? 1 : 0,
    win: new THREE.Vector4(KIND[t.win.kind], t.win.n, t.win.gain, t.win.flat),
    glow: V3(lin(t.win.glow || t.win.cols[0])), wallCol: V3(lin(t.wallGlow || t.win.glow || t.win.cols[0])), live: t.win.live || 0,
    spot: t.spot, keyBox: t.keyBox ?? 1, keyCol: V3(lin(t.keyCol || '#FFF0DC')), flat: t.win.flat, rimL: V3(lin(t.rim[0])), rimR: V3(lin(t.rim[1])), rimK: t.rimK,
    wash: V3(lin(t.wash)), washK: t.washK, wall: V3(t.wall), floorTint: V3(t.floor.tint), wet: t.floor.wet, rough: t.floor.rough,
    haze: t.haze, rain: t.rain, bulbs: t.bulbs, tier: t.tier,
    el: (t.sun && t.sun.el) ?? 26, az: (t.sun && t.sun.az) ?? 318, tgt: V3((t.sun && t.sun.tgt) || [-2.3, -0.45, -0.8]),
  }));

  // ---- gobo (the window the neon shines through) --------------------------------------------------------------
  const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.UnsignedByteType, colorSpace: THREE.NoColorSpace, generateMipmaps: false, depthBuffer: false });
  const gu = { uA: { value: ST[0].cols.map((c) => c.clone()) }, uB: { value: ST[0].cols.map((c) => c.clone()) },
    uWA: { value: new THREE.Vector4() }, uWB: { value: new THREE.Vector4() }, uT: { value: 0 }, uDir: { value: 1 }, uTime: { value: 0 },
    uRainA: { value: 0 }, uRainB: { value: 0 }, uArrB: { value: 1 }, uAltA: { value: 0 }, uAltB: { value: 0 }, uLT: { value: 0 }, uLiveA: { value: 0 }, uLiveB: { value: 0 },
    uGap: { value: +(Q.get('gap') ?? -0.06) }, uFeather: { value: +(Q.get('feather') ?? 0.24) }, uStrip: { value: +(Q.get('strip') ?? 1) } };
  const gq = new THREE.Scene(); gq.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GOBO_FRAG, uniforms: gu, depthTest: false, depthWrite: false })));
  const gc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // the window light, placed like p1 Window Light's sun: a narrow cone 28 m away, 26 degrees up from the front-left,
  // landing on the floor around the hero, so its panes rake long across the floor and across each box that passes
  const EL = 26 * Math.PI / 180, AZ = 318 * Math.PI / 180, DIST = 28, TGT = new THREE.Vector3(-2.3, -0.45, -0.8);
  const spot = new THREE.SpotLight(0xffffff, 18, 0, 0.15, 0.35, 0);
  spot.position.set(TGT.x + DIST * Math.cos(EL) * Math.cos(AZ), TGT.y + DIST * Math.sin(EL), TGT.z - DIST * Math.cos(EL) * Math.sin(AZ));
  spot.target.position.copy(TGT);
  spot.map = rt.texture; spot.castShadow = true;
  spot.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 2;
  spot.shadow.camera.near = 14; spot.shadow.camera.far = 44;
  scene.add(spot, spot.target);
  // box lights: a warm key from the front (stronger and flatter on the cheap boxes), two neon rims, a coloured wash
  const key = new THREE.DirectionalLight(0xfff0dc, 1); key.position.set(8, 6, 1.2); scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight(0xffffff, 1); rimL.position.set(-4, 2.6, 6); scene.add(rimL, rimL.target);
  const rimR = new THREE.DirectionalLight(0xffffff, 1); rimR.position.set(-4, 2.6, -6); scene.add(rimR, rimR.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1); scene.add(hemi);

  // ---- haze: slices parallel to the back wall that sample the projector, so the shafts are the slats ----------
  const hazeU = { tGobo: { value: rt.texture }, tGrain: { value: room.U.tGrain.value }, uSpotMat: { value: new THREE.Matrix4() }, uK: { value: 0 }, uTime: { value: 0 } };
  const hazeMat = new THREE.ShaderMaterial({ uniforms: hazeU, vertexShader: HAZE_VERT, fragmentShader: HAZE_FRAG, blending: THREE.AdditiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const SLICES = LOW ? [-6.5, -4.8, -3.2, -1.8] : [-7.4, -6.6, -5.8, -5.0, -4.2, -3.4, -2.6, -1.8];
  // one mesh, one draw call: the slices back to front (additive, so order only matters for nothing; depth-tested)
  const hp = [], hi = [];
  SLICES.forEach((x, k) => { const b = k * 4; for (const [z, y] of [[8, -0.45], [-8, -0.45], [-8, 2.15], [8, 2.15]]) hp.push(x, y, z); hi.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi);
  const haze = new THREE.Mesh(hg, hazeMat); haze.renderOrder = 3; haze.frustumCulled = false;
  scene.add(haze);
  const HAZE_PER = 0.9 / SLICES.length * (LOW ? 1.6 : 1);

  // ---- signs (one quad each on the back wall) and the marquee bulbs -------------------------------------------
  // signs hang on fine wires in the air behind the boxes (from the Mid camera the back wall sits behind the header),
  // beside the hero's lid: x -3.4 m (the bars a little further back)
  const SIGN_X = -3.4;
  const signs = [];
  TH.forEach((t, k) => (t.signs || []).forEach((s, si) => {
    const { tex, aspect } = signTexture(s.kind, s.reveal === 'flicker' ? 'draw' : s.reveal);
    const mat = signMaterial(lin(s.col)); mat.uniforms.tSign.value = tex;
    const wide = true;
    const w = wide ? s.size : s.size * aspect, h = wide ? s.size / aspect : s.size;
    const g = new THREE.PlaneGeometry(w * 1.9, h * 1.9); g.rotateY(Math.PI / 2);
    const sx = s.x ?? (s.kind === 'bars' ? -4.6 : SIGN_X);
    const m = new THREE.Mesh(g, mat); m.position.set(sx, s.pos[1], s.pos[0]); m.renderOrder = 4; m.visible = false; scene.add(m);
    // the sign's own light on the wall around it
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.2, h * 1.6).rotateY(Math.PI / 2), new THREE.ShaderMaterial({   /* f-softneon-b: a larger pool of light on the concrete */
      uniforms: { uCol: { value: V3(lin(s.col)) }, uI: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uCol; uniform float uI; varying vec2 vUv; void main(){ vec2 d = (vUv - 0.5) * 2.0; vec2 e = d * vec2(1.0, d.y > 0.0 ? 1.25 : 0.8); float a = exp(-dot(e, e) * 2.4) + 0.5 * exp(-dot(d, d) * 12.0); gl_FragColor = vec4(uCol * a * uI * 0.09, 0.0); }'   /* f-softneon-b: the tube lights the concrete around it */,
      blending: THREE.AdditiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false }));
    halo.position.set(sx - 0.03, s.pos[1], s.pos[0]);   // f-softneon-b: just in front of the concrete halo.renderOrder = 3; halo.visible = false; scene.add(halo);
    signs.push({ box: k, mesh: m, halo, seed: k * 7.1 + si * 3.3, reveal: s.reveal || 'flicker', rest: s.rest ?? 1 });
  }));
  const bulbMat = bulbMaterial(); bulbMat.uniforms.uN.value = 13; bulbMat.uniforms.uN.value = 11; bulbMat.uniforms.uAsp.value = 0.15 / (3.1 / 11);   // r6: round bulbs (cell aspect), not ovals
  const bulbs = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.15).rotateY(Math.PI / 2), bulbMat);
  bulbs.position.set(-5.9, 2.82, 0);   /* f-softneon-b: over the window in the concrete */   /* r5: on the window's top frame, clear of the status bar */   /* f-softneon-b art r4: one marquee row over the city window, like a theatre canopy */ bulbs.renderOrder = 4; bulbs.visible = false; scene.add(bulbs);

  // ---- mirror pass for the wet floor ---------------------------------------------------------------------------
  const MIRROR = !LOW;
  const reflRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const mirrorCam = camera.clone(); mirrorCam.layers.set(1);
  for (const l of [spot, key, rimL, rimR, hemi]) l.layers.enable(1);
  for (const k of ['back', 'left', 'right']) if (room.meshes[k]) room.meshes[k].layers.enable(1);
  room.track.children.forEach((m) => m.layers.enable(1));
  for (const s of signs) { s.mesh.layers.enable(1); s.halo.layers.enable(1); }
  bulbs.layers.enable(1);
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const fwd = new THREE.Vector3(), tgt = new THREE.Vector3();
  room.U.tGobo.value = rt.texture;
  room.U.tRefl.value = reflRT.texture; room.U.uReflOn.value = MIRROR ? 1 : 0;
  function setSize(w, h) { reflRT.setSize(Math.max(16, Math.round(w * 0.5)), Math.max(16, Math.round(h * 0.5))); room.U.uRes.value.set(w, h); }
  const noMirror = [];
  function renderMirror() {
    if (!MIRROR) return;
    const fy = room.fy;
    camera.getWorldDirection(fwd);
    mirrorCam.position.copy(camera.position); mirrorCam.position.y = 2 * fy - camera.position.y;
    tgt.copy(camera.position).add(fwd); tgt.y = 2 * fy - tgt.y;
    mirrorCam.up.set(0, -1, 0); mirrorCam.lookAt(tgt);
    mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect; mirrorCam.near = camera.near; mirrorCam.far = camera.far; mirrorCam.updateProjectionMatrix();
    mirrorCam.updateMatrixWorld();
    room.U.uReflMat.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    room.floor.visible = false; for (const o of noMirror) o.visible = false; room.U.uMirrorPass.value = 1;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(reflRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, mirrorCam);
    renderer.setRenderTarget(prev); renderer.setClearColor(0x000000, 0);
    room.floor.visible = true; for (const o of noMirror) o.visible = o.userData._vis; room.U.uMirrorPass.value = 0;
  }

  // ---- per-frame state ------------------------------------------------------------------------------------------
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), cL = new THREE.Color(), sunT = new THREE.Vector3();
  const mixTo = (target, a, b, w) => { tmpA.copy(a).lerp(b, w); target.setRGB(tmpA.x, tmpA.y, tmpA.z); };   // no allocation per frame
  let blade = -1, bladeArmed = true, veinRest = 0, bladeKey = 0, idle = 0, alive = 0, aliveT = 0, lightT = 0, wasMoving = true, settle = 0, lastPos = 0, dir = 1;
  // two clocks: aliveT (rain, haze drift, breathing, bulb chase) runs only at rest; lightT (the window's living light:
  // water, shimmer, smoke, the sweep) never pauses, so the light is already moving when its box arrives
  const S = { i: 0, j: 1, t: 0, w: 0, alive: 0 };
  const arrive = (t) => smooth(0.28, 0.92, t);   // f-neon-tex: the next box's neon rides with the shoreline   // the next box's own arrival plays over the second two thirds of the swipe
  const rmF = { position: 0, dt: 0 };

  function apply(i, j, t, f) {
    const A = ST[i], B = ST[j], w = smooth(0.12, 0.88, t);   // round 4: the room follows continuously (about 40 % over at t = .5)   // the room (floor, reflections, wash, haze) follows the window a beat later
    // the materials: the tide travels with the room's lag (the floor follows the light); A's water drains a little ahead
    if (room.setScenes) room.setScenes(SCN[i], SCN[j], smooth(0.12, 0.92, t), smooth(0.05, 0.8, t), TIDE);   // motion r3: box j always enters from the right, so the shore does too (position-driven, reverses with the finger)
    room.U.uLT.value = lightT; room.U.uCausK.value = 1;
    S.i = i; S.j = j; S.t = t; S.w = w; S.arrive = arrive(t);   // read by tools (and Motion's button, if it hooks in)
    // gobo
    for (let k = 0; k < 3; k++) { gu.uA.value[k].copy(A.cols[k]); gu.uB.value[k].copy(B.cols[k]); }
    gu.uWA.value.copy(A.win); gu.uWB.value.copy(B.win); gu.uAltA.value = A.alt; gu.uAltB.value = B.alt;
    gu.uT.value = t; gu.uDir.value = dir; gu.uArrB.value = arrive(t);
    gu.uRainA.value = A.rain; gu.uRainB.value = B.rain; gu.uTime.value = aliveT;
    if (boxSpotK) boxSpotK.value = 1 - 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1));   // round 4: the sun stays on the boxes through the drag (was a 65 % dip)
    gu.uLT.value = lightT; gu.uLiveA.value = A.live; gu.uLiveB.value = B.live;
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(gq, gc); renderer.setRenderTarget(prev);
    // the sun swings with the strip (p1): each box has its own low sunset angle, eased across the swipe
    { const u = t * t * (3 - 2 * t); sunT.copy(A.tgt).lerp(B.tgt, u);
      const el = (A.el + (B.el - A.el) * u) * Math.PI / 180, az = (A.az + (B.az - A.az) * u) * Math.PI / 180;
      spot.position.set(sunT.x + DIST * Math.cos(el) * Math.cos(az), sunT.y + DIST * Math.sin(el), sunT.z - DIST * Math.cos(el) * Math.sin(az));
      spot.target.position.copy(sunT); spot.target.updateMatrixWorld(); spot.updateMatrixWorld(); }
    const bloom = 1 + 0.07 * settle;
    spot.intensity = (A.spot + (B.spot - A.spot) * w) * bloom * (1 + 0.15 * Math.sin(Math.PI * t));   // motion r3: less mid-swipe glare
    // box lights
    const flat = A.flat + (B.flat - A.flat) * w, rimK = A.rimK + (B.rimK - A.rimK) * w;
    key.intensity = (0.55 + flat * 1.9) * (A.keyBox + (B.keyBox - A.keyBox) * w) * (1 + 0.7 * bladeKey);   // the blade warms the box as it passes mixTo(key.color, A.keyCol, B.keyCol, w);
    mixTo(rimL.color, A.rimL, B.rimL, w); rimL.intensity = rimK * 2.4;
    mixTo(rimR.color, A.rimR, B.rimR, w); rimR.intensity = rimK * 2.4;
    mixTo(hemi.color, A.wash, B.wash, w); hemi.intensity = (A.washK + (B.washK - A.washK) * w) * 0.8 * FILL * (1 + 0.4 * Math.sin(Math.PI * t));   // no dark dip mid-swipe   // a low fill: the window patch carries the light
    // room
    const U = room.U;
    mixTo(U.uWallTint.value, A.wall, B.wall, w);
    mixTo(U.uFloorTint.value, A.floorTint, B.floorTint, w);
    U.uWet.value = A.wet + (B.wet - A.wet) * w; U.uRough.value = A.rough + (B.rough - A.rough) * w;
    U.uStreak.value = 0.035 + 0.05 * (A.wet + (B.wet - A.wet) * w); U.uTime.value = aliveT;
    U.uWallGlow.value = Math.min(1, A.wet + (B.wet - A.wet) * w) * 1.25;
    mixTo(U.uGlowCol.value, A.glow, B.glow, w); mixTo(U.uWallCol.value, A.wallCol, B.wallCol, w);   // one clean reflection colour on the floor
    U.uFloorSpot.value = 1 - 0.25 * Math.min(1, (A.wet + (B.wet - A.wet) * w));   // a mirror floor shows the light as reflections, not as a lit carpet
    mixTo(cL, A.cols[0], B.cols[0], w); room.brass.emissive.copy(cL).multiplyScalar(0.06);
    // haze
    hazeU.uK.value = (A.haze + (B.haze - A.haze) * w) * HAZE_PER * bloom; hazeU.uTime.value = aliveT;
    haze.visible = hazeU.uK.value > 0.0005;
    spot.shadow.updateMatrices(spot); hazeU.uSpotMat.value.copy(spot.shadow.matrix);
    // signs: the leaving box's dim out over the first 40 %, the arriving box's strike over the last 45 %
    // the box's own neon: the leaving box's dims by a third of the way; the arriving box's draws itself (or strikes with
    // a flicker) over its arrival, driven by the finger, so it reverses on a spring-back
    const a = arrive(t);
    for (const s of signs) {
      let v = 0, rv = 1;
      if (s.box === i) v = 1 - smooth(0.35, 0.62, t);   /* f-softneon-b wall r2: dims while the next one ignites (no dark gap) */   /* f-softneon-b r1: out by 60 %, no overlap with the arriving sign */   /* f-softneon-b r5: dims to 40 %, out only once the next tube has lit */   // round 6: staggered, no double exposure   // motion r3: the leaving sign fades as the arriving one starts drawing (no dead zone)
      else if (s.box === j) {
        if (s.reveal === 'flicker') { const d = Math.exp(-Math.pow((a - 0.42) / 0.045, 2)); v = smooth(0.12, 0.6, a) * (1 - 0.8 * d); }   // one short neon start-up flicker
        else { const sa = smooth(0.45, 0.75, t); const ign = sa < 0.08 ? 0.0 : sa < 0.16 ? 0.7 : sa < 0.24 ? 0.25 : sa < 0.32 ? 0.85 : sa < 0.38 ? 0.5 : 1.0;   // f-softneon-b motion r3: a neon ignition (two quick flickers, then warm-up)
          v = sa; rv = sa; }
      }
      const breathe = 1 + 0.035 * alive * Math.sin(aliveT * 1.25 + s.seed) + 0.015 * alive * Math.sin(aliveT * 3.1 + s.seed * 2);
      const I = DOSE * v * breathe * bloom * (s.box === j ? 1 + (s.rest - 1) * smooth(0.9, 1.0, rv) * smooth(0.9, 1.0, t) : s.rest);
      s.mesh.material.uniforms.uI.value = I; s.mesh.material.uniforms.uReveal.value = rv; s.halo.material.uniforms.uI.value = I * (s.box === j ? smooth(0.6, 1.0, rv) : 1);
      s.mesh.visible = s.halo.visible = I > 0.003;
    }
    const bv = A.bulbs + (B.bulbs - A.bulbs) * w;   // f-softneon-b r5: the marquee stays lit through the swipe (no power dip)
    bulbMat.uniforms.uReveal.value = 1;
    bulbMat.uniforms.uI.value = bv * bloom; bulbMat.uniforms.uTime.value = aliveT; bulbs.visible = bv > 0.003 && Q.get('window') === '1';   /* f-softneon-b (team 17 Nov): the marquee row goes with the window */
  }

  return {
    spot, rt, gobo: gu, S, setSize, renderMirror, reflRT, mirrorCam,
    hideInMirror(o) { noMirror.push(o); },
    /** f: stage frame; called after the boxes are placed, before the mirror and the main render */
    update(f) {
      const pos = f.position, p = mod(pos, n), i = Math.floor(p), t = p - i, j = (i + 1) % n;
      if (pos !== lastPos) dir = pos > lastPos ? 1 : -1;   // the window fills from the side the next box comes from
      lastPos = pos;
      const centred = Math.abs(pos - Math.round(pos)) < 0.003;
      const want = !f.moving && centred && !f.reducedMotion ? 1 : 0;
      alive += (want - alive) * Math.min(1, f.dt / (want ? 0.6 : 0.12));
      aliveT += f.dt * alive;
      // iOS critic r2 (battery): after 10 s without input the living light slows to a third (it never freezes)
      idle = f.moving ? 0 : idle + f.dt; const calm = 1 - 0.66 * smooth(10, 16, idle);
      if (!f.reducedMotion) lightT += f.dt * calm;
      if (wasMoving && !f.moving && centred && !f.reducedMotion) settle = 1;
      wasMoving = f.moving;
      settle = Math.max(0, settle - f.dt / 0.9);
      S.alive = alive;
      // round 4: Obsidian's last-light blade, once per landing on a box whose scene has gold veins
      const hero = ((Math.round(pos) % n) + n) % n, veined = !!(SCN[hero] && SCN[hero].veins);
      if (f.moving || !centred || !veined) { if (blade >= 0 && f.moving) blade = -1; veinRest = Math.max(0, veinRest - f.dt / 0.25); bladeArmed = true; }
      else if (bladeArmed && !f.reducedMotion) { blade = 0; bladeArmed = false; }
      else if (f.reducedMotion && veined) veinRest = 1;
      if (blade >= 0) { blade += f.dt / 3.2; /* f-softneon-b motion r3: a slow sheen, not lightning */ if (blade >= 1) { blade = 1.0001; } veinRest = Math.min(1, veinRest + f.dt / 1.2); }
      room.U.uBlade.value = blade >= 1 ? 1.5 : blade; room.U.uVeinRest.value = veinRest;
      bladeKey = blade >= 0 && blade < 1 ? Math.exp(-Math.pow((blade - 0.45) / 0.22, 2)) : 0;
      for (const o of noMirror) o.userData._vis = o.visible;
      apply(i, j, t, f);
    },
    /** reduced motion: crossfade from box a to box b by w (0..1), nothing travels */
    updateRM(a, b, w, f) { dir = 1; rmF.position = a; rmF.dt = f.dt; apply(a, b, w, rmF); },
  };
}
