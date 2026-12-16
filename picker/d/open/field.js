/* One presentation per demo draw. The host owns the prize, balance and result UI. */
(() => {
  const TAU = Math.PI * 2, clamp = x => Math.max(0, Math.min(1,x));
  const mix = (a,b,t) => a+(b-a)*t;
  function smooth(a,b,t){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
  const out = x => 1-(1-clamp(x))**3;
  const colors = {glass:'#6a8caa',quartz:'#c88996',pearl:'#ead7bc',ruby:'#9e182b',sapphire:'#264398',emerald:'#136043',amethyst:'#623687',onyx:'#302a29',xmas:'#780d20'};
  const grades = ['classic','distinct','exceptional','epic','legendary','grail'];
  const light = ['#dfe8ff','#fff3e0','#ffd8a1','#ffbc73','#ff9e47','#ffad35'];
  const pitchX=3.402,pitchZ=2.985, fov=52.844*Math.PI/180;
  const data = new Map();
  function photo(src){
    if (!data.has(src)){
      const im=new Image();
      if(src.startsWith('dist/live/opening/'))im.fetchPriority='low';
      im.src=src;
      if(im.fetchPriority!=='low')im.decode().catch(()=>{});
      data.set(src,im);
    }
    return data.get(src);
  }
  function tint(hex,f,a=0){
    const n=parseInt(hex.slice(1),16);
    return 'rgb('+[16,8,0].map(b=>Math.round((n>>b&255)*f+a)).join(',')+')';
  }
  const prepared=new Map(),plates={};
  function warm(k){
    if(!colors[k]||prepared.has(k))return;
    prepared.set(k,import('./cinema.js?v=wave9').then(async m=>({...await m.prepare(k),sparkles:m.sparkles})).catch(e=>{console.warn('Opening fallback',e);return null}));
  }
  const warmHome=()=>warm(parent.document.body.dataset.box);
  if(!['r1','r2'].includes(new URLSearchParams(parent.location.search).get('opv'))){
    setTimeout(loadFX,1200);warmHome();new MutationObserver(warmHome).observe(parent.document.body,{attributes:true,attributeFilter:['data-box']})
  }
  function loadFX(){
    if(plates.fly)return;
    const queue=[];
    for(const [name,n] of Object.entries({mist:49,fly:44,dust:16,linger:51})){
      plates[name]=[];
      for(let i=0;i<n;i++)queue.push([name,i])
    }
    queue.sort((a,b)=>a[1]%2-b[1]%2);
    async function worker(){
      while(queue.length){
        const [name,i]=queue.shift(),im=photo('dist/live/opening/v8/'+name+'/'+String(i).padStart(3,'0')+'.webp');
        try{await im.decode();plates[name][i]=im}catch{}
      }
    }
    for(let i=0;i<5;i++)worker()
  }
  function capture(k){
    try{
      const outer=parent.document.querySelector('#room'),inner=outer.contentDocument.querySelector('#room');
      const {bg,rect}=inner.contentWindow.__web.capture(k);
      const a=outer.getBoundingClientRect(),b=inner.getBoundingClientRect(),sx=a.width/outer.offsetWidth,sy=a.height/outer.offsetHeight;
      const bounds=[a.left+b.left*sx,a.top+b.top*sy,b.width*sx,b.height*sy];
      return {bg,bounds,x:bounds[0]+(rect.x0+rect.x1)*sx/2,y:bounds[1]+(rect.y0+rect.y1)*sy/2,width:(rect.x1-rect.x0)*sx,height:(rect.y1-rect.y0)*sy}
    }catch{return null}
  }
  let previous;
  window.createField=(input,events)=>{
    previous?.();
    const calm=events.calm||events.reduced;
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});
    canvas.id='luxField';canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Drag to browse. Tap or hold a box to choose it. Enter selects the centre box.');
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:100;touch-action:none;cursor:grab;outline:0';
    document.body.appendChild(canvas);canvas.focus({preventScroll:true});
    const leather=colors[input.box.k],gold='#dfb56a';
    const start=performance.now(), marks={start,photos:[]};window.fieldMarks=marks;
    let width,height,ratio,zoom,cx,cy,dist,yaw,angle,cos,sin,ca,sa,focus,sceneTime=0;
    let ox=0,oz=0,vx=0,vz=0,id,press,holdTimer,chosen=null,held=false,ended=false,dead=false;
    let last=start,t=0,tier=5,shine=light[tier],winner,others=[],finalSrc;
    let movie,home,epoch=start,pending=false;

    const hit=[];
    let elapsed=0;
    const bench=new URLSearchParams(parent.location.search).get('uncached')==='1';
    const floor=document.createElement('canvas');
    let cached=false;
    function resize(){
      width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,1.8,Math.sqrt(2350000/(width*height)));
      canvas.width=floor.width=Math.round(width*ratio);canvas.height=floor.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);cached=false;
    }
    function camera(q){
      // A diagonal view of the lattice, then orbit into a frontal close-up of the selected cell.
      const fly=calm?Number(q>0):smooth(0,.82,q), dive=calm?0:smooth(1.63,2.38,q);
      angle=mix(.56,.39,fly)+.17*dive;yaw=mix(-.51,0,fly);
      const entry=calm?1:out(sceneTime/.74);
      dist=mix(mix(5.5,11.65,entry),Math.max(4.55,3.8*height/width),fly)-dive*1.65;
      zoom=height/(2*Math.tan(fov/2));cx=width/2;cy=height*(.465+.06*fly);
      ca=Math.cos(angle);sa=Math.sin(angle);cos=Math.cos(yaw);sin=Math.sin(yaw);
      focus=.65+.35*fly;
    }
    function project(x,y,z){
      const u=x*cos+z*sin,v=z*cos-x*sin, d=dist-v*ca-(y-focus)*sa;
      const scale=zoom/Math.max(.05,d);
      return [cx+u*scale,cy+(v*sa-(y-focus)*ca)*scale,d,scale]
    }
    function ground(x,y){
      if(movie)return movie.ground(x,y);
      const v=(y-cy)/zoom,u=(x-cx)/zoom;
      const z=(v*(dist+focus*sa)-focus*ca)/Math.max(.05,sa+v*ca);
      const X=u*(dist-z*ca+focus*sa);
      return [X*cos-z*sin,X*sin+z*cos];
    }
    function gradient(x,y,X,Y,...colors){
      const g=ctx.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
    }
    function glow(x,y,r,c,a=1,s=1){
      if(a<=0||r<=0)return;
      ctx.save();ctx.translate(x,y);ctx.scale(1,s);ctx.globalAlpha*=clamp(a);
      const g=ctx.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,c);g.addColorStop(.33,c+'85');g.addColorStop(1,c+'00');
      ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
    }
    function shape(points,fill,edge,r=0){
      ctx.beginPath();
      if(r){
        const a=points.at(-1),b=points[0];ctx.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);
        points.forEach(([x,y],i)=>{const n=points[(i+1)%points.length];ctx.arcTo(x,y,n[0],n[1],r)});
      }else points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.85;ctx.stroke()}
    }
    function stroke(a,b,color,size){
      ctx.beginPath();ctx.moveTo(...a.slice(0,2));ctx.lineTo(...b.slice(0,2));ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
    }
    function star(x,y,r,intensity){
      if(intensity<=0)return;
      ctx.save();ctx.translate(x,y);ctx.globalAlpha*=clamp(intensity);
      for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);shape([[0,-r],[r*.065,0],[0,r*.1],[-r*.065,0]],'#fff4cf')}
      ctx.restore()
    }
    function box(X,Z,lift,open,hero){
      const center=project(X,lift+.63,Z),[x,y,,s]=center;
      const P=(u,v,w)=>project(X+u,lift+v,Z+w);
      const A=1.12,B=.87,H=.84,D=.39;
      const hinge=1.72*open,c=Math.cos(hinge),sn=Math.sin(hinge);
      const L=(u,v,w)=>P(u,H+v*c+(w+B)*sn,-B+(w+B)*c-v*sn);
      const quad=(p,v,a=A,b=B)=>[p(-a,v,-b),p(a,v,-b),p(a,v,b),p(-a,v,b)];
      const l=tint(leather,.45),m=tint(leather,.83,2),hi=tint(leather,1.23,9);
      const metal=gradient(x-.17*s,y,x+.16*s,y+s*.12,'#94612c','#ffebb1','#be8945','#ffdc91','#8c5622');
      const rim='#ffe5bc49',radius=.042*s;
      const face=(p,v,h)=>[p(-A,v,B),p(A,v,B),p(A,h,B),p(-A,h,B)];
      const side=(p,v,h)=>[p(A,v,B),p(A,v,-B),p(A,h,-B),p(A,h,B)];
      if(!hero){
        const foot=P(0,0,0);
        glow(foot[0],foot[1]+s*.12,1.98*s,'#040100',.97,.56);
        glow(foot[0],foot[1]+s*.69,1.2*s,leather,.21,.65)
      }
      const top=quad(L,D),base=face(P,H,0);
      if(!open||c>0){
        if(open)shape(top,hi,rim,radius);
      }
      if(open){
        shape(quad(L,0),m,rim,radius);
        shape(quad(L,.002,A-.095,B-.105),gradient(x,y-2*s,x,y,l,'#1a0e09'),rim,radius);
      }
      if(sin<-.001)shape(side(P,H,0),gradient(x,y,x+s,y+s,m,l),rim,radius);
      shape(base,gradient(x-s,y-s*.1,x+s,y+s*.4,m,leather,l),rim,radius);
      if(open){
        shape(quad(P,H),hi,rim,radius);shape(quad(P,H+.005,A-.09,B-.09),'#180f0c','#c89c6d',radius);
      }
      if(sin<-.001)shape(side(L,D,.018),l,rim,radius);
      shape(face(L,D,.018),gradient(x-s,y,x+s,y,hi,leather,m),rim,radius);
      if(!open){
        shape(top,gradient(x-s,y-s,x+s,y+.4*s,hi,tint(leather,1.02,6),m),rim,radius);
        shape(quad(L,D+.002,A-.07,B-.065),'#00000000','#ffe2ad30',radius);
        ctx.save();let o=L(0,D+.006,0),right=L(1,D+.006,0),down=L(0,D+.006,1);
        ctx.transform((right[0]-o[0])/100,(right[1]-o[1])/100,(down[0]-o[0])/100,(down[1]-o[1])/100,o[0],o[1]);
        ctx.fillStyle='#ffdda5';ctx.textAlign='center';ctx.font='16px Georgia';ctx.fillText('L U X   B O X',0,6);ctx.restore();
      }
      const cap=(p,u,v,w,h)=>shape([p(u,v,B+.01),p(u+w,v,B+.01),p(u+w,v-h,B+.01),p(u,v-h,B+.01)],metal,'#4e311a80',s*.012);
      for(let k of [-1,1]){
        cap(L,k*A,D,-k*.126,.095);cap(P,k*A,.09,-k*.126,.09);
        if(!open)stroke(L(k*A,D,B),L(k*A,D,B-.16),'#eac88a',Math.max(1,s*.026))
      }
      cap(P,-.142,H,.284,.255);cap(L,-.14,.21,.28,.21);
      const lock=P(0,H-.104,B+.02);
      ctx.fillStyle='#482b17';ctx.beginPath();ctx.arc(lock[0],lock[1],s*.024,0,TAU);ctx.fill();
      if(hero&&!calm){
        const q=t, latch=smooth(.42,.66,q)*(1-smooth(.91,1.15,q)),crack=smooth(.77,1.1,q)*(1-smooth(1.56,1.92,q));
        const pulse=.55+.45*Math.sin((q-.92)*TAU*3/.65);
        ctx.save();ctx.globalCompositeOperation='lighter';
        glow(lock[0],lock[1],s*.4,shine,latch);star(lock[0],lock[1],s*.24,latch);
        if(crack){
          stroke(P(-A,H,B),P(A,H,B),shine,1+s*.027*crack);
          glow(x,lock[1]-.1*s,s*1.4,shine,crack*(.3+.64*pulse),.105);
        }
        ctx.restore();
      }
      return {x,y,s}
    }
    function background(){
      const settling=chosen&&t<.84, sliding=press||Math.abs(vx)+Math.abs(vz)>.001;
      if(!bench&&cached&&!settling&&!sliding){
        ctx.drawImage(floor,0,0,width,height);return;
      }
      const sky=height*.24;
      ctx.fillStyle=gradient(0,0,0,height,'#20120c','#734621','#3e2719','#170f0c','#0c0909');
      ctx.fillRect(0,0,width,height);glow(cx,sky,width*.63,'#e4b46a',.54,.48);
      const tiles=[];hit.length=0;
      const ex=Math.round(ox),ez=Math.round(oz);
      for(let j=ez-13;j<=ez+13;j++)for(let i=ex-12;i<=ex+12;i++){
        if(chosen&&i===chosen.i&&j===chosen.j)continue;
        const X=(i-ox)*pitchX,Z=(j-oz)*pitchZ,[x,y,d,s]=project(X,.64,Z);
        if(d>34||d<1.6||x<-2*s||x>width+2*s||y<-2*s||y>height+2*s)continue;
        tiles.push({i,j,X,Z,d,x,y,s})
      }
      tiles.sort((a,b)=>b.d-a.d);
      for(const cell of tiles){
        const {X,Z,d}=cell;
        ctx.globalAlpha=1-smooth(16,34,d);
        box(X,Z,0,0,false);hit.push(cell)
      }
      ctx.globalAlpha=1;
      const shadow=ctx.createRadialGradient(cx,cy,height*.14,cx,cy,Math.max(width,height)*.59);
      shadow.addColorStop(0,'#09050600');shadow.addColorStop(1,'#090506df');
      ctx.fillStyle=shadow;ctx.fillRect(0,0,width,height);
      if(!bench&&!sliding&&!settling&&sceneTime>.75){
        floor.getContext('2d').drawImage(canvas,0,0);cached=true
      }
    }
    function pieceRect(){
      const size=Math.round(width>=1024?Math.min(576,height*.72):Math.min(368,width*.86,height*.5));
      return {left:(width-size)/2,top:height*.485-size/2,size}
    }
    const rush=[0,.058,.129,.218,.330,.472,.654,.892];
    let beats=[];
    // Preserve the latch, open lid, each watch and the final sparkle across a
    // blocked frame. Normal frames, including a fast-forward, use wall time.
    function advance(dt){
      const target=t+dt*(held?2.5:1)*(calm?1.64:1);
      const next=beats.findIndex(b=>b>t);
      if(next>=0&&target>=beats[next+1])return beats[next];
      return target;
    }
    // A soft gold sprite for motes that drift out in front of the narrow seam.
    // Sample by elapsed time so speed-up and dropped frames keep the same paths.
    const mote=document.createElement('canvas');
    mote.width=mote.height=48;
    const brush=mote.getContext('2d'),falloff=brush.createRadialGradient(24,24,0,24,24,24);
    for(const [u,c] of [[0,'#fffce2'],[.11,'#ffe9a7'],[.25,'#ffc25288'],[.58,'#ffb54525'],[1,'#ff9b2800']])
      falloff.addColorStop(u,c);
    brush.fillStyle=falloff;brush.fillRect(0,0,48,48);
    function seamDust(left,right,intensity){
      if(t<1.73||t>3.03)return;
      const span=Math.hypot(right[0]-left[0],right[1]-left[1]);
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.translate((left[0]+right[0])/2,(left[1]+right[1])/2);
      ctx.rotate(Math.atan2(right[1]-left[1],right[0]-left[0]));
      const envelope=smooth(1.73,1.93,t)*(1-smooth(2.49,3.03,t));
      for(let i=1;i<=220;i++){
        const side=i%2?1:-1,seed=(i*.618034)%1;
        const age=(t-1.73-.78*seed)/(.38+.45*((i*.3721)%1));
        if(age<0||age>=1)continue;
        const x=.096+.38*((i*.75488)%1)+age*(.02+.14*((i*.1273)%1));
        const y=age*(.045+.21*((i*.431)%1))-.17*age*age+.012*age*Math.sin(i+age*7);
        const size=span*(.012+.036*((i*.217)%1)**3);
        ctx.globalAlpha=intensity*envelope*Math.sin(Math.PI*age)**.7*(.58+.35*Math.sin(13*age+i));
        ctx.drawImage(mote,side*x*span-size/2,y*span-size/2,size,size);
      }
      ctx.restore()
    }
    function eruption({latch,left,right,core,dive}){
      if(t<.51||calm)return;
      const intensity=.38+.124*tier,l=Math.exp(-(((t-1.11)/.17)**2));
      const s=Math.min(width,height);
      seamDust(left,right,intensity);
      // Two soft lips leave the gold lock clear. The moving mist owns the gap.
      const seam=smooth(1.05,1.82,t)*(1-smooth(2.35,2.7,t));
      ctx.save();ctx.globalCompositeOperation='lighter';
      glow(latch[0],latch[1],s*.095,'#ffd57f',l*.42,.36);
      ctx.globalAlpha=seam*.65;ctx.shadowBlur=8;ctx.shadowColor='#ffc579';
      for(const end of [left,right])stroke(end,end.map((v,i)=>mix(latch[i],v,.18)),'#ffe7ac',s*.0016);
      ctx.restore();
      ctx.save();ctx.globalCompositeOperation='lighter';
      const r=s*(.21+.53*dive),a=smooth(2.52,3.38,t);
      glow(core[0],core[1],r*1.6,'#ffb869',intensity*a*.50,.65);
      glow(core[0],core[1],r,'#fff2ca',a*.54,.72);
      ctx.restore()
    }
    const masks=new Map();
    function silhouette(img){
      if(!masks.has(img)){
        const mask=document.createElement('canvas');mask.width=img.naturalWidth;mask.height=img.naturalHeight;
        const c=mask.getContext('2d');c.drawImage(img,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#27180f';c.fillRect(0,0,mask.width,mask.height);masks.set(img,mask)
      }
      return masks.get(img)
    }
    function reveal(backdropOnly=false){
      const q=t-1.48;
      const fade=smooth(1.89,2.36,q),alpha=smooth(1.81,2.14,q);
      const X=width*.5,Y=height*.485,S=pieceRect().size;
      const spin=q-2.14, n=others.length;
      const stop=calm?0:rush[n],final=spin-stop;
      const step=calm||final>=0?n:Math.max(0,rush.findLastIndex(u=>u<=spin));
      const shown=step===n?winner:others[step];
      const pulse=spin>=0&&!calm?Math.exp(-(spin-rush[step])*10):0;
      const burst=calm?0:smooth(.04,.22,final)*(1-smooth(.22,.91,final));
      if(fade){
        ctx.globalAlpha=fade;ctx.fillStyle='#080b12';ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;
      }
      ctx.save();ctx.globalCompositeOperation='lighter';
      const haze=alpha*(1-smooth(-.10,.32,final));
      glow(X,Y,S*1.45,shine,haze*.38);
      glow(X,Y,S*.84,'#fff1d2',haze*(.72+.12*pulse));
      glow(X,Y,S*.87,'#45689a',alpha*(.53+.22*burst));
      glow(X-S*.09,Y-S*.12,S*.53,'#bccfea',alpha*(.46+.16*burst),1.24);
      ctx.restore();
      if(!calm&&movie)movie.sparkles(ctx,plates,t,tier);
      if(!backdropOnly&&spin>=0&&shown?.naturalWidth){
        const scale=final>=0?1+.044*burst:.96+.04*out((spin-rush[step])/.18);
        const sz=scale*S/Math.max(shown.naturalWidth,shown.naturalHeight);
        const w=shown.naturalWidth*sz,h=shown.naturalHeight*sz;
        ctx.save();ctx.translate(X,Y);
        if(final>=0&&!calm)ctx.rotate(-.06*(1-out(final/.56)));
        if(final<0){
          ctx.globalAlpha=.72*smooth(-.02,.035,spin);ctx.filter='blur(3px)';ctx.drawImage(silhouette(shown),-w/2,-h/2,w,h);
        }else{
          ctx.drawImage(shown,-w/2,-h/2,w,h);

        }
        if(final>=0&&burst>0){
          const shineMask=silhouette(shown),c=shineMask.getContext('2d');
          const line=(final-.12)*2*shineMask.width;
          c.globalCompositeOperation='source-in';
          const strip=c.createLinearGradient(line-180,0,line+90,155);
          for(const [pos,color] of [[0,'#000'],[.47,'#8894a8'],[.59,'#fff'],[1,'#000']])strip.addColorStop(pos,color);
          c.fillStyle=strip;c.fillRect(0,0,shineMask.width,shineMask.height);
          ctx.globalCompositeOperation='screen';ctx.globalAlpha=burst*.22;
          ctx.drawImage(shineMask,-w/2,-h/2,w,h)
        }
        ctx.restore();
        if(marks.photos.at(-1)!==shown.src)marks.photos.push(shown.src);
        if(final>=0&&!marks.stop)marks.stop=performance.now();
      }
      if(final>(calm?.45:1.04)&&winner?.naturalWidth&&!ended){
        ended=true;marks.end=performance.now();events.onEnd();
      }
    }
    function choose(i,j){
      if(chosen||ended)return;
      marks.chosen=performance.now();last=marks.chosen;
      chosen={i,j,x:ox,z:oz};vx=vz=0;press=null;cached=false;canvas.style.cursor='default';
      canvas.setAttribute('aria-label','Opening your box. Hold to speed up.');
    }
    function select(x,y){
      if(movie&&!calm&&sceneTime<2.62){
        // A quick tap during the pullback commits the lone hero once the wave starts.
        pending=true;return
      }
      let best=Infinity,cell;
      for(const c of hit){
        const score=Math.hypot(x-c.x,(y-c.y)*1.14)/c.s;
        if(score<best){best=score;cell=c}
      }
      if(cell&&(movie||best<1.7))choose(cell.i,cell.j);
    }
    function down(e){
      if(ended||press)return;
      canvas.setPointerCapture(e.pointerId);
      if(chosen){held=true;return}

      const [x,z]=ground(e.clientX,e.clientY);
      press={x,z,u:e.clientX,v:e.clientY,ox,oz,id:e.pointerId,drag:false};
      vx=vz=0;canvas.style.cursor='grabbing';
      holdTimer=setTimeout(()=>{if(press&&!press.drag)select(press.u,press.v)},330)
    }
    function move(e){
      if(!press||press.id!==e.pointerId)return;
      if(movie&&!calm&&sceneTime<2.62){
        if(Math.hypot(e.clientX-press.u,e.clientY-press.v)>6){press.drag=true;clearTimeout(holdTimer)}
        return
      }
      if(!press.drag&&Math.hypot(e.clientX-press.u,e.clientY-press.v)<6)return;
      press.drag=true;clearTimeout(holdTimer);
      const [x,z]=ground(e.clientX,e.clientY);
      const a=press.ox+(press.x-x)/pitchX,b=press.oz+(press.z-z)/pitchZ;
      vx=mix(vx,Math.max(-.35,Math.min(.35,a-ox)),.45);vz=mix(vz,Math.max(-.35,Math.min(.35,b-oz)),.45);
      ox=a;oz=b;cached=false
    }
    function up(e){
      clearTimeout(holdTimer);held=false;
      if(press&&e.type==='pointerup'&&!press.drag)select(e.clientX,e.clientY);
      press=null;if(!chosen)canvas.style.cursor='grab'
    }
    function keys(e){
      if(ended||chosen)return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(movie&&!calm&&sceneTime<2.62)pending=true;else choose(Math.round(ox),Math.round(oz))}
      if((calm||sceneTime>2.62)&&e.key.startsWith('Arrow')){e.preventDefault();cached=false;ox+=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft');oz+=+(e.key==='ArrowDown')-+(e.key==='ArrowUp')}
    }
    function frame(now){
      if(dead||ended)return;
      const dt=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
      sceneTime=elapsed+=Math.min(.085,dt);
      canvas.style.opacity=calm?1:smooth(0,.46,sceneTime);
      if(pending&&!chosen&&sceneTime>=2.62)choose(Math.round(ox),Math.round(oz));
      if(chosen){
        t=advance(Math.min(.088,dt));
        if(!winner?.naturalWidth){
          if(winner && now-marks.chosen>6000){ended=true;events.onEnd();return}
          t=Math.min(3.41,t);
        }
        const k=smooth(0,.84,t);ox=mix(chosen.x,chosen.i,k);oz=mix(chosen.z,chosen.j,k);
        events.onFrame(t<2.72?960+t*40.6:1071.5+(t-2.72)*60)
      }else if(!press){
        const friction=Math.exp(-7*dt),travel=60*(1-friction)/7;
        ox+=vx*travel;oz+=vz*travel;vx*=friction;vz*=friction
      }
      if(movie&&!chosen&&sceneTime>3.82&&!press&&Math.abs(vx)+Math.abs(vz)<.0001){
        if(cached){id=requestAnimationFrame(frame);return}
        cached=true
      }
      camera(t);
      if(t<3.87){
        if(movie){
          const pose=movie.draw(ctx,calm?4:sceneTime,t*.589,chosen,ox,oz,hit,home,glow,calm?-4:tier);
          eruption(pose)
        }else background();
        if(!marks.field&&sceneTime>(movie&&!calm?2.73:.14))marks.field=now;
        if(chosen){
          const lift=.48*out(t/.68),open=smooth(1.48,1.94,t);
          if(!movie)box((chosen.i-ox)*pitchX,(chosen.j-oz)*pitchZ,lift,open,true)
        }
        if(t<.24){
          ctx.save();ctx.globalAlpha=(1-smooth(0,.24,t))*(movie&&!calm?smooth(2.64,3.20,sceneTime):1);ctx.textAlign='center';ctx.font='500 13px system-ui';
          const hint='Drag to explore  ·  Tap or hold a box';
          ctx.fillStyle='#100a08d9';ctx.beginPath();ctx.roundRect(cx-127,height-74,254,38,19);ctx.fill();
          ctx.fillStyle='#ffedcd';ctx.fillText(hint,cx,height-50);ctx.restore()
        }
      }
      if(t>=2.94)reveal();
      else if(!calm&&movie&&t>=1.7)movie.sparkles(ctx,plates,t,tier);
      if(!marks.first)marks.first=now;
      if(!ended)id=requestAnimationFrame(frame)
    }
    function dispose(){
      dead=true;cancelAnimationFrame(id);clearTimeout(holdTimer);
      window.removeEventListener('keydown',keys);window.removeEventListener('resize',resize);
      document.documentElement.classList.remove('fieldGlide');
      canvas.remove()
    }
    previous=dispose;
    canvas.onpointerdown=down;canvas.onpointermove=move;canvas.onpointerup=canvas.onpointercancel=up;
    window.addEventListener('keydown',keys);window.addEventListener('resize',resize);
    resize();warm(input.box.k);
    canvas.style.opacity=0;
    if(!calm)loadFX();
    Promise.race([prepared.get(input.box.k),new Promise(resolve=>setTimeout(resolve,6000))]).then(result=>{
      if(dead)return;
      movie=result;marks.three=!!movie;home=capture(input.box.k);marks.room=!!home;
      epoch=last=performance.now();marks.epoch=epoch;frame(epoch)
    });
    return {
      get t(){return t},pieceRect,hold(v){held=v},
      setWatch(src,grade){
        if(!src||src===finalSrc)return;
        finalSrc=src;winner=photo(src);marks.winner=winner.src;

        const label=grade.toLowerCase();
        tier=({common:0,uncommon:1,rare:2})[label]??Math.max(0,grades.indexOf(label));
        marks.grade=grade;shine=light[tier];
        const max=input.bands[0].hi,low=input.bands[0].lo;
        const pool=input.watches.filter(w=>w.v<=max&&new URL(input.img(w.i),location.href).href!==winner.src);
        const grails=pool.filter(w=>w.v>=low);
        const candidates=[...new Map((grails.length?grails:pool).map(w=>[input.img(w.i),w])).values()];
        const offset=Math.floor(Math.random()*Math.max(1,candidates.length));
        others=Array.from({length:Math.min(7,candidates.length)},(_,i)=>photo(input.img(candidates[(offset+i)%candidates.length].i)));
        if(calm)others=[];
        else beats=[1.11,2.95,...rush.slice(0,others.length+1).map(u=>3.62+u+.001),
                    3.62+rush[others.length]+.22,3.62+rush[others.length]+1.04];
      },
      release(){
        if(!ended){dispose();return}
        canvas.style.pointerEvents='none';
        // Only one watch during the glide. The client now owns the moving image.
        reveal(true);canvas.style.zIndex="1";
        // The client watch is above us. Keep its two opaque backdrops clear
        // until this canvas has faded onto the matching Holding ground.
        document.documentElement.classList.add('fieldGlide');
        document.body.style.setProperty('background-color','#101113','important');
        setTimeout(()=>document.body.style.removeProperty('background-color'),1700);
        canvas.animate([{opacity:1},{opacity:0}],{duration:calm?160:560,fill:'forwards'}).finished.then(dispose,dispose)
      }
    }
  }
})();
