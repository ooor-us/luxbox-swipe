// The Neon Rain room (f-neon): f-world's room geometry (bake/room.json: limestone floor, plaster back wall, brass ring
// track, the Mid camera) at night. No daylight bake: the room is lit by the neon slat projector (js/neon.js), a wash
// (hemisphere light) and the box rim lights.
// Floor: dark limestone, wet. It reflects the scene through a planar mirror pass (js/neon.js renders it), streaked
// along the view like a wet street and broken up by puddles; how wet and how rough follows the box (the price ladder:
// nearly dry for the cheap boxes, a mirror for the top three).
// Walls: plaster, tinted per box; the projector's light fades out high on the wall so the header stays on dark.
import * as THREE from 'three';

export async function createRoom(scene, { base = './', ringR = 3.9, scenes = {} } = {}) {
  const cfg = await fetch(base + 'bake/room.json').then((r) => r.json());
  cfg.ring.r = ringR; cfg.ring.cx = -ringR;
  const tl = new THREE.TextureLoader();
  const tex = async (f, srgb, rep) => {
    const t = await tl.loadAsync(base + f);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 8; return t;
  };
  const [stone, plaster, grain] = await Promise.all([tex('assets/limestone-1024.jpg', true), tex('assets/plaster-1024.jpg', true), tex('assets/grain-256.png', false)]);
  const U = {
    tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 },
    uWet: { value: 0.5 }, uRough: { value: 0.3 }, uStreak: { value: 0.05 }, uTime: { value: 0 },
    uFloorTint: { value: new THREE.Color(0.15, 0.15, 0.17) }, uWallTint: { value: new THREE.Color(0.15, 0.15, 0.17) },
    uWallFade: { value: new THREE.Vector2(0.5, -0.15) },
    uDirRoom: { value: 0.12 }, uOpenWall: { value: 0 }, uFloorSpot: { value: 1 }, uGlowCol: { value: new THREE.Color(1, 1, 1) }, uWallCol: { value: new THREE.Color(1, 1, 1) }, uRes: { value: new THREE.Vector2(780, 1688) }, uMirrorPass: { value: 0 }, uWallGlow: { value: 0 }, tGobo: { value: null }, uDbg: { value: +(new URLSearchParams(location.search).get('dbg') === 'refl') },   // the box key and rim lights (directional) barely touch the room: the neon owns it   // world y: projector light on the wall fades out from .y up to .x
    tGrain: { value: grain },
    // f-neon-tex: the scene layer (after f-open's scenes.js): two material slots for the pair of boxes in view
    tFA: { value: null }, tFB: { value: null }, uTileA: { value: 3 }, uTileB: { value: 3 }, uHasA: { value: 0 }, uHasB: { value: 0 },
    uWaterA: { value: 0 }, uWaterB: { value: 0 }, uPolA: { value: 0 }, uPolB: { value: 0 }, uVeinA: { value: 0 }, uVeinB: { value: 0 }, uBlade: { value: -1 }, uVeinRest: { value: 0 }, uSceneA: { value: new THREE.Color(1, 1, 1) }, uSceneB: { value: new THREE.Color(1, 1, 1) },
    uWaterCol: { value: new THREE.Color(0.02, 0.09, 0.06) }, uAmbA: { value: 0 }, uAmbB: { value: 0 }, uSF: { value: 0 }, uSWet: { value: 0 }, uTideDir: { value: 1 }, uLT: { value: 0 },
    tCaus: { value: null }, uCausK: { value: 1 },
  };
  // scene textures (RGB albedo with the relief in it, A = height), loaded once
  const sceneTex = {};
  for (const [k, sc] of Object.entries(scenes)) {
    const t = await tex('assets/tex/' + sc.floor, true);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; sceneTex[k] = t;
  }
  { const c = await tex('assets/tex/caustic-net.png', false); U.tCaus.value = c; }
  U.tFA.value = U.tFB.value = grain;
  const fy = cfg.floorY;
  const DIR = (src) => src.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= uDirRoom;');
  const VWP = (sh) => { sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>',
    '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;'); };

  // ---- floor ---------------------------------------------------------------------------------------------------
  const floorMat = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.4, metalness: 0 });
  floorMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); VWP(sh);
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec4 vRefl; uniform mat4 uReflMat;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRefl = uReflMat * (modelMatrix * vec4(transformed, 1.0));');
    sh.fragmentShader = `varying vec3 vWp; varying vec4 vRefl;
uniform sampler2D tRefl, tGrain; uniform float uDirRoom, uDbg, uFloorSpot; uniform vec2 uRes; uniform float uReflOn, uWet, uRough, uStreak, uTime; uniform vec3 uFloorTint;
float g2(vec2 q) { return texture2D(tGrain, q).r; }
uniform sampler2D tFA, tFB, tCaus; uniform float uVeinA, uVeinB, uBlade, uVeinRest; uniform float uTileA, uTileB, uHasA, uHasB, uWaterA, uWaterB, uPolA, uPolB, uSF, uSWet, uTideDir, uLT, uCausK;
uniform vec3 uSceneA, uSceneB, uWaterCol, uGlowCol; uniform float uAmbA, uAmbB;
float gVein = 0.0; float gWater = 0.0, gHm = 0.0, gHasScene = 0.0, gAmb = 0.0, gShore = 0.0, gSand = 0.0; vec3 gAlb = vec3(0.0);
// a scene's material: blurred toward the camera, under the lower UI (calm)
vec4 sceneAt(sampler2D t, float tile, vec2 q, float calm) { return mix(texture2D(t, q / tile), texture2D(t, q / tile, 4.0), calm); }
` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
 // r3 critic: the wetter the floor, the flatter the stone under it (no mottled mosaic under the neon)
 diffuseColor.rgb = mix(mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), diffuseColor.rgb, 0.3), vec3(0.45), clamp(uWet * 0.7, 0.0, 0.8)) * uFloorTint * (0.95 + 0.1 * g2(vWp.xz * 0.6));
 float puddle = mix(smoothstep(0.3, 0.7, g2(vWp.xz * 0.03 + 0.31)), 0.8, clamp(uWet - 0.4, 0.0, 0.7));   // broad, soft puddles; a mirror floor is evenly wet
 if (uHasA + uHasB > 0.5) {
   // the scene layer: sand and water on and around the table, in our room (f-open's tide, under the neon window)
   vec2 q = vWp.xz;
   float calm = smoothstep(0.6, 4.4, vWp.x);   // toward the camera, under the UI: softer (13.7's dreamy blur)
   vec4 ma = uHasA > 0.5 ? sceneAt(tFA, uTileA, q, calm) : vec4(diffuseColor.rgb, 0.5);
   vec4 mb = uHasB > 0.5 ? sceneAt(tFB, uTileB, q, calm) : vec4(diffuseColor.rgb, 0.5);
   vec3 ca = uHasA > 0.5 ? ma.rgb * uSceneA * (1.0 + (1.0 - uWaterA) * (ma.a - 0.5) * 0.9) : diffuseColor.rgb;
   vec3 cb = uHasB > 0.5 ? mb.rgb * uSceneB * (1.0 + (1.0 - uWaterB) * (mb.a - 0.5) * 0.9) : diffuseColor.rgb;   // the ripples' relief, stronger on sand
   // the tide: one shoreline that travels across the screen from the side the next box comes from, shaped by the
   // heights (sand drifts in over the crests, water floods the hollows) and a low noise: never a straight seam
   float sx = gl_FragCoord.x / uRes.x, sy = gl_FragCoord.y / uRes.y;
   // round 4: the shoreline lives on the floor plane (world space, so it recedes in perspective), not on the screen
   float wz = clamp(0.5 - vWp.z / 9.0, -0.2, 1.2);
   float side = (uTideDir > 0.0 ? 1.0 - wz : wz) + 0.05 * (vWp.x - 1.0) + 0.035 * sin(vWp.x * 1.7 + ma.a * 1.2);
   float arrive = mix(mb.a, 1.0 - ma.a, step(0.5, uWaterB));
   side = (uTideDir > 0.0 ? 1.0 - sx : sx) * 0.75 + sy * 0.3 - 0.05;   // r3: the material reaches the table first, then sweeps down   // f-softneon-b r2: the wipe crosses the screen from the arriving box's side (it flooded the area under the UI first)
   float f = 0.9 * side + 0.02 * texture2D(tGrain, q * 0.045, 3.0).r;   // f-softneon-b r5: a clean light wipe locked to the finger (no tide relief, no smoke)
   float thr = mix(1.2, -0.25, uSF);   // r6: the wider feather still clears both ends
   float hm = smoothstep(thr - 0.2, thr + 0.2, f);   // r6: a wider feather   // f-softneon-b r5: a soft feather, no seam
   float dsh = f - thr;   // > 0 behind the shoreline (the next scene's side)
   hm = uSF <= 0.0005 ? 0.0 : uSF >= 0.9995 ? 1.0 : hm;
   vec3 c = mix(ca, cb, hm);
   float sandK = mix((1.0 - uWaterA) * (1.0 - uPolA) * uHasA, (1.0 - uWaterB) * (1.0 - uPolB) * uHasB, hm);
   c *= 1.0 + sandK * (g2(q * 7.0) - 0.5) * 0.22 * (1.0 - calm);   // a fine grain on the sand
   // water: each scene's water stands in its own hollows; while A drains it falls back into the deepest hollows,
   // leaving wet sand at its edge
   float levA = mix(-0.35, 1.35, uSWet), levB = mix(1.35, -0.35, uSWet);
   float wA = uWaterA * (1.0 - hm) * smoothstep(levA - 0.1, levA + 0.1, 1.0 - ma.a);
   float wB = uWaterB * hm * smoothstep(levB - 0.1, levB + 0.1, 1.0 - mb.a);
   float water = clamp(wA + wB, 0.0, 1.0);
   float wetEdge = (1.0 - abs(hm - 0.5) * 2.0) * step(0.02, uSF) * step(uSF, 0.98);
   float damp = smoothstep(0.24, 0.0, dsh) * smoothstep(-0.02, 0.02, dsh) * step(0.02, uSF) * step(uSF, 0.98);
   // f-softneon-b r5: no damp band or wet-edge darkening (read as fog under the UI)
   gShore = 0.0;   // f-softneon-b r5: no waterline glint
   c = mix(c, uWaterCol, water * 0.74);              // deep green water over the stone
   diffuseColor.rgb = c;
   gVein = mix(uVeinA, uVeinB, hm) * smoothstep(0.015, 0.09, c.r - c.b * 1.05) * (1.0 - water);   // the marble's gold veins
   gWater = water; gHm = hm; gHasScene = 1.0; gSand = (1.0 - water) * mix((1.0 - uWaterA) * (1.0 - uPolA), (1.0 - uWaterB) * (1.0 - uPolB), hm); gAlb = c; gAmb = mix(uAmbA, uAmbB, hm) * (1.0 - water);
   puddle = mix(puddle, 1.0, water);
 }`)
      .replace('#include <lights_fragment_begin>', DIR(THREE.ShaderChunk.lights_fragment_begin).replace('directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;',
        'directLight.color = inSpotLightMap ? mix(directLight.color * spotColor.rgb, directLight.color * dot(spotColor.rgb, vec3(0.3, 0.5, 0.2)) * 0.6 + directLight.color * spotColor.rgb * 0.25, gSand * 0.0) : directLight.color; directLight.color *= uFloorSpot * (1.0 - 0.72 * gSand);'))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor = clamp(mix(uRough + 0.3, uRough + 0.15, puddle), 0.25, 1.0);
 if (gHasScene > 0.5) roughnessFactor = mix(roughnessFactor, 0.12, gWater);`)
      .replace('#include <opaque_fragment>', `
 if (uReflOn > 0.5) {
   vec2 uv = vRefl.xy / vRefl.w;
   float r = mix(uRough + 0.25, uRough * 0.5, puddle);
   // slow ripples: two drifting low-frequency warps (living motion: uTime only runs at rest)
   vec2 j = vec2(g2(vWp.xz * 0.12 + vec2(uTime * 0.006, 0.0)), 0.0) - 0.5;   // a slow, broad warp (no per-pixel grain)
   uv.x += j.x * (0.002 + 0.008 * r);
   float lod = 2.0 + r * 3.0;
   vec3 acc = vec3(0.0); float ws = 0.0;
   for (int k = -5; k <= 6; k++) { float o = float(k) / 6.0; float w = exp(-o * o * 1.6);
     acc += texture2D(tRefl, uv + vec2(0.0, o * uStreak * (0.6 + r * 2.4)), lod + abs(o)).rgb * w; ws += w; }
   vec3 refl = acc / ws;
   // the wet floor reflects a little less in the strip right under the box name and subtitle (keeps them at AA
   // contrast without a visible band)
   float sy = gl_FragCoord.y / uRes.y; float nameBand = smoothstep(0.34, 0.39, sy) * smoothstep(0.5, 0.45, sy);
   float k = (1.0 - 0.58 * nameBand) * uWet * mix(0.75, 1.0, puddle) * (0.45 + 0.55 * smoothstep(5.5, 0.5, vWp.x));   // calmer near the camera, under the text
   outgoingLight = outgoingLight * (1.0 - 0.45 * k) + refl * k;
   if (uDbg > 0.5) outgoingLight = refl * 2.0;
 }
 if (gHasScene > 0.5) outgoingLight += gAlb * gAmb * 1.25 * (0.32 + 0.68 * smoothstep(4.2, 0.2, vWp.x));
 if (gHasScene > 0.5) { float sy2 = gl_FragCoord.y / uRes.y; float nb = smoothstep(0.33, 0.39, sy2) * smoothstep(0.52, 0.46, sy2);
   outgoingLight *= 1.0 - 0.42 * nb * (1.0 - gWater); }   // the sand is calmer right behind the box name (AA)   // a soft moonlit fill: the sand's ripples show everywhere
 if (gHasScene > 0.5) outgoingLight += mix(uGlowCol, vec3(1.0), 0.5) * gShore * 0.3;   // a thin glint where the water meets the sand
 if (gHasScene > 0.5 && gVein > 0.001) {
   // round 4, Obsidian's moment: one blade of last light crosses the floor once on arrival (left to right, along the
   // sun's direction); the gold veins light up in its path, then keep a dim glow while the box rests
   float bz = mix(5.5, -5.5, clamp(uBlade, 0.0, 1.0));
   float d = vWp.z + 0.35 * vWp.x - bz;
   float blade = uBlade >= 0.0 ? exp(-d * d / 0.22) : 0.0;
   float behind = uBlade >= 0.0 ? smoothstep(0.3, -0.6, d) : 1.0;
   vec3 gold = vec3(1.0, 0.56, 0.18);
   outgoingLight += gold * gVein * (3.0 * blade + 0.6 * uVeinRest * behind);   // f-softneon-b motion r3: half the vein flare
   outgoingLight += vec3(1.0, 0.78, 0.5) * blade * 0.16 * gHasScene;
 }
 if (gHasScene > 0.5 && gWater > 0.01) {
   // caustics: the water carries the window's light as a moving net (two drifting layers on the light clock)
   vec2 cq = vWp.xz / 3.4;   // motion r3: larger, calmer net (no crackle)
   float ca = texture2D(tCaus, cq + uLT * vec2(0.018, 0.011), 1.2).r;
   float cb = texture2D(tCaus, mat2(0.92, -0.39, 0.39, 0.92) * cq * 1.13 + vec2(0.37, 0.11) - uLT * vec2(0.013, 0.016), 1.2).r;
   float cs = clamp(pow(0.62 * ca + 0.48 * cb, 1.15), 0.0, 1.2) * 0.75;
   float near = 0.12 + 0.88 * smoothstep(4.0, 0.8, vWp.x);   // strongest round the table, calmer under the UI
   outgoingLight += uGlowCol * cs * gWater * uCausK * near * 0.8;
   { float sy3 = gl_FragCoord.y / uRes.y; float tb = smoothstep(0.33, 0.39, sy3) * smoothstep(0.52, 0.46, sy3);   // round 6: calmer water behind the title (AA)
     outgoingLight *= 1.0 - 0.3 * tb * gWater;
     outgoingLight += uWaterCol * gWater * (0.45 + 0.35 * cs) * mix(0.55, 1.45, smoothstep(-3.0, 4.5, vWp.x)) * (1.0 - 0.45 * tb); }   // round 5: pale shallows near the camera, deeper teal far away   // polish r4: the lagoon's own sunlit turquoise, not just reflections
 }
 #include <opaque_fragment>`);
  };
  floorMat.customProgramCacheKey = () => 'dusk2';

  // ---- walls ---------------------------------------------------------------------------------------------------
  const wallMat = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.93, metalness: 0 });
  wallMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); VWP(sh);
    sh.fragmentShader = 'varying vec3 vWp; uniform vec3 uWallTint; uniform vec2 uWallFade; uniform sampler2D tGrain, tGobo; uniform float uDirRoom, uMirrorPass, uWallGlow, uOpenWall; uniform vec2 uRes; uniform vec3 uGlowCol, uWallCol;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= uWallTint * (0.8 + 0.4 * texture2D(tGrain, vWp.zy * 0.7).r);')
      // mirror pass only: the neon window's slats glow high on the wall, where the direct view is behind the header;
      // the wet floor shows them as long coloured streaks running toward the viewer
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 if (uMirrorPass > 0.5) { vec2 q = vec2(-vWp.z * 0.075 + 0.5, vWp.y * 0.11 + 0.08); vec3 gc = texture2D(tGobo, fract(q)).rgb;
   totalEmissiveRadiance += uGlowCol * dot(gc, vec3(0.3, 0.5, 0.2)) * 1.6 * uWallGlow * smoothstep(0.2, 1.6, vWp.y) * smoothstep(7.5, 3.0, vWp.y); }
 else if (uOpenWall > 0.0) {   // ?header=open: the neon window's light climbs the wall behind the header
   vec2 q = vec2(-vWp.z * 0.075 + 0.5, vWp.y * 0.11 + 0.08); vec3 gc = texture2D(tGobo, fract(q)).rgb;
   float soft = 0.55 + 0.45 * dot(gc, vec3(0.3, 0.5, 0.2));
   totalEmissiveRadiance += mix(vec3(dot(uWallCol, vec3(0.3, 0.55, 0.15))), uWallCol, 0.72) * soft * 0.4 * uOpenWall * smoothstep(-0.2, 0.9, vWp.y) * smoothstep(5.2, 1.6, vWp.y) * (0.55 + 0.45 * exp(-vWp.z * vWp.z / 18.0)); }`)
      .replace('#include <lights_fragment_begin>', DIR(THREE.ShaderChunk.lights_fragment_begin).replace(
        'directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;',
        'directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color; directLight.color *= mix(smoothstep(uWallFade.x, uWallFade.y, vWp.y), 1.0, uMirrorPass);'));
  };
  const wallBefore = wallMat.onBeforeCompile;
  wallMat.onBeforeCompile = (sh) => { wallBefore(sh);
    // ?header=open: the wall is calmer exactly behind the header row and the Recently acquired row (screen space, soft
    // edges, no band), so their texts keep 4.5:1 against the glow
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
 if (uOpenWall > 0.0 && uMirrorPass < 0.5) { float sy = 1.0 - gl_FragCoord.y / uRes.y;
   float calm = 0.6 + 0.12 * smoothstep(0.08, 0.2, sy);   // one smooth curve behind both header rows (no stripe)
   outgoingLight *= 1.0 - uOpenWall * calm * smoothstep(0.31, 0.22, sy); }
 #include <opaque_fragment>`); };
  wallMat.customProgramCacheKey = () => 'duskwall5';

  const meshes = {};
  for (const p of cfg.planes) {
    const o = new THREE.Vector3(...p.origin), u = new THREE.Vector3(...p.u), v = new THREE.Vector3(...p.v);
    const g = new THREE.BufferGeometry();
    const P = [o, o.clone().add(u), o.clone().add(u).add(v), o.clone().add(v)];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((q) => [q.x, q.y, q.z]), 3));
    const rs = u.length() / p.texScale, rt = v.length() / p.texScale;
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, rs, 0, rs, rt, 0, rt], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const isWall = p.mat === 'plaster';
    const m = new THREE.Mesh(g, isWall ? wallMat : floorMat);
    m.receiveShadow = true; m.name = 'room-' + p.name; scene.add(m); meshes[p.name] = m;
  }

  // ---- the ring track: a brass inlay that catches the neon -----------------------------------------------------
  const R = cfg.ring.r, track = new THREE.Group();
  track.position.set(cfg.ring.cx, fy + 0.0015, cfg.ring.cz);
  const ring = (r0, r1, mat) => { const g = new THREE.RingGeometry(r0, r1, 256); g.rotateX(-Math.PI / 2);
    mat.polygonOffset = true; mat.polygonOffsetFactor = -4; mat.polygonOffsetUnits = -4;
    const me = new THREE.Mesh(g, mat); me.receiveShadow = true; track.add(me); return me; };
  ring(R - 0.03, R + 0.03, new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.5 }));   // f-dusk: a soft dark bed, not a cable
  const brass = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.8, 0.6, 0.3), metalness: 1, roughness: 0.22, emissive: new THREE.Color(0, 0, 0) });
  ring(R - 0.016, R + 0.016, brass);
  scene.add(track);

  // ---- contact shadows (f-world's baked patch, multiplied under each box) --------------------------------------
  const ao = await tex('assets/contact-256.png', false);
  ao.wrapS = ao.wrapT = THREE.ClampToEdgeWrapping;
  const CS = cfg.contact.size;
  function contactDecal() {
    const g = new THREE.PlaneGeometry(CS, CS); g.rotateX(-Math.PI / 2);
    const a = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < a.count; k++) uv.setXY(k, 0.5 - a.getZ(k) / CS, 0.5 - a.getX(k) / CS);
    g.translate(-0.15, 0, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { tAO: { value: ao }, uOpacity: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tAO; uniform float uOpacity; varying vec2 vUv; void main(){ float a = texture2D(tAO, vUv).r; gl_FragColor = vec4(vec3(mix(1.0, a, uOpacity)), 1.0); }',
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, transparent: true,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const me = new THREE.Mesh(g, mat); me.renderOrder = 1; me.position.y = fy + 0.003; me.userData.noMirror = true;
    return me;
  }
  // bind the pair in view: A, B = scene defs (or null), s = the tide's progress, wet = how far A's water has drained
  function setScenes(A, B, s, wet, dir) {
    U.uHasA.value = A ? 1 : 0; U.uHasB.value = B ? 1 : 0;
    if (A) { U.tFA.value = sceneTex[A.key]; U.uTileA.value = A.tile; U.uSceneA.value.setRGB(...A.tint); }
    if (B) { U.tFB.value = sceneTex[B.key]; U.uTileB.value = B.tile; U.uSceneB.value.setRGB(...B.tint); }
    U.uAmbA.value = A ? A.amb : 0; U.uAmbB.value = B ? B.amb : 0;
    U.uWaterA.value = A ? A.water : 0; U.uWaterB.value = B ? B.water : 0;
    { const wc = (B && B.waterCol && s > 0.5) ? B.waterCol : (A && A.waterCol) || (B && B.waterCol); if (wc) U.uWaterCol.value.setRGB(...wc); }
    U.uVeinA.value = A && A.veins ? 1 : 0; U.uVeinB.value = B && B.veins ? 1 : 0;
    U.uPolA.value = A && A.polish ? 1 : 0; U.uPolB.value = B && B.polish ? 1 : 0;
    U.uSF.value = s; U.uSWet.value = wet; U.uTideDir.value = dir;
  }
  return { setScenes, cfg, meshes, U, track, brass, contactDecal, floor: meshes.floor, fy, back: cfg.planes.find((p) => p.name === 'back') };
}
