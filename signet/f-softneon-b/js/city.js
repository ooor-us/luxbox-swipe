// f-softneon-b: the window onto the rainy city (round 1, art critic: "no window, no city, no rain anywhere").
// One tall window in the back wall behind the hero (from the Mid camera the back wall is the top ~240 CSS px, behind
// the header row). Inside: a night city as soft out-of-focus lights in the box's two window colours, three depths that
// slide with the finger (parallax: the city moves with the swipe, like the light on the floor), rain on the glass
// (runnels with a bright head and static beads), a thin dark frame with two mullions. Dim on purpose (the room's
// light source, not a screen): the brightest bokeh sits around 0.35 before tone mapping. Reflected in the wet floor.
// Per box (js/themes.js): win.cols[0..1] the city colours, rain 0..1, city (optional) = brightness gain.
import * as THREE from 'three';
import { lin } from './themes.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `uniform vec3 uC0, uC1, uC2; uniform float uPos, uTime, uRain, uK, uAspect, uMirror; varying vec2 vUv;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// one layer of out-of-focus lights: a jittered grid, one soft disc per cell (some cells empty)
vec3 bokeh(vec2 p, float scale, float seed, float rad, float dens) {
  vec2 g = p * scale; vec2 c = floor(g); vec3 acc = vec3(0.0);
  for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) {
    vec2 cc = c + vec2(float(dx), float(dy));
    float r = h2(cc + seed);
    if (r > dens) continue;
    vec2 o = vec2(h2(cc + seed + 1.7), h2(cc + seed + 4.3));
    float d = length(g - cc - o);
    float rr = rad * (0.55 + 0.9 * h2(cc + seed + 7.1));
    float disc = smoothstep(rr, rr * 0.55, d) * (0.75 + 0.25 * smoothstep(rr * 0.4, rr * 0.9, d));   // a faint brighter rim, like a lens
    float pick = h2(cc + seed + 9.9);
    vec3 col = pick < 0.45 ? uC0 : pick < 0.85 ? uC1 : uC2;
    acc += col * disc * (0.35 + 0.65 * h2(cc + seed + 3.3));
  }
  return acc;
}
void main() {
  vec2 uv = vUv; vec2 p = vec2(uv.x * uAspect, uv.y);
  // the night: deep blue-violet sky at the top, the city's own glow rising from the bottom
  vec3 c = mix(vec3(0.09, 0.1, 0.17), mix(uC0, uC1, 0.5) * 0.3 + vec3(0.06, 0.06, 0.1), smoothstep(0.95, 0.0, uv.y));   // art r4: a dusk-blue evening sky
  // art r4: a blurred skyline in the lower 40 % (towers of random height, sliding with the finger) with a few vertical
  // neon signs on them in the box's colours, all out of focus behind the wet glass
  { float sx = p.x * 7.0 + uPos * 0.9; float b = floor(sx); float hgt = 0.18 + 0.24 * h1(b + 2.0);
    float tower = smoothstep(hgt + 0.02, hgt - 0.02, uv.y) * smoothstep(0.0, 0.06, fract(sx)) * smoothstep(1.0, 0.94, fract(sx));
    float depth = h1(b + 5.5);   // r6: far towers fade into the haze
    c = mix(c, vec3(0.03, 0.035, 0.06) + mix(uC0, uC1, h1(b)) * 0.05, tower * mix(0.85, 0.45, depth));
    vec2 wg = vec2(sx * 5.0, uv.y * 28.0); vec2 wf = fract(wg) - 0.5;   // r6: soft out-of-focus window lights, not a checker
    float win = smoothstep(0.42, 0.05, length(wf * vec2(1.0, 1.5))) * step(0.6, h2(floor(wg))) * tower * step(uv.y, hgt - 0.03);
    c += mix(uC1, vec3(1.0, 0.85, 0.6), 0.5) * win * 0.07 * mix(1.0, 0.5, depth);
    float sg = step(0.62, h1(b + 9.0)); float sxl = fract(sx);
    float neonBar = sg * smoothstep(0.12, 0.02, abs(sxl - 0.5)) * smoothstep(hgt - 0.02, hgt - 0.08, uv.y) * smoothstep(hgt - 0.24, hgt - 0.16, uv.y);
    c += (h1(b + 4.0) < 0.5 ? uC0 : uC2) * neonBar * 1.3; }
  // rain on the glass: beads and runnels bend the city a little (refraction) and catch its light
  float col = floor(p.x * 34.0); float sp = 0.18 + 0.5 * h1(col);
  float yh = fract(-uTime * sp * 0.6 + h1(col + 3.0));   // r5: runnels you can see move                  // a runnel's head travels down the pane
  float fx = abs(fract(p.x * 34.0) - 0.5);
  float trail = smoothstep(0.12, 0.0, fx) * smoothstep(yh, yh + 0.35, uv.y) * smoothstep(yh + 0.6, yh + 0.35, uv.y) * step(0.55, h1(col + 8.0));
  float head = smoothstep(0.3, 0.0, length(vec2(fx, (uv.y - yh) * 40.0))) * step(0.55, h1(col + 8.0));
  vec2 bg = p * 26.0; vec2 bc = floor(bg); float bd = length(fract(bg) - 0.5 - (vec2(h2(bc), h2(bc + 2.0)) - 0.5) * 0.5);
  float bead = smoothstep(0.16, 0.06, bd) * step(0.72, h2(bc + 5.0));
  vec2 warp = vec2(bead * 0.012 + trail * 0.006 + head * 0.02, 0.0) * uRain;
  vec2 q = p + warp;
  // three depths of city lights; the far ones barely move, the near ones slide most with the finger
  c += bokeh(q + vec2(uPos * 0.18, 0.0), 14.0, 1.0, 0.12, 0.25) * 0.45 * smoothstep(1.0, 0.25, uv.y);
  c += bokeh(q + vec2(uPos * 0.36, 0.03), 8.0, 7.0, 0.16, 0.18) * 0.7 * smoothstep(1.0, 0.15, uv.y);
  c += bokeh(q + vec2(uPos * 0.62, 0.11), 4.2, 13.0, 0.2, 0.12) * 0.7;
  c *= mix(0.5, 1.0, smoothstep(0.25, 0.75, uv.y));   // iOS r2: calmer behind the Recently-acquired row (lower half of the window)
  // the water catches the light: beads and runnel heads glint, trails darken the glass a touch
  vec3 lit = mix(uC0, uC1, 0.5);
  c += lit * (bead * 0.18 + head * 0.9 + trail * 0.16) * uRain + vec3(0.7, 0.75, 0.85) * head * 0.12 * uRain;   // motion r3: runnels you can see
  c *= 1.0 - trail * 0.2 * uRain;
  // frame and two mullions (dark metal), a soft vignette inside the frame
  float fr = step(0.012, uv.x) * step(uv.x, 0.988) * step(0.014, uv.y) * step(uv.y, 0.986);   // f-softneon-b r1: a thin metal frame
  float mull = smoothstep(0.0022, 0.0, abs(uv.x - 0.5)) * 0.9;   // r1: one slim mullion, not a TV grid
  c = mix(vec3(0.09, 0.07, 0.05), c, fr) * (1.0 - clamp(mull, 0.0, 1.0) * 0.8);
  float ed = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  c *= 0.8 + 0.2 * smoothstep(0.0, 0.25, ed);
  c += mix(uC0, uC1, 0.5) * 0.06 * smoothstep(0.05, 0.014, ed) * fr;   // r1: the reveal catches the city light (a recess, not a screen)
  gl_FragColor = vec4(c * uK * mix(1.0, 0.7, uMirror), 1.0);
}`;

export function createCity({ scene, rows, Q, room, wallX = -7.96 }) {
  const K = +(Q.get('city') ?? 1);
  const W = +(Q.get('cityw') ?? 3.2), H = +(Q.get('cityh') ?? 1.75), Y0 = +(Q.get('cityy') ?? 0.95);   // f-softneon-b: a smaller window set into the concrete
  const ST = rows.map((r) => { const t = r.themeDef; return { c0: new THREE.Vector3(...lin(t.win.cols[0])), c1: new THREE.Vector3(...lin(t.win.cols[1])), c2: new THREE.Vector3(...lin(t.cityAccent || t.win.glow || t.win.cols[0])), rain: Math.max(0.45, t.rain ?? 0.3), k: (t.city ?? 1) }; });
  const U = { uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uPos: { value: 0 }, uTime: { value: 0 },
    uRain: { value: 0 }, uK: { value: 0.5 * K }, uAspect: { value: W / H }, uMirror: room.U.uMirrorPass };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthWrite: true });
  const g = new THREE.PlaneGeometry(W, H); g.rotateY(Math.PI / 2);   // faces +X, toward the camera
  const mesh = new THREE.Mesh(g, mat); mesh.position.set(wallX + 0.02, Y0 + H / 2, 0); mesh.layers.enable(1); mesh.renderOrder = 2;
  if (Q.get('window') === '1') scene.add(mesh);   // f-softneon-b (team 17 Nov): no window; the back is the concrete only (?window=1 to compare)

  // round 1 + team direction: a soft neon edge on the ring the boxes travel on, in the hero's sign colour, and a low
  // neon skirting glow where the back wall meets the floor (the critic's "black band"); both reflected in the floor
  const SC = rows.map((r) => { const t = r.themeDef, c = t.ring || (t.signs && t.signs[0] && t.signs[0].col) || t.win.glow || t.win.cols[0]; return new THREE.Vector3(...lin(c)).multiplyScalar(t.ringK ?? 1); });
  const GL = rows.map((r) => new THREE.Vector3(...lin(r.themeDef.win.glow || r.themeDef.win.cols[0])));
  const R = room.cfg.ring.r;
  const RK = +(Q.get('ringk') ?? 1.0); let drag = 0;
  const ringU = { uCol: { value: new THREE.Vector3() }, uK: { value: RK }, uR: { value: R } };
  const ringMat = new THREE.ShaderMaterial({ uniforms: ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, toneMapped: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uCol; uniform float uK, uR; varying vec2 vP;
      void main(){ float d = abs(length(vP) - (uR + 0.06));
        float core = smoothstep(0.014, 0.004, d), glow = exp(-d * d / 0.006);
        gl_FragColor = vec4(uCol * (core * 1.6 + glow * 0.45) * uK, 0.0); }` });
  const rgFlat = new THREE.RingGeometry(R - 0.2, R + 0.32, 256, 1);
  const ringMesh = new THREE.Mesh(rgFlat, ringMat); ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(room.cfg.ring.cx, room.fy + 0.004, room.cfg.ring.cz); ringMesh.renderOrder = 2; ringMesh.layers.enable(1);
  scene.add(ringMesh);
  const skU = { uCol: { value: new THREE.Vector3() }, uK: { value: +(Q.get('skirtk') ?? 0.35) } };
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.9).rotateY(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: skU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uCol; uniform float uK; varying vec2 vUv;
      void main(){ float y = vUv.y; float line = smoothstep(0.05, 0.0, abs(y - 0.06)); float wash = exp(-y * 4.0);
        float ends = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        gl_FragColor = vec4(uCol * (line * 0.9 + wash * 0.5) * ends * uK, 0.0); }` }));
  sk.position.set(wallX + 0.03, room.fy + 0.45, 0); sk.renderOrder = 2; sk.layers.enable(1); scene.add(sk);
  // r1: the marquee's warm spill on the concrete just under the bulbs
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7).rotateY(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float e = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x); gl_FragColor = vec4(vec3(1.0, 0.66, 0.34) * 0.16 * pow(vUv.y, 2.0) * e, 0.0); }' }));
  sp.position.set(wallX + 0.025, 2.82 - 0.3, 0); sp.renderOrder = 2; if (Q.get('window') === '1') scene.add(sp);   // the marquee spill goes with the window
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let time = 0;
  return {
    mesh,
    update(pos, dt, reduced) {
      const n = rows.length, p = ((pos % n) + n) % n, i = Math.floor(p), t = p - i, j = (i + 1) % n, w = smooth(0.12, 0.88, t);
      const A = ST[i], B = ST[j];
      U.uC0.value.copy(A.c0).lerp(B.c0, w); U.uC1.value.copy(A.c1).lerp(B.c1, w); U.uC2.value.copy(A.c2).lerp(B.c2, w);
      U.uRain.value = A.rain + (B.rain - A.rain) * w; U.uK.value = 0.5 * K * (A.k + (B.k - A.k) * w);
      U.uPos.value = pos;
      const mv = Math.abs(pos - Math.round(pos)) > 0.002 ? 1 : 0; drag += (mv - drag) * Math.min(1, dt / 0.25); ringU.uK.value = RK * (1 + 0.25 * drag);   // brighter while dragging
      ringU.uCol.value.copy(SC[i]).lerp(SC[j], w); skU.uCol.value.copy(GL[i]).lerp(GL[j], w);
      if (!reduced) time += dt; U.uTime.value = time;
    },
  };
}
