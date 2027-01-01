/* models.js: turns a short model description from a world file into a 3D model.
   A model is a "kit" (person, beast, house...) plus colours and gear, and optional extra parts:
   [shape, colour, x,y,z, width,height,depth, turnX,turnY,turnZ]. Colour "team" is the faction's; a leading * glows. */
(function(){
'use strict';
const T=THREE,base={},S=a=>a.toNonIndexed?a.index?a.toNonIndexed():a:a;
const make={box:()=>new T.BoxGeometry(1,1,1),cyl:()=>new T.CylinderGeometry(.5,.5,1,9),tap:()=>new T.CylinderGeometry(.34,.5,1,8),cone:()=>new T.ConeGeometry(.5,1,8),pyr:()=>{const g=new T.ConeGeometry(.7071,1,4);g.rotateY(Math.PI/4);return g},
  ball:()=>new T.IcosahedronGeometry(.5,1),gem:()=>new T.OctahedronGeometry(.5,0),rock:()=>new T.DodecahedronGeometry(.5,0),ring:()=>{const g=new T.TorusGeometry(.5,.07,5,18);g.rotateX(Math.PI/2);return g},dome:()=>new T.SphereGeometry(.5,10,5,0,Math.PI*2,0,Math.PI/2),
  arc:()=>new T.TorusGeometry(.5,.05,4,10,Math.PI),gable:()=>{const s=new T.BufferGeometry(),a=[-.5,-.5,.5],b=[.5,-.5,.5],c=[0,.5,.5],d=[-.5,-.5,-.5],e=[.5,-.5,-.5],f=[0,.5,-.5];
    s.setAttribute('position',new T.Float32BufferAttribute([a,b,c,e,d,f,b,e,f,b,f,c,d,a,c,d,c,f,d,e,b,d,b,a].flat(),3));return s}};
const shape=n=>base[n]||(base[n]=S((make[n]||make.box)()));
const O=new T.Object3D(),col=c=>new T.Color(c).convertSRGBToLinear();
function merge(parts){
  const P=[],C=[],v=new T.Vector3();
  for(const[sh,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0]of parts){
    O.position.set(x,y,z);O.scale.set(sx,sy,sz);O.rotation.set(rx,ry,rz);O.updateMatrix();const a=shape(sh).attributes.position,k=col(c);
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(O.matrix);P.push(v.x,v.y,v.z);C.push(k.r,k.g,k.b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
const dk=(c,k)=>{const q=new T.Color(c);return'#'+(k<0?q.lerp(new T.Color('#0b0b18'),-k):q.lerp(new T.Color('#fff4e0'),k)).getHexString()};
const windows=(n,w,y,z,c)=>Array.from({length:n},(_,i)=>['box',c,(i-(n-1)/2)*w,y,z,.26,.36,.06]);

const GEAR={
  spear:()=>[['cyl','#5d4630',.44,1,.2,.06,2.1,.06,.12],['gem','#dfe3ea',.44,2.1,.33,.16,.42,.1]],
  shield:()=>[['cyl','team',-.42,.82,.26,.66,.08,.66,1.45,0,.2],['ball','#dfe3ea',-.42,.82,.32,.2,.2,.14]],
  sword:()=>[['box','#e8ecf4',.46,1.15,.45,.09,1.15,.05,.7],['box','#c9a24a',.46,.76,.12,.34,.08,.1,.7]],
  beam:()=>[['box','*#9fe6ff',.48,1.2,.55,.1,1.3,.07,.75],['cyl','#39475a',.48,.72,.1,.12,.3,.12,.75]],
  hammer:()=>[['cyl','#5d4630',.48,.95,.25,.09,1.35,.09,.35],['box','#8f97a6',.48,1.58,.48,.34,.36,.62,.35]],
  bow:()=>[['arc','#6b4a2e',.42,.95,.3,1.1,1.1,1,0,Math.PI/2,-Math.PI/2],['cyl','#caa06a',-.16,1.05,-.28,.2,.6,.16,0,0,.5]],
  axe:()=>[['cyl','#5d4630',.42,.85,.22,.06,.85,.06,.4],['box','#b9c0cc',.42,1.2,.45,.06,.26,.3,.4]],
  pick:()=>[['cyl','#5d4630',.42,.85,.22,.06,.9,.06,.4],['cone','#b9c0cc',.42,1.25,.55,.14,.7,.14,1.7]],
  basket:()=>[['tap','#a07a4a',0,.86,-.36,.5,.6,.4,Math.PI],['cyl','#7a5a34',0,1.16,-.36,.52,.08,.42]],
  lantern:(o)=>[['cyl','#5d4630',.46,1.15,.2,.07,2.2,.07],['box','#4a3426',.46,2.2,.42,.06,.06,.5],['ball','*#ffd27a',.46,1.92,.62,.42,.5,.42],['cone','#4a3426',.46,2.2,.62,.42,.2,.42]],
  rifle:(o)=>[['box','#2e3440',.24,.9,.42,.13,.18,.85],['box',o.lamp||'*#ffcf6a',.24,.93,.82,.09,.1,.14]],
  longrifle:(o)=>[['box','#2e3440',.24,.95,.55,.11,.16,1.5],['box',o.lamp||'*#ff6f8a',.24,1.08,.35,.09,.1,.26]],
  cape:()=>[['tap','team',0,.74,-.27,.82,1.1,.16,.14]],
  plates:(o)=>[['dome',o.metal||'team',-.36,.98,0,.42,.36,.46],['dome',o.metal||'team',.36,.98,0,.42,.36,.46]],
  horn:()=>[['cone','#e0b04a',.3,1.1,.42,.42,.6,.42,-1.9]],
  banner:()=>[['cyl','#5d4630',-.3,1.45,-.22,.06,2.2,.06],['box','team',-.3,2.2,-.58,.05,.62,.72]],
  eagle:()=>[['cyl','#5d4630',-.34,1.45,-.1,.06,2.3,.06],['box','team',-.34,2.05,-.1,.56,.44,.06],['gem','#f0c850',-.34,2.72,-.1,.66,.34,.16]],
  gladius:()=>[['box','#e8ecf4',.42,.85,.45,.08,.1,.62]],
  longsword:()=>[['box','#d9dee8',.45,1.15,.42,.09,1,.05,.6]],
  scutum:()=>[['box','team',-.34,.72,.34,.62,.95,.1,0,-.15],['ball','#f0c850',-.34,.72,.42,.2,.2,.12]],
  oval:()=>[['ball','team',-.38,.72,.32,.56,1,.14,0,-.2],['box','#e8dcc0',-.38,.72,.41,.08,.8,.04,0,-.2]],
  boiler:()=>[['cyl','#b8803a',0,1,-.46,.62,.9,.62],['dome','#d8a04a',0,1.44,-.46,.62,.36,.62],['ball','*#ff9a3a',0,.95,-.76,.3,.3,.12],['cyl','#3a2c22',.24,1.72,-.56,.14,.8,.14],['cyl','#3a2c22',-.24,1.62,-.56,.14,.6,.14]],
  carnyx:()=>[['cyl','#e0b04a',.3,1.6,.1,.09,1.9,.09],['ball','#e0b04a',.3,2.55,.24,.28,.3,.52]]};
const HEAD={
  hood:o=>[['cone',dk(o.cloth,-.15),0,1.47,-.05,.5,.52,.5,-.15],['ball',o.skin,0,1.27,.08,.33]],
  helm:o=>[['ball',o.skin,0,1.27,.06,.32],['dome',o.metal||'#b8bcc4',0,1.3,0,.48,.5,.48],['box','team',0,1.57,-.02,.08,.2,.5]],
  crown:o=>[['ball',o.skin,0,1.3,.03,.36],['cyl','#f0c850',0,1.5,0,.38,.16,.38],['ball',dk(o.skin,-.6),0,1.34,-.08,.38]],
  visor:o=>[['ball',o.cloth,0,1.3,0,.44,.46,.44],['box',o.lamp||'*#6fd0ff',0,1.32,.18,.32,.1,.1]],
  hardhat:o=>[['ball',o.skin,0,1.25,.04,.34],['dome','team',0,1.33,0,.46,.42,.46],['cyl','team',0,1.33,.06,.54,.05,.56]],
  goggles:o=>[['ball',o.skin,0,1.27,.02,.36],['box','*#ffcf6a',0,1.32,.19,.3,.1,.05],['dome','#3a3034',0,1.34,-.03,.4,.34,.4]],
  hair:o=>[['ball',o.skin,0,1.27,.04,.35],['ball',o.hair||'#2a1c18',0,1.4,-.06,.44,.34,.44]],
  leaf:o=>[['ball',o.skin,0,1.24,.04,.38],['cone','team',0,1.58,-.02,.3,.5,.14,-.3],['ball','*#e9ffb0',-.09,1.28,.21,.08],['ball','*#e9ffb0',.09,1.28,.21,.08]],
  antler:o=>[['ball',o.skin,0,1.27,.05,.34],['cone',o.cloth,0,1.46,-.06,.44,.4,.44,-.2],['cone','#c9b48a',-.24,1.66,0,.1,.6,.1,0,0,.5],['cone','#c9b48a',.24,1.66,0,.1,.6,.1,0,0,-.5]],
  plume:o=>[['ball',o.skin,0,1.27,.06,.32],['dome',o.metal||'#e0c060',0,1.3,0,.48,.5,.48],['dome','team',0,1.5,0,.14,.46,.74]],
  torc:o=>[['ball',o.skin,0,1.27,.04,.36],['ball',o.hair||'#c9742e',0,1.4,-.06,.44,.36,.44],['box',o.hair||'#c9742e',0,1.16,.17,.22,.08,.08],['ring','#f0c850',0,1.08,.02,.36]]};
function person(o){const c=o.cloth||'#777',d=dk(c,-.4),sk=o.skin||'#d9a77c';const p=[
  ['box',d,-.14,.26,0,.2,.52,.24],['box',d,.14,.26,0,.2,.52,.24],['tap',c,0,.8,0,.66,.68,.5],['box','team',0,.72,.2,.3,.5,.12],['box',dk(c,-.55),0,.56,0,.6,.1,.46],
  ['box',dk(c,-.12),-.35,.82,.08,.16,.5,.19,-.35],['box',dk(c,-.12),.35,.82,.1,.16,.5,.19,-.5],['ball',sk,-.35,.6,.18,.16],['ball',sk,.35,.62,.22,.16],...(HEAD[o.head]||HEAD.hair)({...o,cloth:c,skin:sk})];
  (o.gear||[]).forEach(g=>GEAR[g]&&p.push(...GEAR[g](o)));const b=o.bulk||1;return p.map(q=>{q=[...q];while(q.length<8)q.push(q.length===5||q.length<5?0:q[5]);[2,3,4,5,6,7].forEach(i=>q[i]*=b);return q})}
const scale=(p,k)=>p.map(q=>{q=[...q];while(q.length<8)q.push(q[5]);for(let i=2;i<8;i++)q[i]*=k;return q});
const KIT={person,
  rider:o=>[...scale(KIT.beast({fur:o.horse||'#6b4a34',belly:'#4a3426',long:true,plain:true}),1.12),...person(o).filter((q,i)=>i>1).map(q=>{q=[...q];q[3]+=.55;q[4]-=.12;return q})],
  beast:o=>{const f=o.fur,b=o.belly,k=o.bulk||1,l=o.long?.72:.46;const p=[['ball',f,0,l+.3,-.08,.62*k,.62*k,1.25],['ball',b,0,l+.16,-.05,.5*k,.48,1],['ball','team',0,l+.52*k,-.12,.5*k,.2,.7],
    ['ball',f,0,l+.56,.62,.42,.42,.5],['box',b,0,l+.48,.88,.2,.18,.24],['cone',f,-.13,l+.8,.56,.13,.26,.1],['cone',f,.13,l+.8,.56,.13,.26,.1],['cone',f,0,l+.36,-.82,.18,.6,.18,-2]];
    if(!o.plain)p.push(['ball',o.eyes||'*#fff',-.12,l+.62,.84,.09],['ball',o.eyes||'*#fff',.12,l+.62,.84,.09]);
    for(const x of[-.2,.2])for(const z of[-.42,.34])p.push(['tap',dk(f,-.3),x*k,l/2,z,.2*k,l+.1,.22*k]);
    if(o.horns)for(const s of[-1,1])p.push(['cone',o.horns,s*.3,l+1.1,.5,.1,.8,.1,0,0,-s*.7],['cone',o.horns,s*.52,l+1.35,.5,.08,.55,.08,0,0,s*.3],['cone',o.horns,s*.34,l+1.1,.64,.07,.4,.07,.9]);
    return scale(p,o.size||1)},
  moth:o=>[['ball',o.body,0,0,0,.34,.34,.9],['ball',o.body,0,.05,.48,.34],['ball',o.eyes,-.12,.1,.62,.13],['ball',o.eyes,.12,.1,.62,.13],['ball',o.wing,-.68,.08,.12,1.2,.07,.78,0,.35,.18],['ball',o.wing,.68,.08,.12,1.2,.07,.78,0,-.35,-.18],['ball','team',-.5,.05,-.42,.72,.07,.6,0,-.4,.15],['ball','team',.5,.05,-.42,.72,.07,.6,0,.4,-.15],['cone',o.body,-.1,.35,.6,.04,.4,.04,.5,0,.3],['cone',o.body,.1,.35,.6,.04,.4,.04,.5,0,-.3]],
  craft:o=>[['cone',o.hull,0,0,.35,.5,1.5,.34,Math.PI/2],['box',o.dark,0,.02,-.45,.5,.26,.5],['box',o.hull,-.62,0,-.2,.9,.07,.55,0,.4],['box',o.hull,.62,0,-.2,.9,.07,.55,0,-.4],['box','team',-.98,.03,-.36,.16,.16,.6],['box','team',.98,.03,-.36,.16,.16,.6],['box','team',0,.28,-.5,.06,.42,.4],['ball',o.lamp,-.16,0,-.74,.2],['ball',o.lamp,.16,0,-.74,.2],['ball','#1a2430',0,.14,.3,.24,.2,.5]],
  drone:o=>[['ball',o.hull,0,.85,0,.66,.5,.7],['ring',o.dark,0,.85,0,.95],['box','team',0,1.1,0,.34,.1,.44],['ball',o.lamp,0,.86,.32,.24],['cyl',o.dark,-.3,.45,.1,.08,.55,.08,0,0,-.3],['cyl',o.dark,.3,.45,.1,.08,.55,.08,0,0,.3],['ball',o.lamp,0,.5,0,.16]],
  walker:o=>[['box',o.hull,0,1.5,.05,1,.62,1.05],['box','team',0,1.84,-.05,.7,.12,.7],['box',o.dark,0,1.15,0,.6,.26,.6],['box',o.lamp,0,1.55,.59,.56,.14,.06],['cyl',o.dark,-.66,1.5,.35,.2,1,.2,Math.PI/2],['cyl',o.dark,.66,1.5,.35,.2,1,.2,Math.PI/2],['ball',o.lamp,-.66,1.5,.86,.16],['ball',o.lamp,.66,1.5,.86,.16],...[-1,1].flatMap(s=>[['box',o.hull,s*.42,.95,-.12,.22,.62,.3,.5],['box',o.dark,s*.42,.45,-.05,.18,.75,.22,-.35],['box',o.hull,s*.42,.08,.1,.36,.16,.62]])],
  rig:o=>[['box',o.hull,0,.72,-.2,1.05,.62,1.2],['box',o.dark,-.55,.3,-.15,.34,.5,1.6],['box',o.dark,.55,.3,-.15,.34,.5,1.6],['box','team',0,1.2,-.45,.72,.4,.56],['box',o.lamp,0,1.22,-.15,.5,.16,.06],['cyl',o.dark,0,.72,.5,.6,.3,.6,Math.PI/2],['cone','#aab0ba',0,.72,1.05,.66,.95,.66,Math.PI/2],['ring',o.hull,0,.72,.85,.56,.8,.56,Math.PI/2],['cyl',o.dark,.36,1.3,-.7,.14,.7,.14]],
  engine:o=>[['box',o.wood,0,.55,0,.3,.2,1.7],['box',o.wood,0,.95,.35,1.5,.14,.16,0,.0,.0],['box',dk(o.wood,-.2),-.38,.95,.2,.9,.1,.1,0,-.6],['box',dk(o.wood,-.2),.38,.95,.2,.9,.1,.1,0,.6],['box','team',0,.92,.05,.34,.3,.5],['cyl','#3a2c22',-.5,.4,-.2,.8,.12,.8,0,0,Math.PI/2],['cyl','#3a2c22',.5,.4,-.2,.8,.12,.8,0,0,Math.PI/2],['cone','#dfe3ea',0,.98,.9,.14,.4,.14,Math.PI/2]],
  crab:o=>{const p=[['dome',o.shell,0,.34,0,1.15,1,1],['ball',dk(o.shell,-.35),0,.34,0,1.05,.3,.9],['dome','team',0,.62,-.12,.72,.62,.5],['ball',o.eyes,-.16,.56,.5,.13],['ball',o.eyes,.16,.56,.5,.13]];
    for(const s of[-1,1]){for(let i=0;i<3;i++)p.push(['cone',o.leg,s*.66,.2,-.34+i*.32,.13,.62,.13,0,0,s*2.1]);p.push(['tap',o.leg,s*.46,.3,.56,.16,.5,.16,1.2,0,-s*.3],['gem',o.shell,s*.42,.34,.86,.34,.26,.5])}
    if(o.reef)for(let i=0;i<7;i++){const a=i*.9;p.push(['tap',i%2?o.reef:dk(o.reef,.3),Math.cos(a)*.3,.95+(i%3)*.1,Math.sin(a)*.26-.08,.14,.5+(i%3)*.16,.14,Math.sin(a)*.5,0,-Math.cos(a)*.5])}
    if(o.pearls)p.push(['ball','*#fff0fa',0,1.25,-.1,.34],['ball','*#fff0fa',.34,.95,.16,.2],['ball','*#fff0fa',-.34,.95,.16,.2]);return scale(p,o.size||1)},
  stalk:o=>{const p=[['ball',dk(o.coral,-.3),0,.12,0,.62,.3,.62],['tap',o.coral,0,.55,0,.36,.9,.36,.1],['dome',o.pale,0,1,.08,.7,.5,.7,.35],['ball',o.lamp,0,1.06,.3,.24],['ring','team',0,.5,0,.5]];for(let i=0;i<5;i++){const a=i*1.257;p.push(['cone',o.coral,Math.cos(a)*.32,.1,Math.sin(a)*.32,.14,.5,.14,Math.sin(a)*1.7,0,-Math.cos(a)*1.7])}return p},
  jelly:o=>{const p=[['dome',o.bell,0,.1,0,1.1,1.1,1.1],['ball',o.pale,0,.1,0,1,.2,1],['ball',o.lamp,0,.16,0,.46,.5,.46],['ring','team',0,.14,0,1.14]];for(let i=0;i<7;i++){const a=i*.9;p.push(['cone',i%2?o.pale:o.bell,Math.cos(a)*.32,-.5,Math.sin(a)*.32,.11,1.1+(i%3)*.3,.11,Math.PI+Math.sin(a)*.15,0,0])}
    if(o.crown)for(let i=0;i<6;i++){const a=i*1.047;p.push(['gem',o.lamp,Math.cos(a)*.5,.72,Math.sin(a)*.5,.14,.42,.14,Math.sin(a)*.5,0,-Math.cos(a)*.5])}return scale(p,o.size||1)},
  sloop:o=>[['ball',o.hull,0,0,0,.5,.4,1.6],['box',o.brass,0,.12,0,.36,.08,1.3],['cyl',dk(o.hull,-.3),0,.55,.05,.05,1,.05],['gable','team',0,.62,-.12,.05,.85,.9,0,0,0],['box',o.brass,-.5,.02,-.2,.7,.05,.3,0,.3,.15],['box',o.brass,.5,.02,-.2,.7,.05,.3,0,-.3,-.15],['ball',o.lamp,0,.05,.86,.26],['ball',o.lamp,0,0,-.84,.18]],
  chair:o=>[['dome',o.brass,0,.05,0,1.2,.9,1.2,Math.PI],['cyl',o.brass,0,.08,0,1.3,.1,1.3],['ball',o.lamp,0,-.44,0,.3],['box',o.cloth,0,.6,-.36,.72,1.1,.14,-.12],['ring','team',0,1.25,-.44,1.35,1.35,1.35,Math.PI/2],['ring',o.brass,0,1.25,-.5,1.7,1.7,1.7,Math.PI/2],['ball',o.lamp,0,2.1,-.5,.22],['ball',o.lamp,.78,1.5,-.5,.16],['ball',o.lamp,-.78,1.5,-.5,.16],
    ['tap',o.cloth,0,.5,0,.72,.8,.66],['box','team',0,.55,.3,.24,.6,.1],['ball',o.skin,0,1.08,.04,.36],['ball',o.hair,0,1.22,-.06,.44,.34,.42],['ball',o.hair,0,1.42,-.1,.22],['box',dk(o.cloth,-.15),.38,.66,.2,.14,.14,.5],['ball',o.lamp,.4,.8,.46,.24],['box',dk(o.cloth,-.15),-.38,.56,.18,.14,.14,.5]],
  /* ---- buildings ---- */
  orrery:o=>{const p=[['cyl',dk(o.stone,-.3),0,.15,0,4,.3,4],['cyl',o.stone,0,.95,0,2.9,1.4,2.9],['cyl','team',0,1.5,0,3,.16,3],['dome',o.green,0,1.65,0,2.6,2.2,2.6],['box',o.brass,0,.7,1.42,.8,1.1,.12],['ball',o.lamp,0,3.5,0,.8],['ring',o.brass,0,3.5,0,2.2,2.2,2.2,.35],['ring',o.brass,0,3.5,0,1.6,1.6,1.6,-.7,0,.5],['ball',o.brass,1.02,3.2,.3,.34],['ball','team',-.7,3.95,-.2,.28],['ball',o.green,-.3,3.3,1,.3]];
    for(let i=0;i<6;i++){const a=i*1.047+.52;p.push(['cyl',o.stone,Math.cos(a)*1.7,.9,Math.sin(a)*1.7,.3,1.5,.3],['ball',o.brass,Math.cos(a)*1.7,1.75,Math.sin(a)*1.7,.34])}return p},
  coral:o=>{const p=[],arm=(x,z,h,w,c,tx=0,tz=0)=>p.push(['tap',c,x,h/2,z,w,h,w,tx,0,tz],['ball',dk(c,.35),x-Math.sin(tz)*h/2,h/2+Math.cos(tz)*h/2,z+Math.sin(tx)*h/2,w*.62]),f=o.form,big=f==='heart'?4:f==='pod'||f==='spine'?1.9:3;
    p.push(['cyl',dk(o.coral,-.45),0,.08,0,big,.16,big],['ring','team',0,.2,0,big*.94]);
    if(f==='heart'){p.push(['ball',o.coral,0,1.1,0,2.5,2.2,2.3],['ball',o.lamp,0,1.3,.92,.9,1,.5],['dome',o.pale,0,2,0,1.7,1.4,1.6],['ball',o.lamp,0,2.9,0,.5],['ring','team',0,1.9,0,2.3]);for(let i=0;i<8;i++){const a=i*.785+.39;arm(Math.cos(a)*1.45,Math.sin(a)*1.45,1.5+(i%3)*.6,.46,i%2?o.coral:dk(o.coral,-.2),Math.sin(a)*.3,-Math.cos(a)*.3)}}
    if(f==='pod')p.push(['ball',o.coral,0,.65,0,1.3,1.2,1.3],['dome',o.pale,0,1.05,0,.9,.9,.9],['ball',o.lamp,0,.6,.58,.36],['ball',dk(o.coral,-.2),.62,.35,.3,.6],['ball',dk(o.coral,.15),-.58,.32,.36,.5]);
    if(f==='shelf')for(let i=0;i<4;i++)p.push(['cyl',i%2?o.pale:o.coral,(i%2?.35:-.3),.5+i*.5,-.25,2.3-i*.38,.2,1.9-i*.3,.08,0,i%2?.1:-.1],['ball',o.lamp,(i%2?.9:-.9)*(1-i*.14),.3+i*.5,.55,.24]);
    if(f==='shelf')p.push(['tap',dk(o.coral,-.25),0,1,-.3,.8,2,.8],['ball','team',0,2.35,-.3,.4]);
    if(f==='chime'){for(let i=0;i<6;i++){const a=i*1.047,h=1.5+(i*29%4)*.35;arm(Math.cos(a)*1.05,Math.sin(a)*1.05,h,.3,i%2?o.coral:dk(o.coral,.15),Math.sin(a)*.15,-Math.cos(a)*.15);p.push(['gem',o.lamp,Math.cos(a)*.8,h-.35,Math.sin(a)*.8,.2,.5,.2])}p.push(['dome',o.pale,0,.16,0,1.1,.7,1.1],['ball',o.lamp,0,.75,0,.5])}
    if(f==='spine'){p.push(['tap',o.coral,0,1,0,.8,1.9,.8],['dome',o.pale,0,1.9,0,1.1,.9,1.1],['ball',o.lamp,0,2.1,.45,.4]);for(let i=0;i<7;i++){const a=i*.9;p.push(['cone',dk(o.coral,-.2),Math.cos(a)*.42,2.5,Math.sin(a)*.42,.12,.9,.12,Math.sin(a)*.5,0,-Math.cos(a)*.5])}}return p},
  keep:o=>{const p=[['box',dk(o.wall,-.35),0,.15,0,4,.3,4],['box',o.wall,0,1.15,0,2.7,1.9,2.5],['gable',o.roof,0,2.7,0,3.1,1.4,2.9],['box',o.trim,0,.75,1.27,.75,1.2,.08],['box','team',-.9,1.3,1.3,.5,1.1,.06],['box','team',.9,1.3,1.3,.5,1.1,.06],['cyl',o.wall,0,3.4,-.4,1,1.7,1],['cone',o.roof,0,5.1,-.4,1.5,1,1.5],['ball',o.lamp||'team',0,4.45,-.4,.9]];
    for(const x of[-1.55,1.55])for(const z of[-1.55,1.55])p.push(['cyl',o.wall,x,1,z,.85,1.9,.85],['cone',o.roof,x,2.35,z,1.15,.9,1.15]);return p},
  house:o=>[['box',o.wall,0,.5,0,1.5,1,1.3],['gable',o.roof,0,1.4,0,1.8,.85,1.6],['box',o.trim,-.2,.38,.67,.36,.7,.05],['box','*#ffd98a',.38,.58,.67,.26,.28,.05],['cyl',o.trim,.5,1.7,-.3,.24,.7,.24],['box','team',-.2,.84,.71,.52,.14,.1]],
  hut:o=>[['cyl',o.wall,0,.4,0,1.5,.8,1.5],['cone',o.roof,0,1.3,0,2,1.2,2],['box','#241a16',0,.35,.74,.42,.62,.08],['ball','team',0,1.95,0,.26],['ring','team',0,.84,0,1.55]],
  longhouse:o=>[['box',dk(o.wall,-.3),0,.1,0,3.9,.2,3.9],['box',o.wall,0,.75,0,2.4,1.3,3.3],['gable',o.roof,0,2.2,0,3.1,1.8,3.7],['box',o.trim,0,.7,1.68,.7,1.1,.06],['box','team',-.75,.95,1.7,.4,.8,.05],['box','team',.75,.95,1.7,.4,.8,.05],['cyl',o.trim,-.35,3.3,1.85,.12,1.1,.12,0,0,.5],['cyl',o.trim,.35,3.3,1.85,.12,1.1,.12,0,0,-.5],['ball','*#ffb45a',0,.5,2,.26]],
  yard:o=>[['box',dk(o.wall,-.3),0,.06,0,3,.12,3],['box',o.wall,-.2,.75,-.7,2.3,1.3,1.3],['gable',o.roof,-.2,1.85,-.7,2.6,.9,1.6],['box',o.trim,-.5,.55,-.02,.6,.95,.06],['box','team',.5,.85,-.02,.5,.7,.05],['cyl',o.trim,1.2,1.3,1.1,.1,2.6,.1],['box','team',1.2,2.25,.72,.06,.6,.72],['cyl',o.trim,-.9,.45,.9,.12,.9,.12],['ball','#c9a66a',-.9,.95,.9,.42,.5,.42],['box',o.trim,.2,.3,.95,.8,.5,.4],['box',o.trim,-1.42,.3,0,.1,.6,2.9],['box',o.trim,1.42,.3,-.3,.1,.6,2.2]],
  chapel:o=>[['box',dk(o.wall,-.3),0,.08,0,2.9,.16,2.9],['box',o.wall,0,.95,-.1,1.7,1.7,2.2],['gable',o.roof,0,2.3,-.1,2.05,1.1,2.5],['box',o.wall,0,1.6,.95,.9,3,.7],['pyr',o.roof,0,3.6,.95,1.15,1.1,.95],['ball',o.lamp||'team',0,2.55,1.33,.44],['box',o.trim,0,.5,1.32,.46,.85,.06],['box','team',-.66,1.1,1.02,.3,.9,.06],['box','team',.66,1.1,1.02,.3,.9,.06]],
  lamp:o=>[['cyl',o.wall,0,.3,0,1.5,.6,1.5],['tap',o.wall,0,1.6,0,1.1,2.4,1.1],['cyl',o.trim,0,2.85,0,1.25,.16,1.25],['ball',o.lamp,0,3.4,0,.95],['cone',o.trim,0,4.1,0,1.3,.6,1.3],['box','team',0,1.5,.47,.4,1,.08]],
  tower:o=>[['box',dk(o.wall,-.3),0,.1,0,1.9,.2,1.9],...[-.6,.6].flatMap(x=>[-.6,.6].map(z=>['box',o.wall,x,1.3,z,.2,2.6,.2])),['box',o.wall,0,2.6,0,1.7,.16,1.7],['box',o.wall,0,2.9,.8,1.7,.5,.1],['box',o.wall,0,2.9,-.8,1.7,.5,.1],['box',o.wall,.8,2.9,0,.1,.5,1.7],['box',o.wall,-.8,2.9,0,.1,.5,1.7],['pyr',o.roof,0,3.9,0,2,.8,2],['box','team',0,1.9,.72,.7,.8,.05],['box',dk(o.wall,-.2),0,1,.62,1.2,.1,.08,0,0,.6]],
  mound:o=>{const k=o.big?1.35:1,p=[['cyl',dk(o.bark,-.3),0,.08,0,2.9,.16,2.9],['tap',o.bark,0,.95,0,2.2,1.8,2.2],['ball',o.leaf,0,2,0,2.1,1.3,2.1],['ball',dk(o.leaf,.15),.6,2.3,.3,1.1,.8,1.1],['ball',dk(o.leaf,-.15),-.7,2.1,-.3,1.2,.9,1.2],['box','#1c1412',0,.5,1,.6,.85,.3,-.25],['ball',o.lamp,-.45,1.15,.86,.24],['ball',o.lamp,.45,1.15,.86,.24],['ring','team',0,1.45,0,1.9]];
    for(let i=0;i<7;i++){const a=i*.9+.5;p.push(['cone',o.bark,Math.cos(a)*1.15,.32,Math.sin(a)*1.15,.45,1.3,.45,Math.sin(a)*1.1,0,-Math.cos(a)*1.1])}return scale(p,k)},
  ring:o=>{const p=[['cyl',dk(o.stone,-.35),0,.06,0,3,.12,3],['cyl',o.lamp,0,.14,0,1.1,.06,1.1],['ring','team',0,.16,0,1.9]];for(let i=0;i<7;i++){const a=i*.9,h=1.5+(i*37%5)*.22;p.push(['box',i%2?o.stone:dk(o.stone,-.15),Math.cos(a)*1.18,h/2,Math.sin(a)*1.18,.46,h,.3,0,-a+1.57,.06])}p.push(['gem',o.lamp,0,1.5,0,.5,.85,.5]);return p},
  thorn:o=>{const p=[['cyl',dk(o.bark,-.2),0,.1,0,1.8,.2,1.8],['tap',o.bark,0,1.1,0,.9,2.1,.9],['ball',o.leaf,0,2.35,0,1.25,1.05,1.25],['ball',o.lamp,0,2.5,.5,.5],['ring','team',0,1.75,0,1.05]];for(let i=0;i<6;i++){const a=i*1.05;p.push(['cone',o.bark,Math.cos(a)*.62,.5,Math.sin(a)*.62,.2,1.2,.2,Math.sin(a)*.8,0,-Math.cos(a)*.8],['cone',dk(o.leaf,.3),Math.cos(a)*.7,2.4,Math.sin(a)*.7,.14,.5,.14,Math.sin(a)*1.5,0,-Math.cos(a)*1.5])}return p},
  spire:o=>{const p=[['cyl',o.dark,0,.12,0,4,.24,4],['cyl',o.hull,0,.7,0,2.9,1,2.9],['box',o.lamp,0,.72,1.45,.9,.2,.08],['tap',o.hull,0,2.3,0,1.9,2.4,1.9],['cyl','team',0,2.2,0,1.66,.3,1.66],['cone',o.hull,0,4.3,0,1.3,1.9,1.3],['ball',o.lamp,0,5.35,0,.34],['ring',o.dark,0,3.5,0,2.3]];for(let i=0;i<4;i++){const a=i*1.571+.785;p.push(['box',o.hull,Math.cos(a)*1.55,1.1,Math.sin(a)*1.55,.25,2.1,.9,0,-a+1.57],['ball',o.lamp,Math.cos(a)*1.85,.35,Math.sin(a)*1.85,.2])}return p},
  dome:o=>[['cyl',o.dark,0,.1,0,1.9,.2,1.9],['dome',o.hull,0,.2,0,1.65,1.9,1.65],['ring','team',0,.3,0,1.72],['box',o.lamp,0,.5,.76,.5,.2,.12],['cyl',o.dark,.5,1.1,-.3,.08,.9,.08],['ball',o.lamp,.5,1.55,-.3,.12]],
  pad:o=>[['cyl',o.dark,0,.14,0,3,.28,3],['ring',o.lamp,0,.3,.25,1.7],['box','team',0,.3,.25,.18,.05,1],['box','team',0,.3,.25,1,.05,.18],['box',o.hull,0,1,-1.05,2.2,1.5,.7],['box',o.lamp,0,1.3,-.68,1.5,.16,.05],['cyl',o.hull,-1.2,1.3,-.8,.5,2.4,.5],['cyl',o.hull,1.2,1.3,-.8,.5,2.4,.5],['cone','team',-1.2,2.7,-.8,.56,.5,.56],['cone','team',1.2,2.7,-.8,.56,.5,.56]],
  sail:o=>[['cyl',o.hull,0,.15,0,1.6,.3,1.6],['cyl',o.hull,0,1,0,.2,1.7,.2],['box',o.lamp,-.62,1.75,.05,1.05,.06,1.35,.55,0,.25],['box',o.lamp,.62,1.75,.05,1.05,.06,1.35,.55,0,-.25],['box',o.hull,0,1.78,.05,.16,.12,1.4,.55],['box','team',0,.42,.55,.6,.24,.3]],
  lab:o=>[['box',o.dark,0,.1,0,2.9,.2,2.9],['box',o.hull,-.5,.85,-.1,1.6,1.3,2.2],['dome',o.hull,.75,.2,.5,1.3,2,1.3],['box',o.lamp,-.5,1,1.02,1.1,.22,.06],['box','team',-.5,1.56,-.1,1.2,.14,1.8],['cyl',o.dark,.8,1.4,-.8,.16,2.4,.16],['dome',o.hull,.8,2.5,-.8,1.1,.6,1.1,2.3],['ball',o.lamp,.8,2.75,-.5,.2],['box',o.lamp,.75,.55,1.1,.34,.3,.1]],
  turret:o=>[['cyl',o.dark,0,.15,0,1.8,.3,1.8],['tap',o.hull,0,.95,0,1.3,1.4,1.3],['cyl','team',0,1.6,0,.95,.14,.95],['box',o.hull,0,2,0,.9,.62,.95],['cyl',o.dark,-.24,2.02,.85,.16,1,.16,Math.PI/2],['cyl',o.dark,.24,2.02,.85,.16,1,.16,Math.PI/2],['box',o.lamp,0,2.18,.49,.44,.12,.05]],
  works:o=>[['box',o.dark,0,.12,0,4,.24,4],['box',o.wall,-.4,1.1,-.2,2.6,1.8,2.8],['gable',o.dark,-1.05,2.35,-.2,1.3,.7,2.8],['gable',o.dark,.25,2.35,-.2,1.3,.7,2.8],['cyl',o.wall,1.35,1.9,-.9,.9,3.6,.9],['cyl',o.wall,1.35,1.5,.3,.75,2.8,.75],['ball',o.lamp,1.35,3.75,-.9,.7,.4,.7],['ball',o.lamp,1.35,2.95,.3,.56,.34,.56],['box',o.lamp,-.4,.7,1.22,1,.9,.08],['box','team',-.4,1.55,1.23,2.2,.36,.07],['rock','#8a5a4a',1.3,.5,1.4,1.1,.8,1]],
  coil:o=>[['cyl',o.wall,0,.15,0,1.7,.3,1.7],['cyl',o.wall,0,1.1,0,.34,1.8,.34],['ring',o.lamp,0,.8,0,1.1],['ring','team',0,1.2,0,.95],['ring',o.lamp,0,1.6,0,.8],['ball',o.lamp,0,2.2,0,.56]],
  camp:o=>{const p=[['box',dk(o.wall,-.3),0,.08,0,4,.16,4],['box',o.wall,0,1,-.3,2.1,1.6,1.9],['pyr',o.roof,0,2.3,-.3,2.6,1,2.4],['box',o.trim,0,.7,.68,.6,1.1,.05],['box','team',-.7,1.05,.69,.4,.9,.05],['box','team',.7,1.05,.69,.4,.9,.05],['cyl',o.trim,0,3.3,-.3,.1,1.5,.1],['gem','#f0c850',0,4.15,-.3,.9,.44,.2],['box','team',0,3.55,-.3,.7,.5,.06]];
    for(let i=-4;i<=4;i++)for(const s of[-1,1]){p.push(['cone',o.trim,s*1.9,.5,i*.44,.24,1,.24]);if(s<0||Math.abs(i)>1)p.push(['cone',o.trim,i*.44,.5,s*1.9,.24,1,.24])}return p},
  tent:o=>[['gable',o.roof,0,.7,0,1.7,1.4,1.7],['gable','team',0,.72,0,1.74,1.4,.3],['box','#241a16',0,.4,.86,.36,.75,.03],['cyl',o.trim,0,.8,.9,.07,1.6,.07]],
  /* ---- land ---- */
  tree:o=>[['tap',o.bark,0,.7,0,.36,1.4,.36],['ball',o.leaf,0,1.9,0,1.7,1.4,1.7],['ball',o.leaf2||o.leaf,.35,2.4,.2,1.1,.9,1.1],['ball',dk(o.leaf,-.2),-.4,1.7,-.2,1,.9,1]],
  crystal:o=>[['rock',o.base,0,.15,0,1.3,.5,1.3],['gem',o.color,0,.75,0,.5,1.5,.5,.1],['gem',o.color,.36,.5,.15,.34,.95,.34,0,0,-.4],['gem',o.color,-.34,.45,-.1,.32,.85,.32,.2,0,.45]],
  pearl:()=>[['ball','*#ffe6f4',0,.42,0,.72],['ball','*#ffd0ea',.5,.24,.2,.42],['ball','*#fff6fb',-.4,.2,.34,.34],['dome','#c85a8a',0,.3,0,1.3,.5,1.2,Math.PI]],
  rocks:o=>[['rock',o.color,0,.4,0,1.4,1,1.2],['rock',dk(o.color,-.2),.55,.25,.4,.8,.6,.8],['gem',o.vein,-.2,.85,.2,.4,.7,.4,.3,0,.4],['gem',o.vein,.35,.6,-.2,.3,.55,.3,-.3,0,-.5]],
  wheat:o=>{const p=[['box',dk(o.color,-.5),0,.04,0,1.7,.08,1.5]];for(let i=0;i<14;i++)p.push(['cone',i%3?o.color:dk(o.color,.25),(i%5-2)*.33+(i%2)*.08,.42,((i/5|0)-1)*.44,.2,.9,.2,(i%4-1.5)*.1,0,(i%3-1)*.1]);return p},
  rock:o=>[['rock',o.color,0,.35,0,1.5,1.1,1.4,.3,.5],['rock',dk(o.color,-.18),.4,.2,.35,.9,.7,.8,.1,1]],
  crag:o=>[['rock',o.color,0,.6,0,1.3,1.9,1.2,.1,.4,.1],['rock',dk(o.color,.1),-.3,.3,.3,1,.8,.9]],
  fern:o=>[0,1,2,3,4].map(i=>['cone',i%2?o.color:dk(o.color,.15),Math.cos(i*1.26)*.16,.14,Math.sin(i*1.26)*.16,.1,.42,.06,Math.sin(i*1.26)*.7,0,-Math.cos(i*1.26)*.7]),
  cap:()=>[['cyl','#e6d9bd',0,.12,0,.09,.26,.09],['dome','#c4523a',0,.22,0,.34,.3,.34],['cyl','#e6d9bd',.2,.08,.1,.06,.16,.06],['dome','#d8774a',.2,.14,.1,.2,.2,.2]],
  shard:o=>[['gem',dk(o.rock,.25),0,.15,0,.2,.6,.2,.2,0,.3],['gem',o.rock,.15,.1,.1,.16,.4,.16,0,0,-.5]],
  pebble:o=>[['rock',o.rock,0,.05,0,.3,.18,.26],['rock',dk(o.rock,.15),.22,.04,.1,.16,.12,.16]],
  tuft:o=>[['cone',dk(o.color,.2),0,.16,0,.1,.4,.1,.2],['cone',o.color,.1,.12,.05,.08,.34,.08,0,0,-.4],['cone',o.color,-.1,.12,0,.08,.32,.08,0,0,.4]],
  bush:o=>[['ball',dk(o.color,-.2),0,.2,0,.6,.5,.6],['ball',o.color,.25,.16,.1,.4,.36,.4]]};
const cache=new Map();
const lit=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true,fog:false});
function geo(model,team){const key=JSON.stringify(model)+team;let g=cache.get(key);if(g)return g;
  const parts=[...(KIT[model.kit]?KIT[model.kit](model):[]),...(model.add||[])].map(p=>{p=[...p];if(p[1]==='team')p[1]=team;if(p[1]==='*team')p[1]='*'+team;return p});
  const a=parts.filter(p=>p[1][0]!=='*'),b=parts.filter(p=>p[1][0]==='*').map(p=>{p[1]=p[1].slice(1);return p});
  g={body:a.length?merge(a):null,glow:b.length?merge(b):null};cache.set(key,g);return g}
function mesh(model,team='#888888'){const g=geo(model,team),o=new T.Group();if(g.body){const m=new T.Mesh(g.body,lit);m.castShadow=true;m.receiveShadow=true;o.add(m)}if(g.glow)o.add(new T.Mesh(g.glow,glow));return o}
const litI=lit.clone(),glowI=glow.clone(); /* copies for batched drawing */
window.Models={mesh,geo,lit,glow,litI,glowI,col,dk,KITS:Object.keys(KIT),GEAR:Object.keys(GEAR),HEADS:Object.keys(HEAD),SHAPES:Object.keys(make),clear(){cache.forEach(g=>{g.body?.dispose();g.glow?.dispose()});cache.clear()}};
})();
