/* 8 · Onyx: the top box, the richest motion. A noble black marble in the manner of Nero Portoro:
   honed black stone (matte, not glossy) that stays mostly black, with a few long gold veins that
   follow one grain, drawn live by a WebGL shader:
     - classic marble structure: veins are level lines across a shallow diagonal grain, bent by
       slow turbulence, so they run long and undulate instead of swirling
     - every thread lives: it is born at a random point, grows along the grain like a crack
       running through the stone with its tip glowing, splits into two threads that drift
       apart, and fades while new threads are born elsewhere
     - three families with their own rhythms: main veins (~20s lives), finer branches at a
       steeper angle (~14s), pale hairlines (~9s)
     - the golden haze Portoro carries around its veins, faint warm clouds in the black, and a
       soft light gliding along the grain, antique gold to champagne
   On top, the gold rim: a shimmer of golds flowing round it with a running spark (CSS). Swiping makes the veins flare.
   Without WebGL the still marble shows. The WebGL plumbing is shared: js/gl-layer.js. */
{
  const FRAG = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform float uTime;
    uniform float uP;                       // swipe progress, 0 -> 1

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = m * p;
        a *= 0.5;
      }
      return v;
    }

    // One family of threads: the level lines of ph (two phase units apart), each thread with its
    // own life. It is born at a random point, grows along the grain like a crack running through
    // the stone with its tip glowing, splits into two that drift apart, then fades, while other
    // threads are being born. Returns (thread, haze).
    // presence is the share of thread slots that ever carry a thread, and keep the share of its
    // cycle a thread stays visible before resting, so families stay sparse.
    vec2 threads(float ph, float k, float along, float t, float speed, float widthPx, float seed, float presence, float keep) {
      float idx = floor(ph * 0.5 + 0.5);
      float d = ph - idx * 2.0;                                   // phase offset from this thread
      float h0 = hash(vec2(idx, seed));
      float h1 = hash(vec2(idx + 17.0, seed));
      float h2 = hash(vec2(idx + 41.0, seed));
      float life = fract(t * speed * (0.8 + 0.4 * h1) + h0);
      float dirSign = h2 > 0.5 ? 1.0 : -1.0;
      float start = (h1 - 0.5) * 260.0 + 160.0;                   // where along the grain it is born
      float x = (along - start) * dirSign;
      float reach = smoothstep(0.0, 0.5, life) * 360.0;            // how far it has grown
      float grown = smoothstep(-12.0, 4.0, x) * (1.0 - smoothstep(reach - 28.0, reach + 2.0, x));
      // visible for part of its cycle, then a rest before it is born again
      float alive = smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(keep - 0.18, keep, life))
                  * step(hash(vec2(idx + 73.0, seed)), presence);
      float w = widthPx * k;                                       // width in phase units
      float sep = smoothstep(0.3, 0.65, life) * (w * 9.0 + 0.12);  // the split: two threads parting
      float prof = max(exp(-pow((d - sep) / w, 2.0)), exp(-pow((d + sep) / w, 2.0)));
      float tip = exp(-pow((x - reach) / 7.0, 2.0)) * (1.0 - smoothstep(0.4, 0.5, life));
      float haze = exp(-pow(d / (w * 7.0), 2.0));
      return vec2(prof * grown * alive * (1.0 + 1.5 * tip), haze * grown * alive);
    }

    void main() {
      vec2 p = vec2(vUv.x * 351.0, (1.0 - vUv.y) * 60.0);   // pill px, y down
      float t = uTime;

      // the stone's grain runs on a shallow diagonal, rising to the right
      vec2 perp = normalize(vec2(0.3, 1.0));
      vec2 dir = vec2(perp.y, -perp.x);
      float along = dot(p, dir);
      float across = dot(p, perp);

      // slow turbulence that bends the threads as they live
      vec2 s = p * vec2(0.009, 0.02);
      float w1 = fbm(s + vec2(t * 0.03, -t * 0.02));
      float w2 = fbm(s * 2.4 + vec2(4.0 - t * 0.04, 1.0 + t * 0.03));

      // three families, each with its own rhythm of births: main veins (~20s lives), finer
      // branches at a steeper angle (~14s), pale hairlines (~9s)
      vec2 a = threads(across * 0.028 + w1 * 2.2 + w2 * 0.7, 0.028, along, t, 0.045, 0.9, 1.0, 1.0, 1.0);
      float across2 = dot(p, normalize(vec2(0.55, 1.0)));
      vec2 b = threads(across2 * 0.05 + w1 * 1.6 + w2 * 2.0 + 3.0, 0.05, along, t, 0.07, 0.6, 2.0, 0.6, 0.7);
      vec2 c = threads(across * 0.1 + w2 * 3.5 + w1 * 1.0, 0.1, along, t, 0.11, 0.45, 3.0, 0.35, 0.65);

      // faint warm clouds in the black, and a soft light gliding along the grain
      float cloud = fbm(s * 1.6 + vec2(9.0, 3.0) + t * 0.02);
      float glide = smoothstep(0.65, 1.0, 0.5 + 0.5 * sin(along * 0.03 - t * 1.1 + w1 * 5.0));

      vec3 col = vec3(0.028, 0.024, 0.02);
      col += vec3(0.07, 0.055, 0.035) * smoothstep(0.4, 0.85, cloud);
      vec3 gold = vec3(0.84, 0.66, 0.34);                  // antique gold
      vec3 pale = vec3(1.0, 0.92, 0.72);                   // champagne, where the light is
      float flare = (1.0 + uP * 0.7) * 0.78;              // the gold kept a little light overall
      col += gold * (a.y * 0.12 + b.y * 0.04) * flare;     // the golden haze around the threads
      col += mix(gold, pale, 0.35 + 0.5 * glide) * a.x * (0.85 + 0.4 * glide) * flare;
      col += gold * b.x * 0.6 * flare;
      col += pale * c.x * 0.35 * flare;

      // keep the white label readable: the threads dim a little behind it
      float veil = 1.0 - smoothstep(0.6, 1.25, length((p - vec2(181.0, 30.0)) / vec2(100.0, 16.0)));
      col = mix(col, col * 0.45, veil * smoothstep(0.08, 0.4, dot(col, vec3(0.299, 0.587, 0.114))));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`;

  CTA.register({
    id: 'tier-onyx',
    name: 'Onyx',
    tag: 'Hero',
    box: 'onyx',
    tintable: false,
    desc: 'Noble black marble, Portoro-like: gold threads are born, grow, part and fade',
    notes: [
      'Material: a noble black marble in the manner of Nero Portoro. Honed and matte, mostly black, with a few long gold veins along one grain: main veins that fade in and out, finer branches at a steeper angle, sparse pale hairlines, a golden haze around the veins and faint warm clouds.',
      'Motion design, in a WebGL shader, the richest of the set: every gold thread lives. It is born, grows along the grain like a crack with a glowing tip, splits into two threads that drift apart, and fades while new ones are born elsewhere: main veins, finer branches and hairlines, each on its own rhythm. A soft light glides along the grain. Swiping makes them flare.',
      'The rim gets its own animation: a gold shimmer (antique gold, champagne, deep bronze) flows round the edge (9s) with a bright spark chasing it (4.2s). Without WebGL the still marble shows.',
    ],
    render: ({ tier }) => tier({
      under: '<div class="ox-marble"></div><canvas class="ox-gl tr-gl" aria-hidden="true"></canvas><div class="ox-grain"></div>',
      over: '<i class="ox-iris" aria-hidden="true"></i>',
    }),
    mount: (cta, ctx) => { CTA.gl.run(cta, cta.querySelector('.ox-gl'), ctx, { frag: FRAG, start: 13 }); },
  });
}
