# World file reference

Fields marked * are required. Distances are in map squares (the map is 56 by 56). Times are in seconds. Colors are `"#rrggbb"`. Keys such as `"guard"` are names you make up.

## Top level

| Field | Meaning |
|---|---|
| `id` * | Same as the file name |
| `name` *, `short`, `tagline`, `rule` | Menu text. `short` is for a long name on a small screen |
| `kind` | The genre. For your own notes; the game does not show it |
| `font` | Title font |
| `look` * | Colors and scenery |
| `map.rocks` | How many rock clusters to try to place, default 9 |
| `resources` *, `states`, `events`, `factions` *, `story` | See below |

## look

| Field | Meaning |
|---|---|
| `ground`, `ground2`, `path`, `rock` | Land colors |
| `sky`, `fog`, `light`, `shade` | Air and light colors |
| `power` | Sun strength, about 1.15 |
| `panel`, `ink`, `accent` | Menu background, text and highlight |
| `decor` | Scenery, as `[kit, how many]` pairs |

## resources

| Field | Meaning |
|---|---|
| `name`, `color` | How it appears |
| `start` | Starting amount |
| `nodes` | `home` (near each base), `field` (pairs across the map) and `amount` in each |
| `model` | Needed if the resource is ever on the map |

Resources can also come from a building's `makes`, or from an event's `spawns` or `yields`.

## states and bonuses

The same bonus fields work in `states`, in an aura's `mods` and in an upgrade's `mods`.

| Field | Effect | Example |
|---|---|---|
| `damage`, `speed`, `rate` | Multiplies | `1.2` is 20% more |
| `range` | Adds squares, for ranged attacks only | `1` |
| `armor` | Adds. `0.15` blocks 15% of damage. Total is capped at 75% | `0.15` |
| `regen` | Health per second, paused for 5 seconds after a hit | `3` |
| `dps` | Health lost per second. A negative number heals, even in a fight | `1.6` |
| `noShield` | Turns shields off | `true` |
| `yield` | Multiplies what a building makes | `1.5` |

States also need a `name` and a `color`.

## events

| Field | Meaning |
|---|---|
| `id` *, `name` * | |
| `first`, `every` *, `lasts` *, `warn` | When it first comes, the gap after it ends, how long it lasts, how early the warning is |
| `warnText`, `text` | Messages |
| `look` | `sky`, `fog`, `light`, `power` while it lasts. `near` below 1 thickens the fog |
| `affects` | A list. Each entry applies a `state` to everyone who matches |
| `spawns` | `resource`, `count` and `amount`. Drops that many pairs on the map |
| `yields` | List of `tag`, `resource`, `perSec`. Pays the owner of each matching building |

Each entry in `affects` can narrow who it hits:

| Field | Only affects |
|---|---|
| `tag` | Those with this tag |
| `not` | Those without this tag |
| `farFrom` | Those farther than this from all their own buildings |
| `kind` | `unit` (the default) or `building` |

Anyone inside a friendly aura that `protects` against the state is safe from it. The countdown bar shows the first event in the list.

## factions

`name` *, `color` *, `blurb`, `hq` *, `worker` *, `units` *, `buildings` *, `upgrades`, `tags`, `plan`, and `startWorkers` (default 5).

## units and buildings

| Field | For | Meaning |
|---|---|---|
| `name` *, `hp` *, `cost` *, `time` *, `model` * | both | |
| `info` | both | One short line on its button |
| `tags` | both | Labels used by events, upgrades and `vs` |
| `needs` | both | A building that must be finished first |
| `armor`, `regen` | both | As in the bonus table |
| `attack` | both | See below |
| `aura` | both | `radius`, plus `mods` for nearby friendly units and/or `protects`, a list of states |
| `speed` * | units | Squares per second |
| `squad`, `r` | units | Figures shown, and the squad's radius |
| `pop` | units | Room it takes, default 1. Heroes take none. The army limit is 36 |
| `fly` | units | Crosses anything, hit only by ranged attacks |
| `shield` | units | `max` and `regen`. Refills 4 seconds after the last hit |
| `gather` | units | `load` and `time`. Makes it a worker |
| `ability` | units | See below |
| `sway` | units | `range`, `below` (health, 0 to 1), `every`. Turns a wounded enemy squad |
| `unique`, `short` | units | Makes it a hero, with a short menu name |
| `want` | units | How much the computer likes training it, default 1 |
| `size` | buildings | Footprint: 2, 3 (default) or 4 |
| `trains`, `research` | buildings | Lists of unit and upgrade keys |
| `houses` | buildings | Army room it adds |
| `makes` | buildings | Resource per second, such as `{ "wood": 0.8 }` |
| `dropoff` | buildings | Workers can deliver here, not only to the headquarters |
| `drop` | buildings | New units land at its gathering point, if no enemy building is within 9 squares |
| `muzzle` | buildings | Height its shots come from |

### attack

`damage`, `range`, `rate` (per second, default 1), `splash` (radius), `vs` (such as `{ "building": 2 }`), and for ranged attacks `color`, `speed` and `arc`.

### ability

`name`, `kind`, `radius`, `cooldown`, `cost`, `color`, and:

| `kind` | Does | Uses |
|---|---|---|
| `blast` | Hurts enemies around the caster, half as much to buildings | `power`, and optionally `state` with `lasts` |
| `heal` | Heals friends around the caster | `power`, and optionally `state` with `lasts` |
| `rally` | Gives friends around the caster a state | `state`, `lasts` |

## story

| Field | Meaning |
|---|---|
| `when` | `{ "time": 30 }`, or `{ "on": ..., "is": ... }` |
| `for` | Only when the player is this faction |
| `who`, `say` | The line |
| `give` | Resources for the player |
| `spawn` | `side` (0 player, 1 enemy), `unit`, `count` |

| `on` | Happens when | `is` |
|---|---|---|
| `event`, `eventEnd` | An event starts or ends | event `id` |
| `built` | The player finishes a building | building key |
| `trained` | The player trains a unit | unit key |
| `homeHalf`, `enemyHalf` | A headquarters falls below half health | |
| `heroDown`, `enemyHeroDown` | A hero falls | |
