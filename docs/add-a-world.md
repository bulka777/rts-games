# Add a world

A world is one file in `worlds/`. You never edit the game code.

## 1. Start from the template

```
npm run new -- my-world "My World"
```

This copies `worlds/template.json` to `worlds/my-world.json` and adds `my-world` to `worlds/index.json`, which controls the menu. The template already works, so you can play it at once and change one thing at a time.

## 2. Decide the one rule

A new world should play differently, not only look different. That difference lives in `events`. Three examples:

| World | Event | What it changes |
|---|---|---|
| Glasswake | The low moon | One side shoots farther, the other heals |
| Gaul | Winter | Squads more than 13 steps from their own buildings starve |
| Template | The storm | Slows everyone except the storm-born, and drops crystals |

An event applies a **state** (a named set of bonuses or penalties) to whoever it affects:

```json
"states": {
  "starving": { "name": "Starving", "color": "#a9c8f0", "dps": 1.6, "speed": 0.85 }
},
"events": [{
  "id": "winter", "name": "Winter",
  "first": 120, "every": 110, "warn": 20, "lasts": 35,
  "warnText": "The first frost.", "text": "Snow on the roads.",
  "affects": [{ "farFrom": 13, "state": "starving" }]
}]
```

Times are in seconds. All the ways to choose who is affected are in [world-format.md](world-format.md#events).

## 3. Set the resources

The **first** resource is the main one. Put it on the map with `nodes`. A second resource works best when it is scarce: a few nodes, or dropped by your event with `spawns`.

## 4. Set the look

`look` holds the ground, sky and menu colors. An event can have its own `look`, so the sky changes while it lasts. `font` needs to be a font that `index.html` loads: Cinzel, Marcellus, Almendra or Chakra Petch. To use another Google Font, add it to the font link at the top of `index.html`.

## 5. Write the two factions

See [add-a-faction.md](add-a-faction.md).

## 6. Add story lines

```json
"story": [
  { "when": { "time": 2 }, "for": "rome", "who": "The Legate", "say": "Bring in the grain." },
  { "when": { "on": "built", "is": "forge" }, "who": "Smith", "say": "The fires are lit.", "give": { "iron": 40 } }
]
```

Each line plays once. `for` limits it to players of one faction.

## 7. Check, balance, play

```
npm run check -- my-world
npm run simulate -- my-world 40
npm start
```

Aim for each side to win 15 to 25 of 40 matches. If one side runs away with it, change health or damage by about 5% and run it again. Small changes have big effects, because winning the first fight often decides the match.

To remove a world from the menu, take its name out of `worlds/index.json`.
