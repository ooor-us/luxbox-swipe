import*as a from"three";import{SCENES as ye,SCENE_OF as Ve}from"./scenes.js";const I=new URLSearchParams(location.search).get("web")==="1"&&new URLSearchParams(location.search).get("sweeps")!=="1",v=new URLSearchParams(location.search),z=v.get("web")==="1"&&v.get("sidewalls")!=="1",oe=z?+(v.get("wide")||3):0,xe=new URLSearchParams(location.search).get("web")==="1"&&new URLSearchParams(location.search).get("onyxmirror")!=="0",be=new URLSearchParams(location.search).get("web")!=="1"||new URLSearchParams(location.search).get("onyxband")==="1";import{driftSun as He,GLOW as _e,GLOWK as Ke,SKY as c}from"./walls.js";async function Ue(j,{base:A="./",ringR:N=null,floorTex:re=[],scenes:le=null,renderer:se=null}={}){const U=re.length>0,q=z&&v.get("r21")!=="0",Be=q?fetch(A+"assets/lm.json").then(e=>e.json()).catch(()=>({divisor:12})):null,d=await fetch(A+"bake/room.json").then(e=>e.json());N&&(d.ring.r=N,d.ring.cx=-N);{const e=-(+new URLSearchParams(location.search).get("wall")||4.6);for(const r of d.planes)r.name==="back"&&(r.origin[0]=e),r.name==="right"&&(r.origin[0]=e)}const ue=(await(Be||fetch(A+"assets/lm.json").then(e=>e.json()).catch(()=>({divisor:12})))).divisor/12,X=new a.TextureLoader,ie=q&&v.get("r22")!=="0"&&v.get("bitmap")!=="0"&&typeof createImageBitmap=="function",Se=(e,r)=>fetch(e).then(o=>{if(!o.ok)throw new Error(o.status+" "+e);return o.blob()}).then(o=>createImageBitmap(o,{imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:r?"default":"none"})).then(o=>{const i=new a.Texture(o);return i.flipY=!1,i.needsUpdate=!0,i.userData.r22bitmap=!0,i}),Y=ie&&se&&v.get("ktx2")!=="0"?(async()=>{const[e,r]=await Promise.all([fetch(A+"assets/ktx2/manifest.json").then(i=>i.ok?i.json():null).catch(()=>null),import("three/addons/loaders/KTX2Loader.js").catch(()=>null)]);if(!e||!r)return null;const o=new r.KTX2Loader().setTranscoderPath(new URL("../shared/vendor/three/examples/jsm/libs/basis/",location.href).href).setWorkerLimit(2).detectSupport(se);return{mf:e,ld:o}})().catch(()=>null):null,Ae=async(e,r)=>{const o=Y&&await Y,i=o&&o.mf[e.split("/").pop()];if(!i)return null;const u=await o.ld.loadAsync(A+"assets/"+i.ktx2);return u.userData.r22ktx2=!0,u},$=new Map,ne=new Set,L=(e,r=!0)=>($.has(e)||$.set(e,(async()=>{if(Y)try{const o=await Ae(e,r);if(o)return o}catch(o){console.warn("[room] ktx2",e,o)}return ie?Se(A+e,r).catch(()=>X.loadAsync(A+e)):X.loadAsync(A+e)})()),$.get(e));if(q){L("assets/grain-256.png",!1),L("assets/caustic-net.webp",!1);for(const e of d.planes)e.name==="left"||e.name==="right"||(L(e.mat==="plaster"?"assets/plaster-1024.jpg":"assets/limestone-1024.jpg"),L(`assets/lm-${e.name}.webp`))}const y=async(e,r,o)=>{try{const i=await(q?L(e,r):X.loadAsync(A+e)),u=q&&ne.has(e)?i.clone():i;return ne.add(e),u.colorSpace=r?a.SRGBColorSpace:a.NoColorSpace,o&&(u.wrapS=u.wrapT=a.RepeatWrapping,u.repeat.set(o[0],o[1])),u.anisotropy=8,u}catch{return null}},f=new a.DataTexture(new Uint8Array([255,255,255,255]),1,1);f.needsUpdate=!0;const t={uFillA:{value:new a.Vector3(1,1,1)},uFillB:{value:new a.Vector3(1,1,1)},uAlbA:{value:new a.Vector3(1,1,1)},uAlbB:{value:new a.Vector3(1,1,1)},uTopA:{value:new a.Vector3(1,1,1)},uTopB:{value:new a.Vector3(1,1,1)},uMix:{value:0},uSweepOn:{value:0},uSweepZ:{value:0},uSweepDir:{value:-1},uSweepW:{value:2.6},uKeyClip:{value:new a.Vector4(3.4,1.8,3.8,2.6)},uKeyRoom:{value:.4},tGrain:{value:null},uNear:{value:0},uWallMul:{value:1},tFloorA:{value:null},tFloorB:{value:null},uFloorWA:{value:0},uFloorWB:{value:0},uFloorScaleA:{value:3},uFloorScaleB:{value:3},uFloorGainA:{value:1},uFloorGainB:{value:1},tFA:{value:null},tFB:{value:null},tWA:{value:null},tWB:{value:null},uHasA:{value:0},uHasB:{value:0},uTileFA:{value:2},uTileFB:{value:2},uTileWA:{value:4},uTileWB:{value:4},uWaterA:{value:0},uWaterB:{value:0},uArriveB:{value:0},uTrans:{value:1},uSF:{value:0},uSW:{value:0},uSWet:{value:0},uEdgeF:{value:2},uEdgeW:{value:2},tCaus:{value:null},uTime:{value:0},uResX:{value:780},uResY:{value:1688},uMirPass:{value:0},tRefl:{value:null},uReflSoft:{value:v.get("web")==="1"?+(v.get("reflsoft")??1):0},uReflMat:{value:new a.Matrix4},uReflOn:{value:0},uGlossA:{value:0},uGlossB:{value:0},uGlossNow:{value:0},uReflWarm:{value:0},uVeinA:{value:0},uVeinB:{value:0},uWarpA:{value:0},uWarpB:{value:0},uDuneA:{value:0},uDuneB:{value:0},uDuneFix:{value:I?+(v.get("dunefix")??.3):-9},uVeinFix:{value:I?+(v.get("veinfix")??3.2):-9},uIridA:{value:0},uIridB:{value:0},uGlowA:{value:new a.Vector4(0,0,0,0)},uGlowB:{value:new a.Vector4(0,0,0,0)},uWaveA:{value:0},uWaveB:{value:0},uWavePA:{value:5},uWavePB:{value:5},uReliefA:{value:0},uReliefB:{value:0},uSkyLoA:{value:new a.Vector3(1,1,1)},uSkyHiA:{value:new a.Vector3(1,1,1)},uSkyLoB:{value:new a.Vector3(1,1,1)},uSkyHiB:{value:new a.Vector3(1,1,1)},uGlitA:{value:0},uGlitB:{value:0},uThruA:{value:0},uThruB:{value:0},uThruColA:{value:new a.Vector3(1,.56,.42)},uThruColB:{value:new a.Vector3(1,.56,.42)},uIridWA:{value:0},uIridWB:{value:0},uWSunA:{value:0},uWSunB:{value:0},uWallProj:{value:new a.Matrix4},uWSunY:{value:new a.Vector2(4.4,2.8)},uWSunCol:{value:new a.Vector3(1,.94,.86)},uOpenP:{value:0},uOpenAmt:{value:0},uOpenCol:{value:new a.Vector3(1,.86,.62)},uSoftA:{value:new a.Vector4(0,1,1,0)},uSoftB:{value:new a.Vector4(0,1,1,0)},uDriftA:{value:new a.Vector4(0,.2,.9,0)},uDriftB:{value:new a.Vector4(0,.2,.9,0)},uDriftW:{value:0},uDriftSun:{value:new a.Vector3(-.24,.17,-.96)},uDriftK:{value:1.1},uBookA:{value:new a.Vector4(0,0,3,4.2)},uBookB:{value:new a.Vector4(0,0,3,4.2)},uBackA:{value:new a.Vector4(0,.7,1.05,.2)},uBackB:{value:new a.Vector4(0,.7,1.05,.2)},uBackHot:{value:1},uSeamK:{value:new URLSearchParams(location.search).get("seam")==="1"?1:0},uBkEdge:{value:new a.Vector3(v.get("web")==="1"&&v.get("onyxedge")!=="0"?1:0,+(v.get("onyxe0")||12),+(v.get("onyxe1")||13.8))},uWKeyA:{value:1},uWKeyB:{value:1},uBGlA:{value:new a.Vector4(0,.6,2.4,.6)},uBGlB:{value:new a.Vector4(0,.6,2.4,.6)},uBGlColA:{value:new a.Vector3(1,.7,.4)},uBGlColB:{value:new a.Vector3(1,.7,.4)},uStreakA:{value:0},uStreakB:{value:0},uFocus:{value:0},uWX:{value:-4.6},uFy:{value:-.4516},tSky:{value:null},uSkyMode:{value:0},uSkyLo:{value:new a.Vector3(0,0,0)},uSkyHi:{value:new a.Vector3(1,1,1)},uSkyK:{value:1},uSkySpan:{value:new a.Vector4(9.2,4.4,0,-.2)},uSkyWin:{value:new a.Vector4(2.2,0,3.4,.09)},uSkyBd:{value:new a.Vector4(25,18.8,9,-5.5)},uFWash:{value:.9},uSkyGrade:{value:.5},uSkyC:{value:new a.Vector4(1,1,1,0)},uSkyB:{value:new a.Vector4(0,0,0,0)},uSkyBlue:{value:1},uSkyR3:{value:0}};{const e=Object.values(ye).find(r=>r.wallSunAt);if(e){const r=e.wallSunAt,o=28,i=r.el*Math.PI/180,u=r.az*Math.PI/180,l=new a.PerspectiveCamera(.21*2*180/Math.PI*(r.fov||1),1,14,44);l.position.set(r.tgt[0]+o*Math.cos(i)*Math.cos(u),r.tgt[1]+o*Math.sin(i),r.tgt[2]-o*Math.cos(i)*Math.sin(u)),l.lookAt(new a.Vector3(...r.tgt)),l.updateMatrixWorld(),l.updateProjectionMatrix(),t.uWallProj.value.multiplyMatrices(l.projectionMatrix,l.matrixWorldInverse),r.y&&t.uWSunY.value.fromArray(r.y),r.col&&t.uWSunCol.value.fromArray(r.col)}}const p={},ce=new Set(Object.values(Ve)),fe=Array.isArray(le)?new Set(le):null,R={};if(await Promise.all(Object.entries(ye).map(async([e,r])=>{if(fe&&ce.has(e)&&!fe.has(e)){p[e]={...r,tf:f,tw:f,skirtCol:new a.Color(r.skirt),pending:!0},R[e]=r;return}const[o,i]=ce.has(e)?await Promise.all([y("assets/"+r.floor,!0,null),y("assets/"+r.wall,!0,null)]):[null,null];for(const u of[o,i])u&&(u.wrapS=u.wrapT=a.RepeatWrapping,u.anisotropy=8);e==="marble"&&i&&xe&&(i.wrapS=a.MirroredRepeatWrapping),p[e]={...r,tf:o||f,tw:i||f,skirtCol:new a.Color(r.skirt)}})),t.tFA.value=t.tFB.value=t.tWA.value=t.tWB.value=f,t.tSky.value=f,c){const e=await y(c.src,!1,null);e&&(e.wrapS=e.wrapT=a.ClampToEdgeWrapping,t.tSky.value=e),t.uSkyMode.value=c.mode,t.uSkyLo.value.fromArray(c.lo),t.uSkyHi.value.fromArray(c.hi),t.uSkyK.value=c.k,t.uFWash.value=c.wash,c.span&&t.uSkySpan.value.fromArray(c.span),c.win&&t.uSkyWin.value.fromArray(c.win),c.bd&&t.uSkyBd.value.fromArray(c.bd),c.grade!==void 0&&(t.uSkyGrade.value=c.grade),c.tone&&t.uSkyC.value.fromArray(c.tone),c.body&&t.uSkyB.value.fromArray(c.body),c.blue!==void 0&&(t.uSkyBlue.value=c.blue),t.uSkyR3.value=c.r3?1:0}const We=await y("assets/grain-256.png",!1,[1,1]);t.tGrain.value=We||f;{const e=await y(new URLSearchParams(location.search).get("web")==="1"?"assets/caustic-net.webp":"assets/caustic-net.png",!1,null)||await y("assets/gobo-caustic.png",!1,null);e&&(e.wrapS=e.wrapT=a.RepeatWrapping),t.tCaus.value=e||f}let Z=!0;const he=`uniform vec3 uFillA, uFillB, uAlbA, uAlbB, uTopA, uTopB; uniform float uMix, uSweepOn, uSweepZ, uSweepDir, uSweepW, uKeyRoom; uniform vec4 uKeyClip;
uniform sampler2D tGrain; varying vec3 vWp;
uniform float uNear, uWallMul;
uniform sampler2D tFloorA, tFloorB; uniform float uFloorWA, uFloorWB, uFloorScaleA, uFloorScaleB, uFloorGainA, uFloorGainB;
float gKeyMul0 = 1.0, gFillMul = 1.0;
float keyClip() { return gKeyMul0 * uKeyRoom * smoothstep(uKeyClip.x, uKeyClip.y, vWp.x) * smoothstep(uKeyClip.z, uKeyClip.w, vWp.y); }
float grainAt(vec2 q) { return texture2D(tGrain, q * 0.9).r * 0.65 + texture2D(tGrain, q * 3.1 + 0.37).r * 0.35; }
uniform sampler2D tFA, tFB, tWA, tWB, tCaus;
uniform float uHasA, uHasB, uTileFA, uTileFB, uTileWA, uTileWB, uWaterA, uWaterB, uArriveB;
uniform float uTrans, uSF, uSW, uSWet, uEdgeF, uEdgeW, uTime, uResX, uResY;
uniform float uGlitA, uGlitB, uOpenP, uOpenAmt; uniform vec3 uOpenCol;
uniform float uWaveA, uWaveB, uWavePA, uWavePB, uWarpA, uWarpB, uDuneA, uDuneB, uDuneFix, uVeinFix, uIridA, uIridB; uniform vec4 uGlowA, uGlowB;
uniform float uReflWarm, uReflSoft; uniform sampler2D tRefl; uniform float uReflOn, uGlossA, uGlossB, uVeinA, uVeinB, uReliefA, uReliefB; uniform vec3 uSkyLoA, uSkyHiA, uSkyLoB, uSkyHiB; varying vec4 vRefl; float gGloss = 0.0;
float gOpen = 0.0;
uniform float uThruA, uThruB, uWSunA, uWSunB, uIridWA, uIridWB; uniform vec3 uThruColA, uThruColB; uniform mat4 uWallProj; uniform vec2 uWSunY; uniform vec3 uWSunCol; vec3 gEmisMul = vec3(0.0);
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
uniform float uFocus;   // onyx-cam: the wall out of focus (0..1)
uniform vec4 uSoftA, uSoftB, uDriftA, uDriftB, uBookA, uBookB, uBackA, uBackB, uBGlA, uBGlB; uniform vec3 uBkEdge; uniform float uSeamK, uDriftW, uDriftK, uBackHot, uWKeyA, uWKeyB, uStreakA, uStreakB, uWX, uFy; uniform vec3 uDriftSun, uBGlColA, uBGlColB;
uniform sampler2D tSky; uniform float uSkyMode, uSkyK, uFWash, uSkyGrade; uniform vec4 uSkyC, uSkyB; uniform float uSkyBlue, uSkyR3; uniform vec3 uSkyLo, uSkyHi; uniform vec4 uSkySpan, uSkyWin, uSkyBd;
// the cloud plate stores the tone curve's input (log2 light stretched to [lo, hi]); decoded it is the render's own light (f-sun-onyx)
vec3 skyRad0(vec2 uv, float bias) { vec3 t = texture2D(tSky, clamp(uv, vec2(0.001), vec2(0.999)), bias).rgb; return exp2(mix(uSkyLo, uSkyHi, t) * 22.0 - 14.0) * uSkyK; }
// below the plate's bottom edge: its blurred bottom band (no single row stretched into vertical streaks)
vec3 skyRad(vec2 uv, float bias) { float b = smoothstep(0.06, -0.04, uv.y); vec3 a = skyRad0(uv, bias); a = b > 0.001 ? mix(a, skyRad0(vec2(uv.x, 0.05), 6.0), b) : a;
  float l = dot(a, vec3(0.2126, 0.7152, 0.0722)); return mix(a, l * vec3(1.32, 0.98, 0.52), uSkyGrade); }   // round 3: wall 2 keeps the plate's own colour (grade 0)   // critics: graded to amber and gold, the plate's pink kept only in part
vec3 gEmisAdd = vec3(0.0); float gKeyMul = 1.0;
vec3 softC(vec3 c, sampler2D t, vec4 s) {   // f-sun-open: Amethyst's softer sand, less contrast (toward the texture's mean) and saturation
  if (s.x <= 0.0) return c;
  vec3 mean = texture2D(t, vec2(0.5), 12.0).rgb;
  c = mix(mean, c, s.z); float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(vec3(l), c, s.y);
}
vec2 rotS(vec2 q, float a) { float c = cos(a), sn = sin(a); return vec2(c * q.x - sn * q.y, sn * q.x + c * q.y); }
// walls round: the drift's height against the wall foot (m) along the wall: as the wind left it, higher in places
float driftH(float z) { float n = 0.5 + 0.5 * (0.45 * sin(z * 1.35 + 1.3) + 0.30 * sin(z * 3.7 + 0.4) + 0.25 * sin(z * 7.9 + 2.1));   // r1 (art): wavier within the metre that shows   // smooth, uneven: as the wind left it
  n = smoothstep(0.05, 0.95, n); return 0.17 + 0.30 * n * n; }
// a light hidden low behind the box (g.y above the floor, g.z in front of the wall): the irradiance it gives the wall
float glowE(float y, float z, vec4 g) { float d = g.z, dy = y - (uFy + g.y); return d * d * d / pow(d * d + dy * dy + z * z, 1.5); }

float roomMix() {
  float m = mix(uMix, smoothstep(-uSweepW, uSweepW, (vWp.z - uSweepZ) * uSweepDir), uSweepOn);
  // round C (critic r1): in the tide the hour travels across the screen with the shoreline instead of mixing the whole
  // room at once, so the middle of the swipe stays green on one side and rose on the other, never grey all over
  if (uTrans > 0.5 && uTrans < 1.5 && uHasA + uHasB > 0.5 && uMix > 0.001 && uMix < 0.999) {
    float sy = clamp(gl_FragCoord.y / uResY, 0.0, 1.0);
    float sx = 1.0 - clamp(gl_FragCoord.x / uResX, 0.0, 1.0) + 0.27 * (0.5 - sy);
    float th = mix(1.50, -0.50, uMix);
    m = smoothstep(th - 0.36, th + 0.36, sx);
  }
  return m;
}
// 8 Dec: Onyx wall band. The slab image's top 0.34 m is its raw edge, a dark line at 0.31 m, which the app hides under a cornice; on the web the
// slab is bookmatched upward from there, so the stone and its light run on above it on tall windows (?onyxband=1 old)
uniform float uMirPass;   // set by js/mirror.js while it draws the floor's reflection (js/main.js)
float bkV(float yy, float w) { ${be?"return yy / w;":"float m = w - 0.36; return (uMirPass > 0.5 || yy < m ? yy : 2.0 * m - yy) / w;"} }   // the floor's reflection keeps the old wall (its pools stay as approved)
// a scene's material at q; calm > 0 blurs its fine ripples away (the foreground under the UI stays quiet)
vec4 sceneTex(sampler2D t, float tile, vec2 q, float has, vec3 base, float calm) {
  if (has < 0.5) return vec4(base, 0.5);
  vec4 a = texture2D(t, q / tile), b = texture2D(t, q / tile, 3.5);
  return mix(a, b, calm);
}
float lowNoise(vec2 q) { return texture2D(tGrain, q * 0.045).r * 0.6 + texture2D(tGrain, q * 0.11 + 0.31).r * 0.4; }
// at rest the scene in view is whole: nothing of the neighbour shows until the swipe has really begun
float gTideF = -1.0, gTideThr = 0.0;   // the tide's front, for its wet band and glint
float restGuard(float m, float s) { return max(m * smoothstep(0.0, 0.07, s), smoothstep(0.93, 1.0, s)); }
// how far the next scene has come at this fragment (0 = A, 1 = B); s = this layer's progress
float handOver(float hA, float hB, vec2 q, float up, vec4 lc, float lum, float s, float edge) {
  float res = s;
  if (uHasA + uHasB < 0.5) res = roomMix();
  else if (uTrans < 0.5) res = s;
  else {
  float n = lowNoise(q);
  if (uTrans < 1.5) {
    // the tide: B arrives where it would settle first (sand over the crests, water into A's hollows), from the window
    // side and up from the floor; the front follows the heights, so it is never a straight line
    // art critic r1: one shoreline that travels evenly across the room from the window side, shaped by the heights
    float arrive = uHasB < 0.5 ? 0.5 : mix(hB, 1.0 - hA, uArriveB);
    float sy = clamp(gl_FragCoord.y / uResY, 0.0, 1.0);
    float side = 1.0 - clamp(gl_FragCoord.x / uResX, 0.0, 1.0) + 0.27 * (0.5 - sy) + 0.06 * sin(sy * 16.0 + hA * 1.5);   // across the screen, tilted, waving (motion r3)
    float f = 0.74 * side + 0.20 * arrive + 0.06 * n;   // round C: the heights shape the shoreline more (it read as a straight cut)
    float thr = mix(1.06, -0.10, s);
    gTideF = f; gTideThr = thr;
    float fe = 0.045 + 0.05 * uArriveB;   // critic r2: a softer edge where dark marble or water comes in
    res = restGuard(smoothstep(thr - fe, thr + fe, f), s);   // a feathered shoreline
  } else {
  // the light reveals it: every surface the next screen's light has passed (light-space x beyond the moving edge)
  // takes B; inside the sun patch it lands first
  vec3 c = lc.xyz / max(lc.w, 1e-4);
  float x = 1.0 - c.x;
  // art critic r2: a screen-wide sweep from the right, led by the sun patch (feathered, slatted by the light itself)
  float sx = clamp(gl_FragCoord.x / uResX, 0.0, 1.0);
  float g = 0.56 * sx + 0.42 * clamp(lum, 0.0, 1.0) + 0.02 * (n - 0.5);
  float e = mix(1.0, -0.02, s);
  res = restGuard(smoothstep(e - 0.06, e + 0.06, g), s);   // feathered (motion r4)
  }
  }
  return res;
}
`;function ke(e,r,o,i="xz"){const u=new a.MeshLambertMaterial({map:e,lightMap:r||f,lightMapIntensity:Math.PI});return u.onBeforeCompile=l=>{Object.assign(l.uniforms,t),l.vertexShader=`varying vec3 vWp; varying vec4 vRefl; uniform mat4 uReflMat;
`+l.vertexShader.replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
 vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vRefl = uReflMat * vec4(vWp, 1.0);`),l.fragmentShader=he+l.fragmentShader.replace("#include <opaque_fragment>",o!=="floor"?"#include <opaque_fragment>":`
 if (uReflOn > 0.5 && gGloss > 0.001) {   // f-sun: the polished floor mirrors the boxes (js/mirror.js)
   vec2 ruv = vRefl.xy / vRefl.w;
   float rough = 1.0 - clamp(gGloss, 0.0, 1.0);
   vec3 refl = vec3(0.0); float ws = 0.0;
   if (uReflSoft > 0.0) {   // web r9: an even soft blur; the taps sit one texel apart at the blur level used, so no copies show
     float lv = 2.2 + rough * 2.5; vec2 ts = exp2(lv) / vec2(textureSize(tRefl, 0));
     for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float w = (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0);
       refl += texture2D(tRefl, ruv + vec2(float(i) * 0.9, float(j) * 1.4) * ts, lv).rgb * w; ws += w; }
   } else
   for (int k = -3; k <= 3; k++) { float o = float(k) / 3.0; float w = exp(-o * o * 1.8);
     refl += texture2D(tRefl, ruv + vec2(0.0, o * 0.010 * (0.5 + rough * 2.0)), 1.0 + rough * 3.0).rgb * w; ws += w; }
   refl /= ws;
   float fres = 0.35 + 0.65 * smoothstep(5.0, -1.0, vWp.x);   // stronger toward the back (grazing), calmer under the UI
   float kr = gGloss * fres * (1.0 - 0.55 * uReflSoft);   // web r6: subtler
   refl *= mix(vec3(1.0), vec3(1.10, 1.00, 0.84), uReflWarm);   // Onyx: the night build's warmer reflection (its far wall was warm stone)
   outgoingLight = outgoingLight * (1.0 - 0.35 * kr) + refl * kr;
 }
#include <opaque_fragment>`).replace("#include <lights_fragment_begin>",a.ShaderChunk.lights_fragment_begin.replace("directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;","directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color; directLight.color *= keyClip();")).replace("#include <lights_fragment_maps>",a.ShaderChunk.lights_fragment_maps.replace("lightMapTexel.rgb * lightMapIntensity","lightMapTexel.rgb * lightMapIntensity * mix(uFillA, uFillB, roomMix()) * gFillMul")).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance += uOpenCol * gOpen * 0.30 + diffuseColor.rgb * gEmisMul + gEmisAdd;`).replace("#include <map_fragment>",`#include <map_fragment>
 float rm = roomMix();`+(o==="floor"||o==="wall"?`
 { // f-open: the two scenes of the pair in view, handed over per pixel (scenes.js)
   vec2 mq = ${o==="floor"?"vWp.xz":i==="zy"?"vWp.zy":"vWp.xy"};
   bool isF = ${o==="floor"};
   float calm = isF ? smoothstep(0.8, 4.6, vWp.x) : 0.0;   // toward the camera, under the UI: quieter
   vec2 wq = vec2(lowNoise(mq * 0.12), lowNoise(mq * 0.12 + vec2(3.1, 7.7))) - 0.5;   // r5: a slow warp turns straight ripples into dunes
   vec2 mqA = isF ? rotS(mq + wq * uWarpA, uSoftA.w) : mq, mqB = isF ? rotS(mq + wq * uWarpB, uSoftB.w) : mq;   // walls round: f-sun-open's soft sand (crests across the frame)
   // walls round: near the wall foot the drift is wind-smoothed sand (its ripples blur away into it)
   float dzone = isF ? (1.0 - smoothstep(0.0, 1.0, (vWp.x - uWX) / max(0.2, mix(uDriftA.z, uDriftB.z, step(0.001, uDriftB.x))))) : 0.0;
   vec4 ma = isF ? sceneTex(tFA, uTileFA, mqA, uHasA, diffuseColor.rgb, max(max(calm, uSoftA.x * 0.75), dzone * uDriftA.x * 0.85)) : ${i==="zy"?"uBookA.x > 0.5 ? sceneTex(tWA, 1.0, vec2(abs(mq.x - uBookA.y) / uBookA.z, bkV(mq.y - uFy, uBookA.w)), uHasA, diffuseColor.rgb, uFocus) : ":""}sceneTex(tWA, uTileWA, mq, uHasA, diffuseColor.rgb, uFocus);
   vec4 mb = isF ? sceneTex(tFB, uTileFB, mqB, uHasB, diffuseColor.rgb, max(max(calm, uSoftB.x * 0.75), dzone * uDriftB.x * 0.85)) : ${i==="zy"?"uBookB.x > 0.5 ? sceneTex(tWB, 1.0, vec2(abs(mq.x - uBookB.y) / uBookB.z, bkV(mq.y - uFy, uBookB.w)), uHasB, diffuseColor.rgb, uFocus) : ":""}sceneTex(tWB, uTileWB, mq, uHasB, diffuseColor.rgb, uFocus);
   if (isF) { if (uHasA > 0.5) ma.rgb = softC(ma.rgb, tFA, uSoftA); if (uHasB > 0.5) mb.rgb = softC(mb.rgb, tFB, uSoftB); }
   vec4 lc = vec4(0.5, 0.5, 0.0, -1.0);
   float lum = 0.0;
   #if NUM_SPOT_LIGHT_COORDS > 0
     lc = vSpotLightCoord[0];
   #endif
   #if NUM_SPOT_LIGHT_MAPS > 0
     { vec3 sc = lc.xyz / max(lc.w, 1e-4); if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0) lum = dot(texture2D(spotLightMap[0], sc.xy, 4.0).rgb, vec3(0.3, 0.5, 0.2)); }   // blurred: no caustic flicker in the reveal (motion r3)
   #endif
   float up = isF ? 0.0 : clamp((vWp.y + 0.45) / 6.0, 0.0, 1.0);
   float hm = isF ? handOver(ma.a, mb.a, mq, up, lc, lum, uSF, uEdgeF) : (uHasA + uHasB < 0.5 ? roomMix() : uSW);
   // f-sun (critic r1 #18): in the tide the wall changes with the same travelling front as the floor, never all at
   // once (an even mix of green and violet plaster read as grey mud)
   if (!isF && uHasA + uHasB > 0.5 && uTrans > 0.5 && uTrans < 1.5 && uSW > 0.001 && uSW < 0.999) {
     float sy = clamp(gl_FragCoord.y / uResY, 0.0, 1.0);
     float sx = 1.0 - clamp(gl_FragCoord.x / uResX, 0.0, 1.0) + 0.27 * (0.5 - sy);
     float th = mix(1.40, -0.40, uSW);
     hm = smoothstep(th - 0.30, th + 0.30, sx);
   }
   vec3 c = mix(ma.rgb, mb.rgb, hm);
   if (isF) { float sw = mix(uSoftA.x, uSoftB.x, hm); if (sw > 0.001) {   // f-sun-open: soft sand, broad dune swells, warmer peach-tan
     c *= (1.0 + 0.18 * sw * (lowNoise(mq * 0.05) - 0.5)) * mix(vec3(1.0), vec3(1.10, 0.98, 0.86), sw);
     c *= 1.0 + 0.10 * sw * (texture2D(tGrain, mq * 2.2).r - 0.5) * smoothstep(0.5, 3.5, vWp.x); } }   // polish (art): fine grain near the camera, sand not silk
   if (isF) {
     // clear water: each scene's water stands in its own hollows; while A drains (uSWet) it falls back into the
     // deepest hollows, leaving a band of wet sand at its edge
     float levA = mix(-0.35, 1.35, uSWet), levB = mix(1.35, -0.35, uSWet);
     float wA = uWaterA * (1.0 - hm) * smoothstep(levA - 0.10, levA + 0.10, 1.0 - ma.a);
     float wB = uWaterB * hm * smoothstep(levB - 0.10, levB + 0.10, 1.0 - mb.a);
     float wetA = uWaterA * (1.0 - hm) * smoothstep(levA - 0.40, levA - 0.05, 1.0 - ma.a);
     float wetB = uWaterB * hm * smoothstep(levB - 0.40, levB - 0.05, 1.0 - mb.a);
     float water = clamp(wA + wB, 0.0, 1.0), wet = clamp(wetA + wetB, 0.0, 1.0);
     // the wet rim of the tide's shoreline fades in over the first part of the front's travel
     float rim = uTrans > 0.5 && uTrans < 1.5 ? (1.0 - abs(hm - 0.5) * 2.0) * smoothstep(0.0, 0.15, uSF) * (1.0 - smoothstep(0.85, 1.0, uSF)) : 0.0;
     wet = max(wet, rim * 0.8);
     c *= mix(vec3(1.0), vec3(0.92, 0.91, 0.89), wet * (1.0 - water));
     // a slow caustic shimmer in the water itself
     if (water > 0.01) {   // the net only where there is water (iOS r3: cost)
       vec2 cq = mq / 1.9;
       float ca = texture2D(tCaus, cq + uTime * vec2(0.016, 0.010)).r, cb = texture2D(tCaus, mat2(0.92, -0.39, 0.39, 0.92) * cq * 1.13 + vec2(0.37, 0.11) - uTime * vec2(0.012, 0.014)).r;
       float cs = clamp(pow(0.62 * ca + 0.48 * cb, 1.35), 0.0, 1.3);
       c *= 1.0 + 0.95 * cs * water;
     }
     // the tide's shoreline: a thin bright glint on the water side of the wet band
     float glint = uTrans > 0.5 && uTrans < 1.5 ? smoothstep(0.30, 0.45, 1.0 - hm) * (1.0 - smoothstep(0.45, 0.62, 1.0 - hm)) * step(0.02, uSF) * step(uSF, 0.98) : 0.0;
     c += vec3(0.10, 0.10, 0.09) * glint;
     if (uTrans > 0.5 && uTrans < 1.5 && uSF > 0.01 && uSF < 0.99 && gTideF > -0.5) {
       float d = gTideF - gTideThr;   // > 0 on the sand side
       c *= 1.0 - 0.10 * smoothstep(0.10, 0.0, d) * step(0.0, d);       // a damp band behind the shoreline (lighter, r3)
       c += vec3(0.16, 0.16, 0.15) * exp(-pow((d + 0.010) / 0.009, 2.0));   // a thin glint on the water's edge
     }
     if (uTrans > 1.5 && uSF > 0.01 && uSF < 0.99) c += vec3(0.15, 0.10, 0.05) * (1.0 - abs(hm - 0.5) * 2.0);   // the reveal's front reads as warm light
     c = mix(c, c * vec3(0.93, 0.99, 0.97) + vec3(0.012, 0.026, 0.026), water);   // clearer, less sage
     gGloss = mix(uGlossA, uGlossB, hm);
     { float vs = mix(uVeinA, uVeinB, hm); if (vs > 0.001) {   // Onyx: the night build's effect (8f4f7f45), exactly: a gold band
       // expands outward from the box every 6 s (on screen it runs down the floor, under the name and cards), lighting the veins (r18 web: held still at uVeinFix)
       float vein = max(0.0, dot(mix(ma.rgb, mb.rgb, hm), vec3(0.6, 0.3, -0.5)));
       float ph = uVeinFix > -1.0 ? uVeinFix : 0.6 + fract(uTime / 6.0) * 6.0; float rr = length(vWp.xz - vec2(0.0, 0.0));
       float bandv = exp(-pow((rr - ph) / (uVeinFix > -1.0 ? 1.15 : 0.65), 2.0)) * (1.0 - smoothstep(4.5, 6.6, ph)) * smoothstep(0.6, 1.2, ph);
       c += vec3(1.0, 0.78, 0.42) * (vein * 6.0 + 0.06) * bandv * vs * 1.45; } }   // x1.45: the closer, lighter room needs it to read as strongly as at night
     { float dn = mix(uDuneA, uDuneB, hm); if (dn > 0.001) {   // polish: Amethyst, a slow soft band of light sweeps the dunes back to front (r18 web: held still at uDuneFix)
       float dph = uDuneFix > -1.0 ? uDuneFix : fract(uTime / 9.0) * 1.8 - 0.40; float db = exp(-pow((-vWp.x * 0.11 + 0.55 + 0.03 * vWp.z - dph) / 0.30, 2.0));
       if (uDuneFix > -1.0) db *= mix(1.0, 0.4, smoothstep(4.5, 10.0, abs(vWp.z)));   // r18 combined: the held band eases off toward the far sides (3440: burnt out at lower left)
       float crest = smoothstep(0.35, 0.75, mix(ma.a, mb.a, hm));   // the ridges catch it, like Obsidian's veins
       c += (c * 3.2 + vec3(0.40, 0.24, 0.36)) * db * dn * (0.5 + 1.2 * crest); } }
     { float ir = mix(uIridA, uIridB, hm); if (ir > 0.001) {   // Pearl: a soft nacre iridescence that shifts with the angle of view
       vec3 vd = normalize(cameraPosition - vWp); float ang = 6.2831 * (0.35 * dot(vd, vec3(0.6, 0.0, 0.8)) + 0.11 * vWp.x + 0.07 * vWp.z);
       c *= 1.0 + ir * 0.10 * vec3(sin(ang), sin(ang + 2.09), sin(ang + 4.19)) + ir * 0.04; } }
     // critic r2: the sand's ripples catch a raking light (the height's slope toward the low sun)
     { float rel = mix(uReliefA, uReliefB, hm); if (rel > 0.001) { float hh = mix(ma.a, mb.a, hm);
       float sl2 = dFdx(hh) * 0.8 + dFdy(hh) * 0.6; c *= 1.0 + clamp(sl2 * 9.0, -0.35, 0.45) * rel * (1.0 - calm * 0.6); } }
     // f-sun: glints. Tiny cells twinkle where the sun is on the floor (water, sand grains, onyx, gold veins)
     float glit = mix(uGlitA, uGlitB, hm);
     if (glit > 0.001) {
       float sl = 0.0;
       #if NUM_SPOT_LIGHT_MAPS > 0
         { vec3 sc = lc.xyz / max(lc.w, 1e-4); if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0) sl = dot(texture2D(spotLightMap[0], sc.xy).rgb, vec3(0.3, 0.5, 0.2)); }
       #endif
       vec2 cq2 = mq * 70.0, cell = floor(cq2), fr = fract(cq2) - 0.5;
       float rnd = h21(cell), rnd2 = h21(cell + 17.3);
       float tw = pow(max(0.0, sin(6.2831 * (rnd2 + uTime * (0.25 + 0.6 * rnd)))), 18.0);
       float dot1 = smoothstep(0.32, 0.0, length(fr));
       // r4: the box's memorable moment on water and sand: every few seconds a wave of sun glints sweeps across
       float wv = mix(uWaveA, uWaveB, hm), wp = mix(uWavePA, uWavePB, hm);
       float wph = fract(uTime / wp) * 1.7 - 0.35, wsx = gl_FragCoord.x / uResX + 0.25 * (gl_FragCoord.y / uResY - 0.5);
       float wband = wv * exp(-pow((wsx - wph) / 0.11, 2.0));
       float spark = step(1.0 - 0.022 * glit * (1.0 + 6.0 * wband), rnd) * max(tw, 0.6 * wband) * dot1 * (1.0 + 3.0 * wband);
       float vein = isF ? max(0.0, dot(mix(ma.rgb, mb.rgb, hm), vec3(0.6, 0.3, -0.5))) : 0.0;
       if (wband > 0.02) {   // critic B: larger stars at the wave front
         vec2 q3 = mq * 22.0, c3 = floor(q3), f3 = fract(q3) - 0.5; float r3 = h21(c3 + 5.7);
         float st = step(0.74, r3) * wband * (smoothstep(0.30, 0.0, length(f3)) + 0.6 * smoothstep(0.06, 0.0, min(abs(f3.x), abs(f3.y))) * smoothstep(0.45, 0.0, length(f3)));
         c += vec3(1.0, 0.94, 0.82) * st * 3.4 * (1.0 - calm * 0.5) + vec3(0.10, 0.06, 0.06) * wband;   // and a soft rose-white wash rides the wave
       }
       c += vec3(1.0, 0.92, 0.78) * spark * (0.05 + 4.5 * max(sl, 0.35 * wband)) * (1.0 + 2.0 * vein) * min(glit, 1.5) * (1.0 - calm * 0.85);

     }
   }
   if (!isF) {   // f-sun polish: a scene may tint its wall from a glow at the horizon to a cooler top (Amethyst's dawn)
     float hy = smoothstep(-0.3, 3.6, vWp.y);
     c *= mix(mix(uSkyLoA, uSkyHiA, hy), mix(uSkyLoB, uSkyHiB, hy), hm);
     vec4 gw = mix(uGlowA, uGlowB, hm);
     if (gw.w > 0.001) { float gd = length((mq - gw.xy) / gw.z); c += vec3(1.0, 0.80, 0.55) * gw.w * exp(-gd * gd); }
     // rooms round: rose quartz is translucent: where the sun is on it, the thin parts (chipped rims, fractures; A low)
     // glow a deeper rose from inside, and the whole stone keeps a faint milky inner light
     { float iw = mix(uIridWA, uIridWB, hm); if (iw > 0.001) {   // pass 2: Pearl's wall has the nacre sheen too (angle and place dependent, soft)
       vec3 vd = normalize(cameraPosition - vWp); float ang = 6.2831 * (0.45 * dot(vd, vec3(0.6, 0.3, 0.75)) + 0.09 * vWp.z + 0.06 * vWp.y + 0.25 * lowNoise(mq * 0.5));
       c *= 1.0 + iw * 0.075 * vec3(sin(ang), sin(ang + 2.09), sin(ang + 4.19)) + iw * 0.03; } }
     float th = mix(uThruA, uThruB, hm);
     if (th > 0.001) { float hgt = mix(ma.a, mb.a, hm), thin = 1.0 - hgt;
       // the sun scatters inside the stone: a wide soft halo of the window light (5 taps in light space) glows a warm
       // rose from within, strongest in the thin parts (joints, broken arrises); the shadow bars stay cooler and denser
       float halo = lum;
       #if NUM_SPOT_LIGHT_MAPS > 0
       { vec3 sc = lc.xyz / max(lc.w, 1e-4); float hs = 0.0; float hw = 0.0;
         for (int q = 0; q < 5; q++) { vec2 o = vec2(float(q - 2) * 0.022, float(q - 2) * 0.011);
           vec2 su = sc.xy + o; if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) { hs += dot(texture2D(spotLightMap[0], su).rgb, vec3(0.3, 0.5, 0.2)); } hw += 1.0; }
         halo = hs / hw; }
       #endif
       float yc = smoothstep(uKeyClip.z, uKeyClip.w, vWp.y);
       float sunOn = clamp(lum * 1.4, 0.0, 1.0) * yc, glow = clamp(halo * 1.4, 0.0, 1.0) * yc;
       // r3 (art): translucent stone reads the right way round: where the sun is, light scatters inside and comes out warmer
       // and more saturated (a deeper rose emission, saturation up); in the shade it turns greyer and a touch cooler (mauve)
       float lc2 = dot(c, vec3(0.3, 0.55, 0.15));
       c = mix(c, mix(vec3(lc2) * vec3(1.0, 0.95, 0.96), c * vec3(1.04, 0.93, 0.90), glow), th * 0.55);
       gEmisMul += mix(uThruColA, uThruColB, hm) * th * (0.02 + glow * (0.30 + 0.90 * thin * sunOn));   // r4: peach-rose, about 1.4x
       float sl3 = dFdx(hgt) * 0.9 - dFdy(hgt) * 0.5; c *= 1.0 + clamp(sl3 * 14.0, -0.28, 0.30) * th * (0.4 + 0.6 * sunOn); }   // split-face facets catch the sun
     // rooms round: the window light on a wall whose own sun is elsewhere (Amethyst): the same slide, projected onto the
     // wall from the front left like the other rooms' suns, so it slides with the swipe and has the same soft edges
     float wsn = uWSunA * (1.0 - smoothstep(0.0, 0.7, hm)) + uWSunB * smoothstep(0.3, 1.0, hm);   // polish (motion r4): the slats only on the wall once it has turned
     #if NUM_SPOT_LIGHT_MAPS > 0
     if (wsn > 0.001) { vec4 pc = uWallProj * vec4(vWp, 1.0);
       if (pc.w > 0.0) { vec2 pu = pc.xy / pc.w * 0.5 + 0.5; float rr = length(pu - 0.5) * 2.0;
         if (rr < 1.0) { float cone = (1.0 - smoothstep(0.70, 1.0, rr)) * smoothstep(uWSunY.x, uWSunY.y, vWp.y);
           // r2: the slide's wall mask (alpha) arrives with the strip and is multiplied into the plaster: the bars shade it,
           // the gaps light it warm, so the wall keeps its mean brightness and tone (motion r1) with the other rooms' contrast (art r1)
           // r3 (motion): the alpha carries the slide's presence too; where the slide has left the strip (mid-swipe) the
           // wall is left alone instead of shaded, so Amethyst's wall never dips darker than the locked one as it leaves
           float a2 = texture2D(spotLightMap[0], pu).a * 2.0, pres = min(1.0, a2), sl = clamp(a2 - 1.0, 0.0, 1.0);
           float w = cone * clamp(wsn, 0.0, 1.0) * pres;
           c *= mix(vec3(1.0), mix(vec3(0.25, 0.20, 0.30), vec3(1.0 + 1.35) * uWSunCol, sl), w); } } }
     #endif
   }
   if (!isF && uWaterA + uWaterB > 0.01) {
     float wl = uWaterA * (1.0 - hm) + uWaterB * hm;
     vec2 wq = mq / 3.2;
     float wa = texture2D(tCaus, wq + uTime * vec2(0.010, 0.004)).r, wb = texture2D(tCaus, wq * 1.21 + vec2(0.21, 0.53) - uTime * vec2(0.007, 0.006)).r;
     c *= 1.0 + 0.28 * clamp(pow(0.6 * wa + 0.5 * wb, 1.4), 0.0, 1.2) * wl * smoothstep(-0.4, 1.4, vWp.y);
   }
   // ---- walls round (2026-11-19) ------------------------------------------------------------------------------
   { float gkA = uBGlA.x * (1.0 - hm), gkB = uBGlB.x * hm, gk = gkA + gkB;
     vec4 g = mix(uBGlA, uBGlB, hm); vec3 gc = (uBGlColA * gkA + uBGlColB * gkB) / max(gk, 1e-4);
     float dA = uDriftA.x * (1.0 - hm), dB = uDriftB.x * hm, damt = dA + dB;
     float H = 0.0, dHz = 0.0; if (damt > 0.001) { H = driftH(vWp.z) * damt; dHz = (driftH(vWp.z + 0.06) - driftH(vWp.z - 0.06)) / 0.12 * damt; }
     float Ld = max(0.2, mix(uDriftA.z, uDriftB.z, step(0.001, uDriftB.x)));
     float sh0 = 0.62 + 1.05 * max(uDriftSun.y, 0.0);
     if (isF) {
       // the hidden light washes the floor around the box; the box itself shadows the floor in front of it (a wedge)
       if (gk > 0.001) { float sx = uWX + g.z, hh = g.y; vec2 dd = vec2(vWp.x - sx, vWp.z);
         float e = hh * hh * hh / pow(hh * hh + dot(dd, dd), 1.5);
         float lit = 1.0; if (vWp.x > -1.1) { float zAt = abs(vWp.z) * (-1.1 - sx) / max(vWp.x - sx, 0.1); lit = smoothstep(0.95, 1.30, zAt); }
         gEmisMul += gc * gk * g.w * e * lit;
         // its light on the wall seen in the floor (a rough reflection, wider than the mirror's): a bright streak under the box
         float stk = mix(uStreakA, uStreakB, hm);
         if (stk > 0.001) {   // a rough polished floor stretches a light into a streak toward the viewer (a highlight lobe, Blinn)
           vec3 Lp = vec3(uWX + 0.05, uFy + g.y + 2.2, 0.0), Lv = normalize(Lp - vWp), Vv = normalize(cameraPosition - vWp), Hh = normalize(Lv + Vv);
           float ex = 40.0 + 420.0 * clamp(gGloss, 0.0, 1.0), spec = pow(max(Hh.y, 0.0), ex) * sqrt(ex + 2.0) / 8.0;
           float vis = 1.0; if (vWp.x > 0.0) { vec3 Bp = vWp + Lv * ((0.0 - vWp.x) / Lv.x); vis = mix(0.45, 1.0, max(smoothstep(0.95, 1.10, Bp.y), smoothstep(1.0, 1.25, abs(Bp.z)))); }   // the box shades it, softly (the glow is a broad source)
           gEmisAdd += gc * gk * stk * spec * vis * smoothstep(3.0, 1.6, vWp.x) * exp(-vWp.z * vWp.z / 0.45); } }   // r1: ends before the title, narrow
       // backlit onyx: the whole glowing wall is a broad warm source; it lights the floor, falling off toward the camera
       { float bkf = uBackA.x * (1.0 - hm) + uBackB.x * hm; if (bkf > 0.001) { float s1 = vWp.x - uWX; gEmisMul += vec3(1.0, 0.62, 0.30) * bkf * uFWash / (1.0 + s1 * s1 / 14.0); } }
       // sand drifted against the wall: on the floor it rises toward the wall foot (a concave fillet), wind-smoothed
       if (damt > 0.001) { float s0 = vWp.x - uWX, f = clamp(1.0 - s0 / (Ld * (0.55 + 0.9 * smoothstep(0.17, 0.47, H / max(damt, 0.01)))), 0.0, 1.0);   // polish: reach follows the bank's height
         if (f > 0.0) { vec3 n = normalize(vec3(2.0 * H * f / Ld, 1.0, -dHz * f * f));
           float sh = (0.62 + 1.05 * max(dot(n, uDriftSun), 0.0)) / sh0; c *= mix(1.0, sh, smoothstep(0.0, 0.25, f)); } }
     } else {
       if (gk > 0.001) gEmisMul += gc * gk * glowE(vWp.y, vWp.z, g);   // the hidden light washes the wall behind the box
       // backlit onyx: light comes through the stone from behind; the chevron bands glow from a hot core low behind the box
       float bk = uBackA.x * (1.0 - hm) + uBackB.x * hm;
       if (bk > 0.001 && uSkyMode > 1.5) {   // walls round 2: the cloud plate as the wall (2) or seen through a window (3); one surface, no seam
         float pres = clamp(bk, 0.0, 1.0), zz = abs(vWp.z), yy = vWp.y - uFy;
         gKeyMul0 = mix(1.0, uSkyMode > 2.5 ? 1.0 : 0.25, pres); gFillMul = mix(1.0, uSkyMode > 2.5 ? 1.0 : 0.45, pres);   // wall 3: the stone around the window keeps the room's light
         if (uSkyMode < 2.5) {
           vec2 uv = vec2(0.5 + uSkySpan.z + vWp.z / uSkySpan.x, (yy + uSkySpan.w) / uSkySpan.y);   // span.z shifts the plate (plate 1: its mirror axis out of frame)
           vec3 L; bool r3 = uSkyR3 > 0.5;   // the team keeps round 2's look (default); round 3's grade only on &onyxgrade=3
           if (!r3) L = mix(skyRad(uv, 0.0), skyRad(uv, 3.5), 0.40);   // round 2: light scattered inside the stone, the clouds soften a little
           else {
           L = mix(skyRad(uv, 0.0), skyRad(uv, 4.5), 0.15 + 0.80 * smoothstep(0.40, 0.12, uv.y));   // round 3: little scatter up high (it fogged the clouds); low down the plate's horizon melts into the glow (no landscape line)
           // round 3 (team): the open room's drama: contrast around a pivot (dark masses darker, the core hotter), colour kept or deepened
           float l0 = max(dot(L, vec3(0.2126, 0.7152, 0.0722)), 1e-6), lp = uSkyC.y * uSkyK; vec3 chs = L / l0;
           chs *= vec3(1.0, uSkyB.y, uSkyBlue); chs /= max(dot(chs, vec3(0.2126, 0.7152, 0.0722)), 1e-4);   // critics r3: pink -> burnt orange and oxblood
           l0 = max(l0 - uSkyB.z * lp, 0.03 * l0);   // critics r3: the veil off (a black point: the dense masses go deep)
           L = mix(vec3(1.0), chs, uSkyC.z) * lp * pow(l0 / lp, uSkyC.x);
           // critics r3: a backlit slab, brightest low behind the box, falling off to the sides and the top (deep red-brown there)
           float rr = vWp.z * vWp.z / 5.5 + max(yy - 1.2, 0.0) * max(yy - 1.2, 0.0) / 3.2;
           L *= mix(1.0 - uSkyB.w, 1.0, exp(-rr)) * mix(vec3(1.0), vec3(1.0, 0.62, 0.42), uSkyB.w * (1.0 - exp(-rr)));
           L *= 0.82 + 0.36 * lowNoise(mq * vec2(0.10, 0.22) + 21.0);   // translucency: thicker and thinner stone over the light
           L = max(L, 0.0) * (1.0 + uSkyC.w * exp(-(vWp.z * vWp.z / 2.2 + (yy - 1.05) * (yy - 1.05) / 0.45)) * vec3(1.0, 0.66, 0.30));   // the core: hot amber just above the lid line   // the core: brightest low behind the box
           // round 3: the stone's own body glow: even the dense cloud masses pass a deep ember light (a lit slab, not a print)
           float dens = 0.75 + 0.5 * lowNoise(mq * vec2(0.18, 0.30) + 11.0);
           L += uSkyB.x * uSkyK * vec3(1.0, 0.36, 0.11) * dens * (1.0 - 0.5 * smoothstep(1.5, 4.0, yy));
           // a polished face: the room's window light leaves a broad soft sheen across the slab (the surface sits in front of the light)
           float shd = vWp.z * 0.55 + yy * 0.80; L += 0.05 * uSkyK * vec3(1.0, 0.86, 0.70) * exp(-pow((shd - 2.9) / 0.55, 2.0)) * smoothstep(-2.9, 0.5, vWp.z);
           }
           // critics r1: broad cloudy bands of denser stone and two or three long quartz seams (alabaster), not an even crackle
           float bnd = lowNoise(vec2(mq.x * 0.10, mq.y * 0.45) + 3.0), vein = smoothstep(0.42, 0.62, bnd) * (r3 ? 0.28 : 0.55);   // round 3: faint (strong bands read as a filter)
           vec2 sq = vec2(mq.x * 0.16, mq.y * 0.08) + 17.0; float sn = texture2D(tGrain, sq * 0.045, 2.5).r * 0.6 + texture2D(tGrain, sq * 0.11 + 0.31, 2.5).r * 0.4;
           float qv = exp(-pow((sn - 0.5) / 0.006, 2.0)) * (r3 ? 0.20 : 0.35);   // a few long soft quartz seams (blurred noise: no zigzag)
           float cl = lowNoise(mq * 0.22 + 5.0); L *= r3 ? (0.90 + 0.20 * smoothstep(0.3, 0.7, cl)) * (1.0 - 0.45 * smoothstep(2.8, 4.1, yy)) : (0.78 + 0.44 * smoothstep(0.3, 0.7, cl)) * (1.0 - 0.55 * smoothstep(2.6, 4.0, yy));   // the top fades (no hard cut in the floor's mirror)
           c = mix(c, vec3(0.16, 0.10, 0.06), pres);   // polished dark-honey stone: little reflected light, the glow comes through it
           gEmisAdd += L * pres * (1.0 - vein + 0.7 * qv);
         } else {
           vec2 aa = vec2(fwidth(zz), fwidth(yy)) * 1.5;
           float inW = (1.0 - smoothstep(uSkyWin.x - aa.x, uSkyWin.x + aa.x, zz)) * smoothstep(uSkyWin.y - aa.y, uSkyWin.y + aa.y, yy) * (1.0 - smoothstep(uSkyWin.z - aa.y, uSkyWin.z + aa.y, yy));
           float fw = uSkyWin.w, inF = (1.0 - smoothstep(uSkyWin.x + fw - aa.x, uSkyWin.x + fw + aa.x, zz)) * (1.0 - smoothstep(uSkyWin.z + fw - aa.y, uSkyWin.z + fw + aa.y, yy));
           c = mix(c, c * vec3(1.0, 0.80, 0.60), pres);   // a rich warm stone wall
           c = mix(c, vec3(0.30, 0.20, 0.10) * (0.85 + 0.3 * grainAt(mq * 3.0)), inF * (1.0 - inW) * pres);   // a bronze frame
           vec3 V = vWp - cameraPosition; float k = (uWX - uSkyBd.x - cameraPosition.x) / V.x; vec3 P = cameraPosition + V * k;   // a distant sky seen through the glass (mild parallax)
           vec2 uv = vec2(0.5 + P.z / uSkyBd.y, (P.y - uSkyBd.w) / uSkyBd.z);
           vec3 L = skyRad(uv, 0.0);
           vec2 sd = (uv - vec2(0.5, 0.10)) * vec2(2.1, 1.0); L += vec3(1.0, 0.72, 0.38) * uSkyK * 2.2 * exp(-dot(sd, sd) / 0.010);   // the sun blooms in the glass
           L = mix(L, vec3(1.0, 0.80, 0.55) * dot(L, vec3(0.33)), 0.10) + 0.025 * vec3(1.0, 0.8, 0.6) * (1.0 - smoothstep(0.0, 2.5, yy));   // a faint haze and reflection on the glass
           float dIn = min(uSkyWin.x - zz, min(yy - uSkyWin.y, uSkyWin.z - yy));   // distance inside the opening to its edge
           L *= 0.55 + 0.45 * smoothstep(0.0, 0.22, dIn);   // the reveal's soft shadow at the inner edge
           c = mix(c, vec3(0.0), inW * pres); gEmisAdd += L * inW * pres;
           float dOut = max(zz - uSkyWin.x - fw, yy - uSkyWin.z - fw);   // outside the frame: warm light spills on the stone beside the window
           gEmisMul += vec3(1.0, 0.70, 0.40) * uSkyK * 0.55 * exp(-max(dOut, 0.0) / 0.45) * (1.0 - inF) * pres * smoothstep(3.6, 0.5, yy);
         }
       }
       if (bk > 0.001 && uSkyMode < 1.5) { vec4 bp = mix(uBackA, uBackB, hm); vec4 bb = mix(uBookA, uBookB, hm);
         float zz = abs(vWp.z - bb.y), yy = vWp.y - uFy, chev = (yy - bp.y) + bp.z * zz;
         float field = bp.w * (1.0 - 0.35 * smoothstep(1.6, 3.6, yy)) * (1.0 - 0.30 * smoothstep(1.2, 2.8, zz)) + exp(-max(chev, 0.0) * 0.80) * (0.50 + 0.50 * exp(-zz * zz / 3.2)) + uBackHot * 5.0 * exp(-(zz * zz / 1.2 + (yy - bp.y) * (yy - bp.y) / 0.5));
         field *= 1.0 - 0.45 * smoothstep(2.4, 3.8, yy);   // r1 (iOS): the top of the slab dims softly under the status bar
         field *= 1.0 - uBkEdge.x * 0.94 * smoothstep(uBkEdge.y, uBkEdge.z, zz);   // web-home r18: no light past the fifth band (wide screens)
         float thin = mix(ma.a, mb.a, hm);
         { vec2 bq2 = vec2(abs(mq.x - bb.y) / bb.z, bkV(mq.y - uFy, bb.w)); float tb = uBookB.x > 0.5 ? texture2D(tWB, bq2, 5.0).a : texture2D(tWA, bq2, 5.0).a; thin = 0.45 * thin + 0.55 * tb; }   // r2 (art): light glowing inside soft bands, not crisp contours
         float corn = ${be?"":"uMirPass < 0.5 ? 1.0 : "}1.0 - smoothstep(bb.w - 0.33, bb.w - 0.30, yy);   // 8 Dec: Onyx wall band (see bkV): on the web the backlight runs on past the app's cornice
         float seam = 1.0 - uSeamK * 0.55 * (1.0 - smoothstep(0.003, 0.014, zz));   // no centre line by default (the team, 23 Nov); ?seam=1 brings it back
         c *= seam; gEmisMul += vec3(bk * field * mix(0.22, 1.0, thin) * corn * seam);
         gKeyMul0 = mix(1.0, mix(uWKeyA, uWKeyB, hm), clamp(bk, 0.0, 1.0)); gFillMul = mix(1.0, 0.40, clamp(bk, 0.0, 1.0)); }   // polished dark stone: little reflected light, the glow comes through it
       // the drift on the wall: sand covers the wall foot up to an uneven soft line, the same sand, lit by the same sun
       if (damt > 0.001) { float yy = vWp.y - uFy, t = yy / max(H, 0.01);
         if (t < 1.6) { vec2 q = vec2(uWX + 0.08 + yy * 0.6, vWp.z); vec2 wq2 = vec2(lowNoise(q * 0.12), lowNoise(q * 0.12 + vec2(3.1, 7.7))) - 0.5;
           vec3 sA = uDriftA.x > 0.001 ? softC(sceneTex(tFA, uTileFA, rotS(q + wq2 * uWarpA, uSoftA.w), 1.0, c, 0.55).rgb, tFA, uSoftA) * mix(vec3(1.0), vec3(1.10, 0.98, 0.86), uSoftA.x) : c;
           vec3 sB = uDriftB.x > 0.001 ? softC(sceneTex(tFB, uTileFB, rotS(q + wq2 * uWarpB, uSoftB.w), 1.0, c, 0.55).rgb, tFB, uSoftB) * mix(vec3(1.0), vec3(1.10, 0.98, 0.86), uSoftB.x) : c;
           vec3 sand = (sA * dA + sB * dB) / max(damt, 1e-4);
           vec3 n = normalize(vec3(2.0 * H / Ld + 1.6 * t, 1.0, -dHz));
           float sh = (0.62 + 1.05 * max(dot(n, uDriftSun), 0.0)) / sh0;
           float edge = t + 0.05 * (lowNoise(vec2(vWp.z, yy) * 9.0) - 0.5);
           float cover = (1.0 - smoothstep(0.80, 1.0, edge)) * clamp(damt, 0.0, 1.0);
           float dust = 0.16 * (1.0 - smoothstep(1.0, 1.55, t)) * clamp(damt, 0.0, 1.0);
           c = mix(c, sand * uDriftK * 0.97, dust * (1.0 - cover));
           float rip = 1.0 + 0.12 * sin(t * 30.0 + 6.0 * lowNoise(vec2(vWp.z * 1.3, 2.0))) * (1.0 - smoothstep(0.6, 0.95, t));   // fine wind ripples along the bank
           c = mix(c, sand * sh * rip * uDriftK, cover);
           c *= 1.0 + 0.40 * cover * smoothstep(0.35, 0.90, edge) * (1.0 - smoothstep(0.92, 1.0, edge)); } }   // r1 (art): the upper lip catches the light from above
     }
   }
   diffuseColor.rgb = (uHasA + uHasB > 0.5) ? c : diffuseColor.rgb;
 }
 if (uOpenAmt > 0.001) {   // f-sun: a band of sunlight follows the open control across the room
   float sx = gl_FragCoord.x / uResX, sy = gl_FragCoord.y / uResY;
   float band = exp(-pow((sx + 0.35 * (sy - 0.3) - uOpenP) / 0.13, 2.0));
   gOpen = uOpenAmt * band * ${o==="floor"?"1.0":"0.5"};
 }`:"")+(U&&o==="floor"?`
 { vec2 fq = vWp.xz; vec3 base = diffuseColor.rgb;
   vec3 fa = mix(base, texture2D(tFloorA, fq / uFloorScaleA).rgb * uFloorGainA, uFloorWA);
   vec3 fb = mix(base, texture2D(tFloorB, fq / uFloorScaleB).rgb * uFloorGainB, uFloorWB);
   diffuseColor.rgb = mix(fa, fb, rm); }`:"")+(o==="floor"?`
 diffuseColor.rgb *= 1.0 - uNear * smoothstep(1.4, 3.6, vWp.x);`:"")+`
 diffuseColor.rgb *= mix(uAlbA, uAlbB, rm) * (0.80 + 0.40 * grainAt(vWp.${i}));`+(o==="wall"?`
 diffuseColor.rgb *= mix(vec3(1.0), mix(uTopA, uTopB, rm), smoothstep(0.4, 6.5, vWp.y)) * uWallMul;`:""))},u.customProgramCacheKey=()=>"fopenB"+o+i+(U&&o==="floor"?"FT":""),u}function O(e,r,o="flat"){const i=new a.MeshLambertMaterial({color:e});return i.onBeforeCompile=u=>{Object.assign(u.uniforms,t),u.uniforms.uOccl={value:r},u.vertexShader=`varying vec3 vWp; varying vec4 vRefl;
`+u.vertexShader.replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
 vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vRefl = vec4(0.0);`),u.fragmentShader=he+`uniform float uOccl;
`+u.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
`+(o==="gap"||o==="skirt"?" if (uDriftW > 0.01 && vWp.y - uFy < driftH(vWp.z) * uDriftW) discard;":"")).replace("#include <lights_fragment_begin>",a.ShaderChunk.lights_fragment_begin.replace("directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;","directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color; directLight.color *= keyClip();")).replace("#include <lights_fragment_maps>",`#include <lights_fragment_maps>
 irradiance += mix(uFillA, uFillB, roomMix()) * uOccl * PI * `+(ue*.5).toFixed(4)+";")},i.customProgramCacheKey=()=>"p1flat4"+o+r,i}const Q={},W=d.floorY;function Fe(e,r,o,i,u=null){const l=[],s=[],k=[];for(const[B,F,E,m]of e){const b=l.length/3;for(const[w,G]of[[B,E],[F,E],[F,m],[B,m]]){const S=r.clone().addScaledVector(o,w).addScaledVector(i,G);l.push(S.x,S.y,S.z),s.push(u==null?w:Math.min(1-u,Math.max(u,w)),G)}k.push(b,b+1,b+2,b,b+2,b+3)}const h=new a.BufferGeometry;return h.setAttribute("position",new a.Float32BufferAttribute(l,3)),h.setAttribute("uv",new a.Float32BufferAttribute(s,2)),h.setIndex(k),h.computeVertexNormals(),h}for(const e of d.planes){const r=new a.Vector3(...e.origin),o=new a.Vector3(...e.u),i=new a.Vector3(...e.v),u=[[0,1,0,1]];if(z&&(e.name==="left"||e.name==="right"))continue;z&&(e.name==="back"||e.name==="floor")&&(u[0]=[-oe,1+oe,0,1]);const l=Fe(u,r,o,i,z?.08:null),s=e.mat==="plaster",k=[o.length()/e.texScale,i.length()/e.texScale],[h,B]=await Promise.all([y(s?"assets/plaster-1024.jpg":"assets/limestone-1024.jpg",!0,k),y(`assets/lm-${e.name}.`+(new URLSearchParams(location.search).get("web")==="1"?"webp":"png"),!0)]);h&&e.texOffset&&h.offset.set(e.texOffset[0],e.texOffset[1]),B||(Z=!1),B&&(B.channel=0);const F=new a.Mesh(l,ke(h,B,s?"wall":"floor",e.name==="back"?"zy":e.name==="left"||e.name==="right"?"xy":"xz"));F.receiveShadow=!0,F.name="room-"+e.name,j.add(F),Q[e.name]=F}const ze=new a.Color(.66,.62,.56),T=(e,r,o,i=0)=>{const u=new a.Mesh(e,r);return u.position.copy(o),u.rotation.y=i,u.receiveShadow=!0,j.add(u),u},J=O(new a.Color(.05,.045,.04),.25,"gap"),M=O(ze.clone().multiplyScalar(1.08),.62,"skirt"),P=d.planes.find(e=>e.name==="back"),V=d.planes.find(e=>e.name==="left"),ee=P.origin[0],me=V.origin[2];t.uWX.value=ee,t.uFy.value=W,t.uDriftSun.value.fromArray(He()),t.uBackHot.value=_e?Ke:.35;{const e=new URLSearchParams(location.search).get("dk");e&&(t.uDriftK.value=+e)}{const e=Math.abs(P.u[2])*(1+2*oe),r=P.origin[2]+P.u[2]/2;T(new a.BoxGeometry(.03,.022,e),J,new a.Vector3(ee+.002,W+.011,r)),T(new a.BoxGeometry(.03,.12,e),M,new a.Vector3(ee+.012,W+.022+.06,r))}if(!z){const e=Math.abs(V.u[0]),r=V.origin[0]+V.u[0]/2;T(new a.BoxGeometry(e,.022,.03),J,new a.Vector3(r,W+.011,me-.002)),T(new a.BoxGeometry(e,.12,.03),M,new a.Vector3(r,W+.022+.06,me-.012))}const D=d.planes.find(e=>e.name==="right");if(D&&!z){const e=Math.abs(D.u[0]),r=D.origin[0]+D.u[0]/2,o=D.origin[2];T(new a.BoxGeometry(e,.022,.03),J,new a.Vector3(r,W+.011,o+.002)),T(new a.BoxGeometry(e,.12,.03),M,new a.Vector3(r,W+.022+.06,o+.012))}const H=d.ring.r,C=new a.Group;C.position.set(d.ring.cx,W+.0015,d.ring.cz);const ve=(e,r,o)=>{const i=new a.RingGeometry(e,r,256);i.rotateX(-Math.PI/2),o.polygonOffset=!0,o.polygonOffsetFactor=-4,o.polygonOffsetUnits=-4;const u=new a.Mesh(i,o);return u.receiveShadow=!0,C.add(u),u};ve(H-.05,H+.05,O(new a.Color(.06,.05,.04),.3,"tj"));const de=new a.MeshStandardMaterial({color:new a.Color(.62,.46,.22),metalness:1,roughness:.32,emissive:new a.Color(.1,.075,.035)});ve(H-.016,H+.016,de),j.add(C);const pe=await y("assets/contact-256.png",!1),Te=e=>new a.ShaderMaterial({uniforms:{tAO:{value:pe||f},uOpacity:{value:e}},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:"uniform sampler2D tAO; uniform float uOpacity; varying vec2 vUv; void main(){ float a = texture2D(tAO, vUv).r; gl_FragColor = vec4(vec3(mix(1.0, pow(a, 1.7), uOpacity)), 1.0); }",blending:a.CustomBlending,blendEquation:a.AddEquation,blendSrc:a.ZeroFactor,blendDst:a.SrcColorFactor,blendSrcAlpha:a.ZeroFactor,blendDstAlpha:a.OneFactor,depthWrite:!1,transparent:!0,polygonOffset:!0,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),_=d.contact.size;function Me(){const e=new a.PlaneGeometry(_,_);e.rotateX(-Math.PI/2);const r=e.attributes.position,o=e.attributes.uv;for(let u=0;u<r.count;u++)o.setXY(u,.5-r.getZ(u)/_,.5-r.getX(u)/_);e.translate(-.15,0,0);const i=new a.Mesh(e,Te(1));return i.renderOrder=1,i.position.y=W+.003,i}pe||(Z=!1);const K={};for(const e of re){const r=await y("assets/tex/"+e,!0,null);r&&(r.wrapS=r.wrapT=a.RepeatWrapping,K[e]=r)}t.tFloorA.value=t.tFloorB.value=f;function Ce(e,r){if(!U)return;const o=(i,u,l,s,k)=>{const h=i.floorTex;u.value=h&&K[h.file]||f,l.value=h&&K[h.file]?h.weight:0,s.value=h?h.scale:3,k.value=h?h.gain:1};o(e,t.tFloorA,t.uFloorWA,t.uFloorScaleA,t.uFloorGainA),o(r,t.tFloorB,t.uFloorWB,t.uFloorScaleB,t.uFloorGainB)}const we=M.color.clone();for(const e of C.children)e.material.transparent=!0;function qe(e,r,o,i,u){const l=p[e],s=p[r];t.uHasA.value=l?1:0,t.uHasB.value=s?1:0,t.tFA.value=l?l.tf:f,t.tWA.value=l?l.tw:f,t.tFB.value=s?s.tf:f,t.tWB.value=s?s.tw:f,t.uTileFA.value=l?l.floorTile:2,t.uTileFB.value=s?s.floorTile:2,t.uTileWA.value=l?l.wallTile:4,t.uTileWB.value=s?s.wallTile:4,t.uWaterA.value=l?l.water:0,t.uWaterB.value=s?s.water:0,t.uGlitA.value=l&&l.glitter||0,t.uGlitB.value=s&&s.glitter||0;{const m=[1,1,1];t.uSkyLoA.value.fromArray(l&&l.skyLo||m),t.uSkyHiA.value.fromArray(l&&l.skyHi||m),t.uSkyLoB.value.fromArray(s&&s.skyLo||m),t.uSkyHiB.value.fromArray(s&&s.skyHi||m)}if(t.uReliefA.value=l&&l.relief||0,t.uReliefB.value=s&&s.relief||0,t.uIridA.value=l&&l.irid||0,t.uIridB.value=s&&s.irid||0,t.uDuneA.value=l&&l.duneSweep||0,t.uDuneB.value=s&&s.duneSweep||0,t.uWarpA.value=l&&l.warp||0,t.uWarpB.value=s&&s.warp||0,t.uGlowA.value.fromArray(l&&l.glow||[0,0,0,0]),t.uGlowB.value.fromArray(s&&s.glow||[0,0,0,0]),t.uThruA.value=l&&l.thru||0,t.uThruB.value=s&&s.thru||0,t.uThruColA.value.fromArray(l&&l.thruCol||[1,.56,.42]),t.uThruColB.value.fromArray(s&&s.thruCol||[1,.56,.42]),t.uIridWA.value=l&&l.iridW||0,t.uIridWB.value=s&&s.iridW||0,t.uWSunA.value=l&&l.wallSun||0,t.uWSunB.value=s&&s.wallSun||0,t.uWaveA.value=l&&!I&&l.wave||0,t.uWaveB.value=s&&!I&&s.wave||0,t.uWavePA.value=l&&l.waveP||5,t.uWavePB.value=s&&s.waveP||5,t.uVeinA.value=l&&l.veinSweep||0,t.uVeinB.value=s&&s.veinSweep||0,t.uReflWarm.value=(l&&l.reflWarm||0)*(1-o.f)+(s&&s.reflWarm||0)*o.f,t.uGlossA.value=l&&l.gloss||0,t.uGlossB.value=s&&s.gloss||0,t.uGlossNow.value=Math.max(t.uGlossA.value,t.uGlossB.value)*(o.f<.999?1:0)+t.uGlossB.value*(o.f>=.999?1:0),t.uArriveB.value=s&&s.arrive==="hollows"?1:0,t.uTrans.value=i,t.uSF.value=o.f,t.uSW.value=o.w,t.uSWet.value=o.wet,u){const m=u.uniforms.uGap.value;t.uEdgeF.value=(1+m)*(1-o.t),t.uEdgeW.value=(1+m)*(1-o.w)}const k=l?l.track:1,h=s?s.track:1,B=k+(h-k)*o.f;for(const m of C.children)m.material.opacity=B,m.visible=B>.01;{const m=l?l.ring??1:1,b=s?s.ring??1:1,w=m+(b-m)*o.f;de.emissive.setRGB(.1*w,.075*w,.035*w)}{const m=[0,0,0,0],b=(n,x)=>{const g=n&&n.soft;t["uSoft"+x].value.set(g?g.soft:0,g?g.sat:1,g?g.con:1,g&&g.rot||0),g&&g.soft>0&&(t["uTileF"+x].value*=g.tile,t["uRelief"+x].value*=g.relief),t["uDrift"+x].value.fromArray(n&&n.drift?[...n.drift,0]:[0,.2,.9,0]),t["uBook"+x].value.fromArray(n&&n.book||[0,0,3,4.2]),t["uBack"+x].value.fromArray(n&&n.back||[0,.7,1.05,.2]),t["uWKey"+x].value=n&&n.wkey!=null?n.wkey:1,t["uBGl"+x].value.fromArray(n&&n.bglow||m),t["uBGlCol"+x].value.fromArray(n&&n.bglowCol||[1,.7,.4]),t["uStreak"+x].value=n&&n.streak||0};b(l,"A"),b(s,"B");const w=(n,x,g)=>{const ae=Math.min(1,Math.max(0,(g-n)/(x-n)));return ae*ae*(3-2*ae)},G=o.f,S=o.t,Oe=n=>1-(1-n)*(1-n),Ie=Math.min(1,Math.max(0,(S-.5)/.5));t.uBGlA.value.x*=1-Oe(Math.min(1,S/.45)),t.uBGlB.value.x*=w(.4,1,S),t.uBackA.value.x*=1-w(0,.5,S),t.uBackB.value.x*=.15*w(.3,.5,S)+.85*Math.pow(w(.5,1,S),1.5),t.uDriftA.value.x*=1-w(.15,.55,G),t.uDriftB.value.x*=w(.45,.85,G);const ge=l&&l.drift?1:0,Pe=s&&s.drift?1:0;t.uDriftW.value=ge+(Pe-ge)*o.w}const F=l?l.skirtCol:we,E=s?s.skirtCol:we;M.color.copy(F).lerp(E,o.w)}const te={};function Le(e,r){if(!R[e])return Promise.resolve();if(te[e])return te[e];const o=R[e];return te[e]=Promise.all([y("assets/"+o.floor,!0,null),y("assets/"+o.wall,!0,null)]).then(([i,u])=>{for(const s of[i,u])s&&(s.wrapS=s.wrapT=a.RepeatWrapping,s.anisotropy=8);e==="marble"&&u&&xe&&(u.wrapS=a.MirroredRepeatWrapping);const l=()=>{p[e].pending&&(p[e].tf=i||f,p[e].tw=u||f,p[e].pending=!1,delete R[e])};l.textures=[i,u].filter(Boolean),r?r(l):l()})}const De=e=>!p[e]||!p[e].pending,Ge=e=>p[e]&&!p[e].pending?[p[e].tf,p[e].tw].filter(r=>r&&r!==f):[],Re=()=>{const e=new Set,r=o=>{o&&o.isTexture&&o!==f&&e.add(o)};for(const o of Object.values(Q))for(const i of[].concat(o.material||[])){for(const u of Object.values(i.uniforms||{}))r(u&&u.value);r(i.map)}for(const o of Object.values(t))r(o&&o.value);return[...e]};return{setPair:qe,cfg:d,meshes:Q,U:t,baked:Z,lmScale:ue,track:C,contactDecal:Me,flat:O,setFloor:Ce,floorTextures:Object.values(K),loadScene:Le,sceneReady:De,sceneTextures:Ge,sharedTextures:Re,skirtMat:M}}export{Ue as createRoom};
