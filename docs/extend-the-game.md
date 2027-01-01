# Extend the game

Edit the code only when a world needs something no world can do yet. Add it as a general rule any world can switch on, and never write a world's or unit's name in `src/`.

| To add | Where | How |
|---|---|---|
| An ability kind | `src/engine.js`, `cast()` and the `ABILITIES` list | Add a branch for the new `kind`. Tell the computer player when to use it in `think()`. Add its button text in `panel()` in `src/view.js` |
| A bonus field | `src/engine.js`, `refresh()` | Add it to the `m` object, then use `e.m.yourField` where it matters. `addUnit` and `addBuilding` hold the starting values, so add it there too |
| A unit trait, like `fly` or `sway` | `src/engine.js`, `tickUnit()` | Read it from `u.d.yourTrait` |
| A way for events to choose targets | `src/engine.js`, the `ev.d.affects` loop in `refresh()` | Add a condition that skips those it should not affect |
| A story trigger | `src/engine.js` | Call `this.trigger('yourTrigger', value)` when it happens |
| A model kit, head or gear | `src/models.js`, `KIT`, `HEAD` or `GEAR` | Return a list of parts: `[shape, color, x, y, z, width, height, depth, turnX, turnY, turnZ]` |
| A check for mistakes | `tools/check.js` | So the next person gets a clear message |

Then add the new field to [world-format.md](world-format.md) and run `npm run check`, which plays two minutes of every world.

`src/engine.js` never touches the screen. That is what lets the simulator play dozens of matches in seconds, so keep drawing code in `src/view.js`.
