import * as T from 'three';
import {fetchRowBox} from '../../room/js/boxes.js';

const clips=fetch('dist/live/case3d/seq/loop.json').then(r=>r.json());
const models=new Map(), V=T.Vector3, Q=T.Quaternion;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const gpu=new T.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:true});
const camera=new T.PerspectiveCamera(52.844,1,.05,60);
const plane=new T.Plane(new V(0,1,0),-.35), ray=new T.Raycaster();
const wave={value:.3},heat={value:0},energy={value:0},pool={value:0},bend={value:0},stage={value:0};
const uniforms={wave,heat,energy,pool,bend,stage};
// Closed instances use the designer mesh. Collapse sub-pixel bevel subdivisions
// in object space, keeping the original UVs, hard edges and silhouette.
const shells=new WeakMap();
function shell(g,step){
  if(shells.has(g))return shells.get(g);
  const a=g.attributes,p=a.position,n=a.normal,keys=new Map(),ids=[],indices=[];
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/step)).join('/')+
      ':'+[n.getX(i),n.getY(i),n.getZ(i)].map(x=>Math.round(x)).join('/');
    if(!keys.has(key))keys.set(key,i);
    ids.push(keys.get(key))
  }
  for(let i=0;i<(g.index?.count||p.count);i+=3){
    const read=j=>ids[g.index?g.index.getX(i+j):i+j],x=read(0),y=read(1),z=read(2);
    if(x!==y&&y!==z&&x!==z)indices.push(x,y,z)
  }
  const geo=new T.BufferGeometry();
  const unique=[...new Set(indices)],table=new Map(unique.map((id,i)=>[id,i]));
  for(const k of ['position','normal','uv'])if(a[k]){
    const attr=a[k],values=new Float32Array(unique.length*attr.itemSize);
    unique.forEach((v,i)=>{
      const start=i*attr.itemSize;
      values[start]=attr.getX(v);values[start+1]=attr.getY(v);
      if(attr.itemSize===3)values[start+2]=attr.getZ(v)
    });
    geo.setAttribute(k,new T.BufferAttribute(values,attr.itemSize))
  }
  geo.setIndex(indices.map(j=>table.get(j)));shells.set(g,geo);return geo
}
function finish(mat){
  const gold=/gold|LOCK/i.test(mat.name),leather=/LB_Lid|LB_Box/.test(mat.name);
  return new T.ShaderMaterial({
    uniforms:{...uniforms,albedo:{value:mat.map},base:{value:mat.color},metal:{value:gold?1:0},hide:{value:leather?1:0}},
    side:T.DoubleSide,
    vertexShader:`
    #ifdef PAD_PRINT
      uniform mat4 restPose;varying vec2 mark;
    #endif
    varying vec3 p,n;varying vec2 tex,center;
    void main(){
      #ifdef PAD_PRINT
        mark=((restPose*vec4(position,1.)).zx+vec2(0.,.205))/vec2(2.22,2.62)+.5;
      #endif
      vec4 v=vec4(position,1.);vec3 N=normal;
      #ifdef USE_INSTANCING
        center=instanceMatrix[3].xz;v=instanceMatrix*v;N=mat3(instanceMatrix)*N;
      #endif
      p=(modelMatrix*v).xyz;n=normalize(mat3(modelMatrix)*N);tex=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    #ifdef PAD_PRINT
      uniform sampler2D stamp;varying vec2 mark;
    #endif
    varying vec3 p,n;varying vec2 tex,center;
    uniform sampler2D albedo;uniform vec3 base;
    uniform float wave,heat,metal,energy,stage,hide,bend;
    void main(){
      float d=length(p.xz),dr=d-wave,mask=1.,slit=0.,face=0.;
      vec3 v=normalize(cameraPosition-p),N=normalize(n),r=reflect(-v,N);
      // Opening Lab box-grid.js: CLONE_Reveal, REVEAL_Ring and the slit glint.
      #ifdef FIELD_BOX
        float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(dr>.3-noise)discard;
        mask=1.-smoothstep(-4.,0.,dr);
        slit=exp(-pow(max(dr,0.)/.3,2.)+min(dr,0.)/3.);
        face=energy*exp(-dr*dr/1.44)*step(dr,0.)*max(dot(N.xz,p.xz/max(d,.0001)),0.);
      #endif
      vec3 c=sqrt(base ${mat.map?'*texture2D(albedo,tex).rgb':''});
      vec3 amber=vec3(1.,.79,.52);
      float rim=pow(clamp(1.-abs(dot(v,N)),0.,1.),4.);
      float spot=exp(-dot(p.xz,p.xz)*.235);
      float spec=pow(max(0.,dot(r,normalize(vec3(-.57,.82,.39)))),10.);
      float sky=max(N.y,0.);
      float soft=.24+.39*sky+.14*max(N.x,0.)+.09*max(-N.z,0.);
      float grain=fract(52.9829189*fract(dot(floor(tex*1380.),vec2(.06711056,.00583715))))-.5;
      grain*=1.-smoothstep(.001,.006,length(fwidth(tex)));
      c*=mix(1.,soft,stage)+spot*.21*stage;
      c+=amber*(.12*rim+.22*spec*(.24+.76*spot)+spot*(.087*sky+.067*max(N.x,0.)))*stage;
      c+=hide*grain*(.018+.046*spot);
      if(metal>.5)c=amber*(.40+.25*sin(8.*r.y+4.*r.z)+.23*rim+.29*spot+.39*spec)+.065;
      #ifdef FIELD_BOX
        #ifdef PAD_PRINT
          c=mix(c,amber*.94,texture2D(stamp,mark).r);
        #endif
        float seam=1.-smoothstep(.007,.032,abs(p.y-.383+bend*(70.-sqrt(max(4900.-dot(center,center),0.)))));
        c=c*mask+amber*(face*.048+slit*(metal*.48+seam*1.6)+seam*.46*mask);
      #else
        c+=amber*heat*exp(-length(p-vec3(.3,.72,0.))*1.6)*1.95;
      #endif
      c*=1.-smoothstep(16.,34.,length(cameraPosition-p));
      gl_FragColor=vec4(c,1.);
    }`
  })
}
// The moving pool and the luminous slit share the same world-space radius.
function groundPass(){
  const g=new T.PlaneGeometry(72,72,80,80);g.rotateX(-Math.PI/2);
  return new T.Mesh(g,new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 p; uniform float bend;
      void main(){p=position;p.y=-.462-bend*(70.-sqrt(max(4900.-dot(p.xz,p.xz),0.)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform float wave,energy,pool;
      void main(){
        float d=length(p.xz),dr=d-wave;
        float fade=1.-smoothstep(16.,34.,length(cameraPosition-p));
        float inside=1.-smoothstep(-1.5,1.5,dr);
        float halo=exp(-d*d/3.24)*pool;
        float ring=energy*exp(-dr*dr/1.44)+pool*.65*exp(-abs(dr)*2.1);
        vec2 q=abs(mod(p.xz+vec2(1.91,1.4925),vec2(3.402,2.985))-vec2(1.701,1.4925));
        float shadow=exp(-5.*length(max(q-vec2(1.25,1.03),0.)));
        vec3 c=vec3(.023,.018,.014)+vec3(1.,.78,.53)*(.40*exp(-d*d/39.)+.34*halo+.38*ring);
        c*=.98-.84*shadow;
        // Narrow reflections from the illuminated bevels on polished dark glass.
        float border=length(max(q-vec2(1.256,1.055),0.));
        c+=vec3(.11,.087,.06)*exp(-9.*abs(border-.075))*exp(-d*d/42.);
        gl_FragColor=vec4(c*inside*fade,1.);
      }`
  }))
}
export function prepare(key){
  if(models.has(key))return models.get(key);
  const glb=key==='xmas'?'assets/xbox/box-1.glb':'assets/boxes-v2/'+key+'.glb';
  const task=Promise.all([fetchRowBox({key,glb},new URL('../../room/',location.href).href),clips]).then(([asset,seq])=>{
    const scene=new T.Scene(),hero=asset.scene,lid=hero.getObjectByName('Lid'),cover=hero.getObjectByName('LOCK_cover');
    const rest=lid.quaternion.clone(),closed=cover.quaternion.clone(),axis=new V(0,0,1);
    const copies=[],matCache=new Map();
    scene.add(hero);hero.updateMatrixWorld(true);
    const field=new T.Scene(),floor=groundPass();
    field.add(floor);
    const halo=new T.Mesh(new T.CylinderGeometry(1,1,.066,192,1,true),
      new T.MeshBasicMaterial({color:0xffe6bc,side:T.DoubleSide,transparent:true,depthWrite:false}));
    field.add(halo);
    const inks=new T.Scene(),inkCam=new T.OrthographicCamera(-1.11,1.11,1.31,-1.31,.1,9);
    inkCam.position.set(-.205,5,0);inkCam.up.set(1,0,0);inkCam.lookAt(-.205,0,0);
    const stamp=new T.WebGLRenderTarget(768,896,{samples:4,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
    hero.traverse(m=>{
      if(!m.isMesh)return;
      const src=m.material;
      if(!matCache.has(src))matCache.set(src,finish(src));
      m.material=matCache.get(src);
      if(src.name==='LB_Interior'||m.name.includes('MASTER_Logo_base')||m.name.includes('MASTER_Logo_lid'))return;
      const logo=src.name==='Lid_wordmark_gold',lock=/Gold/.test(src.name);
      if(logo||src.name==='Pad_Topstitch'){
        // Keep the original drawn letters and thread. Only the raised microdetail
        // is flattened onto the leather, with no background baked into the mask.
        const layer=new T.Mesh(m.geometry,new T.MeshBasicMaterial({side:T.DoubleSide,color:logo?0xffffff:0x555555}));
        layer.applyMatrix4(m.matrixWorld);inks.add(layer);return
      }
      const geo=shell(m.geometry,lock?.038:.073);
      if(!geo.index.count)return;
      const material=finish(src);
      material.defines={FIELD_BOX:1};
      if(src.name==='LB_Lid_Pad'){
        material.uniforms.stamp={value:stamp.texture};
        material.uniforms.restPose={value:m.matrixWorld.clone()};
        material.defines.PAD_PRINT=1;
      }
      const batch=new T.InstancedMesh(geo,material,256);
      batch.frustumCulled=false;batch.count=0;field.add(batch);
      copies.push([batch,m.matrixWorld.clone()]);
    });
    gpu.setRenderTarget(stamp);gpu.render(inks,inkCam);gpu.setRenderTarget(null);
    inks.children.forEach(m=>m.material.dispose());
    const inv=new T.Matrix4().fromArray(seq.base8).invert(),rot=new Q().setFromRotationMatrix(inv);
    const data=seq.channels;
    const project=p=>{p.project(camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2,p.z]};
    const point=(x,y,z)=>project(new V(x,y,z));
    function ground(x,y){
      ray.setFromCamera(new T.Vector2(x*2/innerWidth-1,1-y*2/innerHeight),camera);
      const p=ray.ray.intersectPlane(plane,new V())||new V();return [p.x,p.z]
    }
    function draw(ctx,time,t,choice,ox,oz,hit,home,glow,level){
      const w=innerWidth,h=innerHeight,ratio=Math.min(1.6,devicePixelRatio,Math.sqrt(1500000/w/h));
      if(gpu.domElement.width!==Math.floor(w*ratio)||gpu.domElement.height!==Math.floor(h*ratio))gpu.setSize(w*ratio,h*ratio,false);
      const fly=smooth(.19,1.67,time);
      const waveFrame=580+Math.min(180,Math.max(0,time-1.64)*85);
      const f=choice?980+50*smooth(0,.35,t)+51*smooth(.35,.91,t)+134*smooth(.91,1.57,t)+146*smooth(1.57,2.1,t):
        180+400*fly;
      const i=Math.floor(f)-150,u=f-Math.floor(f);
      const at=k=>T.MathUtils.lerp(data[k][i],data[k][i+1],u);
      const entry=fly,focus=smooth(.04,1.12,t),dive=smooth(1.55,2.08,t);
      const rise=.48*Math.sin(Math.PI*entry)+focus*.42;
      const x=choice?(choice.i-ox)*3.402:0,z=choice?(choice.j-oz)*2.985:0;
      hero.visible=!!choice||(ox===0&&oz===0);
      stage.value=smooth(.12,1.,time);
      const baseDrop=bend.value*(70-Math.sqrt(Math.max(0,4900-x*x-z*z)));
      hero.position.set(x,rise-baseDrop,z);hero.rotation.y=.22*Math.sin(entry*Math.PI);
      const aperture=.075*smooth(.85,1.46,t)+1.875*smooth(1.46,1.96,t);
      lid.quaternion.copy(rest).premultiply(new Q().setFromAxisAngle(axis,aperture));
      cover.quaternion.copy(closed).premultiply(new Q().setFromAxisAngle(axis,-at('cover_a')*smooth(.64,.94,t)));
      camera.position.fromArray(data.cam_p[i]).lerp(new V().fromArray(data.cam_p[i+1]),u).applyMatrix4(inv);
      camera.quaternion.fromArray(data.cam_q[i]).slerp(new Q().fromArray(data.cam_q[i+1]),u).premultiply(rot);
      // Begin at the shallower angle of the D room photograph.
      camera.position.y-=1.20*(1-entry);
      camera.aspect=w/h;
      const fit=home?.height||h*.27;
      camera.fov=T.MathUtils.lerp(2*Math.atan(1.01*h/(fit*8.15))*180/Math.PI,52.844,entry)-focus*Math.min(12,Math.max(-17,(w/h-.68)*26));
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const p=new V(-.15,.28+rise+.38*smooth(1.28,1.79,t),0).project(camera);
      camera.projectionMatrix.elements[8]+=p.x-((home?.x??w/2)*2/w-1)*(1-entry);
      camera.projectionMatrix.elements[9]+=p.y-(1-(home?.y??h/2)*2/h)*(1-entry)-.16*Math.sin(entry*Math.PI);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const fi=Math.floor(waveFrame)-150;
      const sample=k=>T.MathUtils.lerp(data[k][fi],data[k][fi+1],waveFrame%1);
      wave.value=sample('R');energy.value=sample('ring_e')/12;
      pool.value=sample('halo_e')/25;bend.value=sample('sphere');
      heat.value=(.48+level*.105)*smooth(.88,1.68,t);
      halo.visible=pool.value>0;halo.scale.set(wave.value,1,wave.value);
      halo.position.y=.395;halo.material.opacity=pool.value*.88;
      ctx.fillStyle='#0c0908';ctx.fillRect(0,0,w,h);
      if(home&&time<1.38){
        const [a,b,W,H]=home.bounds;
        ctx.save();ctx.globalAlpha=1-smooth(.23,1.36,time);
        const zoom=1+.09*entry;
        ctx.drawImage(home.bg,home.x+(a-home.x)*zoom,home.y+(b-home.y)*zoom-H*.17*entry,W*zoom,H*zoom);
        ctx.restore();
        const shade=ctx.createLinearGradient(0,b,0,b+H);
        shade.addColorStop(0,'#0c0908');shade.addColorStop(.29,'#0c090800');
        shade.addColorStop(.56,'#0c090830');shade.addColorStop(.94,'#0c0908');
        ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
      }
      const [cx,cy]=point(0,-.46,0);
      glow(cx,cy,h*.83,'#b17f4b',(.14+.24*focus)*entry,.69);
      hit.length=0;let count=0;
      const tile=new T.Matrix4(),mat=new T.Matrix4();
      const fieldAlpha=smooth(1.39,1.77,time)*(1-smooth(.02,.91,t));
      const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const bounds=new T.Sphere(new V(),1.93);
      for(let j=Math.round(oz)-9;j<=Math.round(oz)+9;j++)for(let k=Math.round(ox)-8;k<=Math.round(ox)+8;k++){
        const X=(k-ox)*3.402,Z=(j-oz)*2.985,r=Math.hypot(X,Z);
        const main=hero.visible&&k===(choice?.i??0)&&j===(choice?.j??0);
        const Y=-bend.value*(70-Math.sqrt(Math.max(0,4900-r*r)));
        bounds.center.set(X-.205,Y+.29,Z);
        if(!main&&(!fieldAlpha||r>25||r>sample('P')+.05||count>=256||!frustum.intersectsSphere(bounds)))continue;
        const [sx,sy]=point(X,Y+.35,Z),[a,b]=point(X,Y+.35,Z+1);
        const s=Math.hypot(sx-a,sy-b);
        if(main||r<wave.value)hit.push({i:k,j,x:sx,y:sy,s});
        if(main)continue;
        tile.makeTranslation(X,Y,Z);
        for(const [batch,local] of copies)batch.setMatrixAt(count,mat.multiplyMatrices(tile,local));
        count++;
      }
      if(fieldAlpha>0){
        for(const [batch] of copies){batch.count=count;batch.instanceMatrix.needsUpdate=true}
        gpu.render(field,camera);
        ctx.globalAlpha=fieldAlpha;ctx.drawImage(gpu.domElement,0,0,w,h);ctx.globalAlpha=1;
      }
      if(hero.visible){
        glow(cx,cy,h*.245,'#000000',.64*(1-entry)*(1-entry),.23);
        gpu.render(scene,camera);ctx.drawImage(gpu.domElement,0,0,w,h);
      }
      // Register the original portrait simulation to the projected seam as
      // the web camera tilts. The emitter moves into the tray as the lid lifts.
      emitterY=T.MathUtils.lerp(point(x+1.12,rise+.39,z)[1],point(x,rise+.59,z)[1],smooth(1.43,1.91,t))/h;
      return {latch:point(x+1.12,rise+.39,z),left:point(x+1.1,rise+.39,z+1.04),right:point(x+1.1,rise+.39,z-1.04),core:point(x,rise+.56,z),dive}
    }
    // Warm shader variants while this room is still on screen.
    if(gpu.compileAsync){
      for(const view of [scene,field,fxScene])gpu.compileAsync(view,view===fxScene?screen:camera).catch(()=>{});
    }
    return {draw,ground}
  });
  models.set(key,task);return task
}

// GrailV8Effects / grail-v8.js. The hosted Blender plates are individual
// sRGB frames. Only the two neighbouring samples per pass occupy GPU memory.
const spans={mist:[52,49],dust:[93,16],fly:[93,44],linger:[97,51]};
const fxScene=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
black.needsUpdate=true;
let emitterY=.5;
// Vertical registration marks from the V8 mist plates, every third frame.
const mistY=[.569,.570,.574,.572,.540,.495,.472,.466,.471,.491,.525,.569,.617,.665,.712,.765,.802];
const fx={mistOffset:{value:0}};
for(const name of Object.keys(spans)){
  for(const suffix of ['A','B'])fx[name+suffix]={value:black};
  fx[name+'K']={value:new T.Vector2()};
}
fx.fit={value:new T.Vector2()};fx.zoom={value:1};fx.ink={value:0};
const layers=Object.keys(spans).map(name=>`
  uniform sampler2D ${name}A,${name}B;
  uniform vec2 ${name}K;`).join('');
const fxMaterial=new T.ShaderMaterial({uniforms:fx,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 coord;uniform vec2 fit;uniform float zoom,ink,mistOffset;
 ${layers}
 vec3 samplePair(sampler2D a,sampler2D b,vec2 k,vec2 uv){
   if(k.y<=0.||max(abs(uv.x-.5),abs(uv.y-.5))>.5)return vec3(0.);
   float crop=1.-smoothstep(.32,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
   return mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,k.x)*k.y*crop;
 }
 void main(){
   vec2 screenUV=(coord-.5)*fit+.5;
   vec2 tray=(screenUV-.5)/zoom+.5;
   vec3 m=samplePair(mistA,mistB,mistK,tray+vec2(0.,mistOffset));
   vec3 c=samplePair(dustA,dustB,dustK,tray)+samplePair(flyA,flyB,flyK,screenUV)+samplePair(lingerA,lingerB,lingerK,tray);
   float shade=1.-exp(-ink*max(c.x,max(c.y,c.z)));
   vec3 light=1.-exp(-(m+c));
   vec3 outColor=pow(max(light,vec3(0.)),vec3(.4545));
   gl_FragColor=vec4(outColor,max(shade,max(outColor.x,max(outColor.y,outColor.z))*.78));
 }`});
fxScene.add(new T.Mesh(new T.PlaneGeometry(2,2),fxMaterial));
const textures=new Map();
export function sparkles(ctx,plates,time,tier){
  const fr=time*30,t=time+6.78333333333;
  if(fr<51||fr>=148)return;
  const live=new Set();
  function texture(im){
    if(!im)return black;
    live.add(im);
    if(!textures.has(im)){
      const tx=new T.Texture(im);tx.colorSpace=T.SRGBColorSpace;
      tx.generateMipmaps=false;tx.minFilter=T.LinearFilter;tx.needsUpdate=true;textures.set(im,tx);
    }
    return textures.get(im)
  }
  let breath=.06*smooth(8.5,8.72,t)*(1-smooth(9.08,9.3,t));
  for(const [stamp,amp] of [[8.77,.55],[8.90,.8],[9.02,1]])
    if(t>=stamp-.025)breath+=amp*(t<stamp?smooth(stamp-.025,stamp,t):Math.exp(-(t-stamp)/.055));
  const hush=t<9.06?1:.85+.15*Math.exp(-(t-9.06)/.20);
  const env=T.MathUtils.lerp((.9+.1*Math.min(1,breath))*hush,1,smooth(9.74,9.84,t));
  const gain={mist:7.8*env,dust:1-smooth(10,10.25,t),fly:3.2*smooth(9.86,9.96,t),linger:1-smooth(11.3,11.66,t)};
  for(const [name,[start,length]] of Object.entries(spans)){
    const n=fr-start,i=Math.max(0,Math.floor(n)),ids=plates[name],edge=Math.max(0,Math.min(1,n+1,length-n));
    const a=ids[i]||ids[i-1]||ids[i+1],b=ids[i+1]||a;
    fx[name+'A'].value=texture(a);fx[name+'B'].value=texture(b);
    fx[name+'K'].value.set(Math.max(0,n-i),edge*gain[name]*[.095,.16,.28,.4,.65,1][tier]);
  }
  for(const [im,tx] of textures)if(!live.has(im)){tx.dispose();textures.delete(im)}
  const w=innerWidth,h=innerHeight,span=Math.max(w,h*.55);
  fx.fit.value.set(w/span,h/span*585/1266);
  fx.zoom.value=T.MathUtils.lerp(Math.min(1,h*.69/span),1.08,smooth(9.72,10.46,t));
  const track=T.MathUtils.clamp((fr-52)/3,0,15.999),index=Math.floor(track);
  const sourceY=T.MathUtils.lerp(mistY[index],mistY[index+1],track-index);
  fx.mistOffset.value=(emitterY-.5)*fx.fit.value.y/fx.zoom.value+.5-sourceY;
  fx.ink.value=.5;
  gpu.render(fxScene,screen);ctx.drawImage(gpu.domElement,0,0,w,h)
}
