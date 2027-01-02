// Checks world files and explains problems in plain words.   npm run check   or   npm run check -- gaul
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Game, check } = require('../src/engine.js');
const dir = path.join(__dirname, '..', 'worlds');

// Load the model kits without a browser, so their names can be checked too.
const Stub = class { clone() { return this; } };
const box = { THREE: new Proxy({}, { get: () => Stub }), window: {}, Math, JSON, Object, Array, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/models.js'), 'utf8'), box);
const { KITS, GEAR, HEADS, SHAPES } = box.window.Models;

function extra(p) {
  const bad = [], res = Object.keys(p.resources);
  const model = (m, who) => {
    if (!m.kit && !m.add) return bad.push(`${who}: the model needs a "kit" or an "add" list`);
    if (m.kit && !KITS.includes(m.kit)) bad.push(`${who}: there is no kit called "${m.kit}". See docs/model-kits.md`);
    if (m.head && !HEADS.includes(m.head)) bad.push(`${who}: there is no head called "${m.head}"`);
    for (const g of m.gear || []) if (!GEAR.includes(g)) bad.push(`${who}: there is no gear called "${g}"`);
    if (m.file && !fs.existsSync(path.join(__dirname, '..', m.file))) bad.push(`${who}: there is no file at "${m.file}"`);
    for (const a of m.add || []) if (!SHAPES.includes(a[0])) bad.push(`${who}: there is no shape called "${a[0]}"`);
  };
  for (const [k, r] of Object.entries(p.resources)) { if (r.model) model(r.model, k); else if (r.nodes) bad.push(`${k}: a resource found on the map needs a model`); }
  for (const e of p.events || []) {
    if (!e.id) bad.push(`${e.name}: the event needs an "id"`);
    if (e.spawns && !p.resources[e.spawns.resource]?.model) bad.push(`${e.name}: it drops "${e.spawns.resource}", which needs a model`);
    for (const y of e.yields || []) if (!res.includes(y.resource)) bad.push(`${e.name}: it yields "${y.resource}", which is not a resource`);
  }
  for (const [fk, f] of Object.entries(p.factions)) {
    const trained = new Set(Object.values(f.buildings).flatMap(b => b.trains || []));
    for (const b of f.plan || []) if (!f.buildings[b]) bad.push(`${fk}: the plan lists "${b}", which is not a building`);
    for (const [k, b] of Object.entries(f.buildings)) {
      model(b.model, `${fk}.${k}`);
      if (b.needs && !f.buildings[b.needs]) bad.push(`${fk}.${k} needs "${b.needs}", which is not a building`);
      for (const r in b.makes || {}) if (!res.includes(r)) bad.push(`${fk}.${k} makes "${r}", which is not a resource`);
    }
    for (const [k, u] of Object.entries(f.units)) { model(u.model, `${fk}.${k}`); if (u.model.file && u.squad > 1) bad.push(`${fk}.${k}: model files only work for single figures such as heroes, so remove "squad" or "file"`); if (!trained.has(k)) bad.push(`${fk}.${k}: no building trains it, so nobody can build it`); }
    if (!f.units[f.worker].gather) bad.push(`${fk}: the worker "${f.worker}" needs a "gather" section`);
  }
  for (const s of p.story || []) {
    if (s.for && !p.factions[s.for]) bad.push(`Story: "${s.for}" is not a faction`);
    for (const r in s.give || {}) if (!res.includes(r)) bad.push(`Story: it gives "${r}", which is not a resource`);
  }
  return bad;
}

const listed = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5));
let failed = false;
for (const name of names) {
  let bad;
  try {
    const p = JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8'));
    bad = check(p);
    if (!bad.length) bad = extra(p);
    if (!bad.length && p.id !== name) bad.push(`The file is ${name}.json but its id is "${p.id}". They should match`);
    if (!bad.length) { const g = new Game(p, { auto: true }); for (let i = 0; i < 1200 && g.winner === null; i++) { g.step(.1); g.fx.length = 0; } }
  } catch (e) { bad = [e.message]; }
  if (bad.length) { failed = true; console.log(`✗ ${name}`); bad.forEach(b => console.log('   - ' + b)); }
  else console.log(`✓ ${name}${listed.includes(name) || name === 'template' ? '' : '  (not in worlds/index.json, so it is not in the menu)'}`);
}
for (const n of listed) if (!fs.existsSync(path.join(dir, n + '.json'))) { failed = true; console.log(`✗ worlds/index.json lists "${n}", but worlds/${n}.json does not exist`); }
process.exit(failed ? 1 : 0);
