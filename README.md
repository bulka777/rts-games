# RTS Games

A real-time strategy game that runs in the browser, on phones and desktops. Every world is one data file, so you can add a new setting without touching the game code.

![Glasswake](docs/images/glasswake.jpg)

## Worlds

| World | Setting | Factions | The rule that makes it different |
|---|---|---|---|
| **Glasswake** | Far future, original | Orrery Houses, The Murmur | A low moon lifts gravity. Guns reach farther and the reef heals. |
| **Gaul, 52 BC** | Ancient history | Rome, Gallic tribes | In winter, squads far from their own buildings starve. |

## Play it

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

```
npm start
```

Then open http://localhost:8080. Opening `index.html` directly will not work, because browsers block it from loading the world files. The game loads Three.js from a public web address, so you need to be online.

## Add your own world

```
npm run new -- my-world "My World"     # copies the template and adds it to the menu
npm run check -- my-world              # explains any mistakes
npm run simulate -- my-world 40        # computer plays itself to test balance
npm start
```

| I want to... | Read |
|---|---|
| Make a new world | [docs/add-a-world.md](docs/add-a-world.md) |
| Add a faction, squad, hero, building or technology | [docs/add-a-faction.md](docs/add-a-faction.md) |
| Look up a field | [docs/world-format.md](docs/world-format.md) |
| Pick how something looks | [docs/model-kits.md](docs/model-kits.md) |
| Give a hero a detailed, animated model | [docs/blender-models.md](docs/blender-models.md) |
| Add a new kind of ability, event or model kit | [docs/extend-the-game.md](docs/extend-the-game.md) |

## What is where

```
index.html            page, menus and styling
src/engine.js         the rules: economy, squads, combat, events, computer player. Names no world.
src/models.js         model kits: turns "kit": "person" into a 3D figure
src/rigs.js           loads detailed Blender models and plays their animations
src/view.js           camera, touch and mouse controls, drawing, sound
worlds/index.json     which worlds are in the menu, in order
worlds/*.json         one file per world
worlds/template.json  a small working world to copy
models/               detailed models the game loads (.glb)
art/                  the Blender scripts that make them
compare.html          simple and detailed Admiral Quay, side by side
tools/                server, checker, balance simulator, new-world script
```

## Not built yet

Fog of war, multiplayer, a linked campaign, and detailed models for squads and buildings.
