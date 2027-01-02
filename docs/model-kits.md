# Model kits

Every model is a `kit` plus colors. Blue in these pictures marks the parts that take the faction's color.

![Kits](images/kits.jpg)

```json
"model": { "kit": "person", "cloth": "#4a5a78", "skin": "#c98f66", "head": "helm", "gear": ["spear", "shield"] }
```

Put `*` before a color to make it glow, such as `"*#ffd070"`. This suits `lamp`, `eyes`, `vein` and crystals.

## Units

| Kit | You can set |
|---|---|
| `person` | `cloth`, `skin`, `hair`, `metal`, `lamp`, `head`, `gear`, `bulk` |
| `rider` | `horse`, everything person takes |
| `beast` | `belly`, `bulk`, `eyes`, `fur`, `horns`, `long`, `size` |
| `moth` | `body`, `eyes`, `wing` |
| `craft` | `dark`, `hull`, `lamp` |
| `drone` | `dark`, `hull`, `lamp` |
| `walker` | `dark`, `hull`, `lamp` |
| `rig` | `dark`, `hull`, `lamp` |
| `engine` | `wood` |
| `crab` | `eyes`, `leg`, `pearls`, `reef`, `shell`, `size` |
| `stalk` | `coral`, `lamp`, `pale` |
| `jelly` | `bell`, `crown`, `lamp`, `pale`, `size` |
| `sloop` | `brass`, `hull`, `lamp` |
| `chair` | `brass`, `cloth`, `hair`, `lamp`, `skin` |

- `bulk` on a person and `size` on a creature change scale, such as `1.4` for a hero.
- `beast`: `horns` is a color and adds antlers. `"long": true` gives long legs.
- `crab`: `reef` is a color and grows coral on its back. `"pearls": true` adds pearls.
- `jelly`: `"crown": true` adds a ring of spikes.
- `moth`, `craft`, `jelly`, `sloop` and `chair` are made for units with `"fly": true`.

### Heads and gear for `person` and `rider`

![Heads and gear](images/heads-and-gear.jpg)

## Buildings

| Kit | You can set |
|---|---|
| `orrery` | `brass`, `green`, `lamp`, `stone` |
| `coral` | `coral`, `form`, `lamp`, `pale` |
| `keep` | `lamp`, `roof`, `trim`, `wall` |
| `house` | `roof`, `trim`, `wall` |
| `hut` | `roof`, `wall` |
| `longhouse` | `roof`, `trim`, `wall` |
| `yard` | `roof`, `trim`, `wall` |
| `chapel` | `lamp`, `roof`, `trim`, `wall` |
| `lamp` | `lamp`, `trim`, `wall` |
| `tower` | `roof`, `wall` |
| `mound` | `bark`, `big`, `lamp`, `leaf` |
| `ring` | `lamp`, `stone` |
| `thorn` | `bark`, `lamp`, `leaf` |
| `spire` | `dark`, `hull`, `lamp` |
| `dome` | `dark`, `hull`, `lamp` |
| `pad` | `dark`, `hull`, `lamp` |
| `sail` | `hull`, `lamp` |
| `lab` | `dark`, `hull`, `lamp` |
| `turret` | `dark`, `hull`, `lamp` |
| `works` | `dark`, `lamp`, `wall` |
| `coil` | `lamp`, `wall` |
| `camp` | `roof`, `trim`, `wall` |
| `tent` | `roof`, `trim` |

- `coral` has five shapes, set with `form`: `heart`, `pod`, `shelf`, `chime` or `spine`.
- `mound`: `"big": true` suits a headquarters.
- Made for size 4: `keep`, `longhouse`, `camp`, `spire`, `works`, `orrery`, `coral` with `heart`, `mound` with `big`.
- Made for size 2: `house`, `hut`, `tent`, `dome`, `lamp`, `tower`, `thorn`, `turret`, `sail`, `coil`, `coral` with `pod` or `spine`.
- The rest suit size 3.

## Resources and scenery

| Kit | You can set |
|---|---|
| `tree` | `bark`, `leaf`, `leaf2` |
| `crystal` | `base`, `color` |
| `rocks` | `color`, `vein` |
| `pearl` | nothing |
| `wheat` | `color` |
| `rock` | `color` |
| `crag` | `color` |
| `fern` | `color` |
| `cap` | nothing |
| `shard` | `rock` |
| `pebble` | `rock` |
| `tuft` | `color` |
| `bush` | `color` |

Scenery in `look.decor` uses the world's `ground2` and `rock` colors by itself.

## Add extra parts

`add` puts simple shapes on top of a kit, or builds a model with no kit at all:

```json
"model": { "kit": "engine", "wood": "#6b4a2c", "add": [["gable", "#c2a25a", 0, 1.35, 0, 1, 0.6, 1.5]] }
```

Each part is `[shape, color, x, y, z, width, height, depth, turnX, turnY, turnZ]`. Turns are in radians and optional. `y` is up, and models face `+z`. A color can also be `"team"`.

Shapes: `box`, `cyl`, `tap` (tapered), `cone`, `pyr` (pyramid), `ball`, `gem`, `rock`, `ring`, `dome`, `arc`, `gable` (roof).

## Models made in Blender

See [blender-models.md](blender-models.md).
