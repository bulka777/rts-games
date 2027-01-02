# Detailed models from Blender

Any hero can use a detailed, animated model in place of a kit. Add `file` to its model and keep the kit:

```json
"model": { "file": "models/admiral-quay.glb", "kit": "chair", "cloth": "#1f6b66", ... }
```

The kit is drawn until the file has loaded, and stays if it cannot load. Files work for **single figures** only, which means units without `squad`. Squads and buildings still use kits.

## What the file needs

| | |
|---|---|
| Format | glTF binary, `.glb`, without Draco or Meshopt compression |
| Size | About 1.3 units is one person's height. Aim for under 25,000 triangles and 1.5 MB |
| Facing | `-Y` in Blender, which the exporter turns into the game's forward |
| Origin | The ground for walkers. For flyers, the middle of the body. The game lifts them |
| Faction color | Name a material `team` and the game recolors it |
| Color | Plain material colors. Vertex colors multiply them, which is how Quay's soft shadows are stored |

## Animations

Name them exactly like this. Capital letters do not matter.

| Name | Plays | Length |
|---|---|---|
| `Idle` | Over and over while standing. Also used when another is missing | 2 to 6 s |
| `Move` | Over and over while moving | 1 to 2 s |
| `Attack` | Once per attack | Under 1 s |
| `Cast` | Once when the hero uses a power | 1 to 2 s |
| `Fall` | Once when the hero falls. A flyer should drop about 1.9 units | 1 to 1.5 s |

In Blender, give each animation its own NLA track with that name, then export with Animation Mode set to **NLA Tracks**.

## Two ways to make one

**By hand.** Model in Blender, or start from a model you have the right to use, then export it as `.glb` into `models/`.

**By script.** `art/admiral_quay.py` builds the whole Admiral from code, and `art/kit.py` holds reusable shapes, bones, animation and export. You do not need the Blender app, only its Python package:

```
pip install bpy
python3 art/admiral_quay.py
```

Each `bpy` release works with one Python version only. This was made with bpy 5.3.1 on Python 3.13.

## Check it

`npm run check` confirms the file exists. Then run `npm start` and open http://localhost:8080/compare.html to see Admiral Quay next to her simple version. To view your own hero there, change `houses` and `quay` in `compare.html`.
