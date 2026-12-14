import*as t from"three";import{GOBO as U}from"./themes.js";const Q=12,X=`
uniform sampler2D tWin, tReed, tSlat, tCaus, tBlock, tSheer;   // rooms pass 2: 4 glass blocks (Glass), 5 sheer curtain (Pearl)
uniform float uPos, uTime, uFeather, uDir, uN; uniform float uGap; uniform float uNbOld;
uniform vec3 uCol[12]; uniform float uGain[12]; uniform float uZoom[12]; uniform float uKind[12]; uniform float uSpeed[12]; uniform float uWKind[12];
float speedOf(int k) { for (int q = 0; q < 12; q++) if (q == k) return uSpeed[q]; return 1.0; }
float gapOf(int i) { return uGap; }
float zoomOf(int k) { for (int q = 0; q < 12; q++) if (q == k) return uZoom[q]; return 1.0; }
int kindOf(int k) { for (int q = 0; q < 12; q++) if (q == k) return int(uKind[q] + 0.5); return 0; }
vec3 colOf(int k) { for (int q = 0; q < 12; q++) if (q == k) return uCol[q]; return vec3(1.0); }
float gainOf(int k) { for (int q = 0; q < 12; q++) if (q == k) return uGain[q]; return 1.0; }
float mask(int kind, vec2 uv) {   // 1 = light passes
  float m = 1.0;
  if (kind == 0) m = texture2D(tWin, uv).r;
  else if (kind == 1) m = texture2D(tReed, uv).r;
  else if (kind == 3) m = texture2D(tSlat, uv).r;
  else if (kind == 4) m = texture2D(tBlock, uv).r;
  else if (kind == 5) m = texture2D(tSheer, uv).r;
  /* kind 6 (f-thanks-room r5): plain, the light passes everywhere (the strip's own soft edge still frames it) */
  return m;
}
// strip position: which slide covers x (0..1 across the gate) and where in it. edge = the slide's soft mount.
void stripAt(float x, out int i, out int j, out float si, out float sj, out float g) {
  float p = mod(uPos, uN); float fi = floor(p); float t = p - fi;
  i = int(fi); j = int(mod(fi + 1.0, uN)); g = gapOf(i);
  x = uDir > 0.0 ? x : 1.0 - x;
  si = x + t * (1.0 + g); sj = si - 1.0 - g;
}
float edgeOf(float s) { return smoothstep(0.0, uFeather, s) * smoothstep(1.0, 1.0 - uFeather, s); }
`,$="varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",J=`precision highp float;
${X}
varying vec2 vUv;
// f-world: sp = the slide's caustic speed (p1 = 1), so Riviera can move slowly (brief: slow and faint on Emerald)
vec3 caustic(vec2 uv, float sp) {
  float uTimeS = uTime * sp;
  vec2 q = uv * 2.4;
  float a = texture2D(tCaus, q + uTimeS * vec2(0.021, 0.013)).r;
  float b = texture2D(tCaus, q * 1.17 + vec2(0.37, 0.11) - uTimeS * vec2(0.015, 0.019)).r;
  float c = clamp(pow(sqrt(a * b) * 1.9, 1.5) * 1.15 + 0.12 * (a + b), 0.0, 1.5);   // f-open: crisper lines
  vec2 d = (uv - vec2(0.5, 0.42)) / vec2(0.34, 0.30);
  float pool = 1.0 - smoothstep(0.75, 1.6, length(d));   // f-open: a wide net across the floor (concept b)
  vec3 aqua = vec3(0.55, 1.0, 0.92), gold = vec3(1.0, 0.60, 0.24);
  return (mix(gold, aqua, smoothstep(0.35, 1.0, c)) * c + vec3(0.14, 0.22, 0.20)) * pool;
}
// rooms round: the slide's wall mask (alpha), for walls whose own sun can't reach them (room.js uWSun); -1 = none
float wallSlide(int k, float s, float y) {
  if (s <= 0.0 || s >= 1.0) return 0.0;
  float wk = -1.0; for (int q = 0; q < 12; q++) if (q == k) wk = uWKind[q];
  if (wk < -0.5) return 0.0;
  vec2 uv = (vec2(s, y) - 0.5) * zoomOf(k) + 0.5;
  if (uv.y <= 0.0 || uv.y >= 1.0 || uv.x <= 0.0 || uv.x >= 1.0) return 0.0;
  float e = smoothstep(0.0, 0.07, s) * smoothstep(1.0, 0.93, s);   // r4 (art r3): a short straight feather, not the strip's 30 %: no finger-shaped slat ends
  return e * (0.5 + 0.5 * mask(int(wk + 0.5), uv));   // r3: alpha = presence x (0.5 + 0.5 mask), so the wall knows where the slide is
}
vec3 slide(int k, float s, float y) {
  if (s <= 0.0 || s >= 1.0) return vec3(0.0);
  float e = edgeOf(s);
  vec2 uv = (vec2(s, y) - 0.5) * zoomOf(k) + 0.5;
  if (uv.y <= 0.0 || uv.y >= 1.0 || uv.x <= 0.0 || uv.x >= 1.0) return vec3(0.0);
  int kind = kindOf(k);
  if (kind == 2) return caustic(uv, speedOf(k)) * colOf(k) * gainOf(k) * e;   // p1's caustic colour is white: unchanged
  vec3 tint = vec3(1.0);
  if (kind == 5) { float a = 6.2831 * (uv.x * 1.6 + uv.y * 0.35); tint = vec3(1.0) + 0.16 * vec3(cos(a), cos(a + 2.09), cos(a + 4.19)); }   // Pearl: the sheer throws a faint pearly colour drift
  return vec3(mask(kind, uv)) * colOf(k) * gainOf(k) * e * tint;
}
void main() {
  int i, j; float si, sj, g; stripAt(vUv.x, i, j, si, sj, g);
  // web-home r22 (Quartz wall lines): the strip's gap is negative (-0.14), so at rest the next room's slide overlapped
  // the frame's far edge (feathered to ~35 %); in the spot's soft edge that lands on the back wall left of the box, and
  // Pearl's sheer folds drew faint near-vertical lines there once the strip came to rest. The neighbour now counts only
  // while the strip moves (and the leaving room fades the same way), so the rested slide is the room's own; ?nbslide=1 old
  float tt = fract(mod(uPos, uN)), wa = uNbOld > 0.5 ? 1.0 : smoothstep(0.0, 0.12, 1.0 - tt), wb = uNbOld > 0.5 ? 1.0 : smoothstep(0.0, 0.12, tt);
  vec3 sa = slide(i, si, vUv.y) * wa, sb = slide(j, sj, vUv.y) * wb;
  // rooms pass 2 (motion r2): where a glass-block or sheer slide overlaps its neighbour, combine by the brighter one
  // (plus a little of the other) instead of the sum, so the room never brightens mid-swipe and the leaving shadows keep
  // their contrast; every other pair blends exactly as locked
  vec3 sum = (kindOf(i) >= 4 || kindOf(j) >= 4) ? max(sa, sb) + 0.10 * min(sa, sb) : sa + sb;
  gl_FragColor = vec4(sum, clamp(wallSlide(i, si, vUv.y) * wa + wallSlide(j, sj, vUv.y) * wb, 0.0, 1.0));
}`,oe=["gobo-window.png","gobo-reeds.png","gobo-slats.png","gobo-caustic.png","gobo-glassblock.png","gobo-sheer.png"],m=new Map;let O=null;function ae(){O&&O.invalidate()}function ee(i,p){const l=i+p;return m.has(l)||m.set(l,new t.TextureLoader().loadAsync(l)),m.get(l)}async function se(i,p,l,{base:g="./assets/",size:R=512,shadow:N=512,suns:G}={}){const j=G.length,a=G.map(e=>({...e,kind:U[e.gobo]??0})),r=(e,s)=>{const n=e.slice();for(;n.length<Q;)n.push(s);return n},W=new t.TextureLoader,A=e=>(m.has(g+e)?ee(g,e):W.loadAsync(g+e)).then(s=>(s.colorSpace=t.NoColorSpace,s.wrapS=s.wrapT=t.ClampToEdgeWrapping,s.anisotropy=4,s)),[z,E,K,w,L,F]=await Promise.all(["gobo-window.png","gobo-reeds.png","gobo-slats.png","gobo-caustic.png","gobo-glassblock.png","gobo-sheer.png"].map(A));w.wrapS=w.wrapT=t.RepeatWrapping;const k=new t.WebGLRenderTarget(R,R,{type:t.UnsignedByteType,colorSpace:t.NoColorSpace,generateMipmaps:!1,depthBuffer:!1}),h={tBlock:{value:L},tSheer:{value:F},tWin:{value:z},tReed:{value:E},tSlat:{value:K},tCaus:{value:w},uPos:{value:0},uTime:{value:0},uNbOld:{value:new URLSearchParams(location.search).get("nbslide")==="1"?1:0},uFeather:{value:.18},uDir:{value:-1},uGap:{value:.16},uN:{value:j},uCol:{value:r(a.map(e=>new t.Vector3(...e.col)),new t.Vector3(1,1,1))},uGain:{value:r(a.map(e=>e.gain),1)},uZoom:{value:r(a.map(e=>e.zoom||1),1)},uKind:{value:r(a.map(e=>e.kind),0)},uSpeed:{value:r(a.map(e=>e.speed??1),1)},uWKind:{value:r(a.map(e=>e.wallGobo?U[e.wallGobo]??-1:-1),-1)}},V=new t.ShaderMaterial({vertexShader:$,fragmentShader:J,depthTest:!1,depthWrite:!1,uniforms:h}),P=new t.Scene;P.add(new t.Mesh(new t.PlaneGeometry(2,2),V));const _=new t.OrthographicCamera(-1,1,1,-1,0,1),o=new t.SpotLight(16777215,1,0,.21,.45,0);o.map=k.texture,o.castShadow=!0,o.shadow.mapSize.set(N,N),o.shadow.bias=-6e-4,o.shadow.normalBias=.02,o.shadow.radius=2,o.shadow.camera.near=14,o.shadow.camera.far=44,p.add(o),p.add(o.target);const u=new t.Vector3,I=new t.Vector3,Z=new t.Vector3,b=28;let y=NaN,C=NaN;const M={slideRenders:0};return O={invalidate(){y=NaN},spot:o,rt:k,uniforms:h,stats:M,intensity:6,update(e,s){const n=j,c=(e%n+n)%n,v=Math.floor(c),f=c-v,q=(v+1)%n,x=f*f*(3-2*f),d=a[v],S=a[q];u.copy(I.fromArray(d.tgt)).lerp(Z.fromArray(S.tgt),x);const T=t.MathUtils.degToRad(d.el+(S.el-d.el)*x),B=t.MathUtils.degToRad(d.az+(S.az-d.az)*x);o.position.set(u.x+b*Math.cos(T)*Math.cos(B),u.y+b*Math.sin(T),u.z-b*Math.cos(T)*Math.sin(B)),o.target.position.copy(u),o.intensity=this.intensity;const D=c!==y,Y=a[v].kind===2||a[q].kind===2&&f>.3||a[q].kind===2&&f>.6;if(h.uTime.value=s,D||Y&&s!==C){h.uPos.value=c;const H=i.getRenderTarget();i.setRenderTarget(k),i.render(P,_),i.setRenderTarget(H),M.slideRenders++}return y=c,C=s,D}}}export{oe as GOBO_FILES,se as createKeyLight,ee as goboTex,ae as invalidateKeyLight};
