// Architectural light strips in wall coordinates. The ends run beyond the viewport.
import * as THREE from 'three';
function paths(kind) {
  const flipped=kind.endsWith('R'), family=kind.replace(/R$/,'');
  const curves=[];
  const path=(fn)=>Array.from({length:161},(_,i)=>{
    const x=(i/160-.5)*5.24;
    return [flipped?-x:x,fn(x)];
  });
  const soft=x=>Math.sqrt(x*x+.055);
  if(family==='arc') curves.push(path(x=>.29-.165*x*x));
  if(family==='archline') {
    for(const offset of [0,.14]) curves.push(path(x=>.24-offset-.72*Math.pow(x/2.5,4)));
  }
  if(family==='sweep') {
    for(const offset of [0,.14]) curves.push(path(x=>.31*Math.sin(1.37*x+.32)-offset));
  }
  if(family==='bend') {
    for(const offset of [0,.16]) curves.push(path(x=>.29*Math.tanh((x+1.29-offset)*3.2)-offset));
  }
  if(family==='fold') {
    for(const offset of [0,.15]) curves.push(path(x=>.3-.46*(soft(x-1.42+offset)+soft(x+1.42-offset)-2.84+2*offset)-offset));
  }
  return curves;
}
const cache = new Map();
export function signTexture(kind, reveal = 'draw') {
  const ck = kind + ':' + reveal;
  if (cache.has(ck)) return cache.get(ck);
  const wide = true, W = wide ? 1024 : 512, H = wide ? (kind === 'bars' || kind === 'line' ? 256 : 512) : 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const sx = wide ? W / 5.6 : W / 2.6, sy = kind === 'bars' || kind === 'line' ? H / 1.4 : wide ? H / 2.4 : H / 2.6;
  const draw = (lw, blur, style, alpha) => {
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = style; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = style; g.shadowBlur = blur; g.globalAlpha = alpha;
    for (const p of paths(kind)) { g.beginPath(); p.forEach(([x, y], k) => { const X = W / 2 + x * sx, Y = H / 2 - y * sy; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
    g.restore();
  };
  const fine = true;
  draw(fine ? 11 : 30, fine ? 46 : 70, '#ff0000', 0.55); draw(fine ? 5 : 14, fine ? 18 : 28, '#ff0000', 0.8);   // glow (R)
  draw(fine ? 2.4 : 6, 3, '#00ff00', 1.0);   // core (G)
  // drawing order (B): segment by segment, the larger value wins where strokes overlap
  const P = paths(kind), pts = P.flat(), xs = pts.map((q) => q[0]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), ax = Math.max(Math.abs(x0), Math.abs(x1));
  let total = 0; for (const q of P) for (let k = 1; k < q.length; k++) total += Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]);
  let run = 0;
  g.save(); g.globalCompositeOperation = 'lighten'; g.lineCap = 'round'; g.lineWidth = 34;
  for (const q of P) for (let k = 1; k < q.length; k++) {
    run += Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]);
    const xm = (q[k][0] + q[k - 1][0]) / 2;
    const v = reveal === 'lr' ? (xm - x0) / (x1 - x0) : reveal === 'centre' ? Math.abs(xm) / ax : run / total;
    g.strokeStyle = `rgb(0,0,${Math.round(Math.min(1, v) * 250 + 3)})`;
    g.beginPath(); g.moveTo(W / 2 + q[k - 1][0] * sx, H / 2 - q[k - 1][1] * sy); g.lineTo(W / 2 + q[k][0] * sx, H / 2 - q[k][1] * sy); g.stroke();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const out = { tex: t, aspect: W / H };
  cache.set(ck, out); return out;
}

export function signMaterial(colLinear) {
  return new THREE.ShaderMaterial({
    uniforms: { tSign: { value: null }, uCol: { value: new THREE.Vector3(...colLinear) }, uI: { value: 0 }, uReveal: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tSign; uniform vec3 uCol; uniform float uI, uReveal; varying vec2 vUv;
void main(){ vec3 s = texture2D(tSign, vUv).rgb; float p = (s.b * 255.0 - 3.0) / 250.0;
  float on = uReveal >= 0.999 ? 1.0 : smoothstep(p - 0.015, p + 0.005, uReveal);
  float tip = uReveal < 0.999 ? smoothstep(0.05, 0.0, abs(p - uReveal)) * step(0.02, s.b) : 0.0;   // the hot pen tip
  vec3 core = mix(uCol, vec3(1.0), 0.18 + 0.35 * tip) * s.g * (6.8 + 7.5 * tip); /* f-softneon-b r1: cores tinted toward the hue */ vec3 glow = uCol * s.r * 2.6;
  gl_FragColor = vec4((core + glow) * uI * on, 0.0); }`,
    blending: THREE.AdditiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false,
  });
}

// Marquee bulbs behind the cheap boxes: a row of out-of-focus warm bulbs with a slow chase (bokeh discs, no texture).
export function bulbMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uTime: { value: 0 }, uN: { value: 24 }, uCol: { value: new THREE.Vector3(1.0, 0.62, 0.26) }, uReveal: { value: 1 }, uAsp: { value: 2.2 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uI, uTime, uN, uReveal, uAsp; uniform vec3 uCol; varying vec2 vUv;
void main(){ float x = vUv.x * uN; float k = floor(x); vec2 d = vec2(fract(x) - 0.5, (vUv.y - 0.5) * uAsp);
  float disc = smoothstep(0.3, 0.16, length(d)); float rim = smoothstep(0.1, 0.24, length(d)) * disc; float halo = exp(-dot(d, d) * 9.0) * 0.35;   // f-softneon-b iOS r2: smaller bulbs, warm rim, a soft glow
  float chase = 0.62 + 0.38 * smoothstep(0.4, 1.0, sin(k * 1.9 - uTime * 2.2) * 0.5 + 0.5);
  float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
  float on = smoothstep(k / uN, k / uN + 0.04, uReveal * 1.08);   // arrival: the bulbs light one after another
  gl_FragColor = vec4(uCol * (disc * 0.35 + rim * 0.8 + halo) * chase * uI * edge * on * 2.2, 0.0); }`,
    blending: THREE.AdditiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false,
  });
}
