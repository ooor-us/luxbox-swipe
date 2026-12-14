import*as a from"three";const me={blending:a.CustomBlending,blendEquation:a.AddEquation,blendSrc:a.OneFactor,blendDst:a.OneFactor,blendSrcAlpha:a.ZeroFactor,blendDstAlpha:a.OneFactor},ye={blending:a.CustomBlending,blendEquation:a.AddEquation,blendSrc:a.OneFactor,blendDst:a.OneMinusSrcAlphaFactor,blendSrcAlpha:a.ZeroFactor,blendDstAlpha:a.OneFactor},re=`
uniform float uEdge, uSide;   // during a swipe each room owns one side of the screen (uEdge = the hand-over, 0..1 across)
float sideMask(float sx) { return uSide > 0.5 ? smoothstep(uEdge - 0.07, uEdge + 0.07, sx) : (uSide < -0.5 ? 1.0 - smoothstep(uEdge - 0.07, uEdge + 0.07, sx) : 1.0); }`,xe=`
uniform sampler2D tSlide; uniform mat4 uLM;
float sunAt(vec3 wp) {
  vec4 lc = uLM * vec4(wp, 1.0); if (lc.w <= 0.0) return 0.0; vec3 sc = lc.xyz / lc.w;
  if (sc.x <= 0.0 || sc.x >= 1.0 || sc.y <= 0.0 || sc.y >= 1.0) return 0.0;
  return dot(texture2D(tSlide, sc.xy).rgb, vec3(0.3, 0.5, 0.2));
}`,ie=`
vec4 streakPos(vec3 p, vec3 v, float r, float sl, out vec2 q, out float ndy, out float sx) {
  vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0), b = projectionMatrix * viewMatrix * vec4(p + v * sl, 1.0);
  vec2 asp = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);   // ndc x is squeezed by the aspect
  vec2 d = (b.xy / b.w - a.xy / a.w) * asp; float L = length(d);
  vec2 ax = L > 1e-5 ? d / L : vec2(0.0, 1.0), ay = vec2(-ax.y, ax.x);
  float rn = r * projectionMatrix[1][1] / a.w;                            // the radius in ndc
  q = position.xy;
  vec2 off = ax * position.x * (rn + 0.5 * L) + ay * position.y * rn;
  ndy = a.y / a.w; sx = a.x / a.w * 0.5 + 0.5;
  return vec4(a.xy + off / asp * a.w, a.z, a.w);
}`;function ge({scene:Y,camera:we,rows:J,boxes:le,key:X,room:ce,look:O,Q:h}){const de=J.length,M=ce.cfg.floorY,ue=h.get("particles")!=="0",fe=h.get("rm")==="1"||h.get("rm")!=="0"&&matchMedia("(prefers-reduced-motion: reduce)").matches,$=o=>h.get(o)!=="0",N=o=>J.findIndex(s=>s.key===o),Q={tSlide:{value:X.rt.texture},uLM:{value:new a.Matrix4}},ee=()=>{const o=new a.InstancedBufferGeometry;return o.setAttribute("position",new a.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),o.setIndex([0,1,2,0,2,3]),o},j=[],te={},V=(o,s,t)=>{const i=Math.min(1,Math.max(0,(t-o)/(s-o)));return i*i*(3-2*i)};let ae=9173;const e=()=>(ae=ae*16807%2147483647)/2147483647;if($("burst")&&N("amethyst")>=0){let pe=function(l,g){let d=-1;for(let E=0;E<o;E++)if(f[E]<=0){d=E;break}if(d<0)return;const b=T.z!==0?Math.sign(T.z):1,U=e(),B=e()<.05?1:0;let q,u,A;B&&(q=l.x+3.2+e()*2.2,u=M+.3+e()*1.4,A=l.z-b*(.4+e()*1.6));let c=!1;B||(U<(w===1?.8:ne)?(q=l.x-1.3+e()*2,u=M+.02+Math.pow(e(),1.5)*1.5,A=l.z-b*(1.15+e()*.8)):w!==1&&U<ne+W?(c=!0,q=l.x-1.3+e()*2,u=M+.02+Math.pow(e(),1.7)*1.1,A=l.z+b*(1.2+e()*.5)):U<(w===1?.93:.9)?(q=l.x-1.2+e()*1.3,u=M+1.5+e()*.4,A=l.z+(e()-.5)*2-b*(W>0?.2:.5)):(q=l.x+1.3+e()*.8,u=M+.02+Math.pow(e(),2)*.35,A=l.z-b*(1.2+e()*1)));const r=.35+.45*e();s[d*3]=q,s[d*3+1]=u,s[d*3+2]=A;const z=w===1?r:c?ve+.2*e():Math.min(.95,r*w);t[d*3]=C.x*z+(e()-.4)*.5*g,t[d*3+1]=(.3+.85*e())*g,t[d*3+2]=C.z*z+(e()-.5)*.6*g+(c?b*(.4+.9*e())*g:0),y[d]=0,f[d]=.8+.6*e()*(.6+.4*g),i[d*4+1]=B?.05+.07*e():.011+.013*e(),i[d*4+2]=B,i[d*4+3]=e()};const o=h.get("r4map")==="0"?700:900,s=new Float32Array(o*3),t=new Float32Array(o*3),i=new Float32Array(o*4),y=new Float32Array(o),f=new Float32Array(o).fill(0),n=ee(),F=new a.InstancedBufferAttribute(s,3),m=new a.InstancedBufferAttribute(t,3),K=new a.InstancedBufferAttribute(i,4);for(const l of[F,m,K])l.setUsage(a.DynamicDrawUsage);n.setAttribute("center",F),n.setAttribute("vel",m),n.setAttribute("pa",K),n.instanceCount=0;const v={uEdge:{value:0},uSide:{value:0}},S={...Q,...v,uBox:{value:new a.Vector3},uAmt:{value:1},uStreakK:{value:h.get("r4map")==="0"?1:1.8},uCol:{value:new a.Color(1,.8,.58)},uDark:{value:new a.Color(.16,.08,.11)}},L=new a.ShaderMaterial({uniforms:S,transparent:!0,depthWrite:!1,depthTest:!0,...ye,vertexShader:re+xe+ie+`
uniform float uAmt, uStreakK; uniform vec3 uBox; attribute vec3 center, vel; attribute vec4 pa; varying float vA, vLit, vK; varying vec2 vQ;
void main() {
  float lf = pa.x, kind = pa.z;
  float a = uAmt * smoothstep(0.0, 0.06, lf) * (1.0 - smoothstep(0.40, 1.0, lf));   // in quickly, fades over its second half
  float ndy, sx; vec2 q;
  vec4 cp = streakPos(center, vel, pa.y * (1.0 - 0.5 * lf), kind > 0.5 ? 0.0 : 0.025 * uStreakK, q, ndy, sx);   // a short smear, not a slash
  a *= sideMask(sx);
  // never over the clasp or the UI text for long: the clasp, the title band and the values keep most of their clarity
  float clasp = (1.0 - smoothstep(0.06, 0.11, abs(sx - 0.5))) * smoothstep(-0.02, 0.04, ndy) * (1.0 - smoothstep(0.20, 0.26, ndy));
  float title = smoothstep(-0.42, -0.36, ndy) * (1.0 - smoothstep(-0.04, 0.02, ndy));
  a *= (1.0 - 0.75 * clasp) * (1.0 - 0.6 * title) * (1.0 - 0.7 * (1.0 - smoothstep(-0.62, -0.40, ndy)));
  a *= 1.0 - smoothstep(0.40, 0.52, ndy);   // none over the header and the recent row
  // r4 critics: no grain in front of the leather (they read as dust on the box): fade inside the box's front prism
  if (kind < 0.5) a *= 1.0 - (1.0 - smoothstep(1.15, 1.45, abs(center.z - uBox.z))) * smoothstep(uBox.x + 0.6, uBox.x + 1.0, center.x) * (1.0 - smoothstep(uBox.y + 1.35, uBox.y + 1.6, center.y));
  if (kind > 0.5) a *= 0.22;                // the out-of-focus ones near the lens: large and faint
  vLit = smoothstep(0.10, 0.70, sunAt(center)) * (0.45 + 0.55 * pa.w); vA = clamp(a, 0.0, 1.0); vK = kind; vQ = q;   // some grains in their own shade
  gl_Position = cp;
  if (!(vA > 0.003)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,fragmentShader:`uniform vec3 uCol, uDark; varying float vA, vLit, vK; varying vec2 vQ;
void main() {
  float r = length(vQ); float d = vK > 0.5 ? 1.0 - smoothstep(0.0, 1.0, r) : 1.0 - smoothstep(0.35, 1.0, r);
  vec3 c = mix(uDark, uCol * (vK > 0.5 ? 0.7 : 1.0), vLit);   // warm sand, not white specks (r4: lower, the tone curve whitened it)   // lit grains catch the low sun; in shadow they are dark sand
  float a = vA * d * (vK > 0.5 ? d : 0.75);
  gl_FragColor = vec4(c * a, a);
}`}),x=new a.Mesh(n,L);x.frustumCulled=!1,x.renderOrder=9,x.visible=!1,Y.add(x);const D=N("amethyst"),p=new a.Vector3,k=new a.Vector3,C=new a.Vector3,T=new a.Vector3;let R=!1,_=0,Z=0,H=0,P=0,I=0,G=0;const w=h.get("r4map")==="0"?1:+(h.get("r4f")||1.75),oe=w===1?1e9:20,he=w===1?1e9:520,se=+(h.get("burstk")||1),W=h.get("sides")==="1"?0:.26,ne=W>0?.38:.62,ve=+(h.get("leadc")||1);te.burst=()=>({live:Z,sp:+C.length().toFixed(2),drive:+T.length().toFixed(2),thrown:P,amt:+S.uAmt.value.toFixed(2)}),j.push({name:"burst",k:D,obj:x,side:v,always:()=>Z>0,step(l,g,d){if(le[D].getWorldPosition(p),!R)k.copy(p),H=g,R=!0,C.set(0,0,0);else if(p.distanceToSquared(k)>1e-8){const c=Math.max(g-H,l,.008333333333333333);C.copy(p).sub(k).divideScalar(c),k.copy(p),H=g}else g-H>.15&&C.set(0,0,0);T.copy(C).multiplyScalar(w),T.length()>oe&&T.setLength(oe),C.lengthSq()<.01?(G+=l,G>.3&&(P=0,I=0)):(G=0,I=Math.max(I,T.length()));const b=T.length(),U=Math.abs(p.z)<5.5&&d>.01,B=Math.min(1.6,b/6),q=Math.min(1,d*1.2)*V(.44,.62,d);if(U&&b>.6*w&&(w===1||q>.75)&&P<he*Math.min(1.2,Math.max(1,I/17))*se)for(_+=l*se*1700*Math.min(1.6,Math.pow(b/6,1.3));_>=1;)pe(p,Math.max(.35,B)),P++,_-=1;else _=0;Z=0;let u=0;const A=Math.exp(-l/.3);for(let c=0;c<o;c++){if(f[c]<=0)continue;if(y[c]+=l,y[c]>=f[c]){f[c]=0;continue}let r=c*3;t[r]*=A,t[r+1]=t[r+1]*A-1.6*l,t[r+2]*=A,s[r]+=t[r]*l,s[r+1]+=t[r+1]*l,s[r+2]+=t[r+2]*l,s[r+1]<M+.008&&(s[r+1]=M+.008,t[r]*=.3,t[r+1]=0,t[r+2]*=.3);const z=u*3,E=u*4;u!==c&&(s[z]=s[r],s[z+1]=s[r+1],s[z+2]=s[r+2],t[z]=t[r],t[z+1]=t[r+1],t[z+2]=t[r+2],i[E+1]=i[c*4+1],i[E+2]=i[c*4+2],i[E+3]=i[c*4+3],y[u]=y[c],f[u]=f[c],f[c]=0),i[E]=y[u]/f[u],u++}Z=u,n.instanceCount=u,F.needsUpdate=m.needsUpdate=K.needsUpdate=!0,S.uAmt.value=Math.min(1,d*1.2)*V(.44,.62,d),S.uBox.value.set(p.x,M,p.z),x.visible=u>0},hide(){x.visible=!1,R=!1,P=0,I=0}})}if($("embers")&&N("onyx")>=0){const s=new Float32Array(1360),t=new Float32Array(340*4);for(let v=0;v<340;v++){const S=e(),L=S<.62?0:S<.985?1:2,x=e()<.5?-1:1,D=Math.pow(e(),.6);let p,k;L===0?(p=-4.3+e()*2.6,k=x*(.3+D*3.2)):L===1?(p=-1.8+e()*5.6,k=x*(.9+D*3.4)):(p=5+e()*1.8,k=x*(.7+D*1.6)),s[v*4]=p,s[v*4+1]=k,s[v*4+2]=e(),s[v*4+3]=L,t[v*4]=e(),t[v*4+1]=e(),t[v*4+2]=e(),t[v*4+3]=e()}const i=ee();i.setAttribute("seed",new a.InstancedBufferAttribute(s,4)),i.setAttribute("rnd",new a.InstancedBufferAttribute(t,4)),i.instanceCount=340;const y={uEdge:{value:0},uSide:{value:0}},f=(h.get("embz")||"0.5,0.45").split(",").map(Number),n={...y,uT:{value:0},uAmt:{value:1},uFy:{value:M},uOC:{value:0},uEZ:{value:new a.Vector2(f[0],f[1]??f[0])}},F=new a.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,depthTest:!0,...me,vertexShader:re+ie+`
uniform float uT, uAmt, uFy, uOC; uniform vec2 uEZ; attribute vec4 seed, rnd; varying float vA, vK, vHeat; varying vec2 vQ;
void main() {
  float layer = seed.w, life = 4.0 + 4.0 * rnd.x, rise = 0.16 + 0.22 * rnd.y;   // calm: 16-38 cm a second
  float tt = uT + seed.z * life, u = fract(tt / life), cyc = floor(tt / life);
  float h = rise * life;                                                   // how high it gets before it dies
  float jit = fract(sin(cyc * 12.9898 + rnd.z * 78.233) * 43758.5453);     // each cycle starts somewhere else
  vec3 p = vec3(seed.x + (jit - 0.5) * 0.6, uFy - 0.15 + 0.35 * jit + u * h, seed.y + (rnd.w - 0.5) * 0.5 + (jit - 0.5) * 0.4);
  float ph = rnd.z * 6.283, sw = 0.18 + 0.25 * rnd.w;
  p.z += sw * sin(uT * (0.55 + 0.5 * rnd.x) + ph); p.x += 0.10 * sin(uT * 0.37 + ph * 1.7);
  vec3 v = vec3(0.10 * 0.37 * cos(uT * 0.37 + ph * 1.7), rise, sw * (0.55 + 0.5 * rnd.x) * cos(uT * (0.55 + 0.5 * rnd.x) + ph));
  { float zk = mix(1.0, layer < 0.5 ? uEZ.x : (layer < 1.5 ? uEZ.y : 1.0), clamp(uOC, 0.0, 1.0)); p.z *= zk; v.z *= zk; }   // onyx-cam: into the narrower frame
  float flick = 0.55 + 0.45 * sin(uT * (9.0 + 9.0 * rnd.w) + ph * 3.0) * sin(uT * (3.1 + 2.0 * rnd.y) + ph);
  float a = uAmt * smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.45 + 0.35 * rnd.y, 1.0, u)) * (0.45 + 0.55 * flick);   // flickers, then dies out
  a *= smoothstep(uFy - 0.05, uFy + 0.15, p.y);                             // born at the floor line, not under it
  a *= 1.0 - 0.55 * smoothstep(1.2, 3.4, p.y - uFy);                        // denser low
  float r = layer < 0.5 ? 0.007 + 0.006 * rnd.x : (layer < 1.5 ? 0.013 + 0.018 * rnd.x * rnd.x : 0.04 + 0.04 * rnd.x);   // r4: mostly pinpoint sparks
  float ndy, sx; vec2 q;
  vec4 cp = streakPos(p, v, r, layer < 1.5 ? 0.22 : 0.0, q, ndy, sx);
  float mid = 1.0 - smoothstep(0.24, 0.40, abs(sx - 0.5));                  // the band of the box and the title (r4: wider, off the box's edges)
  a *= 1.0 - 0.92 * mid * smoothstep(-0.48, -0.40, ndy) * (1.0 - smoothstep(0.24, 0.34, ndy));
  a *= 1.0 - 0.92 * smoothstep(0.30, 0.42, ndy);   // r4: clear of the chip row                            // little over the header and the recent row
  a *= 1.0 - 0.6 * (1.0 - smoothstep(-0.62, -0.45, ndy));                   // and the values and the open control
  if (layer > 1.5) a *= 0.16;                                               // the near, out-of-focus ones: large and faint
  a *= sideMask(sx);
  vA = clamp(a, 0.0, 1.5); vK = layer; vQ = q; vHeat = 1.0 - u;
  gl_Position = cp;
  if (!(vA > 0.003)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,fragmentShader:`varying float vA, vK, vHeat; varying vec2 vQ;
void main() {
  float r = length(vQ); float d = vK > 1.5 ? pow(1.0 - smoothstep(0.0, 1.0, r), 2.0) : 1.0 - smoothstep(0.15, 1.0, r);
  float d2 = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0); float core = pow(1.0 - smoothstep(0.0, 0.45, r), 2.0);
  vec3 c = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.50, 0.10), smoothstep(0.25, 0.85, vHeat));   // r4 critics: deep red-orange as it dies, orange-gold young; never white
  vec3 col = c * d2 * 1.6 + vec3(1.0, 0.62, 0.22) * core * smoothstep(0.4, 1.0, vHeat) * 0.9;   // a hotter core while young
  gl_FragColor = vec4(col * vA * (vK > 1.5 ? 0.9 : 3.4), 1.0);
}`}),m=new a.Mesh(i,F);m.frustumCulled=!1,m.renderOrder=9,m.visible=!1,Y.add(m);const K=+(h.get("emberk")||1);j.push({name:"embers",k:N("onyx"),obj:m,side:y,step(v,S,L){n.uT.value=S,n.uAmt.value=L*K*V(.55,.85,L),n.uOC.value=O&&O.OC?O.OC.w:0}})}for(const o of j)o.T=0;return{layers:j.map(o=>o.name),stats:()=>Object.fromEntries(Object.entries(te).map(([o,s])=>[o,s()])),update(o){const s=O.S.i,t=O.S.t,i=(s+1)%de,y=V(0,1,t),f=Math.min(.1,o.dt||1/60);Q.uLM.value.copy(X.spot.shadow.matrix);for(const n of j){const F=(n.k===s?1-y:0)+(n.k===i?y:0),m=!ue||fe||o.reducedMotion?0:F>.002?.35+.65*F:0;if(n.side&&(n.side.uEdge.value=1-t,n.side.uSide.value=t<.002||t>.998?0:n.k===i?1:-1),m<=.01&&!(n.always&&n.always()&&m>0)){n.obj.visible=!1,n.hide&&n.hide();continue}n.obj.visible=!0,n.T=h.get("pT")?+h.get("pT"):n.T+(o.frozen?0:f),n.step(o.frozen?0:f,n.T,m)}}}}export{ge as createParticles};
