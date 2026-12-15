import * as T from 'three';
import {fetchRowBox} from '../../room/js/boxes.js';

const clips=fetch('dist/live/case3d/seq/loop.json').then(r=>r.json());
const models=new Map(), V=T.Vector3, Q=T.Quaternion;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const gpu=new T.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:true});
const camera=new T.PerspectiveCamera(52.844,1,.05,60);
const plane=new T.Plane(new V(0,1,0),-.35), ray=new T.Raycaster();
const wave={value:0},heat={value:0},dim={value:0};
function finish(mat){
  const gold=/gold|LOCK/i.test(mat.name);
  return new T.ShaderMaterial({
    uniforms:{wave,heat,dim,albedo:{value:mat.map},base:{value:mat.color},metal:{value:gold?1:0}},
    side:T.DoubleSide,
    vertexShader:`
    varying vec3 p,n;varying vec2 tex;
    void main(){
      vec4 v=vec4(position,1.);vec3 N=normal;
      #ifdef USE_INSTANCING
        v=instanceMatrix*v;N=mat3(instanceMatrix)*N;
      #endif
      p=(modelMatrix*v).xyz;n=normalize(mat3(modelMatrix)*N);tex=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 p,n;varying vec2 tex;
    uniform sampler2D albedo;uniform vec3 base;uniform float wave,heat,metal,dim;
    void main(){
      vec3 v=normalize(cameraPosition-p),N=normalize(n),r=reflect(-v,N);
      float d=length(p.xz);
      vec3 c=sqrt(base ${mat.map?'*texture2D(albedo,tex).rgb':''});
      float edge=pow(1.-abs(dot(v,N)),4.);
      float light=.48+.58*max(0.,dot(N,normalize(vec3(.32,1.,.51))));
      float strip=pow(max(0.,dot(r,normalize(vec3(-.72,.8,.39)))),9.);
      vec3 amber=vec3(1.,.77,.49);
      c=c*light+amber*(edge*.18+strip*.17);
      if(metal>.5)c=amber*(.56+.42*sin(r.y*9.+r.z*4.)+.39*edge+strip)+.13;
      c+=amber*heat*exp(-length(p-vec3(.3,.53,0.))*1.6)*2.;
      #ifdef USE_INSTANCING
        c*=1.-dim;
        c+=amber*exp(-abs(wave-d)*1.7)*(.25+.7*edge);
      #endif
      c*=1.-.94*smoothstep(6.,24.,d);
      gl_FragColor=vec4(c,1.);
    }`
  })
}
export function prepare(key){
  if(models.has(key))return models.get(key);
  const glb=key==='xmas'?'assets/xbox/box-1.glb':'assets/boxes-v2/'+key+'.glb';
  const task=Promise.all([fetchRowBox({key,glb},new URL('../../room/',location.href).href),clips]).then(([asset,seq])=>{
    const scene=new T.Scene(),hero=asset.scene,lid=hero.getObjectByName('Lid'),cover=hero.getObjectByName('LOCK_cover');
    const rest=lid.quaternion.clone(),closed=cover.quaternion.clone(),axis=new V(0,0,1);
    const copies=[],matCache=new Map();
    scene.add(hero);hero.updateMatrixWorld(true);
    hero.traverse(m=>{
      if(!m.isMesh)return;
      const src=m.material;
      if(!matCache.has(src))matCache.set(src,finish(src));
      m.material=matCache.get(src);
    });
    // Bake three orthographic views once per leather. Each distant box then
    // needs just twelve triangles and retains its real logo, hardware and grain.
    const surfaces=[];
    for(const [x,y,z,w,h] of [[1,0,0,2.2,1.51],[0,1,0,2.59,2.2],[0,0,1,2.59,1.51]]){
      const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,24);
      const center=new V(-.205,.291,0);
      if(y)cam.up.set(1,0,0);
      cam.position.copy(center).addScaledVector(new V(x,y,z),10);cam.lookAt(center);
      const tex=new T.WebGLRenderTarget(384,Math.round(384*h/w),{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,samples:2});
      gpu.setRenderTarget(tex);gpu.render(scene,cam);gpu.setRenderTarget(null);
      surfaces.push(tex.texture)
    }
    const fieldMat=new T.ShaderMaterial({
      uniforms:{front:{value:surfaces[0]},topMap:{value:surfaces[1]},sideMap:{value:surfaces[2]},wave,dim},
      vertexShader:`
      varying vec3 local,p,N;
      void main(){
        local=position;N=normal;
        p=(instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader:`
      varying vec3 local,p,N;
      uniform sampler2D front,topMap,sideMap;
      uniform float wave,dim;
      void main(){
        vec2 uv=vec2(.5)+vec2(-local.z,local.y);
        vec3 c;
        if(N.y>.5){uv=vec2(.5)+vec2(local.z,local.x);c=texture2D(topMap,uv).rgb;}
        else if(abs(N.z)>.5){uv=vec2(.5)+local.xy;c=texture2D(sideMap,uv).rgb;}
        else c=texture2D(front,uv).rgb;
        float d=length(p.xz);
        vec2 border=min(uv,1.-uv);
        float edge=min(border.x,border.y);
        float pulse=exp(-abs(wave-d)*1.5);
        float key=exp(-d*d*.019);
        vec3 gold=vec3(1.,.72,.38);
        c*=.52+.42*key;
        c+=gold*((1.-smoothstep(.0,.012,edge))*(.12+.32*key+pulse)+pulse*.29);
        c+=gold*pow(max(0.,dot(normalize(cameraPosition-p),normalize(vec3(.58,.8,-.25)))),18.)*.145;
        c*=1.-.94*smoothstep(6.,23.,d);
        gl_FragColor=vec4(c*(1.-dim),1.);
      }`
    });
    const batch=new T.InstancedMesh(new T.BoxGeometry(),fieldMat,256);
    batch.frustumCulled=false;batch.count=0;scene.add(batch);
    copies.push([batch,new T.Matrix4().makeScale(2.59,1.5,2.19).setPosition(-.205,.29,0)]);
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
      const f=choice?980+50*smooth(0,.35,t)+51*smooth(.35,.91,t)+134*smooth(.91,1.57,t)+146*smooth(1.57,2.1,t):
        180+400*smooth(0,1.18,time)+180*smooth(1.18,2.45,time);
      const i=Math.floor(f)-150,u=f-Math.floor(f);
      const at=k=>T.MathUtils.lerp(data[k][i],data[k][i+1],u);
      const entry=smooth(0,1.15,time),focus=smooth(.14,.94,t),dive=smooth(1.55,2.08,t);
      const rise=.48*Math.sin(Math.PI*entry)+focus*.42;
      const x=choice?(choice.i-ox)*3.402:0,z=choice?(choice.j-oz)*2.985:0;
      hero.visible=!!choice||time<2.1&&ox===0&&oz===0;
      hero.position.set(x,rise,z);hero.rotation.y=.22*Math.sin(entry*Math.PI);
      const aperture=.07*smooth(.78,1.34,t)+1.88*smooth(1.34,1.89,t);
      lid.quaternion.copy(rest).premultiply(new Q().setFromAxisAngle(axis,aperture));
      cover.quaternion.copy(closed).premultiply(new Q().setFromAxisAngle(axis,-at('cover_a')*smooth(.64,.94,t)));
      camera.position.fromArray(data.cam_p[i]).lerp(new V().fromArray(data.cam_p[i+1]),u).applyMatrix4(inv);
      camera.quaternion.fromArray(data.cam_q[i]).slerp(new Q().fromArray(data.cam_q[i+1]),u).premultiply(rot);
      camera.aspect=w/h;
      const fit=home?.height||h*.27;
      camera.fov=T.MathUtils.lerp(2*Math.atan(1.09*h/(fit*8.15))*180/Math.PI,52.844,entry)-focus*Math.min(12,Math.max(-17,(w/h-.68)*26));
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const p=new V(-.15,.28+rise+.38*smooth(1.28,1.79,t),0).project(camera);
      camera.projectionMatrix.elements[8]+=p.x-((home?.x??w/2)*2/w-1)*(1-entry);
      camera.projectionMatrix.elements[9]+=p.y-(1-(home?.y??h/2)*2/h)*(1-entry)-.16*Math.sin(entry*Math.PI);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      wave.value=at('R');heat.value=(.48+level*.105)*smooth(.88,1.68,t);dim.value=focus*.86;
      ctx.fillStyle='#100c09';ctx.fillRect(0,0,w,h);
      if(home&&entry<1){ctx.globalAlpha=1-smooth(.05,.81,entry);const [a,b,W,H]=home.bounds;
        ctx.drawImage(home.bg,a,b,W,H);
        ctx.drawImage(home.bg,0,0,home.bg.width,1,a,0,W,Math.max(0,b));
        ctx.globalAlpha=1;
        const vignette=ctx.createLinearGradient(0,0,0,h);
        vignette.addColorStop(0,'#100c09dd');vignette.addColorStop(.24,'#100c0900');vignette.addColorStop(.46,'#100c09aa');vignette.addColorStop(.59,'#100c09');
        ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1}
      const [cx,cy]=point(0,-.46,0);
      glow(cx,cy,h*.93,'#c38d51',(.27+.18*focus)*entry,.69);
      glow(cx,cy,h*.57,'#ffb65c',.22*entry,.6);
      hit.length=0;let count=0;
      const tile=new T.Matrix4(),mat=new T.Matrix4();
      if(time<2.4&&!choice){
        ctx.beginPath();
        for(let l=0;l<=100;l++){
          const a=Math.PI*l/50,r=wave.value;
          const [sx,sy,sz]=point(r*Math.cos(a),-.46-r*r/140,r*Math.sin(a));
          if(sz<1)ctx.lineTo(sx,sy);else ctx.moveTo(sx,sy)
        }
        ctx.save();ctx.globalAlpha=entry*(1-smooth(5,13,wave.value));ctx.shadowColor='#ffd38a';ctx.shadowBlur=15;
        ctx.strokeStyle='#ffdc95';ctx.lineWidth=9;ctx.globalAlpha*=.28;ctx.stroke();ctx.globalAlpha*=3;ctx.lineWidth=2;ctx.stroke();ctx.restore()
      }
      for(let j=Math.round(oz)-9;j<=Math.round(oz)+9;j++)for(let k=Math.round(ox)-8;k<=Math.round(ox)+8;k++){
        const X=(k-ox)*3.402,Z=(j-oz)*2.985,r=Math.hypot(X,Z);
        const main=hero.visible&&k===(choice?.i??0)&&j===(choice?.j??0);
        if(!main&&(r>24||r>wave.value||count>=256||focus>=1))continue;
        const Y=-r*r/140,scale=main?1:smooth(-.2,2.1,wave.value-r);
        const [sx,sy,depth]=point(X,Y+.35,Z),[a,b]=point(X,Y+.35,Z+1);
        const s=Math.hypot(sx-a,sy-b);
        if(depth>1||sx<-3*s||sy<-3*s||sx>w+3*s||sy>h+3*s)continue;
        hit.push({i:k,j,x:sx,y:sy,s});
        const [gx,gy]=point(X,Y-.45,Z);
        glow(gx,gy,s*2.35,'#000000',.96*scale,.72);
        if(main)continue;
        tile.makeScale(scale,scale,scale).setPosition(X,Y-.65*(1-scale),Z);
        for(const [batch,local] of copies)batch.setMatrixAt(count,mat.multiplyMatrices(tile,local));
        count++;
      }
      for(const [batch] of copies){batch.count=count;batch.instanceMatrix.needsUpdate=true}
      gpu.render(scene,camera);ctx.drawImage(gpu.domElement,0,0,w,h);
      return {latch:point(x+1.12,rise+.39,z),left:point(x+1.1,rise+.39,z+1.04),right:point(x+1.1,rise+.39,z-1.04),core:point(x,rise+.56,z),dive}
    }
    return {draw,ground}
  });
  models.set(key,task);return task
}
