/* 6 · Sapphire: the reference photo of light through glass, in sapphire blue, brought to life by
   a small WebGL shader. The light itself moves, not the picture:
     - it creeps: a slow flow field bends and shifts the beams, differently at each height
     - it breathes: the field stretches and gathers sideways, so beams spread and narrow
     - it disperses: red and blue are sampled a little apart across the beams, so rainbow edges
       open, close and travel along the light
     - it runs: soft waves of brightness travel along the beams
     - its source drifts: whole regions of rays brighten and fade
   Swiping makes the light flare. Without WebGL (or opened from disk) the still texture shows.
   The WebGL plumbing is shared with Emerald: js/gl-layer.js. */
{
  const TEXTURE = 'web/cta/assets/sapphire-light.jpg';   // 3x of a 440x90 layer centred on the 351x60 pill

  const FRAG = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform float uTime;
    uniform float uP;                       // swipe progress, 0 -> 1

    // pill px (y down) -> texture uv; the texture spans 440x90 around the pill, flipped on upload
    vec2 toUv(vec2 p) { return vec2((p.x + 45.0) / 440.0, 1.0 - (p.y + 15.0) / 90.0); }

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
      float amp = 0.5;
      for (int i = 0; i < 3; i++) {
        v += amp * noise(p);
        p = p * 2.03 + vec2(1.7, 9.2);
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 p = vec2(vUv.x * 351.0, (1.0 - vUv.y) * 60.0);
      float t = uTime;

      // 1. the light creeps: a slow flow field bends and shifts the beams
      vec2 q = p * vec2(0.010, 0.034);
      float a = fbm(q + vec2(t * 0.05, -t * 0.03));
      float b = fbm(q * 1.6 + vec2(5.2 - t * 0.04, 1.3 + t * 0.02));
      vec2 warp = vec2((a - 0.5) * 34.0, (b - 0.5) * 6.0);

      // 2. the beams breathe: the field stretches and gathers sideways
      warp.x += sin(p.x * 0.021 + t * 0.45 + a * 4.0) * 7.0;

      // 3. dispersion across the beams: rainbow edges open, close and travel
      vec2 across = vec2(0.94, 0.34);
      float spread = 1.2 + 1.0 * sin(t * 0.8 + p.x * 0.015 + b * 5.0) + uP * 2.5;
      vec2 s = p + warp;
      vec3 col;
      col.r = texture2D(uTex, toUv(s + across * spread)).r;
      col.g = texture2D(uTex, toUv(s)).g;
      col.b = texture2D(uTex, toUv(s - across * spread)).b;

      // 4. soft waves of light run along the beams, only where there is light
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float wave = 0.5 + 0.5 * sin(dot(p, vec2(0.05, -0.14)) - t * 1.4 + a * 5.0);
      // 5. the source drifts: regions of rays brighten and fade
      float source = 0.75 + 0.5 * smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(p.x * 0.012 - t * 0.35 + b * 2.0));
      float light = smoothstep(0.42, 0.95, lum);
      // a soft veil behind the label: the light still moves there, but flares half as much and
      // its brightest parts dim a little, so the white text stays readable
      float veil = 1.0 - smoothstep(0.6, 1.25, length((p - vec2(181.0, 30.0)) / vec2(95.0, 14.0)));
      col += light * (wave * 0.22 + (source - 1.0) * 0.35 + uP * 0.3) * (1.0 - 0.5 * veil) * vec3(0.86, 0.93, 1.0);
      col *= 1.0 - 0.12 * veil * light;

      // the left part stays bluer: its brightest light is pulled down toward mid blue, so the
      // white knob and the start of the label sit on blue rather than on white
      float left = 1.0 - smoothstep(60.0, 250.0, p.x);
      float hl = smoothstep(0.45, 0.95, dot(col, vec3(0.299, 0.587, 0.114)));
      col = mix(col, col * vec3(0.42, 0.55, 0.86), left * (0.3 + 0.7 * hl));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`;

  CTA.register({
    id: 'tier-sapphire',
    name: 'Sapphire',
    tag: 'Light',
    box: 'sapphire',
    tintable: false,
    desc: 'Light through glass, from the reference photo, in sapphire blue; the light itself moves',
    notes: [
      'Texture: the reference photo itself, a strip of light passing through glass recoloured onto a sapphire-blue ramp. Soft light curtains with fine streaks, a beam with a warm rainbow edge, a crisp crescent of light.',
      'Motion design, in a small WebGL shader: the light creeps and bends, the beams breathe wider and narrower, rainbow edges open and travel along them, soft waves of light run up the beams, and regions of rays brighten and fade as the source drifts. Swiping makes the light flare.',
      'The rim shimmers like Ruby’s and Emerald’s: deep, mid and ice blues flow round the edge (10s) while pale blue highlights travel the other way (6.5s); screened, so it stays in the stone’s tone. Without WebGL the still texture shows.',
    ],
    render: ({ tier }) => tier({
      under: '<div class="sp-light"></div><canvas class="sp-gl tr-gl" aria-hidden="true"></canvas>',
      over: '<i class="tr-shim" aria-hidden="true"></i>',
    }),
    mount: (cta, ctx) => { CTA.gl.run(cta, cta.querySelector('.sp-gl'), ctx, { frag: FRAG, texture: TEXTURE }); },
  });
}
