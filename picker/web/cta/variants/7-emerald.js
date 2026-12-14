/* 7 · Emerald: deep green stone with its jardin, brought to life by a WebGL shader rather than by
   moving a picture. Everything is drawn live:
     - the jardin folds through itself: noise warped by noise warped by noise, like smoke in green
       glass, slowly turning over
     - the stone's two-tone shimmer (teal one way, yellow-green the other) flows through the folds
     - quiet bands of light run along the folds, inside the stone rather than on its surface
     - a slow, faint sheen sweeps across the brighter folds
   Matte and soft on purpose: no sparkles, no glossy streaks, no fine grit (three noise octaves,
   plus a 0.5px blur on the canvas). The label keeps a calmer field behind it, the left side runs
   deeper. Swiping brightens the light.
   Without WebGL the still jardin layers show. The WebGL plumbing is shared: js/gl-layer.js. */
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
    // three octaves, each turned and scaled, so the jardin has no grid in it and no fine grit:
    // the folds stay soft
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 3; i++) {
        v += a * noise(p);
        p = m * p;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 p = vec2(vUv.x * 351.0, (1.0 - vUv.y) * 60.0);   // pill px, y down
      float t = uTime * 0.6;                                   // the whole piece runs slow
      vec2 s = p * vec2(0.010, 0.028);                         // wide, low folds for a wide, low pill

      // 1. the jardin folds through itself
      vec2 q = vec2(fbm(s + t * 0.05), fbm(s + vec2(5.2, 1.3) - t * 0.04));
      vec2 r = vec2(fbm(s + 3.5 * q + vec2(1.7, 9.2) + t * 0.07),
                    fbm(s + 3.5 * q + vec2(8.3, 2.8) - t * 0.06));
      float f = fbm(s + 3.0 * r);

      // 2. deep where the stone is thick, brighter emerald where it thins, and the two-tone
      //    shimmer (teal / yellow-green) flowing through it
      vec3 deep = vec3(0.016, 0.16, 0.10);
      vec3 mid = vec3(0.05, 0.40, 0.26);
      vec3 bright = vec3(0.12, 0.60, 0.40);
      vec3 teal = vec3(0.10, 0.58, 0.56);
      vec3 lime = vec3(0.52, 0.82, 0.38);
      vec3 col = mix(deep, mid, smoothstep(0.2, 0.75, f));
      col = mix(col, bright, smoothstep(0.45, 0.95, length(q) * f * 1.4));
      float shift = 0.5 + 0.5 * sin(p.x * 0.012 + t * 0.35 + r.x * 4.0);
      col = mix(col, mix(teal, lime, shift), 0.28 * smoothstep(0.3, 0.8, r.y));

      // 3. light inside the stone, not on it: wide, quiet bands along the folds that flow with
      //    them (soft, so the stone reads matte rather than polished)
      float c = abs(sin(f * 12.0 - t * 0.9));
      float band = pow(1.0 - c, 4.0) * smoothstep(0.35, 0.7, f);
      col += band * vec3(0.30, 0.62, 0.48) * (0.18 + uP * 0.35);

      // 4. a slow, faint sheen sweeps across the brighter folds
      float sheen = 0.5 + 0.5 * sin(p.x * 0.018 - p.y * 0.03 - t * 0.5 + q.x * 3.0);
      col += sheen * sheen * smoothstep(0.5, 0.9, f) * vec3(0.05, 0.12, 0.08);

      // 5. keep the white label readable: calmer behind it, deeper green on the left
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float veil = 1.0 - smoothstep(0.6, 1.25, length((p - vec2(181.0, 30.0)) / vec2(95.0, 14.0)));
      col = mix(col, col * 0.8, veil * smoothstep(0.3, 0.75, lum));
      float left = 1.0 - smoothstep(60.0, 250.0, p.x);
      col = mix(col, col * 0.78, left * smoothstep(0.3, 0.8, lum));

      col += uP * 0.08 * vec3(0.4, 1.0, 0.7);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`;

  CTA.register({
    id: 'tier-emerald',
    name: 'Emerald',
    tag: 'Jardin',
    box: 'emerald',
    tintable: false,
    desc: 'Emerald with its jardin, alive and matte: soft folds, two-tone shimmer, light inside',
    notes: [
      'Material: deep green stone and its jardin, the cloudy garden of inclusions every emerald has. No facets or outlines inside. Matte and soft: no sparkles or glossy streaks.',
      'Motion design, in a WebGL shader: the jardin folds slowly through itself like smoke in green glass; the stone’s two-tone shimmer (teal / yellow-green) flows through the folds; quiet bands of light run along them inside the stone; a faint sheen sweeps across. Swiping brightens it.',
      'The label keeps a calmer field behind it and the left side runs deeper, so the white text reads. Without WebGL the still jardin layers show.',
      'The rim shimmers: deep green, mint and a touch of yellow-green flow round the edge (9s) while pale mint highlights travel the other way (5.8s); screened, so it stays in the stone’s tone.',
    ],
    render: ({ tier }) => tier({
      under: '<div class="em-deep"></div><div class="em-jardin"></div><canvas class="em-gl tr-gl" aria-hidden="true"></canvas>',
      over: '<i class="tr-shim" aria-hidden="true"></i>',
    }),
    mount: (cta, ctx) => { CTA.gl.run(cta, cta.querySelector('.em-gl'), ctx, { frag: FRAG, start: 11 }); },
  });
}
