# How to draw a place, a home or a garage

Updated 2026-12-25. Read [02-VISUAL-BIBLE.md](02-VISUAL-BIBLE.md) first.

## The files

| You add | What is solid, trees, people, cars | The drawing | List it in |
|---|---|---|---|
| A special place | `web/src/lib/city/layouts/<name>.ts` | `web/src/ink/build/places/<name>.ts` | the `index.ts` beside the drawing, `lib/city/places.ts`, `lib/city/landUse.ts` |
| A home on the hill | `web/src/lib/city/genesis/<key>.ts` | `web/src/ink/build/genesis/<key>.ts` | see [08-GENESIS-HEIGHTS.md](08-GENESIS-HEIGHTS.md) |
| A garage | `web/src/lib/city/garageWalls.ts` | `web/src/ink/build/garages/street/<id>.ts` | the `index.ts` beside the drawing |
| A square beside a garage | `web/src/lib/city/yards/<id>.ts` | `web/src/ink/build/garages/yards/<id>.ts` | both `index.ts` files |

Good files to copy from: `places/civic.ts`, `places/cinema.ts`, `genesis/noor.ts`, `garages/street/northstar.ts`.

## How a drawing works

A drawing is one function: `(p, high, d, out) => void`.

- `p` is the press. It writes the shapes. `high` is a second press for tall parts that should throw no shadow on the street.
- `d` is the distance: 2 near, 1 across the street, 0 skyline. Every part that carries the outline must run at all three.
- `out` collects people and name boards.
- The place stands at its own zero. x goes right, y goes up, and the front looks along +z.

| Call | Draws |
|---|---|
| `p.ink(colour, M.stuff, { phase, hollow, glow })` | Picks paint and material for what follows |
| `p.box(x0, x1, y0, y1, z0, z1, skip)` | A box. `skip` leaves sides out: f, b, l, r, u, d |
| `p.face(...)`, `p.slab(...)`, `p.quad(...)` | One flat side, one floor, four free corners |
| `p.plate(outline, z0, z1)` | Any outline with a thickness |
| `p.rod(a, b, r)`, `p.lathe(profile, ...)` | A bar, a round shape |
| `p.at(x, y, z, turn, () => ...)` | Moves and turns everything inside |
| `p.shine(x, y, z, reach, power, hue)` | A pool of lamplight on the ground |

Ready-made parts (doors, arches, people, stalls, rails, lamps, flags) are in `places/kit.ts` and `genesis/kit.ts`.

## Sizes

Cars are twice life size, so everything else follows.

| Thing | Size |
|---|---|
| Car | 3.8 wide, 9 long, 2.6 high |
| Person | 2.7 tall, a child 1.9 |
| Storey | 4.5 |
| Door | 3.6 to 4.2 high |
| Drive or gate | 8 wide |

## Limits for triangles

| | Near | Across the street | Skyline |
|---|---|---|---|
| Large place | 60,000 | 15,000 | 2,500 |
| Mansion | 26,000 | 9,000 | 1,200 |
| Villa | 16,000 | 6,500 | 850 |
| Garage | 14,000 | 5,000 | 700 |
| Square beside a garage | 14,000 | 5,000 | 900 |

`check-drawings.mjs` counts them and marks everything above its limit.

## Rules that prevent bugs

1. Never import three.js under `ink/build` or `lib/city`. Those files run in a worker.
2. Write colours as `seen("#rrggbb")`: the colour as you want to see it.
3. Keep flat layers at least 0.03 apart, or they flicker.
4. Walls are one-sided. Draw a second face for the inside.
5. List holes in a wall from left to right.
6. Give glass a grid of panes, or it stays dark at night. Phases 31, 66, 101, 136, 171, 206 and 241 are always lit after dark.
7. Give the underside of a roof a light paint, or it turns black.
8. Add no lights to the scene. Use `p.shine`, lamp paint and lit glass.
9. What stops a car is in the layout file, not in the drawing. Keep doors, drives and paths free.
10. Positions are stored in whole centimetres, up to 327 units from the middle.

## The way to work

1. Look at the approved image and at two finished places. Yours needs another outline.
2. Draw the big masses. Run `check-drawings.mjs <name>`.
3. Take pictures by day, by night, from the air and from the driver's seat. The guide is in [qa/production/gallery/README.md](../../qa/production/gallery/README.md).
4. Look at them. Add depth, wear and life. Two or three rounds are normal.
5. Run the checks in [03-ARCHITECTURE.md](03-ARCHITECTURE.md). Then commit.
