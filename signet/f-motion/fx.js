// Effect objects for the jumps. All are created once at mount (so no shader compiles while you tap), all are
// additive and sit on the box or on the floor right around it (they work in a room or an open landscape alike).
// One extra point light only: it is added before World's pre-warm compile, so its cost is constant.

export function createFx(THREE, scene) {
  const add = (o) => { scene.add(o); return o; };

  // ---- floor: a soft pool of light and a thin running ring, in world xz around the box -------------------------
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uCol: { value: new THREE.Color(1, 0.8, 0.55) }, uPool: { value: 0 }, uPoolR: { value: 2 },
      uRing: { value: 0 }, uRingR: { value: 1 }, uRingW: { value: 0.12 }, uC: { value: new THREE.Vector2() },
      uFoot: { value: new THREE.Vector2(1.35, 1.08) }, uFrontKeep: { value: 0 }, uRingEdge: { value: 1 },
    },
    vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uCol; uniform float uPool, uPoolR, uRing, uRingR, uRingW, uFrontKeep, uRingEdge; uniform vec2 uC, uFoot; varying vec2 vW;
      void main(){
        vec2 d = vW - uC;
        // distance from the box footprint (a rounded rectangle), so light hugs the box edge, not a disc under it
        vec2 q = abs(d) - uFoot; float e = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
        float pool = uPool * exp(-max(e, 0.) * 2.6 / max(uPoolR, .01)) * smoothstep(-0.25, 0.05, e);
        // nothing in front of the box (toward the camera), where the box name sits (iOS critic: contrast)
        float front = 1. - smoothstep(0.05, 0.45, d.x - uFoot.x);
        pool *= max(front, uFrontKeep);   // q (20 Nov): its pool too, so the light is even all round
        float r = length(d);
        float rw = r > uRingR ? uRingW * uRingEdge : uRingW;   // q (18 Nov): a crisper leading edge, soft behind it
        float ring = uRing * exp(-pow((r - uRingR) / rw, 2.)) * smoothstep(0.9, 1.6, r);
        ring *= max(front, uFrontKeep);   // q (18 Nov) lets part of its ring run in front of the box
        gl_FragColor = vec4(uCol * (pool + ring) * 0.22, 1.);
      }`,
    transparent: true, depthWrite: false, toneMapped: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // colour only, alpha untouched (see seamMat)
    // (20 Nov) ahead of floor inlays drawn with polygonOffset -4 (Sunlit Window walls' brass ring track cut a dark cord through q's band)
    polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
  });
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), floorMat));
  floor.renderOrder = 3; floor.visible = false; floor.frustumCulled = false;

  // ---- blob: a soft footprint shadow that widens and pales as the box rises (the contact decal fades out) ------
  const blobMat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uSoft: { value: 0.1 }, uC: { value: new THREE.Vector2() }, uFoot: { value: new THREE.Vector2(1.35, 1.08) }, uYaw: { value: 0 } },
    vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uA, uSoft, uYaw; uniform vec2 uC, uFoot; varying vec2 vW;
      void main(){ vec2 d = vW - uC; float c = cos(uYaw), s = sin(uYaw); d = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
        vec2 q = abs(d) - uFoot + uSoft * .5; float e = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
        gl_FragColor = vec4(0., 0., 0., uA * (1. - smoothstep(-uSoft, uSoft, e))); }`,
    transparent: true, depthWrite: false,
    // multiply the floor by (1 - a): dst * (1 - srcAlpha), alpha untouched
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const blob = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), blobMat));
  blob.renderOrder = 2; blob.visible = false; blob.frustumCulled = false;

  // ---- dust: motes thrown out along the floor from the footprint edge ------------------------------------------
  const N = 260, g = new THREE.BufferGeometry();
  const seed = new Float32Array(N * 4), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    seed.set([a, 0.6 + Math.random() * 1.0, Math.random(), Math.random()], i * 4);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 9 }, uAmp: { value: 0 }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(1, 0.85, 0.7) },
      uFoot: { value: new THREE.Vector2(1.35, 1.08) }, uPx: { value: 1 }, uLen: { value: 0.75 }, uSz: { value: 1 }, uUp: { value: 1 } },
    vertexShader: `attribute vec4 aSeed; uniform float uT, uAmp, uPx, uLen, uSz, uUp; uniform vec3 uC; uniform vec2 uFoot; varying float vA;
      void main(){
        float a = aSeed.x, sp = aSeed.y, r1 = aSeed.z, r2 = aSeed.w;
        vec2 dir = vec2(cos(a), sin(a));
        // start on the footprint edge
        vec2 s = dir / max(abs(dir.x) / uFoot.x, abs(dir.y) / uFoot.y);
        float k = 3.2, t = uT * (0.8 + 0.4 * r2);
        float out_ = sp * (1. - exp(-k * t)) / k * 2.2 * (0.5 + 0.5 * uAmp);
        float up = (0.02 + 0.13 * r1) * (1. - exp(-t * 5.)) * (0.6 + 0.6 * uAmp) - 0.08 * t * t;
        vec3 p = uC + vec3(s.x + dir.x * out_, max(up, 0.) * uUp + 0.02, s.y + dir.y * out_);
        vec4 mv = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float life = clamp(uT / (uLen * (0.7 + 0.5 * r1)), 0., 1.);
        vA = uAmp * smoothstep(0., .06, uT) * (1. - life) * (1. - life) * step(r2, 0.6 * (0.35 + 0.65 * uAmp));
        gl_PointSize = uPx * (0.035 + 0.06 * r1) * uSz / -mv.z;
      }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c, c) * 4.; float a = vA * exp(-d * 3.); gl_FragColor = vec4(uCol * a * .35, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const dust = add(new THREE.Points(g, dustMat)); dust.frustumCulled = false; dust.visible = false; dust.renderOrder = 4;
  // sand (idle v, Amethyst; critic r1: added light read as champagne fizz): the same grains, drawn as colour over the floor
  const sandMat = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(dustMat.uniforms), uAlpha: { value: 0.4 } }, vertexShader: dustMat.vertexShader,
    fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c, c) * 4.; float a = min(1., vA * exp(-d * 3.) * uAlpha); gl_FragColor = vec4(uCol * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const sand = add(new THREE.Points(g, sandMat)); sand.frustumCulled = false; sand.visible = false; sand.renderOrder = 4;

  // ---- seam: a glow band hugging the lid seam, parented to the jumping box -----------------------------------
  const seamMat = new THREE.ShaderMaterial({
    // uSweepOn = 1 (options i, j): only a soft window of light travelling along the front seam (uSweep 0..1, width uSweepW),
    // with a soft core (uSoft): light that seems to come out of the gap rather than a drawn line
    uniforms: { uI: { value: 0 }, uCol: { value: new THREE.Color('#FFC46E') }, uOpen: { value: 0 },
      uSweep: { value: 0.5 }, uSweepW: { value: 0.22 }, uSweepOn: { value: 0 }, uSoft: { value: 0 }, uFall: { value: 0.045 }, uLine: { value: 0.32 }, uShine: { value: 0 }, uTaper: { value: 0 }, uTaperGain: { value: 3.2 }, uCol2: { value: new THREE.Color('#E9A85E') } },
    vertexShader: 'attribute float aSide; varying vec2 vUv; varying float vSide; void main(){ vUv = uv; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uI, uOpen, uSweep, uSweepW, uSweepOn, uSoft, uFall, uLine, uShine, uTaper, uTaperGain; uniform vec3 uCol, uCol2; varying vec2 vUv; varying float vSide;
      void main(){ float v = (vUv.y - .5) * 2.; float w = 0.10 + 0.25 * uOpen;
        float core = exp(-v * v / (w * w * mix(.08, .40, uSoft))); float halo = exp(-v * v / (w * w * mix(1., 1.8, uSoft))) * mix(.35, .95, uSoft);
        // a little more light just under the lid than below the seam: it reads as coming out of the gap
        float lip = mix(1., 0.55 + 0.7 * smoothstep(-0.6, 0.4, v), uSoft);
        float ends = smoothstep(0., .06, vUv.x) * smoothstep(1., .94, vUv.x);
        float win = 1.;
        if (uSweepOn > .5) { float d = (vUv.x - uSweep) / uSweepW; win = (vSide < .5 ? exp(-d * d) : 0.);
          // the light stops well inside the box corners, and dips where the clasp covers the seam (no latch flash)
          win *= smoothstep(0.04, .18, vUv.x) * smoothstep(.96, .82, vUv.x) * (0.5 + 0.5 * smoothstep(.07, .16, abs(vUv.x - .5)))   /* one pass, half strength behind the clasp (critics r3) */; }
        // steady inner shine (k, l): the whole seam, softer at the corners, half strength behind the clasp
        else if (uSoft > .5) { ends = smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x); if (vSide < .5) win = 0.5 + 0.5 * smoothstep(.07, .16, abs(vUv.x - .5)); }
        // e-style glow for m, n (critics mn1): brightest behind the clasp, 30 % at the front corners, sides faint
        // (mn2) the core itself tapers: full within about a quarter of the width around the clasp, ~15 % at the corners,
        // dimmed where the clasp crosses the seam (no bloom on the plate); a softer, thinner core than e's
        float coreW = 1.6;
        // (mn3) ~55 % of the front, centred on the clasp, gone 25 % in from each corner; a softer core and a little
        // light falling onto the leather below, so it reads as light escaping the seam, not a drawn line
        // (the team 2026-11-11) the shine runs across the whole front opening at the same intensity, fading only at the
        // very corners; a thin core in the gap and a short fixed fall onto the base (not driven by the lid), so it looks
        // the same on pale and dark leather (the wide halo read as a painted band on Ivory)
        if (uTaper > .5) { win = vSide < .5 ? smoothstep(.015, .06, vUv.x) * smoothstep(.985, .94, vUv.x) : 0.;
          float y = v * 0.17;
          core = exp(-y * y / (0.006 * 0.006)); halo = y < 0. ? 0.55 * exp(-y * y / (0.026 * 0.026)) : 0.3 * exp(-y * y / (0.008 * 0.008));
          coreW = 1.0; }
        vec3 c = uCol * (core * mix(coreW, 0.22, uSoft) + halo) * lip;
        // soft mode (i, j; art critic r2): a thin line under the lid edge; the light falls down onto the base rim and is
        // cut off by the lid above (at most a whisper of spill), so it reads as coming out of the gap
        if (uSoft > .5) { float y = v * 0.17; float line = exp(-pow(y / 0.006, 2.)); float below = y < 0. ? exp(-pow(y / uFall, 2.)) : exp(-pow(y / 0.008, 2.));
          c = uCol * line * uLine + uCol2 * below * 0.7; }   // core kept under white (both critics r2)
        // inner shine (k, l; critics kl1): the source is the gap itself; soft both ways (a little up onto the lid lip,
        // more down onto the base), brightest mid-front, tapering to half at the corners and wrapping ~18 % along each
        // side; a gentle unevenness along the length so it is not a perfectly even strip
        if (uShine > .5) {
          float y = v * 0.17 - 0.003;   // centred in the gap, not on the base below it (critics kl3)
          float g = y > 0. ? 0.75 * exp(-pow(y / 0.034, 2.)) : exp(-pow(y / uFall, 2.));   // a soft top edge: the lid lip gets ~40-60 % (critics kl3)
          float core = exp(-pow(y / 0.010, 2.));
          float along = vSide < .5 ? (0.18 + 0.82 * pow(sin(3.14159 * vUv.x), 1.6)) * (0.8 + 0.2 * smoothstep(.06, .15, abs(vUv.x - .5)))
                      : (vSide < 1.5 ? 0.18 * (1. - smoothstep(0., .10, vUv.x)) : (vSide > 2.5 ? 0.18 * smoothstep(.90, 1., vUv.x) : 0.));   // real corner falloff (critics kl3)
          float vary = 0.85 + 0.15 * sin(vUv.x * 23.0 + vSide * 2.1) * sin(vUv.x * 7.3 + 1.3);
          c = uCol * core * uLine + uCol2 * g * 0.85;
          gl_FragColor = vec4(c * uI * along * vary, 1.); return; }
        vec3 o = c * uI * ends * win;
        // taper mode (m): warm gold laid over the leather (premultiplied 'over', not added), so the line reads the same
        // on pale Ivory and on dark leathers: a bright core in the gap and a short soft fall; HDR colour so it glows
        if (uTaper > .5) { float a = clamp((core + halo) * uI * ends * win, 0., 0.92); gl_FragColor = vec4(uCol * uTaperGain * a, a); return; }
        gl_FragColor = vec4(o, 1.); }`,
    // adds colour only (ONE, ONE) and leaves the target's alpha alone: with AdditiveBlending the alpha accumulated
    // above 1 in World's half-float target and its tone pass brightened the leather under the band (a broad yellow
    // band on Ivory, invisible on dark leather)
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  let seam = null;
  function buildSeam(bb, y) {   // bb: base box bounds in box space; four strips just outside the faces
    const o = 0.012, hgt = 0.34, g2 = new THREE.BufferGeometry(), P = [], U = [], I = [], S = [];
    const x0 = bb.min.x - o, x1 = bb.max.x + o, z0 = bb.min.z - o, z1 = bb.max.z + o;
    const sides = [[[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]]];
    sides.forEach(([a, b], k) => {
      const base = k * 4;
      P.push(a[0], y - hgt / 2, a[1], b[0], y - hgt / 2, b[1], b[0], y + hgt / 2, b[1], a[0], y + hgt / 2, a[1]);
      U.push(0, 0, 1, 0, 1, 1, 0, 1); S.push(k, k, k, k);
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 1)); g2.setIndex(I);
    seam = new THREE.Mesh(g2, seamMat); seam.renderOrder = 5; seam.visible = false; seam.frustumCulled = false;
    return seam;
  }

  // ---- glint: a soft round spark with a short horizontal streak, on the clasp ---------------------------------
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  { const c = cv.getContext('2d'); const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,240,215,.55)'); gr.addColorStop(0.45, 'rgba(255,220,170,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    const st = c.createLinearGradient(0, 0, 128, 0); st.addColorStop(0, 'rgba(0,0,0,0)'); st.addColorStop(0.5, 'rgba(255,245,225,.6)'); st.addColorStop(1, 'rgba(0,0,0,0)');
  }   // no streak: a soft highlight (critic: a star flare reads as a latch flash)
  const glintMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 });
  const glint = add(new THREE.Sprite(glintMat)); glint.renderOrder = 6; glint.visible = false; glint.scale.setScalar(0.5);

  // ---- motes (idle t, v on Onyx; 2026-11-23): a few fine points released from a fixed emitter (the seam line at the
  // top of the hop, or the floor around the box at landing), rising slowly with a little wobble, twinkling, fading.
  // Positions come from the shader (uT = time since release), so nothing is updated per particle on the CPU.
  const MN = 48, mg = new THREE.BufferGeometry(), mseed = new Float32Array(MN * 4);
  // .x: the side alternates with the index (balanced left/right); .y: the index order picks which motes show (uCount)
  const SIDE = [0, 1, 1, 0, 1, 1];   // the first six (t): two on one side, four on the other
  for (let i = 0; i < MN; i++) mseed.set([((i < 6 ? SIDE[i] : i % 2) ? 0.5 : 0) + 0.5 * Math.random(), (i + 0.5) / MN, Math.random(), Math.random()], i * 4);
  mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MN * 3), 3));
  mg.setAttribute('aSeed', new THREE.BufferAttribute(mseed, 4));
  const motesMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 9 }, uAmp: { value: 0 }, uMode: { value: 0 }, uO: { value: new THREE.Vector3() }, uAx: { value: new THREE.Vector3(0, 0, 1) },
      uN: { value: new THREE.Vector3(1, 0, 0) }, uFoot: { value: new THREE.Vector2(1.35, 1.08) }, uRise: { value: 0.2 }, uDrift: { value: 0.05 },
      uLife: { value: 1.6 }, uStag: { value: 0.4 }, uCount: { value: 0.6 }, uSize: { value: 0.02 }, uSpread: { value: 0.6 }, uSpan: { value: 0.92 }, uGap: { value: 0 }, uVary: { value: 1.3 }, uCore: { value: 0 }, uSides: { value: 0 }, uWob: { value: 0.04 }, uPx: { value: 1 },
      uCol: { value: new THREE.Color(1, 0.8, 0.5) } },
    vertexShader: `attribute vec4 aSeed; uniform float uT, uAmp, uMode, uRise, uDrift, uLife, uStag, uCount, uSize, uSpread, uSpan, uGap, uVary, uSides, uWob, uPx; uniform vec3 uO, uAx, uN; uniform vec2 uFoot; varying float vA;
      void main(){
        float ti = uT - aSeed.w * uStag, life = uLife * (0.7 + 0.6 * aSeed.z), x = ti / life, tt = max(ti, 0.);
        vec3 p0;
        if (uMode < 0.5) { float u = aSeed.x * 2. - 1.; p0 = uO + uAx * sign(u) * (uGap + (uSpan - uGap) * abs(u)) + uN * 0.03 + vec3(0., (fract(aSeed.w * 7.31) - 0.5) * 0.1, 0.); }
        else { float a = uSides > 0.5 ? sign(aSeed.z - 0.5) * (0.55 + 0.9 * aSeed.x) : (aSeed.x * 2. - 1.) * 1.45; /* front arc only (embers behind the box never show); sides: off the front face's wordmark */ vec2 d = vec2(cos(a), sin(a)); vec2 s = d / max(abs(d.x) / uFoot.x, abs(d.y) / uFoot.y);
               s += d * uSpread * aSeed.y; p0 = uO + vec3(s.x, 0.02, s.y); }
        vec3 side = normalize(cross(vec3(0., 1., 0.), uN) + vec3(1e-4));
        float up = uRise * (1. - 0.5 * uVary + uVary * fract(aSeed.z * 3.7 + aSeed.w)) * tt * (1. - 0.3 * clamp(x, 0., 1.));   // each mote its own rise   // a wide spread of speeds: no level row
        vec3 p = p0 + vec3(0., up, 0.) + uN * uDrift * tt * (0.5 + aSeed.z) + side * sin(tt * (1.2 + 1.4 * aSeed.y) + aSeed.z * 6.28) * uWob * tt;
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float tw = 0.7 + 0.3 * sin(tt * (4. + 3. * aSeed.y) + aSeed.x * 40.);
        vA = uAmp * step(0., ti) * step(x, 1.) * smoothstep(0., 0.15, x) * (1. - smoothstep(0.45, 1., x)) * tw * step(aSeed.y, uCount);
        gl_PointSize = uPx * uSize * (0.6 + 0.8 * aSeed.z) / -mv.z;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uCore; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c, c) * 4.;
      float a = vA * (uCore > .5 ? 0.85 * (0.7 * exp(-d * 28.) + 0.3 * exp(-d * 5.)) : exp(-d * 4.) * .6);   // t: a small core in a soft halo (critic r2)
      gl_FragColor = vec4(uCol * a, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const motes = add(new THREE.Points(mg, motesMat)); motes.frustumCulled = false; motes.visible = false; motes.renderOrder = 4;

  // ---- corner glints (idle u, 2026-11-23): four soft sparks for the brass corners, each with its own opacity -----
  const cg = document.createElement('canvas'); cg.width = cg.height = 64;
  { const c = cg.getContext('2d'); const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.3, 'rgba(255,214,150,.6)'); gr.addColorStop(0.65, 'rgba(255,200,130,.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }
  const cornerTex = new THREE.CanvasTexture(cg);
  const corners = [0, 1, 2, 3].map(() => { const m = new THREE.SpriteMaterial({ map: cornerTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }); const sp = add(new THREE.Sprite(m)); sp.renderOrder = 6; sp.visible = false; return sp; });

  // ---- one point light (under / sweep / seam spill) ------------------------------------------------------------
  const light = add(new THREE.PointLight(0xffd7a0, 0, 4.5, 2));
  light.castShadow = false;

  return {
    // seam blend: 'over' (premultiplied, alpha untouched) for m's gold line, colour-only add for the other modes
    seamOver(on) { if (seamMat.userData.over === on) return; seamMat.userData.over = on;
      seamMat.blendSrc = THREE.OneFactor; seamMat.blendDst = on ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor; },
    floor, floorMat, blob, blobMat, dust, dustMat, seamMat, buildSeam, get seam() { return seam; }, glint, glintMat, light, motes, motesMat, corners, sand, sandMat,
    reset() {
      blob.visible = false; floor.visible = false; floorMat.uniforms.uPool.value = 0; floorMat.uniforms.uRing.value = 0;
      dust.visible = false; dustMat.uniforms.uAmp.value = 0;
      if (seam) seam.visible = false; seamMat.uniforms.uI.value = 0;
      glint.visible = false; glintMat.opacity = 0; light.intensity = 0;
      motes.visible = false; motesMat.uniforms.uAmp.value = 0; for (const c of corners) { c.visible = false; c.material.opacity = 0; } sand.visible = false;
    },
    dispose() {
      for (const o of [floor, blob, dust, glint, light, seam, motes, sand, ...corners]) if (o) o.removeFromParent();
      mg.dispose(); motesMat.dispose(); sandMat.dispose(); cornerTex.dispose(); for (const c of corners) c.material.dispose();
      floor.geometry.dispose(); floorMat.dispose(); blob.geometry.dispose(); blobMat.dispose(); g.dispose(); dustMat.dispose(); seamMat.dispose(); glintMat.map.dispose(); glintMat.dispose();
      if (seam) seam.geometry.dispose();
    },
  };
}
