// Plays computer-versus-computer matches to test balance.   npm run simulate -- gaul 40
const fs = require('fs'), path = require('path');
const { Game } = require('../src/engine.js');
const [name, count = '40'] = process.argv.slice(2);
if (!name) { console.log('Usage: npm run simulate -- <world> [matches]'); process.exit(1); }
const pack = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'worlds', name + '.json'), 'utf8'));
const keys = Object.keys(pack.factions);
for (let a = 0; a < keys.length; a++) for (let b = a + 1; b < keys.length; b++) {
  const pair = [keys[a], keys[b]], wins = { [pair[0]]: 0, [pair[1]]: 0, draw: 0 }, built = {};
  let minutes = 0;
  for (let i = 0; i < +count; i++) {
    const g = new Game(pack, { seed: i * 17 + 3, player: pair[i % 2], enemy: pair[1 - i % 2], auto: true, level: 'normal' });
    while (g.winner === null && g.time < 1500) { g.step(.1); for (const f of g.fx) if (f.k === 'trained') built[f.u.type] = (built[f.u.type] || 0) + 1; g.fx.length = 0; }
    wins[g.winner === null ? 'draw' : g.sides[g.winner].key]++; minutes += g.time / 60;
  }
  console.log(`${pack.factions[pair[0]].name} ${wins[pair[0]]}  |  ${pack.factions[pair[1]].name} ${wins[pair[1]]}  |  no winner after 25 min: ${wins.draw}`);
  console.log(`Average match: ${(minutes / count).toFixed(1)} minutes`);
  console.log('Trained:', Object.entries(built).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  const never = pair.flatMap(k => Object.keys(pack.factions[k].units).filter(u => !built[u] && !pack.factions[k].units[u].unique));
  if (never.length) console.log('Never trained:', never.join(', '));
}
