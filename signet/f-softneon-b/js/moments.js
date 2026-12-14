// f-dusk: particle moments for the lower boxes (night round, 2026-11-17). One small Points cloud per box that asks for
// one in js/themes.js (`motes`), placed around its own spot on the ring, so it travels with the box and fades with it.
//   petals (Cherry): blossom petals drifting down through the sunbeam, turning as they fall
//   dust   (Rosewood): fine warm dust motes floating slowly in the shafts
// Living motion only at rest-ish (the light clock); Reduce Motion: still, half visible. Budget: <= 48 points per box,
// one draw call each, drawn only while their box is near the front.
import * as THREE from 'three';

function sprite(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  if (kind === 'rain') {     // f-softneon-b: a thin falling streak, brightest at its head
    const gr = g.createLinearGradient(0, 4, 0, 60); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(30, 4, 4, 56);
  } else if (kind === 'petals') {   // a soft five-sided blossom petal, notched at the tip
    g.translate(32, 32); g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(22, 10, 18, -20, 4, -26); g.lineTo(0, -20); g.lineTo(-4, -26); g.bezierCurveTo(-18, -20, -22, 10, 0, 26); g.fill();
    const gr = g.createRadialGradient(0, 18, 2, 0, 0, 30); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fill();
  } else {                   // a soft round mote
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const VERT = `attribute vec4 aSeed; uniform float uT, uSize, uKind, uFall; varying float vA; varying float vRot;
void main() {
  vec3 p = position;
  float ph = aSeed.x * 6.2831, sp = 0.6 + aSeed.y * 0.8;
  if (uKind < 0.5) {   // petals: fall through a 2.2 m column, sway, wrap
    float y = mod(p.y - uT * 0.16 * sp * uFall, 2.2);
    p.y = y - 0.35; p.z += sin(uT * 0.7 * sp + ph) * 0.18; p.x += cos(uT * 0.5 * sp + ph) * 0.1;
    vA = smoothstep(0.0, 0.25, y) * smoothstep(2.2, 1.8, y); vRot = uT * (0.8 + aSeed.z) + ph;
  } else if (uKind > 1.5) {   // f-softneon-b rain: fall fast through a 2.4 m column, a slight wind slant, wrap
    float y = mod(p.y - uT * 2.6 * sp, 2.4);
    p.y = y - 0.4; p.z += y * 0.06;
    vA = smoothstep(0.0, 0.3, y) * smoothstep(2.4, 1.9, y) * (0.5 + 0.5 * aSeed.z); vRot = 0.0;
  } else {             // dust: drift slowly in place
    p += vec3(sin(uT * 0.21 * sp + ph), sin(uT * 0.17 * sp + ph * 1.7) * 0.8, cos(uT * 0.19 * sp + ph)) * 0.12;
    vA = 0.45 + 0.55 * sin(uT * 0.6 * sp + ph) * sin(uT * 0.6 * sp + ph); vRot = 0.0;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + 0.6 * aSeed.w) * (1500.0 / -mv.z);
}`;
const FRAG = `uniform sampler2D tSprite; uniform vec3 uCol; uniform float uK; varying float vA; varying float vRot;
void main() {
  vec2 q = gl_PointCoord - 0.5; float c = cos(vRot), s = sin(vRot); q = mat2(c, -s, s, c) * q;
  vec4 t = texture2D(tSprite, q + 0.5);
  float a = t.a * vA * uK; if (a < 0.01) discard;
  gl_FragColor = vec4(uCol * t.rgb * a, a);
}`;

export function createMoments({ scene, rows, boxes, room }) {
  const list = [];
  rows.forEach((r, k) => {
    const m = r.themeDef.motes; if (!m) return;
    const N = m.n || 40, pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    let s = 1 + k * 97; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      // a loose column in front-left of the box (toward the window), out of the box silhouette's middle
      // (local +x faces the camera, +z is screen left, toward the window)
      if (m.kind === 'rain') { pos[i * 3] = -1.2 + rnd() * 2.0; pos[i * 3 + 1] = rnd() * 2.4; pos[i * 3 + 2] = (rnd() < 0.6 ? 1.05 + rnd() * 1.0 : -1.05 - rnd() * 0.9); }   // iOS r2: beside the box, never over its face
      else if (m.kind === 'petals') { pos[i * 3] = -0.9 + rnd() * 2.1; pos[i * 3 + 1] = rnd() * 2.2; pos[i * 3 + 2] = (rnd() < 0.72 ? 0.7 + rnd() * 1.0 : -0.75 - rnd() * 0.8); }
      else { pos[i * 3] = -1.6 + rnd() * 2.2; pos[i * 3 + 1] = 0.55 + rnd() * 1.3; pos[i * 3 + 2] = -1.5 + rnd() * 3.0; }
      seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    const u = { uT: { value: 0 }, uSize: { value: m.size || 0.05 }, uKind: { value: m.kind === 'petals' ? 0 : m.kind === 'rain' ? 2 : 1 }, uFall: { value: 1 }, tSprite: { value: sprite(m.kind) },
      uCol: { value: new THREE.Color(m.col || '#FFFFFF') }, uK: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: m.kind === 'petals' ? THREE.NormalBlending : THREE.AdditiveBlending, premultipliedAlpha: true });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; pts.visible = false;
    boxes[k].add(pts);   // rides with its box on the ring
    list.push({ k, pts, u, gain: m.gain ?? 1 });
  });
  let t = 0;
  return {
    /** every frame: a = |ring angle| of each box (0 = in front), dt, reduced motion */
    update(angles, dt, rm) {
      if (!rm) t += dt;
      for (const L of list) {
        const a = angles[L.k], vis = Math.max(0, 1 - a / 0.5);
        L.u.uT.value = t; L.u.uK.value = vis * L.gain * (rm ? 0.5 : 1); L.pts.visible = vis > 0.01;
      }
    },
  };
}
