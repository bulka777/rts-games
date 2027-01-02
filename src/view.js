/* view.js: draws the game and handles touch, mouse and menus. Like the engine, it names no world. */
{
'use strict';
const $=i=>document.getElementById(i),{Game,check,N}=RTS,T=THREE,col=Models.col;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),hx=c=>/^#[0-9a-f]{3,8}$/i.test(c)?c:'#888888';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const store={get(k){try{return localStorage.getItem('ws:'+k)}catch{return null}},set(k,v){try{v===null?localStorage.removeItem('ws:'+k):localStorage.setItem('ws:'+k,v)}catch{}}};
let FILES=[]; /* read from worlds/index.json */
const text={},worlds={};let order=[],cur=null,fac=null,hero=null,level='easy',game=null,live=false,paused=false,speed=1,mute=store.get('mute')==='1';

/* ---------- stage ---------- */
const canvas=$('c'),R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});let ratio=Math.min(devicePixelRatio||1,2);R.setPixelRatio(ratio);
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,1,160),hemi=new T.HemisphereLight('#fff','#444',.75),sun=new T.DirectionalLight('#fff',1);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:5,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
scene.add(hemi,sun,sun.target);scene.fog=new T.Fog('#888',30,90);scene.background=new T.Color();
const look={x:14,y:42,d:27},view={x:14,y:42,d:27};
const land=new T.Group(),folk=new T.Group();scene.add(land,folk);
const flat=(g,o)=>{g.rotateX(-Math.PI/2);return new T.MeshBasicMaterial({transparent:true,depthWrite:false,...o})};
const pool=(g,m,n,order=1)=>{const i=new T.InstancedMesh(g,m,n);i.setColorAt(0,new T.Color());i.count=0;i.frustumCulled=false;i.renderOrder=order;i.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(i);i.n=0;return i};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.7,'rgba(255,255,255,.34)');g.addColorStop(.97,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const dg=new T.CircleGeometry(1,20),rg=new T.RingGeometry(.86,1.06,28),lg=new T.PlaneGeometry(2,2);
const discs=pool(dg,flat(dg,{opacity:.42}),160),rings=pool(rg,flat(rg,{}),160,3),lights=pool(lg,flat(lg,{map:glowTex,opacity:.5,blending:T.AdditiveBlending,fog:false}),60),waves=pool(rg,flat(rg,{opacity:.75,fog:false}),40,3);
const bg=new T.PlaneGeometry(1,1),bars=pool(bg,new T.MeshBasicMaterial({depthTest:false,transparent:true,fog:false}),700,9);
const shots=pool(new T.IcosahedronGeometry(.13,0),new T.MeshBasicMaterial({fog:false}),700),bits=pool(new T.OctahedronGeometry(.13,0),new T.MeshBasicMaterial({}),420);
const D=new T.Object3D(),K=new T.Color();
const put=(p,x,y,z,sx,sy,sz,c,q)=>{if(p.n>=p.instanceMatrix.count)return;D.position.set(x,y,z);D.scale.set(sx,sy,sz);if(q)D.quaternion.copy(q);else D.quaternion.set(0,0,0,1);D.updateMatrix();p.setMatrixAt(p.n,D.matrix);p.setColorAt(p.n,c);p.n++};
const pools=[discs,rings,lights,waves,bars,shots,bits];
const colors=new Map(),C=c=>{let k=colors.get(c);if(!k)colors.set(c,k=col(hx(c)));return k};

/* ---------- land ---------- */
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const BIG=112;
function buildLand(){
  while(land.children.length){const o=land.children.pop();o.geometry?.dispose();if(o.material?.map)o.material.map.dispose();if(o.material&&![Models.lit,Models.glow,Models.litI,Models.glowI].includes(o.material))o.material.dispose()}
  const L=game.pack.look,r=mul(11),cv=document.createElement('canvas'),S=cv.width=cv.height=1536,k=S/BIG,o=(BIG-N)/2,x=cv.getContext('2d'),X=v=>(v+o)*k;
  x.fillStyle=L.ground;x.fillRect(0,0,S,S);
  const blot=(px,py,rad,c,a)=>{const g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,c+Math.round(a*255).toString(16).padStart(2,'0'));g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(px-rad,py-rad,rad*2,rad*2)};
  for(let i=0;i<170;i++)blot(r()*S,r()*S,40+r()*150,i%3?L.ground2:Models.dk(L.ground,-.3),.28+r()*.3);
  x.lineCap='round';for(const[w,a]of Array.from({length:16},(_,i)=>[6.4-i*.38,.055])){x.globalAlpha=a;x.strokeStyle=L.path;x.lineWidth=w*k;x.beginPath();x.moveTo(X(11),X(45));x.bezierCurveTo(X(16),X(24),X(40),X(32),X(45),X(11));x.stroke()}x.globalAlpha=1;
  game.home.forEach(h=>{blot(X(h[0]),X(h[1]),9*k,L.path,.95);blot(X(h[0]),X(h[1]),6*k,L.path,.8)});game.nodes.forEach(n=>blot(X(n.x),X(n.y),2.4*k,L.path,.8));
  for(let c=0;c<N*N;c++)if(game.blocked[c]===1)blot(X(c%N+.5),X((c/N|0)+.5),1.7*k,Models.dk(L.rock,-.35),.6);
  for(let i=0;i<5200;i++){x.fillStyle=r()<.5?Models.dk(L.ground2,.25)+'55':Models.dk(L.ground,-.4)+'55';x.fillRect(r()*S,r()*S,1+r()*3,1+r()*3)}
  const im=x.getImageData(0,0,S,S),q=im.data;for(let i=0;i<q.length;i+=4){const n=(r()-.5)*13;q[i]+=n;q[i+1]+=n;q[i+2]+=n}x.putImageData(im,0,0);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
  const g=new T.PlaneGeometry(BIG,BIG,64,64);g.rotateX(-Math.PI/2);g.translate(N/2,0,N/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i),out=Math.max(0,-a,-b,a-N,b-N);if(out>0)p.setY(i,Math.min(9,out*.45)*(.55+.45*Math.sin(a*.37+b*.21)+.4*Math.sin(b*.5-a*.13))+out*.06)}g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tx}));m.receiveShadow=true;land.add(m);
  const scatter=(model,list,shadow)=>{if(!list.length)return;const ge=Models.geo(model,'#888888');for(const[gg,mat]of[[ge.body,Models.litI],[ge.glow,Models.glowI]]){if(!gg)continue;const im=new T.InstancedMesh(gg.clone(),mat,list.length);im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;list.forEach((q,i)=>{D.position.set(q[0],q[3]||0,q[1]);D.rotation.set(0,q[4],0);D.scale.set(q[2],q[2]*(q[5]||1),q[2]);D.updateMatrix();im.setMatrixAt(i,D.matrix)});land.add(im)}};
  const A=[],B=[];for(let c=0;c<N*N;c++)if(game.blocked[c]===1)(r()<.6?A:B).push([c%N+.5+(r()-.5)*.3,(c/N|0)+.5+(r()-.5)*.3,.85+r()*.45,0,r()*6,.8+r()*1.1]);
  for(let i=0;i<110;i++){const a=r()*6.283,d=N*.56+r()*16,px=N/2+Math.cos(a)*d*1.15,py=N/2+Math.sin(a)*d*1.15;if(px>-1&&py>-1&&px<N+1&&py<N+1)continue;(i%2?A:B).push([px,py,1.6+r()*2.6,0,r()*6,1+r()])}
  scatter({kit:'rock',color:L.rock},A,true);scatter({kit:'crag',color:L.rock},B,true);
  for(const[kit,n]of L.decor||[]){const l=[];for(let i=0;i<n*1.5;i++){const a=r()*N,b=r()*N;if(game.blocked[game.cell(a,b)]||game.home.some(h=>Math.hypot(h[0]-a,h[1]-b)<5))continue;l.push([a,b,.9+r()*1.1,0,r()*6])}scatter({kit,color:L.ground2,rock:L.rock},l,false)}
}
/* ---------- units, buildings and resources on stage ---------- */
const bodies=new Map();
function body(e){
  let o=bodies.get(e.id);const team=e.side<0?'#888888':game.sides[e.side].f.color;
  if(o&&o.side!==e.side){folk.remove(o);o=null}
  if(!o){const d=e.kind==='node'?game.pack.resources[e.type]:e.d;o=Models.mesh(d.model,team);o.side=e.side;
    if(e.kind==='unit')o.base=d.scale||1.16;else if(e.kind==='building'){o.base=1;o.rotation.y=e.side?-.5:.5;if(e.size===4)o.rotation.y*=.6}else{o.base=.9+(e.id*37%10)/25;o.rotation.y=e.id*1.7}
    folk.add(o);bodies.set(e.id,o)}return o}
const parts=[],ripples=[];
const burst=(x,y,z,c,n,s=3,up=3)=>{for(let i=0;i<n&&parts.length<400;i++){const a=Math.random()*6.283,q=Math.random()*s;parts.push({x,y,z,vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:up*(.4+Math.random()),t:0,l:.5+Math.random()*.5,c:C(c),s:.6+Math.random()*1.1})}};
const ripple=(x,z,r,c,l=.6)=>ripples.push({x,z,r,c:C(c),t:0,l});
const FLY=2.5,mood={sky:new T.Color(),fog:new T.Color(),light:new T.Color(),power:1,near:1};let clock=0;
function setMood(k){const L=game.pack.look,ev=game.events.find(e=>e.on),E=ev?.d.look||{};const g=(a,b)=>mood[a].lerp(C(b),k);g('sky',E.sky||L.sky);g('fog',E.fog||L.fog);g('light',E.light||L.light);mood.power=lerp(mood.power,E.power||L.power||1,k);mood.near=lerp(mood.near,E.near||1,k);
  scene.background.copy(mood.fog).lerp(mood.sky,.5);scene.fog.color.copy(scene.background);sun.color.copy(mood.light);sun.intensity=mood.power;hemi.color.copy(mood.sky).lerp(K.set('#ffffff'),.55);hemi.groundColor.copy(C(L.shade||'#445'));hemi.intensity=.72;
  scene.fog.near=view.d*(.95+.25*mood.near);scene.fog.far=view.d*(1.5+1.5*mood.near)+10}
const sel=new Set();
/* Every figure of one kind is drawn in a single batch, so hundreds stay cheap. */
const batches=new Map(),troops=new Map(),fallen=[];
function batch(model,team){const k=JSON.stringify(model)+team;let b=batches.get(k);if(!b){const g=Models.geo(model,team);b={n:0,l:[]};for(const[gg,m]of[[g.body,Models.litI],[g.glow,Models.glowI]])if(gg){const i=new T.InstancedMesh(gg,m,240);i.frustumCulled=false;i.castShadow=m===Models.litI;i.receiveShadow=i.castShadow;i.instanceMatrix.setUsage(T.DynamicDrawUsage);i.count=0;folk.add(i);b.l.push(i)}batches.set(k,b)}return b}
const figure=(b,x,y,z,rx,ry,rz,sx,sy=sx)=>{if(b.n>=240)return;D.position.set(x,y,z);D.rotation.set(rx,ry,rz,'YXZ');D.scale.set(sx,sy,sx);D.updateMatrix();for(const i of b.l)i.setMatrixAt(b.n,D.matrix);b.n++};
/* Detailed models move by themselves: each has its own skeleton and animations. */
const rigs=new Map(),dying=[];const dropRig=r=>{folk.remove(r.object);r.dispose()};
function rigFor(e,team){let r=rigs.get(e.id);if(!r){r=Rigs.make(e.d.model.file,team,R);if(!r)return null;r.swing=e.swing;r.acd=e.acd;folk.add(r.object);rigs.set(e.id,r)}return r}
const clearTroops=()=>{rigs.forEach(dropRig);rigs.clear();dying.splice(0).forEach(dropRig);batches.forEach(b=>b.l.forEach(i=>{folk.remove(i);i.dispose?.()}));batches.clear();troops.clear();fallen.length=0};
/* Where figure i of n stands inside its squad, by formation. */
function slot(i,n,r,form){if(n===1)return[0,0];if(form==='wedge'){let row=0,k=i;while(k>row){k-=row+1;row++}const rows=Math.ceil((Math.sqrt(8*n+1)-1)/2),g=r*1.75/rows;return[(k-row/2)*g*1.15,(rows-1)/2*g-row*g]}
  const w=n<4?n:Math.ceil(n/2),row=i/w|0,inRow=Math.min(w,n-row*w),k=i-row*w,rows=Math.ceil(n/w),g=Math.min(1.5,r*2/w)*(form==='loose'?1.35:1);const j=form==='loose'?Math.sin(i*7.3)*.2:0;return[(k-(inRow-1)/2)*g+j,((rows-1)/2-row)*Math.max(g,.62)+j]}
function draw(al,dt){
  clock+=dt;const seen=new Set(),now=game.time-(1-al)*.1;pools.forEach(p=>p.n=0);const q=cam.quaternion;
  const bar=(x,y,z,w,f,c,sh)=>{put(bars,x,y,z,w+.12,.24,1,C('#0a0a10'),q);put(bars,x,y,z,w,.13,1,C('#3a3a44'),q);D.position.set(-(1-f)*w/2,0,.01).applyQuaternion(q);const a=D.position.x,b=D.position.y,d=D.position.z;put(bars,x+a,y+b,z+d,w*f,.13,1,c,q);if(sh>0){D.position.set(-(1-sh)*w/2,.14,.01).applyQuaternion(q);put(bars,x+D.position.x,y+D.position.y,z+D.position.z,w*sh,.09,1,C('#9fe6ff'),q)}};
  for(const b of batches.values())b.n=0;
  for(const e of game.units){seen.add(e.id);const x=lerp(e.px,e.x,al),z=lerp(e.py,e.y,al),f=game.sides[e.side].f,n=game.alive(e),B=batch(e.d.model,f.color),acc=C(game.pack.look.accent),hero=e.d.unique,bs=(e.d.scale||1)*(hero?1.28:e.size===1?1.16:e.size===2?.98:e.size===3?.84:.74);
    let T0=troops.get(e.id);if(!T0||T0.length<n){const old=T0||[];T0=Array.from({length:n},(_,i)=>{if(old[i])return old[i];const s=slot(i,n,e.r,e.form);return{x:x+s[0],z:z+s[1],f:e.face,w:0}});troops.set(e.id,T0)}
    while(T0.length>n){const q=T0.pop();if(fallen.length<70)fallen.push({b:B,x:q.x,z:q.z,f:q.f,s:bs,t:0,y:e.d.fly?FLY:0});if(!e.gone)burst(q.x,.6,q.z,f.color,4,2,2.5)}
    let y=0;if(e.drop){const t=(now-e.drop)/.55;if(t<1)y=(1-t)*26;else if(!e.landed){e.landed=true;burst(x,.2,z,'#cfd8e0',14,4,2);ripple(x,z,1.8,f.color)}}
    const since=game.time-e.swing,busy=since<1.1&&!e.moving,close=busy&&e.d.attack&&e.d.attack.range<=1.6&&n>1,sn=Math.sin(e.face),cs=Math.cos(e.face),hit=game.time-e.hurt<.12;
    const rig=n===1&&Rigs.ready(e.d.model.file)?rigFor(e,f.color):null;
    for(let i=0;i<n;i++){const m=T0[i],s=slot(i,n,e.r,e.form),fw=s[1]+(close?.55+.3*Math.sin(clock*5+i*2):0),tx=x+s[0]*cs+fw*sn,tz=z-s[0]*sn+fw*cs,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz);
      if(d>4||n===1){m.x=tx;m.z=tz}else{const st=Math.min(d,(e.d.speed*1.5+d*3)*dt);if(d>.001){m.x+=dx/d*st;m.z+=dz/d*st}}
      const go=e.moving||d>.12;m.w=lerp(m.w,go?1:0,Math.min(1,dt*10));const want=go&&d>.3&&!busy?Math.atan2(dx,dz):e.face;let a=want-m.f;a=Math.atan2(Math.sin(a),Math.cos(a));m.f+=a*Math.min(1,dt*9);
      const ph=clock*e.d.speed*4.6+i*1.9+e.id,walk=Math.sin(ph)*m.w,sw=clamp(1-Math.abs(since-(i%4)*.07)/.24,0,1),fy=e.d.fly?FLY+Math.sin(clock*2.6+i*1.7+e.id)*.2+(i%3)*.22:0,sc=bs*(hit&&i===0?1.1:1);
      if(rig){const o=rig.object;o.position.set(m.x,y+(e.d.fly?FLY:0),m.z);o.rotation.y=m.f;o.scale.setScalar(bs);
        if(e.acd>rig.acd+1)rig.play('cast');else if(e.swing>rig.swing&&!rig.once)rig.play('attack');rig.acd=e.acd;rig.swing=e.swing;rig.loop(e.moving?'move':'idle');rig.update(dt*speed);continue}
      figure(B,m.x,y+fy+Math.abs(walk)*.1*bs,m.z,sw*(e.d.attack?.42:.2)+m.w*.07,m.f,walk*.08,sc)}
    const st=e.states?.[0],tint=st?C(game.pack.states[st].color):C(f.color),on=sel.has(e.id),r=e.r*(n>1?1.12:1.25);
    put(discs,x,.05,z,r,1,r,tint);if(hero)put(rings,x,.07,z,r*1.12,1,r*1.12,C(f.color));if(on)put(rings,x,.08,z,r*1.2,1,r*1.2,acc);
    if(e.carry)put(bits,x,y+(e.d.fly?FLY:0)+1.75*bs+.3,z,1.9,1.9,1.9,C(game.pack.resources[e.carry.res].color));
    if(on||e.hp<e.max*.995||hero)bar(x,y+(e.d.fly?FLY+1.2:hero?3.1:e.size===2?2.5:1.95),z,hero?1.7:e.r>.8?1.5:1,clamp(e.hp/e.max,0,1),C(f.color),e.d.shield&&!e.m.noShield?e.sh/e.d.shield.max:0)}
  for(let i=fallen.length;i--;){const q=fallen[i];q.t+=dt;if(q.t>1.5){fallen.splice(i,1);continue}figure(q.b,q.x,Math.max(.1,q.y-q.t*q.t*9)-Math.max(0,q.t-1)*1.4,q.z,-Math.min(1.5,q.t*6),q.f,0,q.s)}
  for(const b of batches.values())for(const i of b.l){i.count=b.n;i.instanceMatrix.needsUpdate=true}
  for(const id of troops.keys())if(!seen.has(id))troops.delete(id);
  for(const[id,r]of rigs)if(!seen.has(id)){rigs.delete(id);if(r.play('fall',true)){r.t=0;dying.push(r)}else dropRig(r)}
  for(let i=dying.length;i--;){const r=dying[i];r.t+=dt;r.update(dt);if(r.t>2)r.object.position.y-=dt*1.5;if(r.t>3.2){dying.splice(i,1);dropRig(r)}}
  for(const e of game.buildings){seen.add(e.id);const o=body(e),f=game.sides[e.side].f,g=e.prog<1?.15+.85*e.prog:1;o.position.set(e.x,0,e.y);o.scale.set(1,g,1);if(e.prog<1&&Math.random()<dt*5)burst(e.x+(Math.random()-.5)*e.size,g*1.5,e.y+(Math.random()-.5)*e.size,game.pack.look.path,1,1,2);
    if(e.hp<e.max*.5&&e.prog>=1&&Math.random()<dt*9)burst(e.x+(Math.random()-.5)*e.size*.6,1.8,e.y,Math.random()<.5?'#ff9a3c':'#55505a',1,.6,3.4);
    if(sel.has(e.id)){put(rings,e.x,.09,e.y,e.r*1.3,1,e.r*1.3,C(game.pack.look.accent));if(e.rally&&e.side===0){const t=clock%1;put(rings,e.rally[0],.09,e.rally[1],.35+t*.5,1,.35+t*.5,C(game.pack.look.accent))}}
    if(e.prog<1)bar(e.x,e.size*.9+.6,e.y,e.size*.7,e.prog,C(game.pack.look.accent));else if(sel.has(e.id)||e.hp<e.max*.995)bar(e.x,e.size*1.15+.7,e.y,e.size*.7,clamp(e.hp/e.max,0,1),C(f.color))}
  for(const n of game.nodes){seen.add(n.id);const o=body(n),s=o.base*(.55+.45*n.amount/n.max);o.position.set(n.x,0,n.y);o.scale.setScalar(s)}
  for(const[id,o]of bodies)if(!seen.has(id)){folk.remove(o);bodies.delete(id)}
  const ev=game.events.find(e=>e.on||e.warned);if(ev){const far=ev.d.affects?.find(a=>a.farFrom!==undefined);for(const e of[...game.units,...game.buildings]){const a=e.d.aura;let r=a?.protects&&(e.kind==='unit'||e.prog>=1)?a.radius:0;if(far&&e.kind==='building'&&e.prog>=1)r=far.farFrom;if(r)put(lights,e.x,.07,e.y,r,1,r,C(far?game.sides[e.side].f.color:'#c98a3c'))}}
  for(const s of game.shots){const d=Math.hypot(s.t.x-s.x,s.t.y-s.y),t=1-clamp(d/(s.d0||1),0,1),y=lerp(s.z,s.t.d?.fly?FLY:s.t.kind==='building'?1.2:.9,t)+Math.sin(t*3.14)*s.arc,k=s.splash?1.9:1;const n=Math.min(s.n||1,5),vx=(s.t.x-s.sx)/(s.d0||1),vz=(s.t.y-s.sy)/(s.d0||1);for(let i=0;i<n;i++){const o=(i-(n-1)/2)*.34,b=Math.sin(i*5.1)*.3,px=s.x-vz*o+vx*b,pz=s.y+vx*o+vz*b,q=n>1?k*.75:k;put(shots,px,y,pz,q,q,q,C(s.c));put(shots,px-vx*.3,y,pz-vz*.3,q*.6,q*.6,q*.6,C(s.c))}}
  for(let i=parts.length;i--;){const p=parts[i];p.t+=dt;if(p.t>p.l){parts.splice(i,1);continue}p.vy-=9*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(.05,p.y+p.vy*dt);const s=p.s*(1-p.t/p.l);put(bits,p.x,p.y,p.z,s,s,s,p.c)}
  for(let i=ripples.length;i--;){const p=ripples[i];p.t+=dt;if(p.t>p.l){ripples.splice(i,1);continue}const r=p.r*Math.sqrt(p.t/p.l);put(waves,p.x,.1,p.z,r,1,r,K.copy(p.c))}
  if(ghost){const ok=game.canPlace(0,ghost.type,...ghost.at);ghost.o.position.set(ghost.at[0],.02,ghost.at[1]);put(rings,ghost.at[0],.1,ghost.at[1],ghost.r,1,ghost.r,C(ok?'#8dff9a':'#ff5a4a'))}
  pools.forEach(p=>{p.count=p.n;p.instanceMatrix.needsUpdate=true;p.instanceColor.needsUpdate=true});
}
function aim(dt){
  const k=1-Math.pow(.0005,dt);view.x=lerp(view.x,look.x,k);view.y=lerp(view.y,look.y,k);view.d=lerp(view.d,look.d,k);const a=live?0:calm?.3:Math.sin(clock*.07)*.5+.2;
  cam.position.set(view.x+Math.sin(a)*view.d*.6,view.d*.8,view.y+Math.cos(a)*view.d*.6);cam.lookAt(view.x,0,view.y);cam.updateMatrixWorld();
  sun.target.position.set(view.x,0,view.y);sun.position.set(view.x-16,34,view.y+12)}
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?46:36;cam.clearViewOffset();if(!live){if(w<760)cam.setViewOffset(w,h,0,h*.3,w,h);else cam.setViewOffset(w,h,-215,0,w,h)}else cam.setViewOffset(w,h,0,Math.min(70,h*.08),w,h);cam.updateProjectionMatrix()}
addEventListener('resize',size);

/* ---------- sound: a few synthesised blips ---------- */
let ac=null,last={};const beep=(f,l=.08,v=.05,type='triangle',to=f)=>{if(mute||!ac||ac.state!=='running')return;const k=type+(f|0),t=ac.currentTime;if(last[k]>t-.07)return;last[k]=t;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+l)};
const near=f=>Math.abs(f.x-view.x)<view.d*.8&&Math.abs(f.y-view.y)<view.d*.8;
function effects(){
  const P=game.pack;for(const f of game.fx){
    if(f.k==='slash'&&near(f)){burst(f.x,1,f.y,'#fff1d0',2,2,2);if(live)beep(190+Math.random()*60,.05,.025,'square',90)}
    else if(f.k==='shoot'&&near(f)&&live)beep(620+Math.random()*120,.06,.015,'sawtooth',260);
    else if(f.k==='impact'&&near(f))burst(f.x,1,f.y,f.c,2,2,1.5);
    else if(f.k==='boom'&&near(f)){burst(f.x,.6,f.y,f.c,9,4,4);ripple(f.x,f.y,1.4,f.c,.35)}
    else if(f.k==='level'){ripple(f.x,f.y,2.6,'#ffffff',.9);burst(f.x,1.4,f.y,P.look.accent,22,3,6);if(live&&f.side===0){note(`${f.name} is now level ${f.lv}`);beep(520,.4,.07,'triangle',1040)}}
    else if(f.k==='merge')burst(f.x,.8,f.y,P.look.accent,10,2,3);
    else if(f.k==='die'){if(near(f)){burst(f.x,.8,f.y,f.c,f.big?34:9,f.big?6:3,f.big?7:4);if(f.big)ripple(f.x,f.y,4,'#ffffff')}if(live)beep(f.big?90:140,f.big?.6:.16,f.big?.14:.03,'sawtooth',40)}
    else if(f.k==='cast'){ripple(f.x,f.y,f.r,f.c,.7);ripple(f.x,f.y,f.r*.6,f.c,.9);burst(f.x,1,f.y,f.c,20,6,5);if(live)beep(330,.5,.08,'triangle',880)}
    else if(f.k==='puff')burst(f.x,.5,f.y,f.c,14,3,5);
    else if(f.k==='sway'){ripple(f.x,f.y,2,f.c,.9);burst(f.x,1.5,f.y,f.c,16,2,5);if(live)note(f.side===0?`${f.name} joined your side`:`Your ${f.name} switched sides`)}
    if(!live)continue;
    if(f.k==='say')say(f.who,f.text);else if(f.k==='warn'){say(f.ev.d.name,f.ev.d.warnText||'Coming soon.');beep(220,.7,.1,'sine',330)}else if(f.k==='event'){say(f.ev.d.name,f.ev.d.text||'It has begun.');beep(110,1.2,.14,'sawtooth',70)}
    else if(f.k==='alarm'){note('Your base is under attack');beep(440,.4,.1,'square',330)}
    else if(f.k==='built'&&f.b.side===0){note(`${f.b.d.name} is finished`);beep(520,.2,.07,'triangle',780);ui=true}
    else if(f.k==='trained'&&f.side===0){beep(660,.1,.04);ui=true;if(f.u.d.unique)note(`${f.u.d.name} has arrived`)}
    else if(f.k==='research'&&f.side===0){note(`${f.name} is ready`);beep(700,.3,.06,'triangle',1050);ui=true}
    else if(f.k==='over')finish(f.win)}
  game.fx.length=0}

/* ---------- pictures for the buttons, drawn from the same models ---------- */
const pics=new Map();let PR=null,PS,PC;
function pic(model,team){const fine=Rigs.ready(model.file),k=JSON.stringify(model)+team+fine;if(pics.has(k))return pics.get(k);
  if(!PR){PR=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});PR.setSize(128,136);PR.outputEncoding=T.sRGBEncoding;PS=new T.Scene();PC=new T.PerspectiveCamera(26,128/136,.1,60);const s=new T.DirectionalLight('#fff3dd',1.25);s.position.set(-3,6,5);PS.add(new T.HemisphereLight('#ffffff','#5a5a70',.95),s)}
  const o=fine?Rigs.make(model.file,team,PR).object:Models.mesh(model,team);o.rotation.y=.55;PS.add(o);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),d=Math.max(s.y,s.x*.9,s.z*.8)*2.35+.5;PC.position.set(c.x,c.y+d*.38,c.z+d*.92);PC.lookAt(c);PR.render(PS,PC);const u=PR.domElement.toDataURL();PS.remove(o);pics.set(k,u);return u}

/* ---------- controls ---------- */
const ray=new T.Raycaster(),V=new T.Vector3(),V2=new T.Vector2();
const ground=(px,py)=>{V2.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(V2,cam);const o=ray.ray,t=-o.origin.y/o.direction.y;return[clamp(o.origin.x+o.direction.x*t,1,N-1),clamp(o.origin.z+o.direction.z*t,1,N-1)]};
const screen=(x,y,z)=>{V.set(x,y,z).project(cam);return[(V.x+1)/2*innerWidth,(1-V.y)/2*innerHeight]};
let ghost=null,boxMode=false,ui=true;
function hitTest(px,py){let b=null,bd=34;for(const u of game.units){const s=screen(u.x,(u.d.fly?FLY:0)+.9,u.y),d=Math.hypot(s[0]-px,s[1]-py)-(u.side===0?0:3);if(d<bd){bd=d;b=u}}if(b)return b;
  const g=ground(px,py);for(const e of game.buildings){const s=screen(e.x,e.size*.45,e.y);if(Math.hypot(g[0]-e.x,g[1]-e.y)<e.r*1.1||Math.hypot(s[0]-px,s[1]-py)<e.size*9)return e}
  for(const n of game.nodes){const s=screen(n.x,.8,n.y);if(Math.hypot(s[0]-px,s[1]-py)<26)return n}return null}
const mine=()=>[...sel].map(i=>game.byId.get(i)).filter(e=>e&&e.side===0),pick=l=>{sel.clear();l.forEach(e=>sel.add(e.id));ghostOff();ui=true;if(l.length)beep(480,.06,.04)};
const ghostOff=()=>{if(ghost){scene.remove(ghost.o);ghost=null;ui=true}};
function command(px,py){const s=mine(),us=s.filter(e=>e.kind==='unit'),[x,y]=ground(px,py),h=hitTest(px,py);
  if(ghost){ghost.at=game.snap(ghost.type,0,x,y);const w=us.filter(u=>u.d.gather),why=game.place(0,ghost.type,x,y,w);if(why)note(why);else{beep(300,.15,.07,'triangle',200);ghostOff()}return}
  if(us.length){if(h&&h.side===1){game.order(us,{t:'attack',id:h.id});ripple(h.x,h.y,h.r*1.6,'#ff5a4a');beep(260,.1,.06,'square')}
    else if(h&&h.kind==='node'){game.order(us,{t:'gather',id:h.id});ripple(h.x,h.y,1.3,'#ffffff');beep(400,.08,.05)}
    else if(h&&h.side===0&&h.kind==='building'&&us.some(u=>u.d.gather)&&(h.prog<1||h.hp<h.max))game.order(us.filter(u=>u.d.gather),{t:'build',id:h.id});
    else{game.order(us,{t:'amove',x,y});ripple(x,y,1.1,game.pack.look.accent);beep(360,.08,.05)}return}
  const b=s.find(e=>e.kind==='building'&&e.d.trains);if(b){b.rally=[x,y];ripple(x,y,1,game.pack.look.accent);note(b.d.drop?'Landing zone set':'New units will gather here')}}
let tapT=0,tapId=0;
function tap(px,py){if(ghost)return command(px,py);const h=hitTest(px,py),s=mine();
  if(h&&h.side===0){const w=s.filter(u=>u.d.gather&&u.kind==='unit');if(h.kind==='building'&&w.length&&w.length===s.length&&(h.prog<1||h.hp<h.max*.99))return command(px,py);
    const t=performance.now();if(h.kind==='unit'&&t-tapT<380&&tapId===h.type)pick(game.units.filter(u=>u.side===0&&u.type===h.type&&onScreen(u)));else if(sel.size===1&&sel.has(h.id))pick([]);else pick([h]);tapT=t;tapId=h.type;return}
  if(s.length)command(px,py)}
const onScreen=u=>{const s=screen(u.x,0,u.y);return s[0]>0&&s[1]>0&&s[0]<innerWidth&&s[1]<innerHeight};
const pts=new Map();let drag=null,pinch=0;
const showBox=(a,b,c,d)=>{const e=$('box').style;$('box').hidden=false;e.left=Math.min(a,c)+'px';e.top=Math.min(b,d)+'px';e.width=Math.abs(a-c)+'px';e.height=Math.abs(b-d)+'px'};
canvas.addEventListener('pointerdown',e=>{if(!live||paused)return;canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);drag=null;$('box').hidden=true;return}
  drag={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,mode:e.button===2?'order':boxMode||(e.pointerType==='mouse'&&e.button===0)?'box':'pan'}});
canvas.addEventListener('pointermove',e=>{if(!live)return;if(ghost&&e.pointerType==='mouse')ghost.at=game.snap(ghost.type,0,...ground(e.clientX,e.clientY));if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);look.d=clamp(look.d*pinch/d,13,52);view.d=look.d;pinch=d;return}
  if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;drag.moved=true;
  if(drag.mode==='box')showBox(drag.x,drag.y,e.clientX,e.clientY);else if(drag.mode==='pan'){const a=ground(drag.lx,drag.ly),b=ground(e.clientX,e.clientY);look.x=clamp(look.x+a[0]-b[0],3,N-3);look.y=clamp(look.y+a[1]-b[1],3,N-1);view.x=look.x;view.y=look.y;aim(0)}drag.lx=e.clientX;drag.ly=e.clientY});
const up=e=>{const d=drag;pts.delete(e.pointerId);if(pts.size||!d){if(!pts.size)drag=null;return}drag=null;$('box').hidden=true;if(e.type==='pointercancel')return;
  if(d.mode==='order')return command(e.clientX,e.clientY);if(!d.moved)return tap(e.clientX,e.clientY);
  if(d.mode==='box'){const x0=Math.min(d.x,e.clientX),x1=Math.max(d.x,e.clientX),y0=Math.min(d.y,e.clientY),y1=Math.max(d.y,e.clientY);let l=game.units.filter(u=>{const s=screen(u.x,(u.d.fly?FLY:0)+.6,u.y);return u.side===0&&s[0]>x0&&s[0]<x1&&s[1]>y0&&s[1]<y1});if(l.some(u=>!u.d.gather))l=l.filter(u=>!u.d.gather);pick(l);boxMode=false;ui=true}};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{if(live){e.preventDefault();look.d=clamp(look.d*(1+Math.sign(e.deltaY)*.1),13,52)}},{passive:false});
const keys=new Set();addEventListener('keydown',e=>{if(!live||e.target.tagName==='TEXTAREA')return;keys.add(e.key);if(e.key==='Escape'){if(ghost)ghostOff();else if(sel.size)pick([]);else pause(!paused)}});addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());
const mini=$('mini'),mx=mini.getContext('2d');const jump=e=>{const r=mini.getBoundingClientRect();look.x=clamp((e.clientX-r.left)/r.width*N,3,N-3);look.y=clamp((e.clientY-r.top)/r.height*N,3,N-3)};
mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);jump(e)});mini.addEventListener('pointermove',e=>{if(e.buttons)jump(e)});
function drawMini(){const S=224/N,L=game.pack.look;mx.fillStyle=L.ground;mx.fillRect(0,0,224,224);mx.fillStyle=L.rock;for(let c=0;c<N*N;c++)if(game.blocked[c]===1)mx.fillRect(c%N*S,(c/N|0)*S,S+.5,S+.5);
  for(const n of game.nodes){mx.fillStyle=hx(game.pack.resources[n.type].color);mx.fillRect(n.x*S-4,n.y*S-4,8,8)}for(const b of game.buildings){mx.fillStyle='#000';mx.fillRect((b.x-b.r)*S-2,(b.y-b.r)*S-2,b.size*S+4,b.size*S+4);mx.fillStyle=hx(game.sides[b.side].f.color);mx.fillRect((b.x-b.r)*S,(b.y-b.r)*S,b.size*S,b.size*S)}
  for(const u of game.units){mx.fillStyle=hx(game.sides[u.side].f.color);mx.beginPath();mx.arc(u.x*S,u.y*S,5,0,7);mx.fill();mx.strokeStyle='#000';mx.lineWidth=1.5;mx.stroke()}
  const a=[[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]].map(p=>ground(...p));mx.strokeStyle='#fff';mx.lineWidth=3;mx.beginPath();a.forEach((p,i)=>mx[i?'lineTo':'moveTo'](p[0]*S,p[1]*S));mx.closePath();mx.stroke()}

/* ---------- on-screen panels ---------- */
let hintT=0;const note=t=>{$('hint').textContent=t;$('hint').hidden=false;hintT=2.6};
const say=(w,t)=>{const p=document.createElement('p'),b=document.createElement('b');b.textContent=w;p.append(b,t);$('say').append(p);while($('say').children.length>(innerWidth<760?1:2))$('say').firstChild.remove();setTimeout(()=>p.remove(),7500)};
const cost=c=>`<span class="cost">${Object.entries(c||{}).map(([r,v])=>`<span><i style="background:${hx(game.pack.resources[r].color)}"></i>${+v}</span>`).join('')}</span>`;
const F=()=>game.sides[0].f;let acts=[],sig='';
function panel(){
  const s=mine(),us=s.filter(e=>e.kind==='unit'),b=s.find(e=>e.kind==='building'),f=F();acts=[];let t='',sub='',h='';
  const A=(img,name,info,c,why,fn,on,extra='')=>{acts.push({why,fn});return`<button data-i="${acts.length-1}" class="${why?'no':''} ${on?'on':''}">${img}<b>${esc(name)}</b><small>${esc(why||info||'')}</small>${c?cost(c):''}${extra}</button>`},I=m=>`<img alt="" src="${pic(m,f.color)}">`;
  if(us.length){const w=us.filter(u=>u.d.gather),kinds={};us.forEach(u=>kinds[u.type]=(kinds[u.type]||0)+1);
    if(us.length===1){const u=us[0],st=(u.states||[]).map(k=>game.pack.states[k].name).join(', ');t=u.d.unique?`${u.d.name}, level ${game.sides[0].lv}`:u.d.name;sub=[u.size>1?`${game.alive(u)} of ${u.size} standing`:'',st||u.d.info].filter(Boolean).join('. ')}else{t=`${us.length} squads`;sub='Tap the ground to march there together'}
    if(w.length===us.length){if(us.length>1)t=`${us.length} crews`;sub='Tap a resource to gather, or choose a building';for(const k in f.buildings){if(k===f.hq)continue;const d=f.buildings[k];h+=A(I(d.model),d.name,d.info,d.cost,game.why(0,'buildings',k),()=>{if(ghost?.type===k)return ghostOff();ghostOff();const o=Models.mesh(d.model,f.color);o.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.55;m.castShadow=false}});scene.add(o);ghost={type:k,o,at:game.snap(k,0,look.x,look.y),r:(d.size||3)*.72};note('Tap the ground to build here')},ghost?.type===k)}}
    else{for(const k in f.units){const d=f.units[k],l=us.filter(u=>u.type===k&&u.d.ability);if(!l.length)continue;const a=d.ability,rdy=l.filter(u=>u.acd<=0);h+=A(`<span class="glyph" style="border-color:${hx(a.color||'#fff')}"></span>`,a.name,a.kind==='heal'?'Heals nearby allies':a.kind==='blast'?'Hits nearby enemies':`${game.pack.states[a.state]?.name||'Boosts'} allies`,a.cost,rdy.length?game.can(0,a.cost)?'':'Not enough to pay':`Ready in ${Math.ceil(Math.min(...l.map(u=>u.acd)))}s`,()=>{game.cast(rdy[0])})}
      const fm=us[0].form,nx={line:'wedge',wedge:'loose',loose:'line'}[fm];h+=A(`<span class="form">${Array.from({length:6},(_,i)=>{const s=slot(i,6,1,fm);return`<i style="left:${50+s[0]*36}%;top:${50-s[1]*36}%"></i>`}).join('')}</span>`,`${{line:'Line',wedge:'Wedge',loose:'Loose'}[fm]} formation`,{line:'Wide front, shooters behind',wedge:'Point first',loose:'Spread out against blasts'}[fm],null,'',()=>{us.forEach(u=>u.form=nx);const m=us.reduce((a,u)=>[a[0]+u.x/us.length,a[1]+u.y/us.length],[0,0]);game.order(us,{t:'amove',x:m[0],y:m[1]})});
      const hurt={};us.forEach(u=>{if(u.size>1&&u.hp<u.max*.98)hurt[u.type]=(hurt[u.type]||0)+1});if(Object.values(hurt).some(n=>n>1))h+=A('<span class="glyph"></span>','Merge squads','Join thinned squads into full ones',null,'',()=>{const n=game.merge(us);beep(440,.15,.06,'triangle',660);note(n?`${n} squad${n>1?'s':''} merged`:'Squads evened out');ui=true});
      if(us.length>1)for(const k in kinds){const d=f.units[k]||us.find(u=>u.type===k).d;h+=A(I(d.model),`${kinds[k]} ${d.name}`,'Tap to pick only these',null,'',()=>pick(us.filter(u=>u.type===k)))}
      h+=A('<span class="glyph"></span>','Hold here','Stop and defend',null,'',()=>us.forEach(u=>u.order={t:'idle'}))}}
  else if(b){t=b.d.name;sub=b.prog<1?`Building, ${Math.round(b.prog*100)}%`:b.d.trains?(b.d.drop?'Tap the map to set a landing zone':'Tap the map to set a gathering point'):b.d.info||'';
    if(b.prog>=1){b.queue.forEach((q,i)=>{const d=q.unit?f.units[q.unit]:null;acts.push({fn:()=>game.cancel(b,i)});h+=`<button class="q" data-i="${acts.length-1}" aria-label="Cancel ${esc(d?d.name:f.upgrades[q.up].name)}">${d?I(d.model):'<span class="glyph"></span>'}<span class="bar"></span></button>`});
      for(const k of b.d.trains||[]){const d=f.units[k];if(d.unique&&game.sides[0].hero!==k)continue;h+=A(I(d.model),d.name,d.info,d.cost,game.why(0,'units',k),()=>{const w=game.train(b,k);w?note(w):beep(560,.07,.05)})}
      for(const k of b.d.research||[]){const d=f.upgrades[k];h+=A('<span class="glyph"></span>',d.name,d.info,d.cost,game.why(0,'upgrades',k),()=>{const w=game.research(b,k);w?note(w):beep(560,.07,.05)})}}}
  else{const e=game.sides[1].f;t=`Destroy the ${e.buildings[e.hq].name}`;sub='Tap a unit or building to begin'}
  const head=`<div><b>${esc(t)}</b><small>${esc(sub)}</small></div>${s.length?'<button id="x">Clear</button>':''}`;
  const fill=()=>{if(b)document.querySelectorAll('#acts .bar').forEach((e,i)=>{const q=b.queue[i];if(q)e.style.width=q.t/q.total*100+'%'})};const key=head+h;if(key===sig)return fill();if(hold&&performance.now()-hold<1500)return;sig=key;$('ph').innerHTML=head;const sc=$('acts').scrollLeft,same=$('acts').dataset.t===t;$('acts').innerHTML=h;$('acts').hidden=!h;$('acts').dataset.t=t;$('acts').scrollLeft=same?sc:0;fill()}
let hold=0;$('panel').addEventListener('pointerdown',()=>hold=performance.now());for(const k of['pointerup','pointercancel'])$('panel').addEventListener(k,()=>setTimeout(()=>hold=0,60));
$('panel').addEventListener('click',e=>{hold=0;if(e.target.closest('#x'))return pick([]);const b=e.target.closest('[data-i]');if(!b)return;const a=acts[+b.dataset.i];if(a.why)note(a.why);else a.fn();panel()});
function hud(){
  const s=game.sides[0],P=game.pack,pop=game.pop(0),cap=game.cap(0);$('res').innerHTML=Object.entries(P.resources).map(([k,d])=>`<span class="chip" title="${esc(d.name)}"><i style="background:${hx(d.color)}"></i>${Math.floor(s.res[k])}</span>`).join('')+`<span class="chip" title="Army size">${pop}/${cap}</span>`;
  const ev=game.events[0],E=$('ev');E.hidden=!ev;if(ev){const d=ev.d,left=ev.on?ev.end-game.time:ev.at-game.time,tot=ev.on?d.lasts:d.every;E.classList.toggle('live',ev.on);E.firstChild.style.width=clamp(ev.on?left/tot:1-left/tot,0,1)*100+'%';E.lastChild.textContent=ev.on?`${d.name}, ${Math.ceil(left)}s left`:`${d.name} in ${Math.ceil(left)}s`}
  const W=game.units.filter(u=>u.side===0&&u.d.gather),idle=W.filter(u=>u.order.t==='idle').length,ar=game.units.filter(u=>u.side===0&&!u.d.gather).length;$('qw').textContent=idle?`${idle} idle`:`Workers ${W.length}`;$('qa').textContent=`Army ${ar}`;$('qx').classList.toggle('on',boxMode)}
$('qb').onclick=()=>{const b=game.buildings.find(b=>b.side===0&&b.type===F().hq);if(b){pick([b]);look.x=b.x+2;look.y=b.y-1}};
$('qw').onclick=()=>{const W=game.units.filter(u=>u.side===0&&u.d.gather),i=W.filter(u=>u.order.t==='idle'),l=i.length?i:W.slice(0,2);pick(l);if(l[0]&&!onScreen(l[0])){look.x=l[0].x;look.y=l[0].y}};
$('qa').onclick=()=>{const l=game.units.filter(u=>u.side===0&&!u.d.gather);if(!l.length)return note('No squads yet');pick(l)};
$('qx').onclick=()=>{boxMode=!boxMode;ui=true;if(boxMode)note('Drag a box around your units')};

/* ---------- menus ---------- */
function skin(p){const r=document.documentElement.style,L=p.look;r.setProperty('--panel',hx(L.panel));r.setProperty('--ink',hx(L.ink));r.setProperty('--accent',hx(L.accent));r.setProperty('--head',/^[\w ]+$/.test(p.font||'')?`"${p.font}"`:'Barlow')}
function load(o){bodies.forEach(b=>folk.remove(b));bodies.clear();clearTroops();sel.clear();ghostOff();parts.length=ripples.length=0;sig='';game=new Game(worlds[cur],o);buildLand();setMood(1)}
function demo(){live=false;$('menu').hidden=false;$('hud').hidden=true;load({auto:true,seed:5,level:'normal',player:fac,enemy:Object.keys(worlds[cur].factions).find(k=>k!==fac)});for(let i=0;i<1700&&game.winner===null;i++){game.step(.1);game.fx.length=0}focus();view.x=look.x;view.y=look.y;look.d=view.d=20;size()}
function focus(){const f=game.units.filter(u=>!u.d.gather&&game.time-Math.max(u.hurt,u.swing)<3);if(f.length){look.x=f.reduce((a,u)=>a+u.x,0)/f.length;look.y=f.reduce((a,u)=>a+u.y,0)/f.length}else{const h=game.home[0];look.x=h[0]+1;look.y=h[1]}}
function menu(redo=true){const p=worlds[cur];if(!p.factions[fac])fac=Object.keys(p.factions)[0];skin(p);
  $('tabs').innerHTML=order.map(k=>`<button data-w="${esc(k)}" class="${k===cur?'on':''}">${esc(worlds[k].short||worlds[k].name)}</button>`).join('');$('wname').textContent=p.name;$('wtag').textContent=p.tagline||'';$('wrule').textContent=p.rule||'';
  $('facs').innerHTML=Object.entries(p.factions).slice(0,4).map(([k,f])=>{const u=Object.values(f.units),h=u.find(x=>!x.unique&&!x.gather)||u[1];return`<button data-f="${esc(k)}" class="${k===fac?'on':''}"><img alt="" src="${pic(h.model,f.color)}"><b>${esc(f.name)}</b><small>${esc(f.blurb||'')}</small></button>`}).join('');
  const U=p.factions[fac].units,H=Object.keys(U).filter(k=>U[k].unique);if(hero!=='none'&&!H.includes(hero))hero=H[0]||'none';
  $('heroes').innerHTML=[...H.map(k=>`<button data-h="${esc(k)}" class="${k===hero?'on':''}"><img alt="" src="${pic(U[k].model,p.factions[fac].color)}"><span>${esc(U[k].short||U[k].name)}</span></button>`),`<button data-h="none" class="${hero==='none'?'on':''}"><span>No heroes</span></button>`].join('');
  const want=Rigs.filesIn(p).filter(u=>!Rigs.ready(u)&&!asked.has(u));if(want.length){want.forEach(u=>asked.add(u));const at=cur;Promise.all(want.map(Rigs.load)).then(r=>{if(r.some(Boolean)&&cur===at&&!$('menu').hidden)menu(false)})}
  $('hinfo').textContent=hero==='none'?'Squads only, on both sides.':`${U[hero].info}. ${U[hero].ability?`Power: ${U[hero].ability.name}.`:''}`;if(redo)demo()}
$('tabs').onclick=e=>{const b=e.target.closest('[data-w]');if(b&&b.dataset.w!==cur){cur=b.dataset.w;store.set('last',cur);menu()}};
$('facs').onclick=e=>{const b=e.target.closest('[data-f]');if(b){fac=b.dataset.f;menu(false)}};
$('heroes').onclick=e=>{const b=e.target.closest('[data-h]');if(b){hero=b.dataset.h;menu(false)}};
$('levels').onclick=e=>{const b=e.target.closest('[data-l]');if(b){level=b.dataset.l;[...$('levels').children].forEach(c=>c.classList.toggle('on',c===b))}};
function start(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  const e=Object.keys(worlds[cur].factions).filter(k=>k!==fac);load({player:fac,enemy:e[Math.random()*e.length|0],level,hero,seed:Math.random()*1e6|0});live=true;paused=false;$('menu').hidden=$('pm').hidden=true;$('hud').hidden=false;$('say').innerHTML='';look.x=view.x=innerWidth<innerHeight?12:15;look.y=view.y=42.5;look.d=innerWidth<innerHeight?32:28;view.d=look.d+14;size();pick([game.buildings[0]]);note(hero==='none'?'Your crews are gathering. Train more, then build.':'Your hero is ready. Train crews, then build.')}
$('play').onclick=start;
function pause(v,t='Paused',s=''){paused=v;$('pm').hidden=!v;$('pt').textContent=t;$('ps').textContent=s;$('ps').hidden=!s;$('how').hidden=!!s;$('resume').hidden=game.winner!==null;$('speed').textContent=`Speed ${speed}x`;$('snd').textContent=mute?'Sound off':'Sound on'}
const finish=win=>{const s=game.sides[0],e=game.sides[1].f;beep(win?392:196,1,.14,'triangle',win?784:98);setTimeout(()=>{if(live&&game.winner!==null)pause(true,win?'Victory':'Defeat',`${win?`The ${e.buildings[e.hq].name} has fallen.`:`Your ${F().buildings[F().hq].name} has fallen.`} ${Math.floor(game.time/60)} min ${Math.floor(game.time%60)} s, ${s.kills} enemies beaten, ${s.lost} lost.`)},1800)};
$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('again').onclick=start;$('quit').onclick=()=>{$('pm').hidden=true;paused=false;demo()};
$('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=`Speed ${speed}x`};$('snd').onclick=()=>{mute=!mute;store.set('mute',mute?'1':'0');$('snd').textContent=mute?'Sound off':'Sound on'};
$('edit').onclick=()=>{$('src').value=store.get('draft:'+cur)||text[cur];$('errs').textContent='';$('ed').hidden=false;$('src').scrollTop=0};$('close').onclick=()=>$('ed').hidden=true;
$('src').addEventListener('input',()=>store.set('draft:'+cur,$('src').value));
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('src').value);$('copy').textContent='Copied'}catch{$('src').select();$('copy').textContent='Selected'}setTimeout(()=>$('copy').textContent='Copy',1500)};
$('reset').onclick=()=>{store.set('draft:'+cur,null);store.set('world:'+cur,null);$('src').value=orig[cur]||text[cur];$('errs').textContent=''};
const orig={},asked=new Set();
function addWorld(src){let p;try{p=JSON.parse(src)}catch(e){return['This is not valid JSON. '+e.message]}const bad=check(p);if(bad.length)return bad;
  const old=worlds[p.id];worlds[p.id]=p;text[p.id]=src;if(!order.includes(p.id))order.push(p.id);try{const g=new Game(p,{auto:true});for(let i=0;i<60;i++)g.step(.1);for(const f of Object.values(p.factions))for(const u of[...Object.values(f.units),...Object.values(f.buildings)])Models.geo(u.model,f.color)}catch(e){if(old)worlds[p.id]=old;else{delete worlds[p.id];order=order.filter(k=>k!==p.id)}return['The world loads but breaks when played: '+e.message]}return p}
$('use').onclick=()=>{const was=cur,r=addWorld($('src').value);if(Array.isArray(r)){$('errs').innerHTML=r.slice(0,8).map(x=>`<div>${esc(x)}</div>`).join('');return}cur=r.id;store.set('draft:'+was,null);store.set('world:'+r.id,$('src').value);store.set('added',JSON.stringify(order.filter(k=>!FILES.includes(k))));store.set('last',cur);$('ed').hidden=true;menu()};

/* ---------- loop ---------- */
let prev=0,acc=0,uiT=0,slow=0,frames=0;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-prev)/1000||.016);prev=t;if(!game)return;
  if(!paused){acc+=dt*(live?speed:1);while(acc>=.1){acc-=.1;game.step(.1)}effects()}
  if(live){const p=dt*look.d*.9;if(keys.has('ArrowLeft'))look.x-=p;if(keys.has('ArrowRight'))look.x+=p;if(keys.has('ArrowUp'))look.y-=p;if(keys.has('ArrowDown'))look.y+=p;look.x=clamp(look.x,3,N-3);look.y=clamp(look.y,3,N-1);
    uiT-=dt;if(uiT<=0||ui){uiT=.25;ui=false;for(const i of sel)if(!game.byId.has(i)||game.byId.get(i).side!==0)sel.delete(i);hud();panel();drawMini()}if(hintT>0&&(hintT-=dt)<=0)$('hint').hidden=true}
  else if(game.winner!==null&&!$('menu').hidden)demo();else if(!calm&&frames%90===0&&!$('menu').hidden)focus();
  setMood(paused?0:Math.min(1,dt*1.4));aim(live?dt:dt*.25);draw(paused?1:acc/.1,paused?0:dt);R.render(scene,cam);
  frames++;if(frames>60){slow=lerp(slow,dt,.03);if(slow>.03&&frames%120===0){if(ratio>1){ratio=Math.max(1,ratio-.5);R.setPixelRatio(ratio);size()}else if(R.shadowMap.enabled&&slow>.04){R.shadowMap.enabled=false;Models.lit.needsUpdate=Models.litI.needsUpdate=true;land.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}}}
(async()=>{
  try{FILES=await fetch('worlds/index.json').then(r=>r.json())}catch{}
  const got=await Promise.all(FILES.map(f=>fetch(`worlds/${f}.json`).then(r=>r.ok?r.text():null).catch(()=>null)));
  got.forEach((s,i)=>{if(!s)return;const r=addWorld(s);if(!Array.isArray(r)){orig[r.id]=s;const mod=store.get('world:'+r.id);if(mod&&mod!==s)addWorld(mod)}else console.error(FILES[i],r)});
  try{JSON.parse(store.get('added')||'[]').forEach(k=>{const s=store.get('world:'+k);if(s)addWorld(s)})}catch{}
  if(!order.length){$('wname').textContent='The worlds did not load';$('wtag').textContent='Reload the page to try again.';return}
  cur=worlds[store.get('last')]&&store.get('seen')==='2'?store.get('last'):order[0];store.set('seen','2');menu();requestAnimationFrame(frame)})();
}
