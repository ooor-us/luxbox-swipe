// The light room uses the measured orbit of the original camera. Each box is
// a perspective mesh, shaded by projecting captured views onto its faces.
// A uses the two adjacent stops. B also uses three views between each pair.
const Q = new URLSearchParams(location.search);
// C uses the original window projector on the floor and perspective boxes.
// D removes the original direct illumination from the captures.
const empty=Q.get('empty')==='1';
const continuous=Q.get('ring')==='d';
const relight=continuous||Q.get('ring')==='c';
const keys = ['glass','quartz','pearl','ruby','sapphire','emerald','amethyst','onyx','xmas'];
const start = Math.max(0, keys.indexOf(Q.get('start')));
const mod = (x, n=9) => ((x % n) + n) % n;
const canvas = document.querySelector('canvas');
const fallback = () => location.replace('../room/?' + location.search.slice(1));
canvas.addEventListener('webglcontextlost', fallback);
const curve = window.ringCurve;
const centerY = curve ? (curve[16][2]+curve[16][4])/2 : 0;
const pose = d => {
  const x = Math.max(0, Math.min(32, 16+8*d)), i = Math.min(31,Math.floor(x));
  return curve[i].map((v,j) => v+(curve[i+1][j]-v)*(x-i));
};
const views = new Map(), preview = new Image();
preview.src=window.ringPreview;
function renderer() {
  const g = canvas.getContext('webgl2',{alpha:true, antialias:true,depth:false, powerPreference:'high-performance'});
  const program=g.createProgram();
  function shader(type,src) {
    const s=g.createShader(type);
    g.shaderSource(s,src); g.compileShader(s); g.attachShader(program,s);
  }
  shader(g.VERTEX_SHADER,`#version 300 es
    in vec3 point;
    uniform mat4 model, viewA, viewB;
    uniform vec4 fit;
    uniform int layer;
    uniform float lift;
    uniform mat4 projector,ground;
    uniform vec2 shadowOffset;
    uniform bool continuous;
    out vec2 floorX;
    out vec4 lightUV;
    out vec3 a,b;
    out vec2 local;
    void main(){
      vec4 v=vec4(point,1.);
      if(continuous && layer==1){
        // Bound each shadow pass to its swept footprint and penumbra.
        v.xz=vec2(-.208,0.)+.5*shadowOffset+sign(point.xz)*(vec2(2.15,1.95)+.5*abs(shadowOffset));
      }
      if(layer==0 || layer==3){
        gl_Position=vec4(point.xy,0.,1.);
        a=b=vec3((point.xy-fit.zw)/fit.xy,1.);
      }else{
        a=(viewA*v).xyw;
        b=(viewB*v).xyw;
        vec4 p=model*v;
        p.y+=lift;
        gl_Position=vec4(p.xy*fit.xy+fit.zw*p.w,0.,p.w);
      }
      local=v.xz;
      floorX=(ground*vec4(a.xy,0.,1.)).xw;
      lightUV=projector*(layer==0?vec4(a.xy,0.,1.):v);
    }`);
  shader(g.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    precision highp int;
    in vec2 floorX;
    uniform float plinth;
    uniform sampler2D first,second,slide;
    uniform vec4 sunlight;
    uniform vec2 shadowOffset;
    uniform bool continuous;
    in vec4 lightUV;
    uniform vec3 tileA,tileB;
    uniform int layer;
    uniform float blend,alpha;
    in vec3 a,b;
    in vec2 local;
    out vec4 color;
    vec2 coord(vec3 p,vec3 tile){
      vec2 uv=p.xy/p.z*vec2(.5,-.5)+.5;
      if(layer==0) uv=clamp(uv,vec2(.001),vec2(.999))*vec2(1.,792./1296.);
      else uv=(uv*vec2(2520.,1056.)+vec2(-315.,568.))/vec2(1890.,1296.);
      return tile.xy+tile.z*uv;
    }
    void main(){
      if(layer==4 || layer==5){
        if(local.x < -7.8)discard;
        float visible=1.-plinth*(1.-smoothstep(2.07,2.14,length(local+vec2(.2,0.))));
        color=vec4(layer==4?vec3(.055,.037,.023):vec3(.67,.51,.28),alpha*visible);
        return;
      }
      if(layer==1 && continuous){
        // The swept rectangle is the convex hull of the footprint and
        // the lid projected down the current light direction. Test its
        // three pairs of parallel edges, in the box's own coordinates.
        vec2 halfSize=vec2(1.285,1.077);
        vec2 q=local+vec2(.208,0.);
        float contact=length(max(abs(q)-halfSize,0.));
        vec2 r=q-.5*shadowOffset;
        vec2 axis=abs(r)-halfSize-.5*abs(shadowOffset);
        vec2 n=vec2(-shadowOffset.y,shadowOffset.x)/max(.001,length(shadowOffset));
        float side=abs(dot(n,r))-dot(abs(n),halfSize);
        float edge=max(max(axis.x,axis.y),side);
        float blur=.055+.13*contact;
        float coverage=1.-smoothstep(-blur,blur,edge);
        vec2 uv=lightUV.xy/max(lightUV.w,.001);
        float gate=1.-smoothstep(.275,.5,length(uv-.5));
        float beam=dot(texture(slide,uv).rgb,vec3(.3,.5,.2))*gate;
        float shade=.68*exp(-contact*contact*21.);
        shade+=(1.-shade)*coverage*(.12+.48*beam)*sunlight.w;
        color=vec4(.025,.013,.008,alpha*shade);return;
      }
      if(layer==1){
        vec2 d=max(abs(local+vec2(.21,0.))-vec2(1.19,1.),0.);
        vec2 farEdge=max(abs(local+vec2(.21,0.)-shadowOffset)-vec2(1.19,1.),0.);
        float shade=.73*exp(-dot(d,d)*16.)+.28*sunlight.w*exp(-dot(farEdge,farEdge)*6.);
        float feather=1.-smoothstep(.76,1.,max(abs(local.x+.2)/2.2,abs(local.y)/2.));
        color=vec4(.025,.013,.008,alpha*min(.82,shade)*feather);return;
      }
      float opacity=alpha;
      if(layer==3){
        vec2 v=abs((a.xy*vec2(1260.,-528.)+vec2(0.,52.))/vec2(935.,248.));
        opacity*=1.-smoothstep(.76,.99,max(v.x,v.y));
        if(opacity<.001)discard;
      }
      vec3 c=texture(first,coord(a,tileA)).rgb;
      if(blend>0.)c=mix(c,texture(second,coord(b,tileB)).rgb,blend);
      if((layer==2 || layer==0) && sunlight.w>0. && lightUV.w>0.){
        vec2 uv=lightUV.xy/lightUV.w;
        float gate=1.-smoothstep(.275,.5,length(uv-.5));
        vec3 key=texture(slide,uv).rgb*gate;
        if(layer==0){
          // The same projector hits the floor. Keep the distant wall and
          // near decorations out of the lit area.
          float pool=smoothstep(.02,.25,gate);
          if(continuous){
            float x=floorX.x/max(.0001,floorX.y);
            float floorMask=smoothstep(-7.8,-7.3,x)*(1.-smoothstep(1.8,3.4,x));
            c+=floorMask*key*(.22+.24*c)*(1.-.62*c);
          }
          else c+=sunlight.w*pool*(key*.29-.075)*(c+.15)*(1.-.55*c);
          color=vec4(c,opacity);return;
        }
        // The studio colour is already in the leather. Replace some of its
        // brightness with the projected window, retaining the grain in shade.
        vec3 lit=c*.73+(c*.82+vec3(.11,.092,.075))*key*sunlight.rgb;
        if(continuous)lit=c+(c*.49+vec3(.119,.106,.094))*key*sunlight.rgb*(1.-c*.5);
        lit=min(lit,c+(1.-c)*.64);
        c=mix(c,lit,sunlight.w);
      }
      color=vec4(c,opacity);
    }`);
  g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program)+g.getAttachedShaders(program).map(s=>g.getShaderInfoLog(s)).join(' '));
  g.useProgram(program);
  const u=Object.fromEntries(['ground','plinth','continuous','projector','slide','sunlight','shadowOffset','first','second','model','viewA','viewB','fit','tileA','tileB','layer','lift','blend','alpha'].map(k=>[k,g.getUniformLocation(program,k)]));
  g.uniform1i(u.continuous,continuous?1:0);
  g.uniform1i(u.slide,2);g.uniform1i(u.second,1); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  const vertices=[];
  function quad(a,b,c,d){vertices.push(...a,...b,...c,...a,...c,...d)}
  quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]);
  quad([-2.4,-.452,-2],[2,-.452,-2],[2,-.452,2],[-2.4,-.452,2]);
  const v=Array.from({length:8},(_,i)=>[i&1?1.078:-1.494,i&2?1.016:-.451,i&4?1.077:-1.077]);
  for(const face of [[1,3,7,5],[2,3,7,6],[0,1,3,2],[4,5,7,6]])quad(...face.map(i=>v[i]));
  // A shallow raised clasp has its own parallax. Keep a single material
  // coordinate per vertex across the front, including the bevels.
  const front=vertices.length/3;
  const zs=[-1.077,-.19,-.135,.135,.19,1.077], ys=[-.451,-.01,.035,.555,.61,1.016];
  const corner=(y,z)=>[1.078+(y>=2&&y<=3&&z>=2&&z<=3?.119:0),ys[y],zs[z]];
  for(let y=0;y<5;y++)for(let z=0;z<5;z++)
    quad(corner(y,z),corner(y+1,z),corner(y+1,z+1),corner(y,z+1));
  // The brass inlay from room.js is fixed in world space. Keep it
  // underneath every box and shadow, including the first preview.
  const track=vertices.length/3, segments=256;
  function annulus(width){
    const at=(i,r)=>[-6+r*Math.cos(i*2*Math.PI/segments),-.449,r*Math.sin(i*2*Math.PI/segments)];
    for(let i=0;i<segments;i++)quad(at(i,6-width),at(i,6+width),at(i+1,6+width),at(i+1,6-width));
  }
  if(continuous){annulus(.05);annulus(.016)}

  const vao=g.createVertexArray();
  g.bindVertexArray(vao);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER,new Float32Array(vertices),g.STATIC_DRAW);
  const loc=g.getAttribLocation(program,'point');
  g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc,3,g.FLOAT,false,0,0);
  function texture(img){
    const t=g.createTexture();
    g.bindTexture(g.TEXTURE_2D,t);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
    return t;
  }
  function bind(i,unit,mat){
    const key=mod(i,72), t=views.get(key), k=key/8;
    g.activeTexture(g.TEXTURE0+unit);
    g.bindTexture(g.TEXTURE_2D,t||views.get(-1));
    g.uniform3fv(unit?u.tileB:u.tileA,t?[0,0,1]:[k%3/3,Math.floor(k/3)/3,1/3]);
    if(mat)g.uniformMatrix4fv(unit?u.viewB:u.viewA,false,mat.slice(5));
  }
  function draw(layer,offset,count,alpha,mix=0){
    g.uniform1i(u.layer,layer);g.uniform1f(u.alpha,alpha);g.uniform1f(u.blend,mix);
    g.drawArrays(g.TRIANGLES,offset,count);
  }
  let updateSun,arrival=0,lastStop=start;
  // At shallow angles the front occludes the entire side. Test the
  // projected edge instead of selecting a side just from swipe direction.
  function visibleSide(m,d){
    const z=d>0?1.077:-1.077;
    const x=v=>(m[5]*v+m[13]*z+m[17])/(m[8]*v+m[16]*z+m[20]);
    return (x(1.078)-x(-1.494))*Math.sign(d)>0;
  }
  function render(p,lift,blank=false){
    const dpr=Math.min(devicePixelRatio,1.5,3400/innerWidth);
    const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.viewport(0,0,w,h)}
    const sun=updateSun?.(p);
    g.bindVertexArray(vao);
    g.useProgram(program);
    g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);
    g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
    if(sun){
      g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,sun.map);sun.floor();
    }
    const {x,y,s}=fit;
    g.uniform4f(u.fit,2520*s/innerWidth,1056*s/innerHeight,2*x/innerWidth-1,1-2*(y+(528-centerY)*s)/innerHeight);
    const step=detail?2:8, a=Math.floor(p*8/step)*step,b=a+step,t=(p*8-a)/step;
    bind(a,0);bind(b,1);draw(0,0,6,1,t);
    if(continuous){
      g.uniformMatrix4fv(u.model,false,curve[16].slice(5));
      g.uniform1f(u.lift,0);
      const christmas=Math.max(0,1-Math.abs(mod(p-8+4)-4));
      g.uniform1f(u.plinth,christmas*christmas*(3-2*christmas));
      draw(4,track,segments*6,.86);
      draw(5,track+segments*6,segments*6,.83);
    }
    const items=empty||blank?[]:boxes(p).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
    for(const o of items){
      g.uniformMatrix4fv(u.model,false,o.pose.slice(5));
      if(sun)sun.light(o,0);
      g.uniform1f(u.lift,0); draw(1,6,6,o.pose[0]);
    }
    for(const o of items){
      const {i,d,pose:m}=o;
      g.uniformMatrix4fv(u.model,false,m.slice(5));
      g.uniform1f(u.lift,Math.abs(d)<.5?lift:0);
      // A face seen edge-on has no usable photograph at that stop. Use its
      // nearest unobstructed view instead, also for the rear neighbours.
      const source=(idx,unit,side)=>{
        let offset=i-idx/8;
        if(Math.abs(offset)>1 || (side && offset===0))offset=Math.sign(d);
        bind((i-offset)*8,unit,pose(offset));
      };
      if(relight){
        // Keep one head-on view across the centre. Ease into the matching
        // oblique material only after the clasp has passed the hero position.
        source(i*8,0,false);
        source((i-Math.sign(d))*8,1,false);
        const turn=Math.min(1,Math.max(0,(Math.abs(d)-.55)/.45));
        const edge=turn*turn*(3-2*turn);
        if(sun)sun.light(o,1);
        draw(2,front,150,m[0],edge);
        if(sun)sun.light(o,2);
        draw(2,18,6,m[0],edge);
        if(visibleSide(m,d)){
          source((i-Math.sign(d))*8,0,true);
          if(sun)sun.light(o,3);
          draw(2,d>0?30:24,6,m[0]);
        }
        continue;
      }
      source(a,0,false);source(b,1,false);
      draw(2,12,12,m[0],t);
      if(Math.abs(d)>.001){
        source(a,0,true);source(b,1,true);
        draw(2,d>0?30:24,6,m[0],t);
      }
    }
    // Restore the original captured contact and reflection at rest.
    // During the last 4% the lock still travels about 20 camera pixels.
    // C waits for subpixel alignment before restoring the contact plate.
    const rest=1-Math.min(1,Math.abs(p-Math.round(p))*(relight?1400:24)+Math.abs(lift)*(relight?500:40));
    if(!continuous && rest){bind(Math.round(p)*8,0);draw(3,0,6,rest*(1-(state.pulse||0)))}
    g.bindVertexArray(null);
    composite?.(w,h,dpr);
  }
  async function installSun(T,renderer){
    const [{createKeyLight},{THEMES},{boxes}]=await Promise.all([
      import('./light.js'),import('./themes.js'),fetch('boxes.json').then(r=>r.json())]);
    const suns=keys.map(k=>THEMES[boxes.find(b=>b.key===k).theme].sun);
    const key=await createKeyLight(renderer,new T.Scene(),null,{size:256,suns});
    const {spot}=key;
    // The central pose has identity world transform. Undo its camera
    // transform to recover the other poses in the original room coordinates.
    const inverse=new T.Matrix4().fromArray(curve[16],5).invert();
    // Replace clip depth with signed height above the floor, then
    // unproject (screen x, screen y, height=0, 1) onto that plane.
    const floor=new T.Matrix4().fromArray(curve[16],5);
    for(const [i,v] of [0,1,0,.451].entries())floor.elements[4*i+2]=v;
    floor.invert();
    const world=new T.Matrix4(),projection=new T.Matrix4(),direction=new T.Vector3();
    const normal=new T.Vector3();
    const smooth=x=>x*x*(3-2*x);
    updateSun=p=>{
      const now=performance.now(),stop=Math.round(p),off=Math.abs(p-stop);
      if(off>.05)arrival=0;
      if(!continuous&&off<.01&&stop!==lastStop){lastStop=stop;arrival=now}
      const t=arrival?Math.min(1,(now-arrival)/900):1;
      const pulse=smooth(t<.28?t/.28:(1-t)/.72);
      state.arriving=t<1;state.pulse=pulse;
      renderer.resetState();
      key.update(p,now/1000);
      spot.updateMatrixWorld();spot.target.updateMatrixWorld();spot.shadow.updateMatrices(spot);
      direction.subVectors(spot.position,spot.target.position).normalize();
      const strength=continuous?1:Math.min(1,off*7)+pulse*.38;
      const map=renderer.properties.get(key.rt.texture).__webglTexture;
      renderer.resetState();
      return {map,floor(){
        g.uniformMatrix4fv(u.ground,false,floor.elements);
        projection.multiplyMatrices(spot.shadow.matrix,floor);
        g.uniformMatrix4fv(u.projector,false,projection.elements);
        g.uniform4f(u.sunlight,0,0,0,strength);
      },light(o,face){
        world.fromArray(o.pose,5).premultiply(inverse);
        projection.multiplyMatrices(spot.shadow.matrix,world);
        g.uniformMatrix4fv(u.projector,false,projection.elements);
        if(!face){
          const m=world.elements;
          const scale=continuous?-1.467/Math.max(.32,direction.y):-1.15;
          g.uniform2f(u.shadowOffset,scale*(direction.x*m[0]+direction.z*m[2]),scale*(direction.x*m[8]+direction.z*m[10]));
        }
        normal.set(+(face===1),+(face===2),face===3?Math.sign(o.d):0).transformDirection(world);
        const gain=Math.max(0,normal.dot(direction))*(continuous?1.55:1.08);
        g.uniform4f(u.sunlight,gain,gain,gain,strength);
      }};
    };
    state.sun=true;dirty=true;
  }
  let composite;
  async function frost(){
    const [THREE,{createWinFrost}]=await Promise.all([import('three'),import('./winfrost.js')]);
    const renderer=new THREE.WebGLRenderer({canvas,context:g});
    // The light renderer already outputs display colours. Feed this frame to
    // the same post-tone pass as the full room, including its worker and snow.
    if(relight && Q.get('sun')!=='0')installSun(THREE,renderer).catch(e=>console.warn('Window unavailable',e));
    if(Q.get('ice')==='0')return;
    const tone={finish(target){
      if(!target)return;
      renderer.initRenderTarget(target);
      renderer.copyFramebufferToTexture(target.texture);
    }};
    const size=()=>renderer.setDrawingBufferSize(innerWidth,innerHeight,canvas.width/innerWidth);
    size();
    const wf=createWinFrost({renderer,tone,Q,reducedMotion:()=>reduced,
      growth:()=>Math.max(0,1-Math.abs(mod(position-8+4)-4)),
      nav:()=>({goal:mod(api.target()),k:8,drag:mode==='drag'})});
    window.__wf=wf;
    let width=canvas.width,height=canvas.height;
    composite=(w,h)=>{
      if(w!==width||h!==height){size();width=w;height=h}
      renderer.resetState();
      tone.finish();
    };
    dirty=true;
  }
  return {texture,render,frost};
}
const fit={x:innerWidth/2,y:innerHeight/2,s:innerHeight/1056};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let detail=false, position=start, goal=start, velocity=0, omega=14, mode='rest';
let held=false, visible=true, dirty=true, previous=0, lastInput=0, hop=-1e4;
const state=window.__ring={frames:[],marks:[],variant:Q.get('ring')};
function boxes(p){
  const first=Math.floor(p)-1, out=[];
  for(let i=first;i<=first+3;i++){
    const d=i-p,m=pose(d);
    if(m[0]<.002)continue;
    out.push({i,k:mod(i),d,pose:m,hero:i===Math.round(p),
      x0:fit.x+(m[1]-1260)*fit.s,y0:fit.y+(m[2]-centerY)*fit.s,
      x1:fit.x+(m[3]-1260)*fit.s,y1:fit.y+(m[4]-centerY)*fit.s});
  }
  return out;
}
function input(){lastInput=performance.now();dirty=true}
function jump(p){position=goal=p;velocity=0;mode='rest';input()}
function spring(p,v,w){input();if(reduced)return jump(p);goal=p;velocity=v;omega=w;mode='spring'}
function pulse(){if(!reduced){input();hop=lastInput}}
const api={
  ring:true,aspect:(curve?.[16][3]-curve?.[16][1])/240,ready:()=>!!state.preview, count:9,
  fit(x,y,h){Object.assign(fit,{x,y,s:h/240});dirty=true},
  boxRect:()=>boxes(Math.round(position)).find(b=>b.hero),
  boxRects:()=>boxes(position),
  hero:()=>mod(Math.round(position)),pos:()=>position,target:()=>mode==='drag'?Math.round(position):goal,
  mode:()=>mode,moving:()=>mode!=='rest',seek:jump,hold(v){held=v;input()},
  pick(x,y){return boxes(position).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d)).find(b=>x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)?.k??-1},
  setVisible(v){visible=v;dirty=true},kick(){dirty=true},hop:pulse,tap:pulse,
  go(k,opt={}){const base=Math.round(api.target()),to=base+mod(k-base+4)-4;
    if(opt.jump)return jump(to);
    if(Math.abs(to-position)>1.5)position=to-Math.sign(to-position)*.3;
    spring(to,0,14)},
  drag(dx){input();mode='drag';position+=dx},
  release(v=0,to=null){spring(to??Math.round(position+Math.max(-.6,Math.min(.6,v*.18))),Math.max(-3,Math.min(3,v)),Math.sqrt(90))}
};
function mark(name){
  state[name]=performance.now();state.marks.push([name,state[name]]);
  dispatchEvent(new CustomEvent('ring:'+name));
}
async function boot(){
  const gl=renderer();
  await preview.decode();
  views.set(-1,gl.texture(preview));
  gl.render(position,0);mark('preview');
  api.capture=k=>{
    const i=keys.indexOf(k);if(i<0)return;
    if(api.hero()!==i||mode!=='rest')jump(i);
    const bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;
    gl.render(position,0,true);bg.getContext('2d').drawImage(canvas,0,0);gl.render(position,0);
    return {bg,rect:api.boxRect()};
  };
  window.__web=api;
  if(relight||Q.get('ice')!=='0')gl.frost().catch(err=>console.warn('Frost unavailable',err));
  function tick(now){
    if(state.handoff)return;
    requestAnimationFrame(tick);
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
    if(!visible)return;
    if(mode==='drag'&&now-lastInput>(held?8000:300))api.release();
    if(mode==='spring'){
      const x=position-goal,b=velocity+omega*x,e=Math.exp(-omega*dt);
      position=goal+(x+b*dt)*e;velocity=(velocity-omega*b*dt)*e;
      if(Math.abs(position-goal)<.0002&&Math.abs(velocity)<.002){position=goal;mode='rest'}
      dirty=true;
    }
    const phase=Math.min(1,Math.max(0,(now-hop)/420));
    if(!dirty&&!state.arriving&&phase===1&&(!window.__wf || (api.hero()!==8 && !window.__wf.growth)))return;
    gl.render(position,.085*Math.sin(phase*Math.PI));
    dirty=phase<1;
    if(window.__ds)state.frames.push([performance.timeOrigin+performance.now(),position]);
  }
  requestAnimationFrame(tick);
  addEventListener('resize',()=>{dirty=true});
  const stops=[0,1,-1,2,-2,3,-3,4,-4].map(d=>mod(start+d)*8);
  async function load(list){
    const worker=async()=>{
      while(list.length){
        const i=list.shift();
        // Refresh the Christmas plates without invalidating the other rooms.
        const version=continuous && i>=56?'?v=2':'';
        const img=new Image();
        img.src=window.ringDir+i+(Q.get('wide')==='1'?'.avif':'.webp')+version;
        await img.decode();await new Promise(requestAnimationFrame);
        views.set(i,gl.texture(img));dirty=true;
      }
    };
    await Promise.all([worker(),worker()]);
  }
  if(empty){await load([start*8]);mark('stops');mark('complete');return}
  await load([start*8]);await load(stops.filter(i=>i!==start*8));mark('stops');
  window.__roomAll=true;
  if(mode==='rest')await new Promise(resolve=>{
    const check=()=>mode==='rest'&&position===start?setTimeout(check,400):resolve();check()
  });
  if(Q.get('ring')!=='a'){
    await load(stops.flatMap(i=>[i+2,i+4,i+6]));
    detail=true;dirty=true;
  }
  mark('complete');
  if(Q.get('ring')==='hybrid')await handoff();
}
boot().catch(err=>{console.warn('Ring assets unavailable',err);if(!state.preview)fallback()});
// Optional full renderer. Stay on the light ring through a continuous lap.
// Never replace a held drag or change the selection to the loader's start box.
async function handoff(){
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  const idle=ms=>visible&&!held&&mode==='rest'&&!document.hidden&&performance.now()-lastInput>ms;
  while(!idle(5000))await delay(200);
  mark('loading');
  const q=new URLSearchParams(location.search);
  q.delete('ring');q.set('start',keys[api.hero()]);
  const frame=document.createElement('iframe');
  frame.title='Live room';
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0;transition:opacity .4s';
  frame.src='./?'+q;
  document.body.append(frame);
  while(!frame.contentWindow.__roomAll){
    if(performance.now()-state.loading>90000){frame.remove();return}
    await delay(200);
  }
  const live=frame.contentWindow.__web;
  for(;;){
    while(!idle(1100))await delay(150);
    const chosen=api.hero(), before=lastInput;
    live.go(chosen,{jump:true});live.holdMotion(true);
    let {x,y,s}=fit,fov=32;
    for(let i=0;i<7;i++){
      live.setFrame({x,y,fov});live.kick(.4);
      await delay(100);
      if(!idle(800)||lastInput!==before)break;
      const r=live.boxRect();
      if(!r)continue;
      const k=(r.y1-r.y0)/(240*s),dx=fit.x-(r.x0+r.x1)/2,dy=fit.y-(r.y0+r.y1)/2;
      if(Math.abs(k-1)<.005&&Math.abs(dx)<1&&Math.abs(dy)<1)break;
      fov=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*k);
      x+=dx;y+=dy;
    }
    if(!idle(800)||lastInput!==before||s!==fit.s||live.hero()!==chosen)continue;
    if(!parent.__page?.adopt?.(api,live,fov)){frame.remove();return}
    mark('handoff');window.__web=live;window.__roomAll=true;
    frame.style.opacity='1';
    await delay(450);live.holdMotion(false);canvas.remove();views.clear();
    return;
  }
}
