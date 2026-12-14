import*as c from"three";const se={blending:c.CustomBlending,blendEquation:c.AddEquation,blendSrc:c.OneFactor,blendDst:c.OneFactor,blendSrcAlpha:c.ZeroFactor,blendDstAlpha:c.OneFactor},oe={blending:c.CustomBlending,blendEquation:c.AddEquation,blendSrc:c.OneFactor,blendDst:c.OneMinusSrcAlphaFactor,blendSrcAlpha:c.ZeroFactor,blendDstAlpha:c.OneFactor},Y=`
uniform float uEdge, uSide;
float sideMaskSoft(float sx) { return uSide > 0.5 ? smoothstep(uEdge - 0.30, uEdge - 0.05, sx) : (uSide < -0.5 ? 1.0 - smoothstep(uEdge + 0.05, uEdge + 0.30, sx) : 1.0); }`,re=`
uniform sampler2D tSlide; uniform mat4 uLM;
float sunAt(vec3 wp) {
  vec4 lc = uLM * vec4(wp, 1.0); if (lc.w <= 0.0) return 0.0; vec3 sc = lc.xyz / lc.w;
  if (sc.x <= 0.0 || sc.x >= 1.0 || sc.y <= 0.0 || sc.y >= 1.0) return 0.0;
  return dot(texture2D(tSlide, sc.xy).rgb, vec3(0.3, 0.5, 0.2));
}`,Z=`
uniform float uPx;
vec4 streakPos(vec3 p, vec3 v, float r, float sl, out vec2 q, out float ndy, out float sx, out float cov) {
  vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0), b = projectionMatrix * viewMatrix * vec4(p + v * sl, 1.0);
  vec2 asp = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
  vec2 d = (b.xy / b.w - a.xy / a.w) * asp; float L = length(d);
  vec2 ax = L > 1e-5 ? d / L : vec2(0.0, 1.0), ay = vec2(-ax.y, ax.x);
  float rn = r * projectionMatrix[1][1] / a.w;
  cov = 1.0; if (rn < uPx) { cov = (rn / uPx) * (rn / uPx); rn = uPx; }
  cov *= rn / (rn + 0.5 * L);
  q = position.xy;
  vec2 off = ax * position.x * (rn + 0.5 * L) + ay * position.y * rn;
  ndy = a.y / a.w; sx = a.x / a.w * 0.5 + 0.5;
  return vec4(a.xy + off / asp * a.w, a.z, a.w);
}`;function ie({scene:D,camera:J,rows:C,boxes:O,key:z,room:X,look:_,Q:k,renderer:I}){const $=C.length,P=X.cfg.floorY,q=k.get("particles")!=="0",N=k.get("rm")==="1"||k.get("rm")!=="0"&&matchMedia("(prefers-reduced-motion: reduce)").matches,B=a=>k.get(a)!=="0",F=a=>C.findIndex(n=>n.key===a),S={tSlide:{value:z.rt.texture},uLM:{value:new c.Matrix4},uPx:{value:1/844},uSun2:{value:new c.Vector2(.6,.8)}},ee=()=>{const a=new c.InstancedBufferGeometry;return a.setAttribute("position",new c.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),a.setIndex([0,1,2,0,2,3]),a},T=[],L={},K=(a,n,e)=>{const s=Math.min(1,Math.max(0,(e-a)/(n-a)));return s*s*(3-2*s)};let U=9173;const v=()=>(U=U*16807%2147483647)/2147483647,E=new c.Vector3,te=new c.Vector3;function H(a){const n=new c.Vector3,e=new c.Vector3,s=new c.Vector3,y=new c.Vector3,m=new c.Vector3,t={wp:n,vel:s,u:y,su:m,ss:0,peak:0,gain:0,has:!1,last:0,ext:null,off:new c.Vector3,fired:!1,stopT:-1,stopPeak:0};return t.step=(u,d)=>{if(O[a].getWorldPosition(n),!t.ext){const x=new c.Box3().setFromObject(O[a]);t.ext=x.getSize(new c.Vector3).multiplyScalar(.5),x.getCenter(t.off).sub(n)}if(!t.has)e.copy(n),t.last=d,t.has=!0,s.set(0,0,0);else if(n.distanceToSquared(e)>1e-8){const x=Math.max(d-t.last,u,.008333333333333333);s.copy(n).sub(e).divideScalar(x),e.copy(n),t.last=d}else d-t.last>.15&&s.set(0,0,0);const p=s.length(),w=1-Math.exp(-u/.08),g=t.ss;t.ss+=(p-t.ss)*w,p>.05&&y.copy(s).divideScalar(p),t.gain=0,t.ss>g&&Math.abs(n.z)>.15&&n.z*y.z>0&&(t.gain=t.ss-g),t.ss>.3&&!t.fired&&(t.peak=Math.max(t.peak,t.ss)),t.stopT>=0&&(t.stopT+=u),!t.fired&&t.peak>1.5&&t.ss<.55*t.peak&&t.ss<g&&(t.fired=!0,t.stopT=0,t.stopPeak=t.peak,m.copy(y)),t.ss<.05&&t.stopT>.3&&(t.fired=!1,t.peak=0,t.stopT=-1)},t.reset=()=>{t.has=!1,t.ss=t.peak=0,t.fired=!1,t.stopT=-1},t}function G(a){const n=new Float32Array(a*3),e=new Float32Array(a*3),s=new Float32Array(a*4),y=new Float32Array(a),m=new Float32Array(a),t=new Float32Array(a),u=new Float32Array(a),d=new Float32Array(a),p=ee(),w=new c.InstancedBufferAttribute(n,3),g=new c.InstancedBufferAttribute(e,3),x=new c.InstancedBufferAttribute(s,4);for(const l of[w,g,x])l.setUsage(c.DynamicDrawUsage);p.setAttribute("center",w),p.setAttribute("vel",g),p.setAttribute("pa",x),p.instanceCount=0;let f=0;return{N:a,P:n,V:e,A:s,age:y,life:m,land:t,drag:u,sz:d,g:p,get live(){return f},alloc(){return f<a?f++:-1},step(l){let i=0;for(let o=0;o<f;o++)if(l(o)){if(i!==o){const r=i*3,h=o*3,A=i*4,M=o*4;n[r]=n[h],n[r+1]=n[h+1],n[r+2]=n[h+2],e[r]=e[h],e[r+1]=e[h+1],e[r+2]=e[h+2],s[A]=s[M],s[A+1]=s[M+1],s[A+2]=s[M+2],s[A+3]=s[M+3],y[i]=y[o],m[i]=m[o],t[i]=t[o],u[i]=u[o],d[i]=d[o]}i++}f=i,p.instanceCount=i,w.needsUpdate=g.needsUpdate=x.needsUpdate=!0},clear(){f=0,p.instanceCount=0}}}const W=12;function j(a,n,e,s,y){const m=a.ext,t=te.copy(a.wp).add(a.off),u=n===0?a.su:a.u,d=n===2?-1:1,p=(u.z!==0?Math.sign(u.z):1)*d;s.set(t.x-m.x*.9+v()*m.x*1.75,P+.005+v()*.03,t.z+p*m.z*(.92+v()*.22));const w=Math.sqrt(2*W*.9*m.y)*e,g=n===0?1:.6,x=Math.min(w,(1.2+3*Math.pow(v(),1.1))*e)*g,f=(1.4+2.3*v())*e*g;y.set(d*u.x*f+(v()-.7)*.6,x,p*Math.abs(u.z)*f+(v()-.5)*.5)}const ae=a=>Math.min(1.6,Math.max(.8,a/7.5)),ne=a=>Math.min(1.3,Math.max(.9,Math.sqrt(a/7.5)));function Q(a,n,e,s,y){if(!(Math.abs(a.wp.z)<5.5&&e>.01)){s.carry=s.kick=0;return}const m=a.fired?a.stopPeak:a.peak,t=s.K*ae(m),u=ne(m);for(!a.fired&&a.ss>.6&&Math.abs(a.wp.z)<1.3&&(s.carry+=s.trail*t*Math.min(a.ss,9)*n),a.stopT>=0&&a.stopT<.16&&(s.carry2+=s.stop*t*Math.min(n,.16-a.stopT+n)/.16),s.kick+=s.kickK*t*a.gain;s.carry>=1;)y(1,u),s.carry-=1;for(;s.carry2>=1;)y(0,u),s.carry2-=1;for(;s.kick>=1;)y(2,u),s.kick-=1}if(B("burst")&&F("amethyst")>=0){let g=function(f,l){const i=e.alloc();if(i<0)return;j(n,f,l,d,p);const o=v(),r=o<.14?.006+.0025*v():.0018+.0028*Math.pow(v(),1.5),h=i*3;e.P[h]=d.x,e.P[h+1]=d.y,e.P[h+2]=d.z,e.V[h]=p.x,e.V[h+1]=p.y,e.V[h+2]=p.z,e.age[i]=0,e.life[i]=1.4,e.land[i]=-1,e.drag[i]=2.5+2.5*v(),e.sz[i]=r,e.A[i*4]=0,e.A[i*4+1]=r,e.A[i*4+2]=0,e.A[i*4+3]=v(),w++,f===0&&v()<.012&&x(l)},x=function(f){const l=e.alloc();if(l<0)return;j(n,0,f,d,p);const i=l*3;e.P[i]=d.x,e.P[i+1]=P+.02+v()*.03,e.P[i+2]=d.z,e.V[i]=p.x*.3,e.V[i+1]=.03+.04*v(),e.V[i+2]=p.z*.35,e.age[l]=0,e.life[l]=.28+.08*v(),e.land[l]=-2,e.drag[l]=.3,e.sz[l]=.18+.16*v(),e.A[l*4]=0,e.A[l*4+1]=e.sz[l],e.A[l*4+2]=2,e.A[l*4+3]=v()};const a=F("amethyst"),n=H(a),e=G(5e3),s={K:+(k.get("burstk")||1),stop:3200,trail:110,kickK:40,carry:0,carry2:0,kick:0},y={uEdge:{value:0},uSide:{value:0}},m={...S,...y,uAmt:{value:1},uAlb:{value:new c.Color(.55,.27,.27)},uLitK:{value:+(k.get("sandlit")||1.4)},uShdK:{value:+(k.get("sandshd")||.2)}},t=new c.ShaderMaterial({uniforms:m,transparent:!0,depthWrite:!1,depthTest:!0,...oe,vertexShader:Y+re+Z+`
uniform float uAmt; attribute vec3 center, vel; attribute vec4 pa; varying float vA, vLit, vK, vSeed; varying vec2 vQ;
void main() {
  float kind = pa.z, ndy, sx, cov; vec2 q;
  vec4 cp = streakPos(center, vel, pa.y, kind > 1.5 ? 0.0 : 0.012 * (0.3 + 1.4 * fract(pa.w * 3.1)), q, ndy, sx, cov);   // a 1-3 px smear on the fast grains, varied (r5 re-check: no uniform dashes)
  float a = uAmt * pa.x * cov * sideMaskSoft(sx);
  a *= 1.0 - smoothstep(0.40, 0.52, ndy);
  vLit = smoothstep(0.08, 0.6, sunAt(center)); vA = clamp(a, 0.0, 1.0); vK = kind; vQ = q; vSeed = pa.w;
  gl_Position = cp;
  if (!(vA > 0.003)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,fragmentShader:`uniform vec3 uAlb; uniform float uLitK, uShdK; uniform vec2 uSun2; varying float vA, vLit, vK, vSeed; varying vec2 vQ;
void main() {
  float r = length(vQ);
  vec3 alb = uAlb * (0.80 + 0.40 * fract(vSeed * 7.31));
  if (vK > 1.5) {
    float d = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0); vec3 c = alb * mix(uShdK * 1.8, uLitK * 0.55, vLit); float a = vA * d;
    gl_FragColor = vec4(c * a, a); return;
  }
  float an = atan(vQ.y, vQ.x);
  float edge = 0.80 + 0.12 * sin(3.0 * an + vSeed * 40.0) + 0.08 * sin(5.0 * an + vSeed * 91.0);
  float d = 1.0 - smoothstep(edge - 0.25, edge, r);
  float faces = step(fract(vSeed * 13.7), 0.50);                         // about half turn a face to the sun
  float face = clamp(0.45 + 0.7 * dot(vQ, uSun2), 0.0, 1.0);
  vec3 lit = mix(alb, vec3(1.0, 0.84, 0.70) * 0.62, 0.22) * uLitK * (0.6 + 0.4 * face);   // warm cream where the sun catches it
  vec3 c = mix(alb * uShdK, lit, vLit * mix(0.18, 1.0, faces));
  float a = vA * d;
  gl_FragColor = vec4(c * a, a);
}`}),u=new c.Mesh(e.g,t);u.frustumCulled=!1,u.renderOrder=9,u.visible=!1,D.add(u);const d=new c.Vector3,p=new c.Vector3;let w=0;k.has("pdebug")&&(window.__sand={S:e,st:n}),L.burst=()=>({live:e.live,sp:+n.ss.toFixed(2),peak:+n.peak.toFixed(2),stopT:+n.stopT.toFixed(2),thrown:w,amt:+m.uAmt.value.toFixed(2)}),T.push({name:"burst",k:a,obj:u,side:y,always:()=>e.live>0,step(f,l,i){n.step(f,l),Q(n,f,i,s,g),n.ss<.05&&e.live===0&&(w=0),e.step(o=>{const r=o*3;e.age[o]+=f;const h=e.age[o];if(e.A[o*4+2]>1.5){const b=Math.exp(-f/.3);e.V[r]*=b,e.V[r+1]*=b,e.V[r+2]*=b,e.P[r]+=e.V[r]*f,e.P[r+1]+=e.V[r+1]*f,e.P[r+2]+=e.V[r+2]*f;const V=h/e.life[o];return V>=1?!1:(e.A[o*4]=.12*Math.min(1,h/.08)*Math.pow(1-V,1.4),e.A[o*4+1]=e.sz[o]*(1+1.2*V),!0)}let M=Math.min(1,h/.02);if(e.land[o]<0){const b=Math.exp(-f/e.drag[o]);e.V[r]*=b,e.V[r+1]=e.V[r+1]*b-W*f,e.V[r+2]*=b,e.P[r]+=e.V[r]*f,e.P[r+1]+=e.V[r+1]*f,e.P[r+2]+=e.V[r+2]*f;const V=P+e.sz[o];if(e.P[r+1]<=V&&(e.P[r+1]=V,e.V[r+1]<-2&&e.sz[o]>.0035&&v()<.4?(e.V[r+1]*=-.2,e.V[r]*=.4,e.V[r+2]*=.4):(e.land[o]=h+.04+.08*v(),e.V[r]=e.V[r+1]=e.V[r+2]=0)),Math.abs(e.P[r+2])>9||h>e.life[o])return!1}else{const b=(h-e.land[o])/.15;if(b>=1)return!1;b>0&&(M*=1-b)}return e.A[o*4]=M,!0}),m.uAmt.value=Math.min(1,i*1.4)*K(.4,.58,i),u.visible=e.live>0},hide(){u.visible=!1,n.reset(),e.clear(),s.carry=s.carry2=s.kick=0}})}if(B("embers")&&F("onyx")>=0){let g=function(x,f){const l=e.alloc();if(l<0)return;j(n,x,f,d,p);let i=0,o=.006+.01*Math.pow(v(),1.8);{const h=n.ext,A=n.wp.x+n.off.x;d.x=A+h.x*(.35+.6*v()),p.x=-.35*v()}x===0&&w<3&&v()<.01&&(i=1,w++,o=.05+.04*v(),d.x+=3+v()*1.5,d.y+=.2+v()*.5);const r=l*3;e.P[r]=d.x,e.P[r+1]=d.y,e.P[r+2]=d.z,e.V[r]=p.x,e.V[r+1]=p.y*1.1,e.V[r+2]=p.z,e.age[l]=0,e.life[l]=.65+.3*v(),e.land[l]=-1,e.drag[l]=.6+.4*v(),e.sz[l]=o,e.A[l*4]=1,e.A[l*4+1]=o,e.A[l*4+2]=i,e.A[l*4+3]=v()};const a=F("onyx"),n=H(a),e=G(1800),s={K:+(k.get("emberk")||1),stop:900,trail:36,kickK:18,carry:0,carry2:0,kick:0},y={uEdge:{value:0},uSide:{value:0}},m={...S,...y,uT:{value:0},uAmt:{value:1}},t=new c.ShaderMaterial({uniforms:m,transparent:!0,depthWrite:!1,depthTest:!0,...se,vertexShader:Y+Z+`
uniform float uT, uAmt; attribute vec3 center, vel; attribute vec4 pa; varying float vA, vK, vHeat; varying vec2 vQ;
void main() {
  float heat = pa.x, kind = pa.z, ndy, sx, cov; vec2 q;
  vec4 cp = streakPos(center, vel, pa.y, kind > 0.5 ? 0.0 : 0.03, q, ndy, sx, cov);
  float ph = pa.w * 6.283, flick = 0.65 + 0.35 * sin(uT * (11.0 + 9.0 * pa.w) + ph * 3.0) * sin(uT * (3.3 + 2.0 * pa.w) + ph);
  float a = uAmt * cov * smoothstep(0.0, 0.25, heat) * flick * sideMaskSoft(sx);
  a *= 1.0 - 0.9 * smoothstep(0.32, 0.44, ndy);
  if (kind > 0.5) a *= 0.18;
  vA = clamp(a, 0.0, 1.5); vK = kind; vQ = q; vHeat = heat;
  gl_Position = cp;
  if (!(vA > 0.003)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,fragmentShader:`varying float vA, vK, vHeat; varying vec2 vQ;
void main() {
  float r = length(vQ), d2 = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0), core = pow(1.0 - smoothstep(0.0, 0.45, r), 2.0);
  vec3 c = mix(vec3(0.80, 0.12, 0.02), vec3(1.0, 0.52, 0.10), smoothstep(0.25, 0.85, vHeat));
  vec3 col = c * d2 * 1.6 + vec3(1.0, 0.64, 0.24) * core * smoothstep(0.45, 1.0, vHeat) * 0.9;
  gl_FragColor = vec4(col * vA * (vK > 0.5 ? 0.9 : 4.2), 1.0);
}`}),u=new c.Mesh(e.g,t);u.frustumCulled=!1,u.renderOrder=9,u.visible=!1,D.add(u);const d=new c.Vector3,p=new c.Vector3;let w=0;L.embers=()=>({live:e.live,sp:+n.ss.toFixed(2),peak:+n.peak.toFixed(2),stopT:+n.stopT.toFixed(2)}),T.push({name:"embers",k:a,obj:u,side:y,always:()=>e.live>0,step(x,f,l){n.step(x,f),m.uT.value=f,n.stopT<0&&(w=0),Q(n,x,l,s,g),e.step(i=>{const o=i*3;e.age[i]+=x;const r=e.age[i],h=r/e.life[i];if(h>=1)return!1;const A=Math.exp(-x/e.drag[i]);return e.V[o]*=A,e.V[o+1]=e.V[o+1]*A+(-9*(1-h)*(1-h)+1)*x,e.V[o+2]*=A,e.P[o]+=e.V[o]*x,e.P[o+1]+=e.V[o+1]*x,e.P[o+2]+=e.V[o+2]*x,e.P[o+1]<P+.01&&(e.P[o+1]=P+.01,e.V[o+1]*=-.3,e.V[o]*=.6,e.V[o+2]*=.6,e.life[i]=Math.min(e.life[i],r+.2)),Math.abs(e.P[o+2])>9?!1:(e.A[i*4]=(1-h)*Math.min(1,r/.03),!0)}),m.uAmt.value=l*K(.4,.58,l),u.visible=e.live>0},hide(){u.visible=!1,n.reset(),e.clear(),s.carry=s.carry2=s.kick=0}})}const R=new c.Vector2;return{layers:T.map(a=>a.name),stats:()=>Object.fromEntries(Object.entries(L).map(([a,n])=>[a,n()])),update(a){const n=_.S.i,e=_.S.t,s=(n+1)%$,y=K(0,1,e),m=Math.min(.1,a.dt||1/60);S.uLM.value.copy(z.spot.shadow.matrix),I&&(I.getDrawingBufferSize(R),S.uPx.value=2/Math.max(1,R.y)),E.copy(z.spot.position).sub(z.spot.target.position).normalize().transformDirection(J.matrixWorldInverse),S.uSun2.value.set(E.x,E.y),S.uSun2.value.lengthSq()>1e-6&&S.uSun2.value.normalize();for(const t of T){const u=(t.k===n?1-y:0)+(t.k===s?y:0),d=!q||N||a.reducedMotion?0:u>.002?.35+.65*u:0;if(t.side&&(t.side.uEdge.value=1-e,t.side.uSide.value=e<.002||e>.998?0:t.k===s?1:-1),d<=.01){(t.obj.visible||t.always())&&t.hide(),t.obj.visible=!1;continue}t.T=(t.T||0)+(a.frozen?0:m),t.step(a.frozen?0:m,t.T,d)}}}}export{ie as createParticles};
