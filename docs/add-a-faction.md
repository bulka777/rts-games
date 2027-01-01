# Add a faction

Factions live under `"factions"` in a world file. A world needs at least two. With three or more, your opponent is picked at random from the others. The menu shows the first four.

## The smallest faction that works

- a headquarters (`hq`) that trains the worker
- a `worker` with a `gather` section
- one building that trains fighters
- one building with `houses`, so the army can grow

```json
"east": {
  "name": "East", "color": "#8a6ae0", "blurb": "Shown in the menu.",
  "tags": ["desert"],
  "hq": "palace", "worker": "digger",
  "plan": ["camp", "tower", "tent", "camp"],
  "buildings": { },
  "units": { },
  "upgrades": { }
}
```

`plan` is the order the computer player builds in. List a building twice if it should build two. `tags` on a faction apply to everything in it, which is handy for events.

The quickest way is to copy a faction that already works, rename its keys, then change one unit at a time.

## Add a squad

Put it in `units`, then add its key to some building's `trains` list.

```json
"guard": {
  "name": "Guards", "info": "Front line", "tags": ["foot"],
  "squad": 5, "r": 0.95,
  "hp": 128, "armor": 0.15, "speed": 2.5,
  "cost": { "wood": 62 }, "time": 9,
  "attack": { "damage": 13, "range": 0.8, "rate": 1 },
  "model": { "kit": "person", "cloth": "#4a5a78", "skin": "#c98f66", "head": "helm", "gear": ["spear", "shield"] }
}
```

`hp`, `damage` and `cost` are for the **whole squad**, not each soldier. `squad` is how many figures you see. As health drops, figures fall and the squad hits less hard.

Good starting numbers:

| Kind | squad | r | hp | speed | damage | range | rate | main cost |
|---|---|---|---|---|---|---|---|---|
| Worker | 3 | 0.6 | 60 | 3 | 4 | 0.5 | | 50 |
| Front line | 5 to 6 | 0.95 to 1 | 125 | 2.5 | 13 | 0.8 | 1 | 60 |
| Shooters | 5 | 0.95 | 70 | 2.7 | 11 | 5.8 | 0.85 | 75 |
| Fast riders | 3 | 1.15 | 145 | 4.2 | 16 | 0.9 | 1 | 90 |
| Flyers | 3 | 0.95 | 105 | 3.6 | 14 | 2.6 | 0.9 | 88 |
| Heavy | 2 | 1.15 | 380 | 2 | 30 | 0.7 | 0.6 | 145 |
| Hero | 1 | 0.7 | 800 | 2.9 | 36 | 1 | 0.9 | 200 |

An attack with `range` above 1.6 is a ranged attack. Only ranged attacks can hit flyers, so give every faction at least one.

## Add a hero

A hero is a unit with `"unique": true` and no `squad`. It shows up in the menu automatically. A faction can have several, and the player picks one.

```json
"captain": {
  "name": "The Captain", "short": "Captain", "info": "Lifts nearby squads", "unique": true,
  "hp": 780, "armor": 0.2, "speed": 2.8, "r": 0.7,
  "cost": { "wood": 200, "crystal": 70 }, "time": 28, "want": 3,
  "attack": { "damage": 36, "range": 1, "rate": 0.9, "splash": 1.2 },
  "ability": { "name": "Rally", "kind": "rally", "state": "roused", "lasts": 12, "radius": 8, "cooldown": 28, "cost": { "crystal": 25 } },
  "model": { "kit": "person", "bulk": 1.35, "cloth": "#e8e0cc", "skin": "#c98f66", "head": "crown", "gear": ["sword", "cape"] }
}
```

Also add the key to a building's `trains` list, so a fallen hero can be trained again. Heroes start at 60% of these numbers and grow 12 points a level, up to level 5.

## Add a building

```json
"tower": {
  "name": "Tower", "info": "Shoots nearby enemies", "hp": 560, "size": 2,
  "cost": { "wood": 100 }, "time": 14,
  "attack": { "damage": 13, "range": 7.4, "rate": 0.95 },
  "model": { "kit": "tower", "wall": "#8a7458", "roof": "#3a5a8a" }
}
```

`size` is its footprint in squares: 2 for small, 3 for normal, 4 for a headquarters. Add `"needs": "barracks"` to lock it until that building is finished.

## Add a technology

Put it in `upgrades`, then add its key to a building's `research` list.

```json
"steel": {
  "name": "Better steel", "info": "Foot squads hit 15% harder",
  "cost": { "wood": 130, "crystal": 40 }, "time": 25,
  "mods": { "foot": { "damage": 1.15 } }
}
```

Each key in `mods` is a tag, a unit or building key, or `unit`, `building` or `all`.

## Check it

```
npm run check -- my-world
npm run simulate -- my-world 40
```

The simulator also lists units the computer never trained. That usually means they cost too much or are locked too late.
