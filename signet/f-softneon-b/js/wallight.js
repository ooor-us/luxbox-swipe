// f-softneon-b (team feedback 2026-11-17): no window. The moving-light feel lives on the concrete wall instead: light
// projected from an off-screen source (a gobo / slatted light) falls across the wall in each box's gem hues, and the
// patterns hang side by side like Window Light's filmstrip, sliding 1:1 with the finger, so halfway through a swipe
// the wall shows the trailing part of one box's light and the leading part of the next. The light is multiplied by the
// concrete's own albedo and catches its relief, so it reads as light on the material, not a sticker.
// Per box (js/themes.js): wallLight = { kind: 'slats'|'panes'|'dapple'|'fan'|'arcs'|'blades', cols: [hue, hue2], k }.
import * as THREE from 'three';
import { lin } from './themes.js';

const KIND = { slats: 0, panes: 1, dapple: 2, fan: 3, arcs: 4, blades: 5, refract: 6, star: 7, sheen: 8, web: 9, shards: 10 };
const VERT = 'varying vec2 vUv; varying vec3 vWp; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `uniform sampler2D tAlb, tH; uniform vec2 uRep; uniform vec3 uA0, uA1, uB0, uB1; uniform float uKA, uKB, uT, uKa, uKb, uTime, uSpan;
varying vec2 vUv; varying vec3 vWp;
float pat(float kind, vec2 p, float tm) {   // p: wall metres, origin behind the hero; returns 0..1 light
  if (kind < 0.5) {            // slats: soft diagonal bars, like light through louvres
    float s = fract((p.x * 0.9 + p.y * 0.55) * 1.6); return smoothstep(0.0, 0.18, s) * smoothstep(0.62, 0.42, s);
  } else if (kind < 1.5) {     // panes: a projected window grid, softly skewed
    vec2 q = vec2(p.x + p.y * 0.35, p.y) * vec2(1.25, 1.6); vec2 f = abs(fract(q) - 0.5);
    return smoothstep(0.5, 0.38, max(f.x, f.y * 0.95)) * smoothstep(-0.5, 1.3, p.y);
  } else if (kind < 2.5) {     // dapple: soft round spots drifting very slowly (light through leaves or glass blocks)
    vec2 q = p * 1.7 + vec2(tm * 0.03, 0.0); float a = sin(q.x * 2.1 + sin(q.y * 1.7)) * sin(q.y * 2.3 + sin(q.x * 1.3));
    return smoothstep(0.15, 0.75, a);
  } else if (kind < 3.5) {     // fan: rays from a low point below the floor
    vec2 o = p - vec2(0.0, -1.6); float an = atan(o.x, o.y); float r = fract(an * 2.6); return smoothstep(0.0, 0.2, r) * smoothstep(0.55, 0.35, r) * smoothstep(0.6, 1.6, length(o));
  } else if (kind < 4.5) {     // arcs: soft concentric arcs, like a lamp's rings
    float d = length(p - vec2(0.0, -0.8)); float r = fract(d * 1.4); return smoothstep(0.0, 0.25, r) * smoothstep(0.7, 0.45, r);
  } else if (kind < 5.5) {     // blades: two or three long thin blades of light, slow and precise (the top box)
    float s = fract((p.x * 0.35 - p.y * 0.12) * 1.1); return smoothstep(0.0, 0.05, s) * smoothstep(0.16, 0.1, s);
  } else if (kind < 6.5) {     // refract (Glass): thin crisp lines, as light bent by a glass block
    float a = abs(sin(p.x * 3.1 + 0.6 * sin(p.y * 2.2))), b = abs(sin((p.x * 0.5 + p.y) * 2.6 + 0.5 * sin(p.x * 1.7)));
    return (smoothstep(0.08, 0.0, a) + smoothstep(0.06, 0.0, b) * 0.7) * smoothstep(-0.8, 0.6, p.y);
  } else if (kind < 7.5) {     // star (Sapphire): thin rays from a facet point up and to the right, like light through a cut stone
    vec2 o = p - vec2(2.6, 1.5); float an = atan(o.y, o.x); float r = abs(fract(an * 3.2) - 0.5);
    return smoothstep(0.06, 0.0, r) * smoothstep(0.4, 1.4, length(o)) * smoothstep(5.0, 2.0, length(o));
  } else if (kind < 8.5) {     // sheen (Pearl): one large soft oval pool, off-centre
    vec2 d = (p - vec2(1.4, 1.4)) / vec2(2.6, 1.5); return exp(-dot(d, d) * 1.6);
  } else if (kind < 9.5) {     // web (Emerald): the floor water's caustic web reflected up the wall, slow
    vec2 q = p * 1.5 + vec2(tm * 0.05, tm * 0.03); float a = sin(q.x * 2.1 + sin(q.y * 1.7 + tm * 0.1)) * sin(q.y * 2.3 + sin(q.x * 1.3));
    return smoothstep(0.14, 0.0, abs(a)) * 0.9;
  }
  // shards (Quartz): angular, faceted soft light, as through cut rose quartz
  float s1 = fract((p.x * 0.8 + p.y * 0.6) * 1.3), s2 = fract((p.x * 0.7 - p.y * 0.9) * 1.1);
  return smoothstep(0.0, 0.12, s1) * smoothstep(0.55, 0.4, s1) * smoothstep(0.0, 0.12, s2) * smoothstep(0.6, 0.45, s2) * 1.4;
}
void main() {
  vec2 p = vec2(-vWp.z, vWp.y - 0.4);                     // screen-right = -z
  // the filmstrip: box i's light slides out to the left as box j's slides in from the right, 1:1 with the finger
  float xa = p.x + uT * uSpan, xb = p.x + (uT - 1.0) * uSpan;
  // art r1: one soft wipe edge, locked to the finger, between the two rooms' light (no double exposure, no dip)
  float e = (0.5 - uT) * uSpan * 1.2, wb = smoothstep(e - 0.5, e + 0.5, p.x);
  float la = pat(uKA, vec2(xa, p.y), uTime) * (1.0 - wb), lb = pat(uKB, vec2(xb, p.y), uTime) * wb;
  float hy = smoothstep(-0.9, -0.2, p.y) * smoothstep(2.3, 1.1, p.y);   // wall r2: strongest at box height, gone before the header rows
  vec3 ca = mix(uA0, uA1, smoothstep(-1.5, 1.5, xa)), cb = mix(uB0, uB1, smoothstep(-1.5, 1.5, xb));
  vec2 tuv = vUv * uRep; vec3 alb = texture2D(tAlb, tuv).rgb; float h = texture2D(tH, tuv).r;
  float relief = 0.75 + 0.5 * (h - 0.5) * 2.0;             // crests catch more light, pores and tie-holes less
  vec3 c = (ca * la * uKa + cb * lb * uKb) * hy * alb * relief;
  c = min(c, alb * 0.5);   // art r1: the light never washes the concrete out to plaster
  gl_FragColor = vec4(c, 0.0);
}`;

export function createWallLight({ scene, rows, Q, wall }) {
  const K = +(Q.get('wl') ?? 1.9), SPAN = +(Q.get('wlspan') ?? 7.0);
  const ST = rows.map((r) => { const w = r.themeDef.wallLight || { kind: 'slats', cols: [r.themeDef.win.glow, r.themeDef.win.cols[0]], k: 0.5 };
    return { kind: KIND[w.kind] ?? 0, c0: new THREE.Vector3(...lin(w.cols[0])), c1: new THREE.Vector3(...lin(w.cols[1] || w.cols[0])), k: (w.k ?? 0.5) * K }; });
  const U = { tAlb: { value: wall.mesh.material.map }, tH: { value: wall.mesh.material.bumpMap }, uRep: { value: wall.mesh.material.map.repeat.clone() },
    uA0: { value: new THREE.Vector3() }, uA1: { value: new THREE.Vector3() }, uB0: { value: new THREE.Vector3() }, uB1: { value: new THREE.Vector3() },
    uKA: { value: 0 }, uKB: { value: 0 }, uKa: { value: 0 }, uKb: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uSpan: { value: SPAN } };
  const p = wall.mesh.geometry.parameters;
  const geo = new THREE.PlaneGeometry(p.width, p.height); geo.rotateY(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(wall.mesh.position); mesh.position.x += 0.012; mesh.renderOrder = 2; mesh.layers.enable(1);
  scene.add(mesh);
  let time = 0;
  return {
    mesh,
    update(pos, dt, reduced) {
      const n = rows.length, q = ((pos % n) + n) % n, i = Math.floor(q), t = q - i, j = (i + 1) % n;
      const A = ST[i], B = ST[j];
      U.uA0.value.copy(A.c0); U.uA1.value.copy(A.c1); U.uB0.value.copy(B.c0); U.uB1.value.copy(B.c1);
      U.uKA.value = A.kind; U.uKB.value = B.kind; U.uKa.value = A.k; U.uKb.value = B.k; U.uT.value = t;
      if (!reduced) time += dt; U.uTime.value = time;   // only the dapple drifts (very slowly); everything else moves only with the finger
    },
  };
}
