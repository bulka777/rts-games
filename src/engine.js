/* engine.js: the base game. It knows nothing about any setting.
   Everything a world adds (resources, factions, units, events, story) comes from worlds/*.json. */
(function(root){
'use strict';
const N=56, MAXPOP=36;
const hyp=Math.hypot, clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const LEVELS={easy:{power:.72,income:.6,wave:5,grow:2,first:200,workers:7},normal:{power:.95,income:.8,wave:7,grow:2,first:170,workers:8},hard:{income:1.3,wave:9,grow:4,first:110,workers:11}};
const ABILITIES=['blast','heal','rally'];

/* Reads a world file and lists what is wrong with it, in plain words. */
function check(p){
  const bad=[],need=(o,k,w)=>{if(!o||o[k]===undefined)bad.push(`${w} needs "${k}"`)};
  if(!p||typeof p!=='object')return['The file is not a world.'];
  ['id','name','look','resources','factions'].forEach(k=>need(p,k,'The world'));
  if(bad.length)return bad;
  const res=Object.keys(p.resources),st=p.states||{};
  const cost=(c,w)=>Object.keys(c||{}).forEach(r=>res.includes(r)||bad.push(`${w} costs "${r}", which is not a resource`));
  const state=(s,w)=>s&&!st[s]&&bad.push(`${w} uses the state "${s}", which is not defined`);
  (p.events||[]).forEach(e=>{['name','every','lasts'].forEach(k=>need(e,k,'An event'));(e.affects||[]).forEach(a=>state(a.state,e.name));
    if(e.spawns&&!res.includes(e.spawns.resource))bad.push(`${e.name} spawns an unknown resource`);});
  const fs=Object.entries(p.factions);if(fs.length<2)bad.push('A world needs at least two factions');
  for(const[fk,f]of fs){
    ['name','color','hq','worker','units','buildings'].forEach(k=>need(f,k,fk));if(!f.units||!f.buildings)continue;
    if(!f.buildings[f.hq])bad.push(`${fk}: the headquarters "${f.hq}" is not in its buildings`);
    if(!f.units[f.worker])bad.push(`${fk}: the worker "${f.worker}" is not in its units`);
    for(const[k,u]of Object.entries(f.units)){['name','hp','speed','cost','time','model'].forEach(q=>need(u,q,`${fk}.${k}`));cost(u.cost,k);
      if(u.needs&&!f.buildings[u.needs])bad.push(`${k} needs "${u.needs}", which is not a building`);
      if(u.ability){cost(u.ability.cost,k);state(u.ability.state,k);if(!ABILITIES.includes(u.ability.kind))bad.push(`${k}: ability kind must be one of ${ABILITIES.join(', ')}`)}}
    for(const[k,b]of Object.entries(f.buildings)){['name','hp','cost','time','model'].forEach(q=>need(b,q,`${fk}.${k}`));cost(b.cost,k);
      (b.trains||[]).forEach(u=>f.units[u]||bad.push(`${k} trains "${u}", which is not a unit`));
      (b.research||[]).forEach(u=>(f.upgrades||{})[u]||bad.push(`${k} researches "${u}", which is not an upgrade`));}
    for(const[k,u]of Object.entries(f.upgrades||{}))cost(u.cost,k);
  }
  return bad;
}

class Game{
  constructor(pack,o={}){
    this.pack=pack;this.R=rng(o.seed||7);this.N=N;this.time=0;this.nid=1;this.ver=0;
    this.units=[];this.buildings=[];this.nodes=[];this.shots=[];this.byId=new Map();this.fx=[];this.fields=new Map();
    this.winner=null;this.level=LEVELS[o.level||'easy'];
    const ks=Object.keys(pack.factions),a=o.player||ks[0],b=o.enemy||ks.find(k=>k!==a);
    this.sides=[a,b].map((k,i)=>({i,key:k,f:pack.factions[k],res:Object.fromEntries(Object.entries(pack.resources).map(([r,d])=>[r,d.start||0])),
      up:{},lv:1,xp:0,kills:0,lost:0,got:0,ai:i===1||o.auto?{next:0,wave:this.level.wave,mode:'grow',t:0}:null,income:i===1?this.level.income:1}));
    if(o.auto)this.sides.forEach(s=>s.income=1);
    /* Heroes: 'none' for a battle without them, a unit key to choose yours, otherwise one is picked. */
    this.sides.forEach((s,i)=>{const h=Object.keys(s.f.units).filter(k=>s.f.units[k].unique),w=i?o.enemyHero:o.hero;s.hero=o.hero==='none'||!h.length?null:h.includes(w)?w:h[this.R()*h.length|0]});
    this.events=(pack.events||[]).map(d=>({d,on:false,warned:false,at:d.first??d.every,end:0}));
    this.story=(pack.story||[]).map(d=>({d,done:false}));this.seen=new Set();
    this.home=[[11,45],[45,11]];this.makeMap();
    this.sides.forEach((s,i)=>{const[x,y]=this.home[i];this.addBuilding(i,s.f.hq,x,y,true);
      for(let k=0;k<(s.f.startWorkers||5);k++){const u=this.addUnit(i,s.f.worker,x+(i?-1:1)*(2.8+k%2*.8),y+(i?1:-1)*(k*.9-1.5));this.autoGather(u)}if(s.hero)this.addUnit(i,s.hero,x+(i?-4:4),y+(i?4:-4))});
    this.refresh();
  }
  /* ---------- map ---------- */
  cell(x,y){return clamp(y|0,0,N-1)*N+clamp(x|0,0,N-1)}
  makeMap(){
    const R=this.R,m=this.pack.map||{};
    for(let tries=0;tries<30;tries++){
      this.blocked=new Uint8Array(N*N);
      for(let k=0;k<(m.rocks??9);k++){
        const cx=6+R()*(N-12),cy=6+R()*(N-12);if(this.home.some(h=>hyp(cx-h[0],cy-h[1])<13))continue;
        const r=1+R()*1.9,st=R()*3;
        for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++)if(hyp(x,y*(1+st*.3))<r){const a=cx+x|0,b=cy+y|0;if(a>0&&b>0&&a<N-1&&b<N-1){this.blocked[b*N+a]=1;this.blocked[(N-1-b)*N+N-1-a]=1}}
      }
      this.ver++;if(this.field(...this.home[1],2)[this.cell(...this.home[0])]<1e9)break;
    }
    const rs=Object.entries(this.pack.resources).filter(([,d])=>d.nodes);
    const homeN=[];rs.forEach(([r,d])=>{for(let k=0;k<(d.nodes.home||0);k++)homeN.push([r,d])});
    homeN.forEach(([r,d],k)=>{const a=Math.PI*.75+(k-(homeN.length-1)/2)*.42,q=6.3+(k%2)*.9,dx=Math.cos(a)*q,dy=Math.sin(a)*q;
      this.addNode(r,this.home[0][0]+dx,this.home[0][1]+dy,d.nodes.amount);this.addNode(r,this.home[1][0]-dx,this.home[1][1]-dy,d.nodes.amount)});
    rs.forEach(([r,d])=>{for(let k=0;k<(d.nodes.field||0);k++){const p=this.openSpot();if(p){this.addNode(r,p[0],p[1],d.nodes.amount*1.3|0);this.addNode(r,N-p[0],N-p[1],d.nodes.amount*1.3|0)}}});
  }
  openSpot(){const R=this.R;for(let t=0;t<80;t++){const x=5+R()*(N-10),y=5+R()*(N-10);
    if(this.home.some(h=>hyp(x-h[0],y-h[1])<14)||hyp(x-N/2,y-N/2)<2.5)continue;
    let ok=true;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(this.blocked[this.cell(x+a,y+b)])ok=false;
    if(ok&&!this.nodes.some(n=>hyp(n.x-x,n.y-y)<3.2))return[x,y]}return null}
  /* Distance-to-target for every cell; all units with one destination share it. */
  field(x,y,r=0){
    const key=`${x*2|0},${y*2|0},${r*2|0}`;let f=this.fields.get(key);if(f&&f.v===this.ver)return f.d;
    const d=new Float32Array(N*N).fill(1e9),q=[];
    const R=Math.ceil(r)+1;for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const cx=(x|0)+a,cy=(y|0)+b;if(cx<0||cy<0||cx>=N||cy>=N)continue;
      if((a===0&&b===0)||hyp(cx+.5-x,cy+.5-y)<=r+.3){d[cy*N+cx]=0;q.push(cy*N+cx)}}
    for(let h=0;h<q.length;h++){const c=q[h],cx=c%N,cy=c/N|0,dc=d[c];
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b)continue;const nx=cx+a,ny=cy+b;if(nx<0||ny<0||nx>=N||ny>=N)continue;const n=ny*N+nx;if(this.blocked[n])continue;
        if(a&&b&&(this.blocked[cy*N+nx]||this.blocked[ny*N+cx]))continue;
        const v=dc+(a&&b?1.414:1);if(v<d[n]-.01){d[n]=v;q.push(n)}}}
    if(this.fields.size>80)this.fields.clear();this.fields.set(key,{v:this.ver,d});return d;
  }
  clear(x0,y0,x1,y1,stop){const L=hyp(x1-x0,y1-y0),n=Math.ceil(L*2.5);for(let i=1;i<=n;i++){const t=i/n;if(L*(1-t)<=stop)return true;if(this.blocked[this.cell(x0+(x1-x0)*t,y0+(y1-y0)*t)])return false}return true}
  /* ---------- making things ---------- */
  def(e){return e.kind==='unit'?this.sides[e.side].f.units[e.type]||e.d:e.d}
  add(e,l){e.id=this.nid++;this.byId.set(e.id,e);l.push(e);return e}
  addNode(res,x,y,amount){return this.add({kind:'node',type:res,side:-1,x,y,r:.7,amount,max:amount},this.nodes)}
  addUnit(side,type,x,y){const d=this.sides[side].f.units[type],hp=d.unique?d.hp*this.might(side):d.hp;
    return this.add({kind:'unit',type,side,d,home:side,x,y,px:x,py:y,r:d.r||.42,size:d.squad||1,form:'line',hp,max:hp,sh:d.shield?d.shield.max:0,face:side?2.3:-.8,cd:0,acd:0,hurt:-99,swing:-9,
      order:{t:'idle'},buffs:[],states:[],m:{damage:1,speed:1,rate:1,range:0,armor:d.armor||0,dps:0,regen:0,noShield:false,yield:1},look:this.R(),stuck:0,born:this.time},this.units)}
  addBuilding(side,type,x,y,done){const d=this.sides[side].f.buildings[type],s=d.size||3;
    const b=this.add({kind:'building',type,side,d,size:s,x,y,px:x,py:y,r:s/2,hp:done?d.hp:d.hp*.15,max:d.hp,sh:0,prog:done?1:0,queue:[],rally:null,cd:0,hurt:-99,swing:-9,buffs:[],states:[],m:{damage:1,speed:1,rate:1,range:0,armor:d.armor||0,dps:0,regen:0,noShield:false,yield:1},born:this.time},this.buildings);
    this.mark(b,2);return b}
  might(side){return .6+.12*(this.sides[side].lv-1)}
  /* How many of a squad are still standing. */
  alive(u){return Math.max(1,Math.ceil(u.hp/u.max*u.size-.01))}
  learn(side,at,v){const s=this.sides[side],h=s.hero&&this.units.find(u=>u.side===side&&u.type===s.hero&&u.hp>0);if(!h||s.lv>=5||hyp(h.x-at.x,h.y-at.y)>13)return;s.xp+=v;
    if(s.xp>=s.lv*4){s.xp-=s.lv*4;s.lv++;const f=h.hp/h.max;h.max=h.d.hp*this.might(side);h.hp=Math.min(h.max,h.max*(f+.25));this.fx.push({k:'level',side,x:h.x,y:h.y,name:h.d.name,lv:s.lv})}}
  /* Joins thinned squads of one kind into full ones. */
  merge(us){let n=0;const by={};us.forEach(u=>{if(u.size>1&&u.hp<u.max)(by[u.type]=by[u.type]||[]).push(u)});
    for(const l of Object.values(by)){l.sort((a,b)=>b.hp-a.hp);let i=0,j=l.length-1;while(i<j){const v=Math.min(l[i].max-l[i].hp,l[j].hp);l[i].hp+=v;l[j].hp-=v;if(l[j].hp<=.01){l[j].gone=true;n++;this.fx.push({k:'merge',x:l[i].x,y:l[i].y});j--}if(l[i].hp>=l[i].max-.01)i++}}
    this.units=this.units.filter(u=>!u.gone||(this.byId.delete(u.id),false));return n}
  cells(s,x,y){const o=[],x0=Math.round(x-s/2),y0=Math.round(y-s/2);for(let b=0;b<s;b++)for(let a=0;a<s;a++)o.push([x0+a,y0+b]);return o}
  mark(b,v){for(const[x,y]of this.cells(b.size,b.x,b.y))if(x>=0&&y>=0&&x<N&&y<N)this.blocked[y*N+x]=v;this.ver++}
  snap(type,side,x,y){const s=this.sides[side].f.buildings[type].size||3;return s%2?[Math.floor(x)+.5,Math.floor(y)+.5]:[Math.round(x),Math.round(y)]}
  canPlace(side,type,x,y){const s=this.sides[side].f.buildings[type].size||3;
    for(const[a,b]of this.cells(s+2,x,y)){if(a<1||b<1||a>=N-1||b>=N-1)return false;if(this.blocked[b*N+a]===2)return false}
    for(const[a,b]of this.cells(s,x,y))if(this.blocked[b*N+a])return false;
    return!this.nodes.some(n=>hyp(n.x-x,n.y-y)<s/2+1.3)}
  /* ---------- money, people, technology ---------- */
  can(side,cost){const r=this.sides[side].res;return Object.entries(cost||{}).every(([k,v])=>r[k]>=v)}
  pay(side,cost,sign=-1){const r=this.sides[side].res;for(const[k,v]of Object.entries(cost||{}))r[k]+=sign*v}
  pop(side){let n=0;for(const u of this.units)if(u.side===side)n+=u.d.unique?0:u.d.pop||1;for(const b of this.buildings)if(b.side===side)for(const q of b.queue)if(q.unit)n+=this.sides[side].f.units[q.unit].pop||1;return n}
  cap(side){let n=0;for(const b of this.buildings)if(b.side===side&&b.prog>=1)n+=b.d.houses||0;return Math.min(MAXPOP,n)}
  has(side,type){return this.buildings.some(b=>b.side===side&&b.type===type&&b.prog>=1)}
  /* Returns '' when allowed, or the reason it is not. */
  why(side,kind,key){const f=this.sides[side].f,d=f[kind][key];
    if(d.needs&&!this.has(side,d.needs))return`Needs ${f.buildings[d.needs].name}`;
    if(kind==='upgrades'&&(this.sides[side].up[key]||this.buildings.some(b=>b.side===side&&b.queue.some(q=>q.up===key))))return'Already done';
    if(d.unique&&this.sides[side].hero!==key)return'Not in this battle';
    if(d.unique&&(this.units.some(u=>u.side===side&&u.type===key)||this.buildings.some(b=>b.side===side&&b.queue.some(q=>q.unit===key))))return'Only one at a time';
    for(const[r,v]of Object.entries(d.cost||{}))if(this.sides[side].res[r]<v)return`Not enough ${this.pack.resources[r].name.toLowerCase()}`;
    if(kind==='units'&&this.pop(side)+(d.pop||1)>this.cap(side))return this.cap(side)>=MAXPOP?'Army is at full size':'Build more housing';
    return''}
  train(b,key){const w=b.queue.length>4?'Queue is full':this.why(b.side,'units',key);if(w)return w;const d=this.sides[b.side].f.units[key];this.pay(b.side,d.cost);b.queue.push({unit:key,t:0,total:d.time});return''}
  research(b,key){const w=this.why(b.side,'upgrades',key);if(w)return w;const d=this.sides[b.side].f.upgrades[key];this.pay(b.side,d.cost);b.queue.push({up:key,t:0,total:d.time});return''}
  cancel(b,i){const q=b.queue[i];if(!q)return;const f=this.sides[b.side].f;this.pay(b.side,(q.unit?f.units[q.unit]:f.upgrades[q.up]).cost,1);b.queue.splice(i,1)}
  place(side,type,x,y,workers){[x,y]=this.snap(type,side,x,y);const w=this.why(side,'buildings',type);if(w)return w;if(!this.canPlace(side,type,x,y))return'No room there';
    this.pay(side,this.sides[side].f.buildings[type].cost);const b=this.addBuilding(side,type,x,y,false);workers.forEach(u=>u.order={t:'build',id:b.id});return''}
  /* ---------- orders ---------- */
  order(us,o){if((o.t==='move'||o.t==='amove')&&us.length>1)this.march(us,o);else us.forEach(u=>this.give(u,{...o}))}
  /* Squads ordered together take places in one formation: close fighters in front, shooters behind, all at one pace. */
  march(us,o){const n=us.length,mx=us.reduce((a,u)=>a+u.x,0)/n,my=us.reduce((a,u)=>a+u.y,0)/n,L=hyp(o.x-mx,o.y-my),a=L>1.5?Math.atan2(o.x-mx,o.y-my):us[0].face,fx=Math.sin(a),fy=Math.cos(a),sx=-fy,sy=fx;
    const form=us[0].form,gap=Math.max(...us.map(u=>u.r))*2+(form==='loose'?1.1:.3),rank=u=>u.d.unique?(form==='wedge'?-1:1):!u.d.attack?3:u.d.attack.range>1.6?2:0;
    const g={us,pace:Math.min(...us.map(u=>u.d.speed)),avg:0,t:-1},q=[...us].sort((p,z)=>rank(p)-rank(z)),wide=Math.max(2,Math.ceil(Math.sqrt(n*2.2)));
    for(let i=0,row=0;i<n;row++){const w=form==='wedge'?row*2+1:wide,l=q.slice(i,i+w).sort((p,z)=>(p.x-z.x)*sx+(p.y-z.y)*sy);i+=w;
      l.forEach((u,k)=>{const f=(k-(l.length-1)/2)*gap,b=row*gap+(form==='wedge'?Math.abs(f)*.5:0);let x=clamp(o.x+sx*f-fx*b,1.5,N-1.5),y=clamp(o.y+sy*f-fy*b,1.5,N-1.5);if(!u.d.fly&&this.blocked[this.cell(x,y)]){x=o.x;y=o.y}this.give(u,{...o,x,y,g,f:a})})}}
  give(u,o){if(o.t==='gather'&&!u.d.gather)o={t:'amove',x:this.byId.get(o.id).x,y:this.byId.get(o.id).y};
    if(o.t==='build'&&!u.d.gather)return;if(o.t==='attack'&&!u.d.attack)return;u.order=o;u.stuck=0;u.tgt=null}
  autoGather(u){const n=this.nearNode(u,u.carry?.res);if(n)u.order={t:'gather',id:n.id};else u.order={t:'idle'}}
  nearNode(u,res,max=99){let b=null,bd=max;for(const n of this.nodes){if(res&&n.type!==res)continue;const q=this.units.reduce((c,w)=>c+(w.order.t==='gather'&&w.order.id===n.id?1:0),0);const d=hyp(n.x-u.x,n.y-u.y)+q*1.6;if(d<bd){bd=d;b=n}}return b}
  cast(u){const a=u.d.ability;if(!a||u.acd>0||!this.can(u.side,a.cost))return false;this.pay(u.side,a.cost);u.acd=a.cooldown;u.swing=this.time;
    for(const e of[...this.units,...(a.kind==='blast'?this.buildings:[])]){if(hyp(e.x-u.x,e.y-u.y)>a.radius+e.r)continue;const mine=e.side===u.side;
      if(a.kind==='blast'&&!mine)this.hit(u,e,a.power*(e.kind==='building'?.5:1));
      if(a.kind==='heal'&&mine)e.hp=Math.min(e.max,e.hp+a.power);
      if(a.state&&(a.kind==='blast'?!mine:mine)&&e.kind==='unit')e.buffs.push({s:a.state,until:this.time+(a.lasts||8)})}
    this.fx.push({k:'cast',x:u.x,y:u.y,r:a.radius,c:a.color||'#ffffff',kind:a.kind});return true}
  /* ---------- rules a world can switch on ---------- */
  tagged(e,t){return e.type===t||e.kind===t||e.d.tags?.includes(t)||this.sides[e.home??e.side].f.tags?.includes(t)}
  refresh(){ /* works out each unit's bonuses from technology, auras, events and states */
    const all=[...this.units,...this.buildings],P=this.pack,ST=P.states||{},au=all.filter(e=>e.d.aura&&(e.kind==='unit'||e.prog>=1));
    for(const e of all){
      const m={damage:1,speed:1,rate:1,range:0,armor:e.d.armor||0,dps:0,regen:e.d.regen||0,noShield:false,yield:1},safe=new Set();e.states=[];
      const mul=o=>{for(const k in o)if(k in m){if(k==='armor'||k==='dps'||k==='regen'||k==='range')m[k]+=o[k];else if(k==='noShield')m[k]=m[k]||o[k];else m[k]*=o[k]}};
      const s=this.sides[e.side];for(const k in s.up){const md=s.f.upgrades[k].mods||{};for(const t in md)if(t==='all'||this.tagged(e,t))mul(md[t])}
      const used=new Set();for(const a of au)if(a.side===e.side&&hyp(a.x-e.x,a.y-e.y)<=a.d.aura.radius+a.r){(a.d.aura.protects||[]).forEach(q=>safe.add(q));if(a!==e&&a.d.aura.mods&&!used.has(a.type)&&e.kind==='unit'){used.add(a.type);mul(a.d.aura.mods)}}
      const give=k=>{if(!e.states.includes(k)){e.states.push(k);mul(ST[k])}};
      for(const ev of this.events)if(ev.on)for(const a of ev.d.affects||[]){
        if(e.kind!==(a.kind||'unit')||a.tag&&!this.tagged(e,a.tag)||a.not&&this.tagged(e,a.not)||safe.has(a.state))continue;
        if(a.farFrom!==undefined&&this.buildings.some(b=>b.side===e.side&&b.prog>=1&&hyp(b.x-e.x,b.y-e.y)<a.farFrom))continue;give(a.state)}
      if(e.kind==='unit'){if(e.side===1&&(this.handicap||!this.sides[0].ai))m.damage*=this.level.power||1;if(e.d.unique)m.damage*=this.might(e.side);else if(e.size>1)m.damage*=.45+.55*this.alive(e)/e.size;
        const h=this.buildings.find(b=>b.side===e.side&&b.type===s.f.hq);if(h&&hyp(h.x-e.x,h.y-e.y)<9)m.regen+=e.max*.03}
      e.buffs=e.buffs.filter(b=>b.until>this.time);e.buffs.forEach(b=>give(b.s));e.m=m;
    }}
  tickEvents(dt){for(const ev of this.events){const d=ev.d;
    if(!ev.on&&!ev.warned&&this.time>=ev.at-(d.warn??12)){ev.warned=true;this.fx.push({k:'warn',ev})}
    if(!ev.on&&this.time>=ev.at){ev.on=true;ev.end=this.time+d.lasts;this.fx.push({k:'event',ev});this.trigger('event',d.id);
      if(d.spawns)for(let i=0;i<d.spawns.count;i++){const p=this.openSpot();if(p){const q=[[p[0],p[1]],[N-p[0],N-p[1]]];q.forEach(z=>{this.addNode(d.spawns.resource,z[0],z[1],d.spawns.amount);this.fx.push({k:'puff',x:z[0],y:z[1],c:this.pack.resources[d.spawns.resource].color})})}}
      this.refresh()}
    else if(ev.on&&this.time>=ev.end){ev.on=false;ev.warned=false;ev.at=ev.end+d.every;this.fx.push({k:'eventEnd',ev});this.trigger('eventEnd',d.id);this.refresh()}
    if(ev.on)for(const y of d.yields||[])for(const b of this.buildings)if(b.prog>=1&&this.tagged(b,y.tag))this.earn(b.side,y.resource,y.perSec*dt*b.m.yield)}
    for(const b of this.buildings)if(b.prog>=1&&b.d.makes)for(const r in b.d.makes)this.earn(b.side,r,b.d.makes[r]*dt*b.m.yield)}
  earn(side,r,v){const s=this.sides[side];s.res[r]+=v*s.income;s.got+=v*s.income}
  trigger(k,v){const me=this.sides[0];for(const s of this.story){const d=s.d,w=d.when||{};if(s.done||d.for&&d.for!==me.key)continue;
    const ok=k==='time'&&w.time!==undefined?this.time>=w.time:k===w.on&&(w.is===undefined||w.is===v);if(!ok)continue;s.done=true;
    if(d.say)this.fx.push({k:'say',who:d.who||'',text:d.say});if(d.give)for(const r in d.give)me.res[r]+=d.give[r];
    if(d.spawn){const sd=d.spawn.side||0,f=this.sides[sd].f,ty=d.spawn.unit;if(f.units[ty])for(let i=0;i<(d.spawn.count||1);i++){const h=this.home[sd];const u=this.addUnit(sd,ty,h[0]+3+i%3,h[1]-3-(i/3|0));this.fx.push({k:'puff',x:u.x,y:u.y,c:f.color})}}}}
  /* ---------- fighting ---------- */
  gap(a,b){return hyp(a.x-b.x,a.y-b.y)-a.r-b.r}
  reaches(a,t){return!t.d?.fly||(a.d.attack.range>1.6)}
  seek(a,r){let b=null,bs=1e9;const look=(l,w)=>{for(const t of l){if(t.side===a.side||t.hp<=0)continue;const d=this.gap(a,t);if(d>r||!this.reaches(a,t))continue;const s=d+w+(t.d.attack?0:3);if(s<bs){bs=s;b=t}}};look(this.units,0);look(this.buildings,4);return b}
  strike(a,t){const k=a.d.attack;a.cd=1/((k.rate||1)*a.m.rate);a.swing=this.time;a.face=Math.atan2(t.x-a.x,t.y-a.y);
    let v=k.damage*a.m.damage;for(const g in k.vs||{})if(this.tagged(t,g))v*=k.vs[g];
    if(k.range>1.6){this.shots.push({x:a.x,y:a.y,z:a.d.fly?2.6:a.kind==='building'?a.d.muzzle||2.4:1,sx:a.x,sy:a.y,n:a.kind==='unit'?this.alive(a):1,t,a,v,splash:k.splash||0,sp:k.speed||15,c:k.color||'#ffe9b0',arc:k.arc||0,d0:hyp(a.x-t.x,a.y-t.y)})}
    else{this.hit(a,t,v);if(k.splash)for(const u of this.units)if(u!==t&&u.side===t.side&&hyp(u.x-t.x,u.y-t.y)<k.splash)this.hit(a,u,v*.5)}
    this.fx.push({k:k.range>1.6?'shoot':'slash',x:t.x,y:t.y,side:a.side})}
  hit(a,t,v){if(t.hp<=0)return;v*=1-Math.min(.75,t.m.armor||0);if(t.sh>0&&!t.m.noShield){const s=Math.min(t.sh,v);t.sh-=s;v-=s;this.fx.push({k:'shield',id:t.id})}
    const was=t.hp/t.max;t.hp-=v;t.hurt=this.time;t.by=a.id;
    if(t.kind==='building'&&t.type===this.sides[t.side].f.hq&&was>=.5&&t.hp/t.max<.5)this.trigger(t.side?'enemyHalf':'homeHalf');
    if(t.side===0&&(!this.alarm||this.time-this.alarm>12)&&t.kind==='building'){this.alarm=this.time;this.fx.push({k:'alarm',x:t.x,y:t.y})}
    if(t.hp<=0){this.learn(a.side,t,t.kind==='building'?3:t.d.unique?4:t.d.gather?.5:t.d.pop||1);this.sides[a.side].kills++;this.sides[t.side].lost++;this.fx.push({k:'die',x:t.x,y:t.y,c:this.sides[t.side].f.color,big:t.kind==='building'||t.r>.6,side:t.side,name:t.d.name});
      if(t.d.unique)this.trigger(t.side?'enemyHeroDown':'heroDown')}}
  /* ---------- moving ---------- */
  go(u,x,y,stop,dt){
    const dx=x-u.x,dy=y-u.y,d=hyp(dx,dy);if(d<=stop)return true;let vx=dx/d,vy=dy/d;
    if(!u.d.fly&&!this.clear(u.x,u.y,x,y,stop)){
      const f=this.field(x,y,Math.max(0,stop-.3)),cx=u.x|0,cy=u.y|0;let b=f[cy*N+cx],bx=0,by=0;if(this.blocked[cy*N+cx])b=2e9;
      for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const a=cx+i,c=cy+j;if(a<0||c<0||a>=N||c>=N)continue;const n=c*N+a;if(f[n]>=b||this.blocked[n]&&f[n]>0)continue;
        if(i&&j&&(this.blocked[cy*N+a]||this.blocked[c*N+cx]))continue;b=f[n];bx=a+.5-u.x;by=c+.5-u.y}
      const q=hyp(bx,by);if(q>0){vx=bx/q;vy=by/q}}
    const s=Math.min(d,(u.lim||u.d.speed)*u.m.speed*dt);u.x+=vx*s;u.y+=vy*s;u.moving=true;const fa=Math.atan2(vx,vy);let da=fa-u.face;da=Math.atan2(Math.sin(da),Math.cos(da));u.face+=da*Math.min(1,dt*9);
    return false}
  fight(u,t,dt){const k=u.d.attack,r=k.range+(k.range>1.6?u.m.range:0);if(this.gap(u,t)<=r){if(u.cd<=0)this.strike(u,t);return}this.go(u,t.x,t.y,u.r+t.r+r*.9,dt)}
  tickUnit(u,dt){
    u.px=u.x;u.py=u.y;u.moving=false;u.cd-=dt;u.acd-=dt;const o=u.order,d=u.d;
    if(u.m.dps)u.hp=Math.min(u.max,u.hp-u.m.dps*dt);if(u.m.regen&&this.time-u.hurt>5)u.hp=Math.min(u.max,u.hp+u.m.regen*dt);if(u.hp<=0){if(u.m.dps){this.sides[u.side].lost++;this.fx.push({k:'die',x:u.x,y:u.y,c:this.sides[u.side].f.color,side:u.side,name:d.name})}return}
    if(d.shield&&!u.m.noShield&&this.time-u.hurt>4)u.sh=Math.min(d.shield.max,u.sh+d.shield.regen*dt);
    if(d.sway){u.sw=(u.sw??d.sway.every)-dt;if(u.sw<=0){const t=this.units.find(t=>t.side!==u.side&&t.hp/t.max<d.sway.below&&!t.d.unique&&hyp(t.x-u.x,t.y-u.y)<d.sway.range);if(t){u.sw=d.sway.every;t.side=u.side;t.order={t:'idle'};t.tgt=null;t.hp=Math.max(t.hp,t.max*.5);this.fx.push({k:'sway',x:t.x,y:t.y,id:t.id,side:u.side,c:this.sides[u.side].f.color,name:t.d.name})}}}
    if(o.t==='gather'){
      const n=this.byId.get(o.id),load=d.gather.load;
      if(u.carry&&(u.carry.n>=load||!n||u.carry.res!==n.type)){let b=null,bd=1e9;for(const q of this.buildings)if(q.side===u.side&&q.prog>=1&&(q.type===this.sides[u.side].f.hq||q.d.dropoff)){const g=this.gap(u,q);if(g<bd){bd=g;b=q}}
        if(b&&this.go(u,b.x,b.y,b.r+u.r+.55,dt)){this.earn(u.side,u.carry.res,u.carry.n);if(u.side===0)this.fx.push({k:'bank',x:u.x,y:u.y,res:u.carry.res,n:u.carry.n});u.carry=null}return}
      if(!n){const m=this.nearNode(u,o.res,16)||this.nearNode(u,null,40);if(m)u.order={t:'gather',id:m.id,res:m.type};else u.order={t:'idle'};return}
      o.res=n.type;if(this.go(u,n.x,n.y,n.r+u.r+.15,dt)){u.work=(u.work||0)+dt;u.swing=this.time-(u.work%.6)/3;u.face=Math.atan2(n.x-u.x,n.y-u.y);
        if(u.work>=d.gather.time){u.work=0;const g=Math.min(load,n.amount);n.amount-=g;u.carry={res:n.type,n:g}}}
      return}
    if(o.t==='build'){const b=this.byId.get(o.id);if(!b||b.prog>=1&&b.hp>=b.max){this.autoGather(u);return}
      if(this.go(u,b.x,b.y,b.r+u.r+.6,dt)){u.face=Math.atan2(b.x-u.x,b.y-u.y);u.swing=this.time-(this.time%.5)/3;
        if(b.prog<1){const p=dt/b.d.time;b.prog+=p;b.hp=Math.min(b.max,b.hp+b.max*.85*p);if(b.prog>=1){b.prog=1;this.fx.push({k:'built',b});if(b.side===0)this.trigger('built',b.type);this.refresh()}}else b.hp=Math.min(b.max,b.hp+b.max*dt/40)}
      return}
    if(!d.attack){if(o.t==='move'||o.t==='amove'){if(this.arrive(u,o,dt))u.order={t:'idle'}}else if(o.t==='idle')this.follow(u,dt);return}
    if(o.t==='move'){if(this.arrive(u,o,dt))u.order={t:'idle'};return}
    if(o.t==='attack'){const t=this.byId.get(o.id);if(!t||t.hp<=0||t.side===u.side){u.order={t:'idle'};return}this.fight(u,t,dt);return}
    u.look-=dt;if(u.look<=0){u.look=.35;u.tgt=this.seek(u,Math.max(6.5,d.attack.range+1.5)*(d.gather?.35:1));
      if(!u.tgt&&o.t==='idle'&&this.time-u.hurt<1){const t=this.byId.get(u.by);if(t&&t.hp>0&&t.side!==u.side&&this.reaches(u,t))u.tgt=t}}
    if(u.tgt&&u.tgt.hp>0&&u.tgt.side!==u.side){this.fight(u,u.tgt,dt);return}
    if(o.t==='amove'&&this.arrive(u,o,dt))u.order={t:'idle'}}
  follow(){}
  arrive(u,o,dt){const d=hyp(o.x-u.x,o.y-u.y),g=o.g;
    if(g){if(this.time>g.t){g.t=this.time+.3;const l=g.us.filter(w=>w.order.g===g&&w.hp>0);g.avg=l.reduce((a,w)=>a+hyp(w.order.x-w.x,w.order.y-w.y),0)/(l.length||1)}u.lim=Math.min(u.d.speed*1.1,g.pace*clamp(1+(d-g.avg)*.12,.45,1.4))}
    const there=this.go(u,o.x,o.y,.25,dt);u.lim=0;if(there){if(o.f!==undefined)u.face=o.f;return true}if(o.best===undefined||d<o.best-.15){o.best=d;u.stuck=0}else u.stuck+=dt;return u.stuck>(d<4?.8:6)}
  separate(){const U=this.units;for(let i=0;i<U.length;i++){const a=U[i];for(let j=i+1;j<U.length;j++){const b=U[j];if(!!a.d.fly!==!!b.d.fly)continue;const dx=b.x-a.x,dy=b.y-a.y,m=a.r+b.r;if(dx>m||dx<-m||dy>m||dy<-m)continue;const d=hyp(dx,dy);if(d>=m)continue;
      const wa=a.order.t==='gather',wb=b.order.t==='gather';if(wa||wb)continue;const p=(m-d)*.35,nx=d>.01?dx/d:Math.cos(i),ny=d>.01?dy/d:Math.sin(i);const ma=b.r/m,mb=a.r/m;a.x-=nx*p*ma*2;a.y-=ny*p*ma*2;b.x+=nx*p*mb*2;b.y+=ny*p*mb*2}}
    for(const u of U){u.x=clamp(u.x,1.2,N-1.2);u.y=clamp(u.y,1.2,N-1.2);if(!u.d.fly&&this.blocked[this.cell(u.x,u.y)]){if(!this.blocked[this.cell(u.px,u.py)]){u.x=u.px;u.y=u.py}else for(let r=1;r<6;r++){let done=false;for(let a=0;a<12;a++){const x=u.x+Math.cos(a*.524)*r*.7,y=u.y+Math.sin(a*.524)*r*.7;if(x>1&&y>1&&x<N-1&&y<N-1&&!this.blocked[this.cell(x,y)]){const q=hyp(x-u.x,y-u.y);u.x+=(x-u.x)/q*.45;u.y+=(y-u.y)/q*.45;done=true;break}}if(done)break}}}}
  tickBuilding(b,dt){b.cd-=dt;if(b.prog<1)return;const s=this.sides[b.side];
    if(b.d.attack&&b.cd<=0){const t=this.seek(b,b.d.attack.range+b.m.range);if(t&&t.kind==='unit')this.strike(b,t);else b.cd=.3}
    const q=b.queue[0];if(!q)return;q.t+=dt;if(q.t<q.total)return;b.queue.shift();
    if(q.up){s.up[q.up]=1;this.refresh();this.fx.push({k:'research',side:b.side,name:s.f.upgrades[q.up].name});return}
    const drop=b.d.drop&&b.rally&&!this.buildings.some(e=>e.side!==b.side&&hyp(e.x-b.rally[0],e.y-b.rally[1])<9);
    const a=b.rally?Math.atan2(b.rally[1]-b.y,b.rally[0]-b.x):b.side?2.35:-.78,rr=b.r+.9;
    const u=drop?this.addUnit(b.side,q.unit,b.rally[0]+this.R()*2-1,b.rally[1]+this.R()*2-1):this.addUnit(b.side,q.unit,clamp(b.x+Math.cos(a)*rr,1.5,N-1.5),clamp(b.y+Math.sin(a)*rr,1.5,N-1.5));
    if(drop){u.drop=this.time;this.fx.push({k:'drop',x:u.x,y:u.y})}
    if(u.d.gather)this.autoGather(u);else if(b.rally&&!drop)this.give(u,{t:'amove',x:b.rally[0]+this.R()-.5,y:b.rally[1]+this.R()-.5});
    this.fx.push({k:'trained',side:b.side,u});if(b.side===0)this.trigger('trained',q.unit);this.refresh()}
  /* ---------- the computer player: reads roles from the world file, never names ---------- */
  think(s){
    const A=s.ai,i=s.i,L=this.level,f=s.f,mine=this.units.filter(u=>u.side===i),W=mine.filter(u=>u.d.gather),army=mine.filter(u=>!u.d.gather),B=this.buildings.filter(b=>b.side===i),hq=B.find(b=>b.type===f.hq);if(!hq)return;
    const keys=Object.keys(this.pack.resources),scarce=this.nodes.filter(n=>n.type!==keys[0]);
    for(const w of W)if(w.order.t==='idle')this.autoGather(w);
    for(const r of keys.slice(1)){const ns=scarce.filter(n=>n.type===r&&hyp(n.x-hq.x,n.y-hq.y)<30);if(!ns.length)continue;const on=W.filter(w=>w.order.t==='gather'&&(w.order.res===r||this.byId.get(w.order.id)?.type===r)).length;
      if(on<Math.ceil(W.length*.3)&&s.res[r]<220){const w=W.find(w=>w.order.t==='gather'&&!w.carry&&this.byId.get(w.order.id)?.type===keys[0]);const n=w&&this.nearNode(hq,r);if(n)w.order={t:'gather',id:n.id}}}
    for(const b of B)if(b.prog<1&&!W.some(w=>w.order.t==='build'&&w.order.id===b.id)&&W[0])W[W.length-1].order={t:'build',id:b.id};
    if(W.length<L.workers&&hq.queue.length<1)this.train(hq,f.worker);
    const plan=f.plan||Object.keys(f.buildings).filter(k=>k!==f.hq),count=k=>B.filter(b=>b.type===k).length,want={};let goal=null;
    for(const k of plan){want[k]=(want[k]||0)+1;if(count(k)<want[k]&&!goal&&!(f.buildings[k].needs&&!this.has(i,f.buildings[k].needs)))goal=k}
    if(this.pop(i)>=this.cap(i)-2&&this.cap(i)<MAXPOP&&!B.some(b=>b.prog<1&&b.d.houses)){const h=Object.keys(f.buildings).filter(k=>k!==f.hq&&f.buildings[k].houses).sort((a,b)=>f.buildings[b].houses/Object.values(f.buildings[b].cost)[0]-f.buildings[a].houses/Object.values(f.buildings[a].cost)[0])[0];if(h)goal=h}
    let hold=false;
    if(goal&&W.length>4&&!B.some(b=>b.prog<1)){if(this.can(i,f.buildings[goal].cost)){const o=i?1:-1;for(let t=0;t<30;t++){const a=(i?2.35:-.78)+(this.R()-.5)*3.2,r=5+this.R()*6,x=hq.x+Math.cos(a)*r,y=hq.y+Math.sin(a)*r,p=this.snap(goal,i,x,y);if(this.canPlace(i,goal,...p)){const w=[...W].sort((q,z)=>hyp(q.x-x,q.y-y)-hyp(z.x-x,z.y-y)).slice(0,2);this.place(i,goal,x,y,w);break}}}else hold=army.length>=3+B.length}
    if(!hold)for(const b of B){if(b.prog<1||b.queue.length)continue;
      const r=(b.d.research||[]).filter(k=>!this.why(i,'upgrades',k));if(r.length&&army.length>4&&this.R()<.3){this.research(b,r[0]);continue}
      if(b.wish&&(--b.wait<0||!/^$|^Not enough/.test(this.why(i,'units',b.wish))))b.wish=null;
      if(!b.wish){const c=(b.d.trains||[]).filter(k=>k!==f.worker&&/^$|^Not enough/.test(this.why(i,'units',k)));let t=this.R()*c.reduce((a,k)=>a+(f.units[k].want||1),0);for(const k of c){t-=f.units[k].want||1;if(t<=0){b.wish=k;b.wait=14;break}}}
      if(b.wish&&!this.train(b,b.wish))b.wish=null}
    for(const u of army)if(u.d.ability&&u.acd<=0){const a=u.d.ability,foe=this.units.filter(e=>e.side!==i&&hyp(e.x-u.x,e.y-u.y)<a.radius+1).length;
      const hurt=army.filter(e=>e.hp<e.max*.6&&hyp(e.x-u.x,e.y-u.y)<a.radius).length;if(a.kind==='heal'?hurt>1:foe>2)this.cast(u)}
    const threat=this.units.find(e=>e.side!==i&&B.some(b=>hyp(b.x-e.x,b.y-e.y)<10)),free=army.filter(u=>u.order.t==='idle'||A.mode==='grow'),foeHQ=this.buildings.find(b=>b.side!==i&&b.type===this.sides[1-i].f.hq);
    if(threat&&A.mode!=='attack'){this.order(army.filter(u=>u.order.t==='idle'),{t:'amove',x:threat.x,y:threat.y});return}
    if(A.mode==='grow'){const g=[hq.x+(i?-5:5),hq.y+(i?5:-5)];const far=army.filter(u=>u.order.t==='idle'&&hyp(u.x-g[0],u.y-g[1])>7);if(far.length)this.order(far,{t:'amove',x:g[0],y:g[1]});
      if(foeHQ&&this.time>L.first&&(army.length>=A.wave||this.pop(i)>=MAXPOP-2)){A.mode='attack';A.wave=Math.min(28,A.wave+L.grow);A.size=army.length}}
    if(A.mode==='attack'&&foeHQ){const idle=army.filter(u=>u.order.t==='idle');if(idle.length)this.order(idle,{t:'amove',x:foeHQ.x,y:foeHQ.y});
      const c=army.find(u=>u.d.attack);B.forEach(b=>{if(b.d.drop&&c)b.rally=[c.x,c.y]});
      if(army.length<Math.max(2,A.size*.25)){A.mode='grow';this.order(army,{t:'move',x:hq.x+(i?-4:4),y:hq.y+(i?4:-4)});B.forEach(b=>{if(b.d.drop)b.rally=null})}}}
  /* ---------- one tick ---------- */
  step(dt){if(this.winner!==null)return;this.time+=dt;
    this.tickEvents(dt);this.trigger('time');
    this.rt=(this.rt||0)-dt;if(this.rt<=0){this.rt=.4;this.refresh()}
    for(const u of this.units)this.tickUnit(u,dt);this.separate();for(const b of this.buildings)this.tickBuilding(b,dt);
    for(const s of this.shots){const tx=s.t.x,ty=s.t.y,d=hyp(tx-s.x,ty-s.y),m=s.sp*dt;if(d<=m+.2){s.done=true;this.hit(s.a,s.t,s.v);if(s.splash)for(const u of[...this.units])if(u!==s.t&&u.side!==s.a.side&&hyp(u.x-tx,u.y-ty)<s.splash)this.hit(s.a,u,s.v*.6);this.fx.push({k:s.splash?'boom':'impact',x:tx,y:ty,c:s.c})}else{s.x+=(tx-s.x)/d*m;s.y+=(ty-s.y)/d*m}}
    this.shots=this.shots.filter(s=>!s.done);
    for(const s of this.sides)if(s.ai&&(s.ai.t-=dt)<=0){s.ai.t=1;this.think(s)}
    const dead=e=>{if(e.hp>0)return true;this.byId.delete(e.id);if(e.kind==='building'){this.mark(e,0);if(e.type===this.sides[e.side].f.hq&&this.winner===null){this.winner=1-e.side;this.fx.push({k:'over',win:this.winner===0})}}return false};
    this.units=this.units.filter(dead);this.buildings=this.buildings.filter(dead);
    this.nodes=this.nodes.filter(n=>n.amount>0||(this.byId.delete(n.id),false))}
}
root.RTS={Game,check,N,MAXPOP};if(typeof module!=='undefined')module.exports=root.RTS;
})(typeof window!=='undefined'?window:globalThis);
