import*as w from"three";const ft="varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",gt=[[16,712,374,776],[16,538,374,604],[328,56,382,110],[8,56,120,110],[266,676,382,730],[8,676,112,730]],dt=`precision highp float;
uniform sampler2D tS, tI, tA, tH; uniform float uFlip; uniform vec2 uPx, uRes; uniform float uT, uTw, uG, uMelt, uWs; uniform vec4 uUI[6]; varying vec2 vUv;
uniform vec4 uFk[46], uFs[46]; uniform float uSnow;
// round 5 (team: "too big; more realistic, a range of depths"): snow outside, in front of the frosted glass. Three depths:
// many small sharp flakes (irregular clumps, a few six-armed crystals, stretched a little along their motion), medium
// softly blurred ones, and a few large soft bokeh flakes with uneven edges and brightness. Lit warmly by the room; faint
// over the middle column (the box and the text).
//   uFk: centre (CSS px), radius, alpha; uFs: blur (0 sharp .. 1 bokeh), rotation, kind (0 clump, 1 crystal), stretch
float flake(vec2 d, vec4 s, float seed) {
  float c = cos(s.y), sn = sin(s.y); vec2 q = vec2(c * d.x + sn * d.y, -sn * d.x + c * d.y); q.y /= s.w;   // tumble, motion stretch
  float r = length(q), th = atan(q.y, q.x);
  float edge;
  if (s.z > 0.5) {   // a crystal: six arms with side barbs and a small hexagonal core
    float arm = abs(sin(3.0 * th)); float a6 = 1.0 - smoothstep(0.0, 0.16 + 0.05 * (1.0 - r), arm * r * 2.2);
    float barb = (1.0 - smoothstep(0.0, 0.12, abs(sin(3.0 * th + 1.0)) * r * 2.0)) * step(0.35, r) * step(r, 0.7);
    edge = max(max(a6, barb * 0.8), 1.0 - smoothstep(0.16, 0.24, r)) * (1.0 - smoothstep(0.85, 1.0, r));
  } else {          // a clump: an irregular rounded blob (radius wobbles with angle), soft by blur
    float wob = 0.82 + 0.07 * sin(th * 3.0 + seed * 6.3) + 0.05 * sin(th * 5.0 + seed * 11.7) + 0.03 * sin(th * 7.0 + seed * 3.1);
    float w = mix(0.06, 0.55, s.x); edge = 1.0 - smoothstep(wob - w, wob + 0.02, r);
    edge *= mix(1.0, 0.8 + 0.2 * smoothstep(0.2, 0.9, r / wob), s.x);   // bokeh: a faintly brighter rim
  }
  return edge;
}
vec3 snowOver(vec3 o) {
  if (uSnow < 0.002) return o;
  vec2 p = vUv * uRes; float a = 0.0;
  float aS = 0.0;
  for (int i = 0; i < 46; i++) { vec4 f = uFk[i]; vec2 d = (p - f.xy) / f.z; if (dot(d, d) >= 1.0) continue;
    float v = f.w * flake(d, uFs[i], float(i) * 0.137); if (uFs[i].x < 0.3) aS += v; else a += v; }
  a += 0.0;
  if (a + aS < 0.001) return o;
  float side = smoothstep(0.2, 0.4, abs(vUv.x - 0.5));
  a = a * mix(0.42, 1.0, side) + aS * mix(0.55, 1.0, side);   // keep the box and the text clear: the soft ones fade most, the small sharp ones stay as specks
  float mid = 1.0;
  float l = dot(o, vec3(0.299, 0.587, 0.114));
  vec3 c = vec3(1.0, 0.95, 0.88) * (0.92 + 0.25 * l);                     // a warm white, lit by the room
  float k = clamp(a * mid * uSnow, 0.0, 0.85);
  return max(o, mix(o, c, k));                                            // white flakes over any colour (no pink cast on the red box), never darker
}
float h1(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float uiBox(vec2 q, vec4 r) { vec2 d = max(r.xy - q, q - r.zw); return 1.0 - smoothstep(-6.0, 22.0, max(d.x, d.y)); }
void main() {
  vec4 s0 = texture2D(tS, vUv);
  vec2 fu = vec2(vUv.x, mix(vUv.y, 1.0 - vUv.y, uFlip));
  vec4 pb = vec4(texture2D(tI, fu).r, texture2D(tA, fu).r, min(0.2, texture2D(tH, fu).r * 0.3), 1.0);   // brightness in red (opaque grey)
  if (pb.r + pb.b < 0.004) { gl_FragColor = vec4(snowOver(s0.rgb), s0.a); return; }
  // the growth: everything whose arrival time has passed shows; the last 4 % are the growing tips
  float A = pb.g, g = uG;
  float vis = 1.0 - smoothstep(g - 0.035, g, A);
  float tip = vis * smoothstep(g - 0.10, g - 0.01, A);
  // melting: the tips go first (the same front, backwards); a thin wet sheen where the ice has just left
  float wet = uMelt * (smoothstep(g - 0.005, g + 0.02, A) - smoothstep(g + 0.05, g + 0.09, A)) * smoothstep(0.02, 0.2, pb.r + pb.b * 2.0);
  vec2 qu = vec2(vUv.x, 1.0 - vUv.y) * uRes * (390.0 / uRes.x);
  float ui = 0.0; for (int i = 1; i < 6; i++) ui = max(ui, uiBox(qu, uUI[i]));   // [0] the swipe bar: its glass already softens what is behind
  float crys = pb.r * vis * (1.0 - 0.45 * ui) * (1.0 - 0.25 * uMelt);   // behind the controls: dimmer, not fewer plumes
  float haze = pb.b * smoothstep(0.05, 0.6, g) * (1.0 - 0.5 * uMelt);
  float cover = clamp(crys * 0.85 + haze + wet * 0.3, 0.0, 1.0);
  if (cover < 0.003) { gl_FragColor = vec4(snowOver(s0.rgb), s0.a); return; }
  // refraction along the strands (their brightness gradient), scatter by cover
  vec2 bp = uPx * 1.5;
  float gx = texture2D(tI, fu + vec2(bp.x, 0.0)).r - texture2D(tI, fu - vec2(bp.x, 0.0)).r;
  float gy = (texture2D(tI, fu + vec2(0.0, bp.y)).r - texture2D(tI, fu - vec2(0.0, bp.y)).r) * (1.0 - 2.0 * uFlip);
  vec2 off = vec2(gx, gy) * vis * 3.0 * uPx;
  vec3 bl = vec3(0.0); float rad = 1.0 + 7.0 * clamp(haze * 4.0 + crys * 0.5, 0.0, 1.0); vec2 dir = vec2(1.0, 0.0);
  const mat2 ROT = mat2(-0.7373688, 0.6754903, -0.6754903, -0.7373688);
  for (int i = 0; i < 8; i++) { dir = ROT * dir; float rr = rad * sqrt((float(i) + 0.5) / 8.0); bl += texture2D(tS, vUv + off + dir * rr * uPx).rgb; }
  bl /= 8.0;
  // the light behind, wider: what the ice glows with
  vec3 wl = vec3(0.0); dir = vec2(1.0, 0.0);
  for (int i = 0; i < 6; i++) { dir = ROT * dir; wl += texture2D(tS, vUv + dir * (90.0 + 12.0 * float(i)) * uPx).rgb; }
  wl /= 6.0;
  float lb = dot(bl, vec3(0.299, 0.587, 0.114));
  float lw = max(dot(wl, vec3(0.299, 0.587, 0.114)), lb);
  float warmth = clamp((wl.r - wl.b) * 5.0, 0.0, 1.0) * smoothstep(0.02, 0.2, lw);
  vec3 bg = mix(texture2D(tS, vUv + off).rgb, bl, clamp(haze * 5.0 + crys, 0.0, 1.0));
  // backlit ice: cool blue-white (#DCE8F4) in the dark, amber (#F2B46A) in front of warm light, the tips glowing
  vec3 ice = vec3(0.86, 0.91, 0.96);
  vec3 amber = vec3(0.95, 0.71, 0.42);
  float glowBehind = clamp(max(lb, lw) * 2.2, 0.0, 1.0) * clamp(0.35 + (wl.r - wl.b) * 4.0, 0.0, 1.0);   // art r4: the ice lit from inside
  vec3 col = mix(ice, vec3(0.95, 0.71, 0.42) * 1.2, clamp(warmth * 0.35 + glowBehind * 0.45, 0.0, 0.5));
  vec3 fc = col * (0.62 + 0.40 * pb.r + 0.6 * lw + 0.3 * tip * warmth) + bl * 0.4;
  // a few glints on the strands that twinkle slowly (off with reduced motion)
  vec2 gc = floor(vUv / (uPx * 3.0)); float hh = h1(gc);
  fc += vec3(1.0, 0.94, 0.84) * step(0.995, hh) * smoothstep(0.5, 0.9, crys) * (0.5 + 0.5 * sin(uT * (0.6 + 1.4 * h1(gc + 3.0)) + hh * 40.0)) * uTw * 0.6;
  // over a bright picture (Thanksgiving's table, Glass) the ice reads by a light edge and a cool cast
  float bright = smoothstep(0.45, 0.85, lb);
  fc = mix(fc, min(vec3(1.0), bg * 1.06 + vec3(0.06, 0.08, 0.10)), bright * 0.6);
  vec3 o = mix(bg, fc, clamp(crys * 1.05, 0.0, 0.95));
  o = mix(o, o + col * 0.18, haze * 3.0);                            // a soft white glow round the plumes
  // the icy mat at the bottom edge (ref 2): near-white #E8F0F2, textured by the crystals' own scatter, fading up over ~56 pt
  float yb = vUv.y * uRes.y / uWs;                                    // CSS px up from the bottom edge (web r18: in the drawing's own scale)
  float mat = (1.0 - smoothstep(6.0, 46.0, yb)) * clamp(pb.b * 6.0 + crys * 0.6, 0.0, 1.0) * smoothstep(0.1, 0.5, g) * (1.0 - 0.3 * uMelt);
  o = mix(o, vec3(0.92, 0.95, 0.97), mat * (0.28 + 0.64 * smoothstep(0.1, 0.55, pb.r)));
  o += vec3(0.16, 0.17, 0.18) * (1.0 - smoothstep(0.0, 9.0, yb)) * smoothstep(0.1, 0.5, g) * (0.55 + 0.45 * smoothstep(0.1, 0.5, pb.r)) * (1.0 - 0.5 * uMelt);   // the icy rim at the edge   // crust: bright needles ~0.9 over darker gaps ~0.3               // the frosted haze lifts the glass a little
  o += vec3(0.10, 0.11, 0.12) * wet * 0.3;                          // the wet sheen
  gl_FragColor = vec4(snowOver(max(o, bg * 0.97)), s0.a);                     // ice scatters light: never a dark halo
}`;function rt(c){return c.get("frost")==="1"?{mode:"win",str:0}:{mode:"win",str:1}}function lt(c,f,v,Q,U){const J=performance.now(),t=Math.round(c*v),z=Math.round(f*v),g=()=>{const o=U(t,z),n=o.getContext("2d",{willReadFrequently:!0});return n.setTransform(v,0,0,v,0,0),n.lineCap="round",[o,n]},[V,I]=g(),[E,x]=g();I.fillStyle="#000",I.fillRect(0,0,c,f),x.fillStyle="#fff",x.fillRect(0,0,c,f),x.globalCompositeOperation="darken",I.globalCompositeOperation="lighten";let $=20261124;const a=()=>($=$*16807%2147483647)/2147483647,q=1/520;let A=0;const K=new Map,N=new Map,X=(o,n,l,s,e,h)=>{let u=o.get(n);u||(u=[],o.set(n,u)),u.push(l,s,e,h)},D=(o,n,l,s,e,h,u)=>{A++;const m=Math.max(1,Math.round(e*4)),d=Math.max(1,Math.round(h*8)),y=Math.max(0,Math.min(125,Math.round(u*125)));X(K,m*16+d,o,n,l,s),X(N,m*256+y,o,n,l,s)},tt=()=>{const o=(l,s)=>{for(let e=0;e<s.length;e+=6e3){l.beginPath();for(let h=e;h<Math.min(s.length,e+6e3);h+=4)l.moveTo(s[h],s[h+1]),l.lineTo(s[h+2],s[h+3]);l.stroke()}},n=new Set([38,21,37,20]);for(const[l,s]of K){if(n.has(l))continue;const e=Math.round(Math.min(1,(l&15)/8)*255);I.lineWidth=(l>>4)/4,I.strokeStyle=`rgb(${e},${e},${e})`,o(I,s)}for(const[l,s]of N){const e=(l&255)*2;x.lineWidth=(l>>8)/4+1.2/v,x.strokeStyle=`rgb(${e},${e},${e})`,o(x,s)}},M=(o,n,l,s,e,h,u,m,d=null)=>{if(e===0){const R=o+Math.cos(l)*s*.5,C=n+Math.sin(l)*s*.5,Y=l+(d||0)*.5;D(o,n,R,C,u,m,h),D(R,C,R+Math.cos(Y)*s*.5,C+Math.sin(Y)*s*.5,u*.8,m*.8,h+s*q*.5);return}const y=d??(a()<.5?-1:1)*(.5+.3*a()),S=Math.max(2,Math.round(s/(e===2?7:5))),b=s/S,j=y/s,H=Math.max(1.6,s*(e===2?.032:.2)),B=a()<.12?.9+.1*a():.47+.22*a();let G=o,L=n,P=l,T=H*(.5+.5*a()),W=a()<.5?1:-1;for(let R=0;R<S;R++){const C=R/S,Y=G+Math.cos(P)*b,ot=L+Math.sin(P)*b;for(D(G,L,Y,ot,u*(1-.6*C),m*(1-.3*C),h+R*b*q),G=Y,L=ot,P+=j*b*(.25+2.2*C*C);T<=(R+1)*b;){const at=(T-R*b)/b,ct=G-Math.cos(P)*b*(1-at),ht=L-Math.sin(P)*b*(1-at),ut=T/s;T+=H*(.75+.5*a());const st=s*(e===2?.4:.34)*Math.pow(Math.sin(Math.PI*Math.min(1,Math.pow(ut+.04,.75))),.8)*(.5+.8*a());if(st>1){for(const nt of[W,-W])if(a()<.95){const mt=-nt*(e===2?1.05+.5*a():.6+.5*a());M(ct,ht,P+nt*(B+.12*(a()-.5)),st,e-1,h+T*q,e===2?.7:.45,m*.85,mt)}}W=-W}}};let p=.55+.45*Q;const F=(o,n,l,s,e,h)=>{const u=Math.atan2(f/2-n,c/2-o);for(let m=0;m<e;m++){const d=Math.pow(a(),2),y=a()*Math.PI/2,S=o+Math.sign(c/2-o)*d*l*p*Math.cos(y),b=n+Math.sign(f/2-n)*d*s*p*Math.sin(y),j=h+d*.42+a()*.04,H=(200-130*d)*p*(.75+.5*a()),B=d<.15?4+Math.floor(a()*3):1+Math.floor(a()*2),G=o===0?0:Math.PI,L=Math.sign(f/2-n),P=n===f||n===0?G+(o===0?1:-1)*L*(.17+.7*a())*(a()<.8?1:2.2):u+(a()-.5)*2;for(let T=0;T<B;T++)M(S,b,P+(B>1?T*2*Math.PI/B:0)+(a()-.5)*.5,H*(B>1?.75:1),2,j,2.4-.9*d,1-.3*d)}};F(0,f,175,130,44,0),F(c,f,175,130,44,.02);for(let o=0;o<7;o++){const n=c*(o+.5)/7+(a()-.5)*30,l=f-6-a()*26,s=Math.min(n,c-n)/(c/2),e=a()<.5?-1:1,h=.04+s*.3+a()*.04,u=4+Math.floor(a()*3);for(let m=0;m<u;m++){const d=m%2?1:-1,y=(d>0?0:-Math.PI)-d*(.06+.55*a());M(n,l,y,(75+55*a())*p,2,h+a()*.03,2,1,e*(.6+.4*a()))}}for(let o=0;o<6;o++){const n=30+a()*(c-60),l=f-40-a()*50,s=Math.min(n,c-n)/(c/2),e=a()<.5?-1:1,h=3+Math.floor(a()*3),u=a()*6.28;for(let m=0;m<h;m++)M(n,l,u+m*6.2832/h,(45+35*a())*p,2,.12+s*.3+a()*.04,1.5,.9,e*(.7+.3*a()))}for(const[o,n]of[[.27,26],[.74,20]]){const l=c*o,s=f-n,e=o<.5?1:-1,h=7;for(let u=0;u<h;u++)M(l,s,-Math.PI*(.02+.96*(u+.3*a())/h)*.55-(u%2?0:Math.PI*.45),(65+45*a())*p,2,.1+a()*.04,2.4,1,e*(1.1+.3*a()))}for(const[o,n]of[[0,1],[c,-1],[0,1]]){const l=f-12-a()*40,s=(n>0?0:Math.PI)-n*(.25+.2*a());M(o+n*(4+a()*10),l,s,(130+40*a())*p,2,.02+a()*.03,2.6,1,-n*(1.1+.3*a()))}for(let o=0;o<1400*p;o++){const n=a()*c,l=f-Math.pow(a(),1.6)*44*p,s=a()*6.28,e=2+4*a(),h=Math.min(n,c-n)/(c/2);D(n,l,n+Math.cos(s)*e,l+Math.sin(s)*e,.6+.5*a(),.7+.3*a(),.05+h*.3+a()*.05)}for(let o=0;o<90*p;o++){const n=a()*c,l=f-Math.pow(a(),1.4)*40*p,s=Math.min(n,c-n)/(c/2),e=3+Math.floor(a()*3),h=a()*6.28,u=.05+s*.3+a()*.05;for(let m=0;m<e;m++)M(n,l,h+m*6.2832/e+(a()-.5)*.5,12+16*a(),1,u,1.1,.9)}for(const o of[0,c])for(let n=0;n<9*p;n++){const l=f-150-a()*(f-150-590),s=o+(o?-1:1)*(6+a()*20),e=-Math.PI/2;M(s,l,e+(o?-1:1)*(.25+.5*a()),(40+40*a())*p,2,.28+(f-l)/f*.35+a()*.05,1.3,.75)}p*=.82,F(0,0,105,110,30,.01),F(c,0,105,110,30,.03),p/=.82,((o,n,l,s,e,h,u,m)=>{for(let d=0;d<e;d++){const y=a(),S=o+(l-o)*y,b=n+(s-n)*y;M(S,b,h+(a()-.5)*1.6,m*p*(.6+.6*a()),2,u+a()*.15,1.6,1)}})(40,0,c-40,0,6,Math.PI/2,.48,26),tt();const k=Math.max(1,t>>2),O=Math.max(1,z>>2),Z=U(k,O),r=Z.getContext("2d",{willReadFrequently:!0}),i=U(Math.max(1,t>>4),Math.max(1,z>>4));return i.getContext("2d",{willReadFrequently:!0}).drawImage(V,0,0,i.width,i.height),r.fillStyle="#000",r.fillRect(0,0,k,O),r.imageSmoothingEnabled=!0,r.globalAlpha=.6,r.drawImage(i,0,0,k,O),r.globalAlpha=1,r.setTransform(k/c,0,0,O/f,0,0),r.setTransform(1,0,0,1,0,0),r.globalAlpha=.5,r.drawImage(V,0,0,k,O),r.globalAlpha=1,{I:V,A:E,H:Z,nseg:A,strokes:K.size+N.size,ms:Math.round(performance.now()-J)}}const wt=`const drawFrostCanvases = ${lt.toString()};
onmessage = async (e) => { const { W, H, k, str, id } = e.data;
  const r = drawFrostCanvases(W, H, k, str, (w, h) => new OffscreenCanvas(w, h));
  // raw pixels (not ImageBitmaps: no colour management, premultiply or GPU read-back on the way)
  const px = (c) => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, data: d.data }; };
  const b = [px(r.I), px(r.A), px(r.H)];
  postMessage({ id, b, nseg: r.nseg, strokes: r.strokes, ms: r.ms }, b.map((x) => x.data.buffer)); };`;let _=null;try{typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")&&(_=new Worker(URL.createObjectURL(new Blob([wt],{type:"text/javascript"}))))}catch{_=null}const it=.6;function pt({renderer:c,tone:f,Q:v,growth:Q,reducedMotion:U,nav:J=()=>null}){const t={...rt(v),g:0,w:0,melt:0,size:[0,0],want:"",ready:"",t0:performance.now(),snow:v.get("snow")!=="0",snowK:v.get("snow")==="2"?it:1};let z=77;const g=()=>(z=z*16807%2147483647)/2147483647,V=r=>{const i=r<8?0:r<40?2:3,o=i===0?1.8+1.4*g():i===2?6+7*g():12+5*g();return{k:i,x:g(),y:g()*1.1,r:o,a:i===0?.45+.25*g():i===2?.4+.25*g():.2+.12*g(),blur:i===0?.25+.1*g():i===2?.55+.3*g():.85+.15*g(),vy:(i===0?12:i===2?22:32)*(.7+.6*g()),vx:(g()-.5)*8,sw:3+9*g(),fw:.3+.6*g(),ph:g()*6.28,rot:g()*6.28,spin:(g()-.5)*1.6,st:1+.15*g()}},I=Array.from({length:46},(r,i)=>V(i)),E=new w.WebGLRenderTarget(4,4,{type:w.UnsignedByteType,depthBuffer:!1}),x=new w.ShaderMaterial({vertexShader:ft,fragmentShader:dt,depthTest:!1,depthWrite:!1,uniforms:{tS:{value:E.texture},tI:{value:null},tA:{value:null},tH:{value:null},uPx:{value:new w.Vector2},uRes:{value:new w.Vector2},uT:{value:0},uTw:{value:1},uG:{value:0},uMelt:{value:0},uFlip:{value:0},uWs:{value:1},uUI:{value:gt.map(r=>new w.Vector4(...r))},uFk:{value:Array.from({length:46},()=>new w.Vector4)},uFs:{value:Array.from({length:46},()=>new w.Vector4)},uSnow:{value:0}}}),$=new w.Mesh(new w.PlaneGeometry(2,2),x);$.frustumCulled=!1;const a=new w.Scene;a.add($);const q=new w.OrthographicCamera(-1,1,1,-1,0,1),A=f.finish,K=new w.Vector2,N=Math.max(1,Math.min(3,+(v.get("wfq")||2))),X=v.get("web")==="1"&&v.get("wfs")!=="0",D=v.get("web")==="1"&&v.get("went")!=="0",tt=+(v.get("wentd")||1.3),M=.25,p=()=>{try{return parent===window||parent.document.body.classList.contains("ready")}catch{return!0}};let F=performance.now();const et=(r,i)=>{const o=x.uniforms,n=[o.tI.value,o.tA.value,o.tH.value],l=s=>{const e=s.data?new w.DataTexture(s.data,s.w,s.h,w.RGBAFormat,w.UnsignedByteType):new w.CanvasTexture(s);return e.flipY=!!i,e.premultiplyAlpha=!1,e.unpackAlignment=1,e.minFilter=e.magFilter=w.LinearFilter,e.generateMipmaps=!1,e.colorSpace=w.NoColorSpace,e.needsUpdate=!0,e};[o.tI.value,o.tA.value,o.tH.value]=r.map(l),o.uFlip.value=i?0:1;for(const s of n)s&&(s.image&&s.image.close&&s.image.close(),s.dispose());for(const s of[o.tI.value,o.tA.value,o.tH.value])c.initTexture(s);t.ready=t.want};_&&(_.onmessage=r=>{r.data.id===t.want&&(console.info("[winfrost] drawn in a worker:",r.data.nseg,"segments in",r.data.strokes,"strokes,",r.data.ms,"ms"),et(r.data.b,!1))});function k(){const r=c.getDrawingBufferSize(K),i=c.getPixelRatio();(t.size[0]!==r.x||t.size[1]!==r.y)&&(t.size=[r.x,r.y],E.setSize(r.x,r.y),x.uniforms.uPx.value.set(1/r.x,1/r.y));const o=X?Math.max(1,Math.min(2,r.y/i/844)):1,n=[r.x/i,r.y/i],l=r.x+"x"+r.y+":"+t.str+":"+o.toFixed(3);if(t.want===l)return;t.want=l,x.uniforms.uRes.value.set(n[0],n[1]),x.uniforms.uWs.value=o;const s={W:n[0]/o,H:n[1]/o,k:Math.min(i,N)*o,str:t.str,id:l};if(_)_.postMessage(s);else{const e=lt(s.W,s.H,s.k,s.str,(h,u)=>{const m=document.createElement("canvas");return m.width=h,m.height=u,m});console.info("[winfrost] drawn:",e.nseg,"segments in",e.strokes,"strokes,",e.ms,"ms"),et([e.I,e.A,e.H],!0)}}function O(){const r=performance.now();D&&r-F>250&&t.w<.6&&(t.g=0,t.p=null,t.melt=0);const i=Math.min(.1,(r-F)/1e3);F=r,t.dt=i;const o=Math.max(0,Math.min(1,Q())),n=o-t.w;t.w=o;const l=n<-.002?1:n>.002||o>=1||o<=0?0:t.melt>.5?1:0;t.melt+=(l-t.melt)*Math.min(1,i*9),Math.abs(l-t.melt)<.01&&(t.melt=l);const s=Math.max(0,Math.min(1,(o-.06)/.8)),e=1-(1-s)*(1-s),h=Math.pow(Math.max(0,1-(1-o)/.55),1.1),u=e+(Math.min(e,h)-e)*t.melt;if(t.hold){t.g=t.hold[0],t.melt=t.hold[1],t.shown=!0;return}const m=D?J():null;if(m&&!U()){const d=m.goal===m.k,y=p();d?t.homeAt||(t.homeAt=r):t.homeAt=0;const S=d&&((r-t.homeAt)/1e3>=M||t.g>0||t.p!=null);if(m.drag){t.g=t.g+Math.max(-i*6,Math.min(i*6,u-t.g)),t.p=1-Math.sqrt(Math.max(0,1-t.g));return}if(S&&t.ready&&y&&(o>=.55||t.p!=null&&t.g>0)){t.melt+=(0-t.melt)*Math.min(1,i*9),t.melt<.01&&(t.melt=0),t.p==null&&(t.p=1-Math.sqrt(Math.max(0,1-t.g))),t.p=Math.min(1,t.p+i/tt);const j=1-(1-t.p)*(1-t.p);t.g=Math.max(t.g,j),t.shown=!0;return}if(S&&(!t.ready||!y)){t.g=0,t.p=0,k();return}t.p=null;const b=Math.min(t.g,h);t.melt+=(1-t.melt)*Math.min(1,i*9),t.g=t.g+Math.max(-i*3,Math.min(0,b-t.g)),t.g<.002&&(t.g=0),t.shown=!0;return}t.shown?t.g=t.g+Math.max(-i*6,Math.min(i*6,u-t.g)):(t.g=u,t.shown=!!t.ready)}function Z(r,i){const o=x.uniforms.uFk.value,n=x.uniforms.uFs.value,l=U(),s=(performance.now()-t.t0)/1e3;I.forEach((e,h)=>{l||(e.y-=e.vy*r/i[1],e.x+=e.vx*r/i[0],e.rot+=e.spin*r,e.y<-.05&&(e.y=1.05,e.x=.03+.94*Math.random()),e.x<-.05?e.x+=1.1:e.x>1.05&&(e.x-=1.1));const u=l?0:Math.sin(s*e.fw+e.ph)*e.sw;o[h].set(e.x*i[0]+u,e.y*i[1],e.r*(e.k===0?e.st:1)*t.snowK,e.a),n[h].set(e.blur,e.k===0?Math.PI/2+Math.atan2(e.vx,e.vy)*.6:e.rot,e.k===1?1:0,e.k===0?e.st:1)})}return f.finish=(r=null)=>{if(t.mode!=="win"||r)return A(r);if(O(),t.g<=5e-4||(k(),!t.ready))return A(null);const i=c.autoClear;c.autoClear=!1,A(E);const o=x.uniforms;o.uG.value=t.g*1.04,o.uMelt.value=t.melt,o.uSnow.value=t.snow?Math.min(1,t.g/.6):0,t.snow&&Z(t.dt||.016,[o.uRes.value.x,o.uRes.value.y]),o.uT.value=(performance.now()-t.t0)/1e3,o.uTw.value=U()?0:1,c.setRenderTarget(null),c.render(a,q),c.autoClear=i},t.mode==="win"&&k(),{get mode(){return t.mode},get growth(){return t.g},get melt(){return t.melt},get dbg(){return{ready:t.ready,want:t.want,page:p(),nav:J(),w:t.w,g:t.g,p:t.p,lastT:Math.round(performance.now()-F)}},hold(r,i=0){t.hold=r==null?null:[r,i]},setSnow(r){const i=String(r);t.snow=!(r===!1||i==="0"),t.snowK=i==="2"?it:1},get snow(){return t.snow},set(r){const i=rt(new URLSearchParams("frost="+r));Object.assign(t,{mode:i.mode,str:i.str}),i.mode==="win"&&k()},prewarm(){A(E),k();const r=new w.WebGLRenderTarget(4,4,{depthBuffer:!1});x.uniforms.uG.value=.6,c.setRenderTarget(r),c.render(a,q),c.setRenderTarget(null),r.dispose(),v.get("r24")!=="0"&&c.compile(a,q)}}}export{pt as createWinFrost,rt as parseFrost};
