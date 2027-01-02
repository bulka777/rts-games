/* rigs.js: loads detailed models made in Blender (.glb) and plays their animations.
   A world asks for one with "file" in a model. Until it has loaded, or if it cannot, the simple kit is drawn instead. */
(function(){
'use strict';
const T=THREE,files=new Map(),envs=new WeakMap();
/* Starts loading a file once. Returns a promise of true when it is ready to use. */
function load(url){let f=files.get(url);if(f)return f.wait;f={gltf:null};files.set(url,f);
  f.wait=T.GLTFLoader?new Promise(ok=>new T.GLTFLoader().load(url,g=>{f.gltf=g;ok(true)},undefined,e=>{console.warn('Could not load',url,e&&e.message||e);ok(false)})):Promise.resolve(false);return f.wait}
const ready=url=>!!(url&&files.get(url)?.gltf);
/* Something for polished metal to reflect: a soft sky, a warm floor and two bright windows. */
function surroundings(R){if(envs.has(R))return envs.get(R);const s=new T.Scene(),c=document.createElement('canvas');c.width=8;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);
  [[0,'#dfeaf2'],[.42,'#b9c7cc'],[.5,'#f3dcb4'],[.56,'#6a5a48'],[1,'#2c2a30']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,8,128);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({map:t,side:T.BackSide})));
  for(const[px,py,pz,w,h,v]of[[-9,10,7,7,5,5],[10,6,-5,4,7,2.2]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v*.95,v*.85),side:T.DoubleSide}));m.position.set(px,py,pz);m.lookAt(0,0,0);s.add(m)}
  const p=new T.PMREMGenerator(R),e=p.fromScene(s,.03).texture;p.dispose();envs.set(R,e);return e}
/* Copies a model with its own skeleton, so two of them can move differently. */
function copy(src){const map=new Map(),out=src.clone(true);const walk=(a,b)=>{map.set(a,b);a.children.forEach((c,i)=>walk(c,b.children[i]))};walk(src,out);
  src.traverse(a=>{if(!a.isSkinnedMesh)return;const b=map.get(a);b.skeleton=a.skeleton.clone();b.skeleton.bones=a.skeleton.bones.map(x=>map.get(x));b.bindMatrix.copy(a.bindMatrix);b.bind(b.skeleton,b.bindMatrix)});return out}
/* Makes one figure. Materials named "team" take the faction color. */
function make(url,team,R){const f=files.get(url)?.gltf;if(!f)return null;const o=copy(f.scene),env=surroundings(R),mats=new Map(),tint=new T.Color(team).convertSRGBToLinear();
  o.traverse(m=>{if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;let k=mats.get(m.material);if(!k){k=m.material.clone();k.envMap=env;k.envMapIntensity=k.metalness>.5?1.15:.35;if(/^team/.test(k.name))k.color.copy(tint);mats.set(m.material,k)}m.material=k});
  const mix=new T.AnimationMixer(o),act={};for(const c of f.animations)act[c.name.toLowerCase()]=mix.clipAction(c);
  const r={object:o,mix,act,now:null,once:null,
    /* Loops a clip, blending from whatever was playing. */
    loop(name,fade=.25){const a=act[name]||act.idle;if(!a||r.once||a===r.now)return;a.reset().setLoop(T.LoopRepeat).fadeIn(r.now?fade:0).play();r.now?.fadeOut(fade);r.now=a},
    /* Plays a clip once, then goes back to the loop. */
    play(name,hold=false){const a=act[name];if(!a)return false;if(r.once)r.once.stop();r.now?.fadeOut(.08);a.reset().setLoop(T.LoopOnce);a.clampWhenFinished=true;a.fadeIn(.08).play();r.once=a;r.hold=hold;r.now=null;return true},
    update(dt){mix.update(dt);if(r.once&&!r.hold&&r.once.time>=r.once.getClip().duration-.02){const a=r.once;r.once=null;a.fadeOut(.25)}},
    dispose(){mix.stopAllAction();mix.uncacheRoot(o);mats.forEach(m=>m.dispose());o.traverse(m=>m.skeleton?.dispose?.())}};
  r.loop('idle');return r}
/* Every model file a world mentions. */
function filesIn(pack){const l=new Set();for(const f of Object.values(pack.factions))for(const d of[...Object.values(f.units),...Object.values(f.buildings)])if(d.model?.file)l.add(d.model.file);return[...l]}
window.Rigs={load,ready,make,filesIn};
})();
