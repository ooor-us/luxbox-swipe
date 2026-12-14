import*as p from"three";const E=/^(Box|Lid|Lid_Pad)$/,u="vec3(0.2126, 0.7152, 0.0722)",b={tint:"#FFFAF7",rough:.12,irid:1,iridIOR:1.3,iridRange:[260,620],coat:1,coatRough:.07,sheen:.7,sheenCol:"#E2D6F6",env:1.4,normal:.2,stitch:"#EEE8EE",glow:[.04,.034,.044],rimGlow:[.1,.1,.12],band:.3,k:22,face:.6,edge:.75,layers:.07,dim:.88,pal:[[.93,.88,1],[.84,.97,.99],[1,.9,.94]]},G={col:"#DDE6EA",rough:.34,coat:.8,coatRough:.12,env:1.1,normal:.08,trans:.88,thick:.6,ior:1.46,att:"#D8EEE8",attDist:4,tint:[.97,.99,1.01],milk:.06,glow:[.01,.012,.014],rim:[.1,.15,.15],line:[.75,.82,.82],bevel:[.7,.76,.76],top:[.05,.06,.065],core:.16,cap:.2,edgeRough:null,band:.16,edge:[.32,.36,.4]},C={col:"#C6DAEC",att:"#9CC8EE",attDist:1.6,tint:[.9,.97,1.1],milk:.12,glow:[.008,.016,.034],rim:[.08,.15,.26],line:[.62,.78,.98],bevel:[.56,.72,.95]},P={1:{glass:G,pearl:b},2:{glass:{...G,...C},pearl:b},3:{glass:{...G,...C,col:"#D4E2EC",rough:.52,milk:.22,edgeRough:.03,bevel:[1.05,1.2,1.45],line:[.85,1,1.25]},pearl:{...b,soft:!0,base:"#EDE6DA",irid:.15,iridRange:[300,420],sheen:.5,sheenCol:"#ECE8EE",normal:.12,rough:.16,dim:.5,k:11,face:.85,edge:.6,layers:.035,gw:1.5,ga:2.6,bloom:[2.4,2.37,2.33],glow:[.02,.019,.02],rimGlow:[.07,.07,.075],pal:[[1,.925,.95],[.95,.93,1],[.965,.985,.97]]}}};function F(o){return`if (uGP > 0.5) { vec3 nn = normalize(normal); float nv = clamp(dot(nn, normalize(vViewPosition)), 0.0, 1.0);
    float lum = dot(outgoingLight, ${u});
    outgoingLight = mix(outgoingLight, lum * vec3(${o.tint.join(", ")}), ${o.milk.toFixed(3)});
    outgoingLight *= 1.0 - ${o.core.toFixed(3)} * (1.0 - smoothstep(-0.45, 0.6, vGpP.y));          // a denser core low down
    outgoingLight += vec3(${o.glow.join(", ")}) * (0.35 + 0.65 * nv * nv);
    outgoingLight += vec3(${o.rim.join(", ")}) * pow(1.0 - nv, 2.6);
    outgoingLight += vec3(${o.line.join(", ")}) * smoothstep(0.80, 0.97, 1.0 - nv);
    outgoingLight += vec3(${o.bevel.join(", ")}) * gpBevel();                                    // clear, bright bevels
    // thick glass: distance to the nearest box edge along this face (the box's own bounds, and the lid seam) gives a
    // darker band just inside every edge and a bright thin edge line, as in a block of glass
    vec3 lo = vec3(-1.50, -0.45, -1.09), hi3 = vec3(1.08, 1.00, 1.08);
    vec3 dd = min(vGpP - lo, hi3 - vGpP); dd.y = min(dd.y, abs(vGpP.y - 0.40));
    float e2 = max(min(dd.x, dd.y), min(max(dd.x, dd.y), dd.z));                                   // the second-smallest
    outgoingLight *= 1.0 - ${o.band.toFixed(3)} * smoothstep(0.02, 0.05, e2) * (1.0 - smoothstep(0.08, 0.17, e2));
    outgoingLight += vec3(${o.edge.join(", ")}) * (1.0 - smoothstep(0.012, 0.03, e2));
    outgoingLight += vec3(${o.top.join(", ")}) * smoothstep(-0.45, 1.05, vGpP.y); }`}function M(o){const[h,d,l]=o.pal.map(m=>`vec3(${m.join(", ")})`);return`if (uGP > 0.5) { vec3 N = normalize(vGpN);
    vec3 camB = (uBoxInv * vec4(cameraPosition, 1.0)).xyz;                                        // the camera in box space
    vec3 V = normalize(camB - vGpP), R = reflect(-V, N); float nv = clamp(dot(N, V), 0.0, 1.0);
    // a soft glowing highlight on each face (front, sides and lid): a broad spot a little above and left of the face's
    // middle that slides across it with the view, as the light on a pearl moves when it turns. The room's tone curve
    // is steep at the top, so it works as a brightness scale (the rest of the face a little darker), not as added light
    vec3 C0 = vec3(-0.21, 0.28, 0.0) + vec3(-0.22, 0.20, 0.0) * 0.8;
    vec3 Vt = V - N * dot(V, N);
    vec3 q = (vGpP - N * dot(vGpP, N)) - (C0 - N * dot(C0, N)) - 0.55 * Vt;
    float gl = exp(-dot(q, q) * ${o.gw.toFixed(3)});
    outgoingLight *= ${o.dim.toFixed(3)} * (1.0 + ${o.ga.toFixed(3)} * gl) * (1.0 - 0.14 * abs(N.x));   // critic r8: a lit front, a shaded side
    float lum = dot(outgoingLight, ${u});
    // nacre: a pastel drift that slides with the view (the reflection) and across each face
    float t = 0.9 * dot(R, vec3(0.55, 0.85, 0.35)) + dot(vGpP, vec3(0.30, 0.22, 0.26))
            + 0.035 * sin(dot(vGpP, vec3(9.0, 13.0, 7.0)) + 2.0 * vGpP.x * vGpP.z);
    vec3 w = 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.3333, 0.6667))); w = w * w; w /= (w.x + w.y + w.z);
    vec3 nac = w.x * ${h} + w.y * ${d} + w.z * ${l};
    vec3 chroma = nac - dot(nac, ${u});
    float amt = mix(${o.face.toFixed(3)}, ${o.edge.toFixed(3)}, pow(1.0 - nv, 1.5)) * (1.0 + 2.0 * gl * (1.0 - gl)) * (1.0 + 0.7 * max(N.y, 0.0));   // more on the lid   // strongest around the glow
    outgoingLight += max(lum, 0.3) * chroma * amt * ${o.k.toFixed(3)};
    outgoingLight += vec3(${o.rimGlow.join(", ")}) * pow(1.0 - nv, 2.0);
    outgoingLight *= 1.0 + ${o.layers.toFixed(3)} * sin(24.0 * (vGpP.x * 0.8 + vGpP.y * 0.5 + 0.18 * sin(3.0 * vGpP.z + 2.0 * vGpP.x)));
    outgoingLight += vec3(${o.glow.join(", ")}) * pow(nv, 3.0);
    // critic r8: the pearl's soft white bloom (refs 1 and 4), a wide hot spot added on top of the tone-curve scale
    outgoingLight += vec3(${o.bloom.join(", ")}) * pow(gl, 4.0) * lum; }`}function _(o){if(o.soft)return M(o);const[h,d,l]=o.pal.map(m=>`vec3(${m.join(", ")})`);return`if (uGP > 0.5) { vec3 nn = normalize(normal); float nv = clamp(dot(nn, normalize(vViewPosition)), 0.0, 1.0);
    // a pastel nacre band that slides across every face with the angle and the position (critic r4: on all faces)
    float t = 0.15 + (1.0 - nv) * 0.75 + ${o.band.toFixed(3)} * (vGpP.x * 0.55 + vGpP.y * 0.35 + vGpP.z * 0.3)
            + 0.03 * sin(dot(vGpP, vec3(9.0, 13.0, 7.0)) + 2.0 * vGpP.x * vGpP.z);
    vec3 w = 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.3333, 0.6667))); w = w * w; w /= (w.x + w.y + w.z);
    vec3 nac = w.x * ${h} + w.y * ${d} + w.z * ${l};
    outgoingLight *= ${o.dim.toFixed(3)};                                                          // room for colour under the tone curve
    float lum = dot(outgoingLight, ${u});
    vec3 chroma = nac - dot(nac, ${u});
    float hi = 0.45 + 0.55 * smoothstep(0.45, 1.1, lum);                                        // strongest in the light
    outgoingLight += lum * chroma * hi * mix(${o.face.toFixed(3)}, ${o.edge.toFixed(3)}, pow(1.0 - nv, 1.5)) * ${o.k.toFixed(3)} * 0.6;
    outgoingLight += vec3(${o.rimGlow.join(", ")}) * pow(1.0 - nv, 2.0);
    outgoingLight *= 1.0 + ${o.layers.toFixed(3)} * sin(24.0 * (vGpP.x * 0.8 + vGpP.y * 0.5 + 0.18 * sin(3.0 * vGpP.z + 2.0 * vGpP.x)));   // faint layers (ref 2)
    outgoingLight += vec3(${o.glow.join(", ")}) * pow(nv, 3.0); }`}const z=`float gpBevel() { vec3 on = normalize(vGpN); return smoothstep(0.02, 0.16, 1.0 - max(abs(on.x), max(abs(on.y), abs(on.z)))); }
`;function B({boxes:o,rows:h,initial:d="3"}){let l=/^[0-3]$/.test(String(d))?+d:3;const m={value:l?1:0},$={value:new p.Color(.082,.085,.09)},v=[],S=[],L=[],R=[];o.forEach((i,e)=>{const r=h[e]&&h[e].key;if(r!=="glass"&&r!=="pearl")return;const a={value:new p.Matrix4};i.traverse(n=>{if(n.isMesh){if(r==="glass"&&/^(Pad_Topstitch|Interior_)/.test(n.name)){S.push(n);return}if(r==="glass"&&/^(LOCK_|Corner_Cap|Logo|MASTER_Logo)/.test(n.name)){const t=n.onBeforeRender,x=new p.Matrix4;n.onBeforeRender=function(f,...y){const g=f.getRenderTarget();l&&g&&g.samples===4&&g.texture.generateMipmaps&&g.texture.minFilter===p.LinearMipmapLinearFilter?(x.copy(this.matrixWorld),this.matrixWorld.makeScale(0,0,0),this.userData.gpHid=!0):this.userData.gpHid&&(this.matrixWorld.copy(x),this.userData.gpHid=!1),t&&t.call(this,f,...y)}}if(r==="pearl"&&/^Pad_Topstitch/.test(n.name)){for(const t of[].concat(n.material))R.push({mat:t,col:t.color.clone()});return}if(/^(Logo_lid|MASTER_Logo_lid)/.test(n.name)){for(const t of[].concat(n.material))L.push({mat:t,col:t.color.clone(),kind:r});return}if(E.test(n.name))for(const t of[].concat(n.material)){if(!t.isMeshStandardMaterial)continue;const x={map:t.map,color:t.color.clone(),roughness:t.roughness,roughnessMap:t.roughnessMap,envMapIntensity:t.envMapIntensity,normalScale:t.normalScale?t.normalScale.clone():null,clearcoat:t.clearcoat||0,clearcoatRoughness:t.clearcoatRoughness||0,sheen:t.sheen||0,sheenColor:t.sheenColor?t.sheenColor.clone():null,iridescence:t.iridescence||0,iridescenceIOR:t.iridescenceIOR,iridescenceThicknessRange:t.iridescenceThicknessRange?[...t.iridescenceThicknessRange]:null,transmission:t.transmission||0,thickness:t.thickness||0,ior:t.ior||1.5},f=t.onBeforeCompile,y=t.customProgramCacheKey?t.customProgramCacheKey.bind(t):()=>"";t.onBeforeCompile=(s,w)=>{f&&f(s,w);const c=P[l||1][r];s.uniforms.uGP=m,s.uniforms.uBoxInv=a,s.uniforms.uGpSub=$,s.vertexShader=`uniform mat4 uBoxInv;
varying vec3 vGpN;
varying vec3 vGpP;
`+s.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
 mat4 gpM = uBoxInv * modelMatrix; vGpN = normalize(mat3(gpM) * objectNormal); vGpP = (gpM * vec4(position, 1.0)).xyz;`),s.fragmentShader=`uniform float uGP;
uniform vec3 uGpSub;
uniform mat4 uBoxInv;
varying vec3 vGpN;
varying vec3 vGpP;
`+z+s.fragmentShader,r==="glass"&&(s.fragmentShader=s.fragmentShader.replace("#include <transmission_fragment>",p.ShaderChunk.transmission_fragment.replace("totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );",`vec3 trc = transmitted.rgb; float trl = dot(trc, ${u}); trc = mix(vec3(trl), trc, 0.3) * min(1.0, ${c.cap.toFixed(3)} / max(trl, 1e-4));
 // where the buffer holds no room (the seasonal rooms' path clears it to white at alpha 0.5 and draws only the boxes),
 // the light of the room as the normal path sees it behind the frost stands in, so both paths match
 trc = mix(uGpSub, trc, smoothstep(0.6, 0.98, transmitted.a));
 totalDiffuse = mix( totalDiffuse, trc, material.transmission );
 // r9 (team bug: Christmas -> Glass settled, then ~0.35 s later its colour jumped): three writes the transmission
 // buffer's alpha into the box's pixels (opaque_fragment: alpha *= transmissionAlpha). The seasonal rooms draw the boxes
 // into their own target over a cleared, low-alpha buffer, so there Glass came out part-transparent (darker) until the
 // room's weight reached 0 and the normal path took over in one step. The glass box is solid: alpha 1 in every path
 material.transmissionAlpha = 1.0;`)),c.edgeRough!=null&&(s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
 if (uGP > 0.5) roughnessFactor = mix(roughnessFactor, ${c.edgeRough.toFixed(3)}, gpBevel());`))),s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>",(r==="glass"?F(c):_(c))+`
#include <opaque_fragment>`)},t.customProgramCacheKey=()=>y()+(r==="glass"?"gpG":"gpP")+(l||1),v.push({mat:t,kind:r,orig:x});const g=n.onBeforeRender;n.onBeforeRender=function(...s){let w=i;for(let c=this.parent;c;c=c.parent)/^LuxBox_/.test(c.name)&&(w=c);a.value.copy(w.matrixWorld).invert(),g&&g.apply(this,s)}}}})});function k(i){l=i;for(const{mat:e,kind:r,orig:a}of v){const n=P[i||1][r];i?(r==="pearl"?(n.base?(e.map=null,e.color.set(n.base)):(e.map=a.map,e.color.copy(a.color).multiply(new p.Color(n.tint))),e.iridescence=n.irid,e.iridescenceIOR=n.iridIOR,e.iridescenceThicknessRange=[...n.iridRange],e.sheen=n.sheen,e.sheenColor&&e.sheenColor.set(n.sheenCol)):(e.color.set(n.col),e.map=null,e.sheen=0,e.iridescence=0,e.transmission=n.trans,e.thickness=n.thick,e.ior=n.ior,e.attenuationColor.set(n.att),e.attenuationDistance=n.attDist),e.roughness=n.rough,e.roughnessMap=null,e.clearcoat=n.coat,e.clearcoatRoughness=n.coatRough,e.envMapIntensity=a.envMapIntensity*n.env,a.normalScale&&e.normalScale.copy(a.normalScale).multiplyScalar(n.normal)):(e.map=a.map,e.color.copy(a.color),e.roughness=a.roughness,e.roughnessMap=a.roughnessMap,e.envMapIntensity=a.envMapIntensity,a.normalScale&&e.normalScale.copy(a.normalScale),e.clearcoat=a.clearcoat,e.clearcoatRoughness=a.clearcoatRoughness,e.sheen=a.sheen,a.sheenColor&&e.sheenColor&&e.sheenColor.copy(a.sheenColor),e.iridescence=a.iridescence,e.transmission=a.transmission,e.thickness=a.thickness,e.ior=a.ior,a.iridescenceThicknessRange&&(e.iridescenceThicknessRange=[...a.iridescenceThicknessRange])),e.needsUpdate=!0}for(const e of S)e.visible=!i;for(const{mat:e,col:r}of R)e.color.copy(r),i&&e.color.set(P[i].pearl.stitch),e.needsUpdate=!0;for(const{mat:e,col:r,kind:a}of L)e.color.copy(r),i&&e.color.multiplyScalar(a==="glass"?.38:.55),e.needsUpdate=!0;m.value=i?1:0}return k(l),{set(i){i=/^[0-3]$/.test(String(i))?+i:3,k(i);const e=new URLSearchParams(location.search);return e.set("gp",String(i)),history.replaceState(null,"","?"+e.toString()),i},state:()=>String(l),parts:()=>v.length,_parts:()=>v,_sub:$}}export{B as createGP};
