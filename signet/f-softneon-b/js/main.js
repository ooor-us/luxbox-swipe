// f-neon: the Neon Rain home swipe (2026-11-16). A copy of f-world's stage (spacing A, camera Mid, the ring and table,
// the phone UI, the native swipe, the plug-in contract of f-world/CONTRACT.md) turned into the Neon Rain night room:
// eight boxes in price order (Cherry $1 ... Obsidian $2,500), each with its own neon theme (js/themes.js), lit and
// handed over by js/neon.js. The open control is f-world's temporary one, unchanged (Motion builds the real one).
import * as THREE from 'three';
import { createStage } from '../../shared/js/stage.js';
import { loadEnvs, createTone } from '../../shared/box/box.js';
import { createRoom } from './room.js';
import { SCENES } from './themes.js';
import { createNeon } from './neon.js';
import { createLook } from './look.js';
import { loadConfig, fmtPrice, VIEW, RING_R } from './config.js';
import { loadRowBox } from './boxes.js';
import { loadPlugins, createHost } from './plugins.js';
import { createShade } from './shade.js';
import { createLuxBridge, loadUILayer } from './uilayer.js';
import { createMoments } from './moments.js';
import { createCity } from './city.js';
import { createWall } from './wall.js';
import { createWallLight } from './wallight.js';

const BASE = new URL('../', import.meta.url).href;
const CFG = await loadConfig(BASE);
const { rows, Q } = CFG;
const RM = Q.get('rm') === '1' || (Q.get('rm') !== '0' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const STOPS = rows.map((r, index) => ({ index, key: r.key, id: r.id, name: r.name + ' Box', tierName: r.themeDef.name,
  finish: 'leather', tierHex: r.colour, theme: r.theme, themeName: r.themeDef.name, price: r.price }));
const taps = [];
const clock = { time: 0 };
let look = null;
const heroIndex = () => ((Math.round(stage.motion.position) % rows.length) + rows.length) % rows.length;
const stage = createStage({
  name: 'f-softneon-b · Golden Hour Neon',
  stops: STOPS,
  tints: rows.map((r) => r.themeDef.ui),
  motion: { commitStep: +(Q.get('commit') || 0.40), ...(RM ? { omega: 14 } : {}) },
  maxDpr: +(Q.get('dpr') || 2),
  // feedback only; a tap never opens (AGENTS.md)
  onTap: (t) => { if (look) look.tap(t); taps.push({ type: 'tap', time: clock.time, x: t && t.x, y: t && t.y, id: rows[heroIndex()].id }); },
});

const renderer = new THREE.WebGLRenderer({ canvas: stage.canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
let tone = null, neon = null;
const camera = new THREE.PerspectiveCamera(+(Q.get('fov') || VIEW.fov), stage.width / stage.height, 0.1, 200);
stage.onResize((w, h, dpr) => {
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (tone) tone.setSize(s.x, s.y);
  if (neon) neon.setSize(s.x, s.y);
});
const room = await createRoom(scene, { base: BASE, ringR: RING_R, scenes: SCENES });
const envs = await loadEnvs(renderer);
const [loadedBoxes, t] = await Promise.all([Promise.all(rows.map((r) => loadRowBox(r, envs, BASE))), createTone(renderer)]);
tone = t; tone.target.samples = 0; tone.target.dispose();
tone.uniforms.uExposure.value *= +(Q.get('exp') ?? 1.3);   // f-softneon-b: a night room, brighter than Neon Rain
const NIGHT_ENV = +(Q.get('env') || 0.6);   // f-softneon-b: a calm night: some studio reflection stays so the leather reads
const boxDim = rows.map(() => ({ value: 1 }));
const boxSpot = rows.map((r) => ({ value: r.themeDef.boxSpot ?? 0.5 }));
const causBox = rows.map(() => ({ value: 0 }));   // round 5: Emerald's caustics on the leather (themes.js causBox)
const boxSpotK = { value: 1 };   // dips mid-swipe so a box never wears the other box's window colours   // how much of the window's colour each box takes   // r2 critic: the neighbours at the screen edges sit a little darker
const boxes = loadedBoxes.map((b, bk) => {
  // budget (4x CPU): only the shell casts the projector's shadow; only the shell, clasp plate and caps are drawn in the
  // floor's mirror (layer 1). Stitches, wordmarks and small clasp parts don't read in either.
  b.object.traverse((m) => { if (!m.isMesh) return; m.userData.caster = /^(Box|Lid)$/.test(m.name); m.castShadow = m.userData.caster; m.receiveShadow = true;
    if (/^(Box|Lid|Lid_Pad|LOCK_cover001(_1)?|Corner_Cap\d*)$/.test(m.name)) m.layers.enable(1);
    // a box's reflection in the wet floor is darker than the box (and keeps the subtitle under it at AA contrast)
    for (const mat of [].concat(m.material)) { mat.onBeforeCompile = (sh) => { sh.uniforms.uMirrorPass = room.U.uMirrorPass; sh.uniforms.uDim = boxDim[bk]; sh.uniforms.uSpotK = boxSpot[bk]; sh.uniforms.uSpotMid = boxSpotK;
      // round 5, Emerald's moment: the lagoon throws its golden caustics up onto the leather (world-projected, slow)
      sh.uniforms.tCausB = room.U.tCaus; sh.uniforms.uLTB = room.U.uLT; sh.uniforms.uCausBox = causBox[bk];
      sh.vertexShader = 'varying vec3 vWpB;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWpB = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      // the window's light falls softer on the box than on the room (themes.js boxSpot), so leather and clasp stay calm
      sh.fragmentShader = 'uniform float uMirrorPass, uDim, uSpotK, uSpotMid, uCausBox, uLTB; uniform sampler2D tCausB; varying vec3 vWpB;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
 if (uCausBox > 0.001) {
   vec2 cq = (vWpB.xz + vec2(vWpB.y * 0.9, -vWpB.y * 0.55)) / 3.0;
   float ca = texture2D(tCausB, cq + uLTB * vec2(0.022, 0.014), 2.2).r;
   float cb = texture2D(tCausB, mat2(0.92, -0.39, 0.39, 0.92) * cq * 1.13 + vec2(0.37, 0.11) - uLTB * vec2(0.016, 0.019), 2.2).r;
   float cs = smoothstep(0.35, 0.9, 0.62 * ca + 0.48 * cb);   // round 6: soft warm cells, no white flecks   // round 5: thin bright lines, clean leather between them
   outgoingLight += vec3(1.0, 0.72, 0.36) * cs * uCausBox * 0.12 * (1.0 - uMirrorPass);
 }
 outgoingLight *= mix(1.0, 0.36, uMirrorPass) * uDim;
#include <opaque_fragment>`)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;',
          'directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color; directLight.color *= uSpotK * uSpotMid;')); }; }
    for (const mat of [].concat(m.material)) { mat.envMapIntensity *= /LOCK|Gold|wordmark|Logo/i.test(mat.name + ' ' + m.name) ? NIGHT_ENV * 1.6 : NIGHT_ENV; } });
  // per-box leather finish from the theme (Gilded: a richer gold with a visible sheen; the team 2026-11-16)
  const lf = rows[bk].jewel ? null : rows[bk].themeDef.leather;
  if (lf) b.object.traverse((m) => { if (!m.isMesh || !/^(Box|Lid|Lid_Pad)$/.test(m.name)) return;
    for (const mat of [].concat(m.material)) {
      if (lf.set) { mat.color.set(lf.set); if (mat.map && lf.dropMap) mat.map = null; }   // f-softneon-b: the gem line-up recolours the leather
      if (lf.tint) mat.color.multiply(new THREE.Color(lf.tint));
      if (lf.rough != null) { mat.roughness = lf.rough; mat.roughnessMap = lf.keepRoughMap ? mat.roughnessMap : null; }
      if (lf.env) mat.envMapIntensity *= lf.env;
      if (lf.sheen != null && 'sheen' in mat) { mat.sheen = lf.sheen; if (lf.sheenCol) mat.sheenColor = new THREE.Color(lf.sheenCol); }
      mat.needsUpdate = true; } });
  // f-softneon-b r3: the front LUX BOX wordmark as light gold foil on the dark leathers (it read as a smudge)
  const wm = rows[bk].themeDef.wordmark;
  if (wm) b.object.traverse((m) => { if (!m.isMesh || !/^MASTER_Logo_base/.test(m.name)) return;
    m.material = [].concat(m.material).map((x) => { const c = x.clone(); c.color.set(wm); c.emissive = new THREE.Color(wm).multiplyScalar(0.22); c.roughness = 0.3; return c; })[0]; });
  scene.add(b.object); return b.object;
});
neon = createNeon({ renderer, scene, camera, room, rows, boxes, Q, boxSpotK });
const moments = createMoments({ scene, rows, boxes, room });
const wall = await createWall({ scene, rows, room, base: BASE, Q });   // f-softneon-b: concrete close behind the table
const city = createCity({ scene, rows, Q, room, wallX: wall.X });
const wallLight = createWallLight({ scene, rows, Q, wall });   // f-softneon-b: projected gem light on the concrete, moving with the finger   // f-softneon-b: the window onto the rainy city   // the lower boxes' particle moments (petals, dust)
{ const s = renderer.getDrawingBufferSize(new THREE.Vector2()); tone.setSize(s.x, s.y); neon.setSize(s.x, s.y); }

const LQ = new URLSearchParams(Q);
if (!LQ.has('cam')) LQ.set('cam', VIEW.cam.join(','));
if (!LQ.has('tgt')) LQ.set('tgt', VIEW.tgt.join(','));
look = createLook({ stage, room, neon, renderer, scene, camera, tone, boxes, Q: LQ, rows });
stage.motion.config.gain = +(Q.get('gain') || look.GAIN);
// ?header=open (2026-11-16, Santiago/the team): no dark band behind the header; the window's glow climbs the wall so the
// top of the screen shows the room (as in the stills, Figma 21.6). Readability: soft shadows on the header texts and
// icons, darker glass behind the balance pill and the watch thumbnails. The default stays the closed header.
const OPEN = Q.get('header') !== 'closed';   // f-neon-tex: the open header is the default
if (OPEN) {
  room.U.uOpenWall.value = 1;
  room.U.uWallFade.value.set(1.2, -0.1);   // the window's own light reaches a little higher (its shadow bars stay below the header)
  for (const r of rows) { const u = r.themeDef.ui; u.recentGlassShadeOpacity = 0.6; u.glassShadeOpacity = 0.72; u.glassShade = '#0A070C'; u.recentGlassShade = '#0A070C'; }
  const st = document.createElement('style');
  st.textContent = '.lbx-ui [data-region="header"], .lbx-ui [data-region="recent"] { text-shadow: 0 0 6px rgba(0,0,0,.85), 0 1px 14px rgba(0,0,0,.6); }'
    + ' .lbx-ui img[data-region="header"], .lbx-ui img[data-region="recent"] { filter: drop-shadow(0 0 5px rgba(0,0,0,.8)); }';
  document.head.appendChild(st);
  document.documentElement.classList.add('neon-open');
}
const shade = createShade({ stage, rows, shadeFor: (r) => (OPEN ? { ...r.themeDef.shade, recent: 0 } : r.themeDef.shade), enabled: Q.get('shade') !== '0' });
// f-world's two-box flick (p1's), unchanged
const FLICK2 = +(Q.get('flick2') ?? 1300);
{ const m = stage.motion, endDrag = m.endDrag.bind(m), drag = m.drag.bind(m); let lastPts = 0, lastW = 1;
  m.drag = (pts, w) => { lastPts = pts; lastW = w; return drag(pts, w); };
  m.endDrag = (pps, cancelled) => {
    const inc = endDrag(pps, cancelled);
    if (inc && FLICK2 > 0 && Math.abs(pps) > FLICK2 && Math.abs(lastPts / lastW * m.config.gain) > 0.3 && Math.sign(-pps) === inc) m.select(m.selectedIndex + inc);
    return inc;
  };
}
if (CFG.start) stage.motion.jump(CFG.start);

// ---- open control: f-world's TEMPORARY one, unchanged (Motion replaces it) ----------------------------------------
const swipeEl = stage.ui.el.querySelector('.swipe');
const ctl = document.createElement('div'); ctl.className = 'fw-ctl';
ctl.innerHTML = '<div class="knob">›</div><p class="t lbl" data-role="ctl" data-region="swipe">Swipe to open</p><p class="t price" data-role="ctl" data-region="swipe"></p>';
swipeEl.appendChild(ctl); document.documentElement.classList.add('fw-temp-ctl');
const ctlPrice = ctl.querySelector('.price'), ctlLbl = ctl.querySelector('.lbl'), knob = ctl.querySelector('.knob');
const hexA = (h, a) => { const v = parseInt(h.slice(1), 16); return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`; };
let shown = -1;
const updateControl = () => {
  const k = RM ? (look.S.rm.shown ?? 0) : (look.S.side ? (look.S.i + 1) % rows.length : look.S.i);
  if (k === shown) return; shown = k;
  const tt = rows[k].themeDef.ui;
  ctlPrice.textContent = fmtPrice(rows[k].price);
  ctlPrice.style.color = ctlLbl.style.color = tt.primary;
  ctl.style.background = `linear-gradient(180deg, ${hexA(tt.glassTop, 0.10)}, ${hexA(tt.glassShade, 0.55)})`;
  ctl.style.boxShadow = `inset 0 0 0 1px ${hexA('#FFFFFF', 0.16)}`;
  knob.style.background = `linear-gradient(180deg, ${tt.viewAllA}, ${tt.viewAllB})`; knob.style.color = tt.viewAllInk;
};
const controlApi = { el: ctl, slot: swipeEl, hideTemporary(b = true) { ctl.style.display = b ? 'none' : ''; } };

// ---- plug-ins (f-world/CONTRACT.md; off unless ?plugins=1 or ?plugin=) ---------------------------------------------
// f-softneon-b: the button measures its label at mount, so the UI fonts must be in first (a phone on a slow network clipped
// "Swipe to open" to "...e to open")
try { await Promise.race([Promise.all(['500 16px "Arial"', '600 17px "Arial"', '300 36px "Cormorant Garamond"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* fonts are a nicety */ }
const plugins = createHost(await loadPlugins({ enabled: CFG.plugins, Q, base: BASE }));
const boxCtx = rows.map((r, k) => ({ id: r.id, key: r.key, index: k, row: r,
  settings: { button: r.button, jump: r.jump, effect: r.effect, theme: r.theme },
  colours: { leather: r.colour, gold: '#C9A56E', ui: r.themeDef.ui,
    // f-softneon-b: the swipe button's tube is the box's one neon accent (its sign's colour), fading into the sun's glow
    neon: [(r.themeDef.signs && r.themeDef.signs[0] && r.themeDef.signs[0].col) || r.themeDef.win.cols[0], r.themeDef.win.glow || r.themeDef.win.cols[1], r.themeDef.win.cols[2]] },
  root: boxes[k], ...loadedBoxes[k].nodes, source: loadedBoxes[k].source }));
const ctx = {
  THREE, scene, camera, renderer, stage, room, key: { spot: neon.spot, intensity: neon.spot.intensity }, uiLayer: stage.ui.el, season: CFG.season,
  boxes: boxCtx, box: (id) => boxCtx.find((b) => b.id === id || b.key === id), ui: { control: controlApi },
  requestOpen(id) { console.info('[f-neon] open requested for', id, '(prototype: nothing opens)'); window.dispatchEvent(new CustomEvent('fw:open', { detail: { id } })); },
  Q,
};
plugins.mount(ctx); window.__jw = ctx;
addEventListener('pagehide', () => plugins.destroy());

// ---- the UI layer (ui/CONTRACT.md): events + per-box CSS variables, then Soft Neon's own UI or the UI chat's ?ui=alt -----
const lux = createLuxBridge({ rows, look, neon, stage, base: BASE });
ctx.requestOpen = ((orig) => (id) => { lux.open(id); orig(id); })(ctx.requestOpen);
await loadUILayer({ Q, base: BASE, rows, lux, stage });

// pre-warm both box material states and every program
{ const all = []; boxes.forEach((o) => o.traverse((m) => { if (m.isMesh) all.push(...[].concat(m.material)); }));
  for (const tr of [false, true]) { all.forEach((m) => { m.transparent = tr; }); boxes.forEach((o) => { o.visible = true; }); if (renderer.compileAsync) { await renderer.compileAsync(scene, camera); await new Promise((r) => requestAnimationFrame(r)); } else renderer.compile(scene, camera); tone.render(scene, camera); await new Promise((r) => requestAnimationFrame(r)); }
  await new Promise((r) => requestAnimationFrame(r)); }

const pstate = { position: 0, index: 0, t: 0, time: 0, dt: 0, moving: false, frozen: false, reducedMotion: false, taps: [], boxes: [], hero: null };
look.beforeDraw = (f) => {
  clock.time = f.time;
  pstate.position = f.position; pstate.index = look.S.i; pstate.t = look.S.t; pstate.time = f.time; pstate.dt = f.dt;
  pstate.moving = f.moving; pstate.frozen = f.frozen; pstate.reducedMotion = f.reducedMotion;
  pstate.taps = taps.splice(0);
  pstate.boxes = rows.map((r, k) => ({ id: r.id, index: k, angle: look.boxState[k].a, fade: look.boxState[k].fade, visible: boxes[k].visible, hero: Math.abs(look.boxState[k].a) < 1e-3 }));
  pstate.hero = rows[heroIndex()].id;
  shade.update(f.position);
  for (let k = 0; k < rows.length; k++) { const a = Math.abs(look.boxState[k].a); boxDim[k].value = 1 - 0.3 * Math.min(1, Math.max(0, (a - 0.45) / 0.5)); }   // round 5: the arriving box is lit with the floor, no late pop
  for (let k = 0; k < rows.length; k++) { const a = Math.abs(look.boxState[k].a), c = rows[k].themeDef.causBox || 0; causBox[k].value = c * (1 - Math.min(1, Math.max(0, (a - 0.05) / 0.5))); }
  moments.update(look.boxState.map((b) => Math.abs(b.a)), f.dt, f.reducedMotion);
  city.update(f.position, f.dt, f.reducedMotion); wall.update(f.position); wallLight.update(f.position, f.dt, f.reducedMotion);
  plugins.update(pstate);
  updateControl();
  lux.frame(f);
};
stage.onFrame((f) => look.frame(f));
window.__fneon = { look, neon, rows, CFG, ctx, room, scene, camera, renderer, boxes };
window.__renderInfo = () => { renderer.info.autoReset = false; renderer.info.reset(); neon.renderMirror(); tone.render(scene, camera); const r = { ...renderer.info.render }; renderer.info.autoReset = true; return r; };
stage.setInfo({ neon: { boxes: rows.map((r) => r.key), plugins: plugins.list, mirror: Q.get('q') !== 'low' },
  boxSources: Object.fromEntries(rows.map((r, k) => [r.id, loadedBoxes[k].source])), dragGain: +stage.motion.config.gain.toFixed(4), ptPerPage: +look.S_PAGE.toFixed(1) });
// same rule as f-world: reload when a resize crosses the kit's phone/full-window choice
{ const wantFull = () => Q.get('full') === '1' || innerWidth <= 520 || matchMedia('(pointer: coarse)').matches;
  const was = wantFull(); let tm = 0;
  addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => {
    if (wantFull() === was) return;
    const q = new URLSearchParams(location.search); q.set('start', String(heroIndex())); location.search = q.toString();
  }, 350); }); }
stage.start();
let nfr = 0; stage.onFrame(() => { if (++nfr === 4) stage.markReady(); if (nfr === 8) {
    // the shared diagnostics panel says "Still not ready after 25 s" on a slow first load and keeps saying it once the
    // room is up; drop that one line (real errors stay)
    if (window.__diag) { const L = window.__diag.lines; for (let q = L.length - 1; q >= 0; q--) if (/^Still not ready/.test(L[q])) L.splice(q, 1);
      for (const e of document.querySelectorAll('body > pre')) { if (/Still not ready/.test(e.textContent)) { if (L.length) e.textContent = L.join(String.fromCharCode(10)); else e.remove(); } } }
    document.documentElement.classList.add('sn-ready'); const c = document.getElementById('sn-cover'); if (c && navigator.webdriver) c.remove(); else setTimeout(() => { if (c) c.remove(); }, 900); } });   // f-softneon-b: the cover lifts once the room is drawn
