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
      const im=new Image();im.src=src; im.decode().catch(()=>{});
      data.set(src,im);
    }
    return data.get(src);
  }
  function tint(hex,f,a=0){
    const n=parseInt(hex.slice(1),16);
    return 'rgb('+[16,8,0].map(b=>Math.round((n>>b&255)*f+a)).join(',')+')';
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
    const hit=[],dust=Array.from({length:210},(_,i)=>({
      a:i*2.39996,r:Math.sqrt((i*73%211)/211),speed:.3+(i*59%173)/170,phase:i*4.113,
      size:.45+(i*11%31)/24,star:i%11===0
    }));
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
    const rush=[0,.092,.203,.342,.521,.764,1.095,1.568];
    let beats=[];
    // Preserve the latch, open lid, each watch and the final sparkle across a
    // blocked frame. Normal frames, including a fast-forward, use wall time.
    function advance(dt){
      const target=t+dt*(held?2.5:1)*(calm?1.64:1);
      const next=beats.findIndex(b=>b>t);
      if(next>=0&&target>=beats[next+1])return beats[next];
      return target;
    }
    function reveal(backdropOnly=false){
      const q=t, strength=.46+.105*tier, flare=1.63;
      const fade=smooth(1.46,2.38,q),alpha=smooth(1.54,1.96,q);
      const X=width*.5,Y=height*.485,S=pieceRect().size;
      const spin=q-2.14, n=others.length;
      const stop=calm?0:rush[n],final=spin-stop;
      const step=calm||final>=0?n:Math.max(0,rush.findLastIndex(u=>u<=spin));
      const shown=step===n?winner:others[step];
      const pulse=spin>=0&&!calm?Math.exp(-(spin-rush[step])*10):0;
      const burst=calm?0:smooth(.04,.22,final)*(1-smooth(.22,.91,final));
      const hotness=calm?0:Math.exp(-((q-flare-.13)**2)/.022);
      if(fade){
        ctx.globalAlpha=fade;ctx.fillStyle='#100b09';ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;
      }
      ctx.save();ctx.globalCompositeOperation='lighter';
      glow(X,Y,Math.max(width,height)*.69,shine,alpha*(.24+.17*strength));
      glow(X,Y,S*.87,shine,(.37+.17*pulse+.26*burst)*alpha);
      glow(X,Y,S*.54,'#fff0c1',strength*(1-smooth(1.95,2.5,q))*alpha);
      if(!calm&&alpha){
        ctx.save();ctx.translate(X,Y);ctx.rotate(.1*q);
        for(let i=0;i<38;i++){
          ctx.rotate(TAU/38);
          const len=S*(.49+.44*Math.sin(i*37)**2+burst*.42);
          ctx.globalAlpha=(.048+.036*Math.cos(i*13))*(alpha+burst*1.95)*strength;
          shape([[0,0],[-len*.065,-len],[len*.016,-len]],gradient(0,0,0,-len,'#fffade',shine+'00'))
        }
        ctx.restore();
        for(const p of dust){
          const radius=S*(.08+p.r*(.32+.54*out((q-1.6)*p.speed))+.08*burst);
          const a=p.a+.08*q*p.speed,x=X+radius*Math.cos(a)*1.34,y=Y+radius*Math.sin(a)-.04*S*(q-2)*p.speed;
          const glint=(.5+.5*Math.sin(q*5*p.speed+p.phase))**4;
          ctx.globalAlpha=alpha*strength*(.2+.8*glint);
          ctx.fillStyle=p.star?'#fffae9':shine;ctx.fillRect(x,y,p.size,p.size);
          if(p.star)star(x,y,p.size*(4+6*glint),glint);
        }
      }
      ctx.restore();
      if(hotness>.01)glow(X,Y,S*1.4,'#ffecb3',strength*hotness,.64);
      if(!backdropOnly&&spin>=0&&shown?.naturalWidth){
        const scale=final>=0?1+.09*burst:.83+.14*out((spin-rush[step])/.18);
        const sz=scale*S/Math.max(shown.naturalWidth,shown.naturalHeight);
        const w=shown.naturalWidth*sz,h=shown.naturalHeight*sz;
        ctx.save();ctx.translate(X,Y);
        if(final>=0&&!calm)ctx.rotate(-.16*(1-out(final/.56)));
        ctx.drawImage(shown,-w/2,-h/2,w,h);
        if(final>=0&&burst>0){
          const line=(final-.34)*w*2;
          ctx.globalCompositeOperation='screen';
          glow(line,-line*.55,w*.32,'#fff7de',burst*.5,.34);
          star(w*.21,-h*.26,S*.18,burst);
          star(-w*.27,h*.17,S*.06,burst*.85)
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
      let best=Infinity,cell;
      for(const c of hit){
        const score=Math.hypot(x-c.x,(y-c.y)*1.14)/c.s;
        if(score<best){best=score;cell=c}
      }
      if(cell&&best<1.7)choose(cell.i,cell.j);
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
      if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(Math.round(ox),Math.round(oz))}
      if(e.key.startsWith('Arrow')){e.preventDefault();cached=false;ox+=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft');oz+=+(e.key==='ArrowDown')-+(e.key==='ArrowUp')}
    }
    function frame(now){
      if(dead||ended)return;
      const dt=Math.max(0,(now-last)/1000);last=now;
      sceneTime=(now-start)/1000;
      if(chosen){
        t=advance(dt);
        if(!winner?.naturalWidth){
          if(winner && now-marks.chosen>6000){ended=true;events.onEnd();return}
          t=Math.min(1.98,t);
        }
        const k=smooth(0,.66,t);ox=mix(chosen.x,chosen.i,k);oz=mix(chosen.z,chosen.j,k);
        events.onFrame(t<1.6?960+t*69:1071.5+(t-1.6)*84)
      }else if(!press){
        ox+=vx*dt*60;oz+=vz*dt*60;vx*=Math.exp(-7*dt);vz*=Math.exp(-7*dt)
      }
      camera(t);
      if(t<2.39){
        background();
        if(!marks.field&&sceneTime>.14)marks.field=now;
        if(chosen){
          const lift=.48*out(t/.68),open=smooth(1.48,1.94,t);
          box((chosen.i-ox)*pitchX,(chosen.j-oz)*pitchZ,lift,open,true)
        }else{
          ctx.save();ctx.textAlign='center';ctx.font='500 13px system-ui';
          const hint='Drag to explore  ·  Tap or hold a box';
          ctx.fillStyle='#100a08d9';ctx.beginPath();ctx.roundRect(cx-127,height-74,254,38,19);ctx.fill();
          ctx.fillStyle='#ffedcd';ctx.fillText(hint,cx,height-50);ctx.restore()
        }
      }
      if(t>=1.46)reveal();
      if(!marks.first)marks.first=now;
      if(!ended)id=requestAnimationFrame(frame)
    }
    function dispose(){
      dead=true;cancelAnimationFrame(id);clearTimeout(holdTimer);
      window.removeEventListener('keydown',keys);window.removeEventListener('resize',resize);
      canvas.remove()
    }
    previous=dispose;
    canvas.onpointerdown=down;canvas.onpointermove=move;canvas.onpointerup=canvas.onpointercancel=up;
    window.addEventListener('keydown',keys);window.addEventListener('resize',resize);
    resize();frame(start);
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
        const candidates=grails.length?grails:pool;
        const offset=Math.floor(Math.random()*Math.max(1,candidates.length));
        others=Array.from({length:Math.min(7,candidates.length)},(_,i)=>photo(input.img(candidates[(offset+i)%candidates.length].i)));
        if(calm)others=[];
        else beats=[.94,1.74,...rush.slice(0,others.length+1).map(u=>2.14+u+.001),
                    2.14+rush[others.length]+.22,2.14+rush[others.length]+1.04];
      },
      release(){
        if(!ended){dispose();return}
        canvas.style.pointerEvents='none';
        // Only one watch during the glide. The client now owns the moving image.
        reveal(true);canvas.style.zIndex="1";
        document.body.style.setProperty('background-color','#180f0b','important');
        setTimeout(()=>document.body.style.removeProperty('background-color'),1700);
        canvas.animate([{opacity:1},{opacity:0}],{duration:calm?160:560,fill:'forwards'}).finished.then(dispose,dispose)
      }
    }
  }
})();
