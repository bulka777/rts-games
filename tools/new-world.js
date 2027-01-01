// Starts a world from the template and adds it to the menu.   npm run new -- my-world "My World"
const fs = require('fs'), path = require('path');
const [id, name] = process.argv.slice(2), dir = path.join(__dirname, '..', 'worlds');
if (!/^[a-z][a-z0-9-]*$/.test(id || '') || ['index', 'template'].includes(id)) { console.log('Usage: npm run new -- my-world "My World"\nThe id uses small letters, numbers and dashes.'); process.exit(1); }
const file = path.join(dir, id + '.json');
if (fs.existsSync(file)) { console.log(`worlds/${id}.json already exists.`); process.exit(1); }
const title = JSON.stringify(name || id);
fs.writeFileSync(file, fs.readFileSync(path.join(dir, 'template.json'), 'utf8').replace('"id": "template"', `"id": "${id}"`).replace('"name": "Template"', () => `"name": ${title}`));
const list = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify([...list, id]) + '\n');
console.log(`Made worlds/${id}.json and added it to the menu.\nEdit it, then run: npm run check -- ${id}`);
