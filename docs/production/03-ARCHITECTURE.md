# Architecture

Updated 2026-12-25.

## Decision

Keep the web stack: Next.js 16, React 19, React Three Fiber, three 0.183, WebGL2. The way the world is drawn is new. The way it plays is the same.

Everything is built in code. The game loads no 3D model files and no image textures from outside.

## From plan to picture

```
1 Plan      lib/city/*          where roads, plots, places and homes are. Plain numbers
2 Drawing   ink/build/*         functions that write solid shapes with a "press"
3 Workers   city.worker.ts      build squares of the city in the background, at three levels of detail
4 Paint     ink/language.ts     every surface gets printed tones, pen strokes and distance colour
5 Ink       ink/Finish.tsx      one pass over the screen draws outlines, wet mirrors, rain and snow
6 Screens   components/*.tsx    menus, map and panels on top
```

| Job | Where, under `web/src/` |
|---|---|
| Start-up and loading | `app/page.tsx` |
| Scene and game loop | `components/CityCanvas.tsx` |
| Developer data | `lib/data/csvClient.ts`, `lib/district/world.ts`, `web/public/world/` |
| Plots, the old quarter, the park, the harbour | `lib/city/sound.ts`, `mohalla.ts`, `park.ts`, `harbour.ts` |
| Special places | `lib/city/layouts/` (what is solid) and `ink/build/places/` (the drawing) |
| Genesis Heights | `lib/city/genesis/` and `ink/build/genesis/`. See [08-GENESIS-HEIGHTS.md](08-GENESIS-HEIGHTS.md) |
| Garages | `lib/city/garages.ts`, `garageWalls.ts`, `ink/build/garages/` (inside) and `ink/build/garages/street/` (outside). Squares beside them: `lib/city/yards/` and `ink/build/garages/yards/` |
| Leaving out what you cannot see | `components/city/cull.ts`, `components/city/horizon.ts` |
| Mountains, forest, water | `ink/land/`, `ink/nature/`, `components/city/Mountains.tsx` |
| Hours and weather | `ink/chapters.ts`, `ink/Daylight.tsx`, `components/city/Climate.tsx`. The fog is `inkMist` in `ink/language.ts` |
| Fields and meadows | `ink/land/zones.ts` (the plan), `soil.ts` (the paint), `fields.ts` (things in the fields), `ink/nature/Turf.tsx` (grass near you) |
| Helicopter | `components/city/Aviation.tsx`, `Kestrel.tsx`, `game/content/kestrel*.ts` |
| Kite flight | `components/city/Skyline.tsx`, `Manta.tsx`, `Festival.tsx`, `ink/build/kites.ts` |
| Cricket match | `components/city/Match.tsx`, `ink/build/cricket.ts` |
| Photo mode | `components/city/PhotoMode.tsx`, `ink/darkroom.ts` |
| Cars, and the driver's seat | `game/content/` |
| Driving, crashes, input | `game/physics/`, `game/input/`, `game/placeSolids.ts` |
| Traffic and routes | `game/ai/NpcTraffic.ts`, `game/world/RoadGraph.ts`, `game/routing/aStar.ts` |
| Other players | `game/net/`, `components/city/Peers.tsx` |
| Map picture | `web/scripts/map/`, `web/public/world/island.webp` |

## Seven ideas worth knowing

**The press.** A drawing never touches three.js. It calls `box`, `quad`, `plate`, `rod` and `lathe` on a press, which writes one compact mesh. So a drawing can run in a worker, and in plain node for a test.

**Three levels of detail.** Every drawing runs three times: near, across the street and skyline. The city is cut into squares of 144 units, and each square shows the level that fits its distance.

**Line data travels in the transparency channel.** Solid things have no use for transparency. So each pixel stores how strong its outline should be, and the inking pass reads it. Never make solid lettering transparent: its lines would vanish.

**One map for all lamps.** Every lamp stamps its pool of light on one picture of the ground, seen from above. Each surface looks up how much light reaches it. A thousand lamps cost the same as one. Never add a point light or a spot light to the scene: all shaders would compile again.

**The front row hides the city.** Before each picture the houses near you become one roof line across the view. A house, a tower or a square of street furniture that lies wholly below that line is not drawn. A street shows a few rows of houses, not the 3,000 behind them. `window.__all = true` draws everything, and `__proof` in the picture tools compares the two pixel by pixel.

**The bend.** The city is planned on a straight grid, because traffic, crashes and the map rely on it. Only the picture bends, and it bends around the camera. What is close is drawn exactly where the game thinks it is. Long flat pieces cut the corner of the bend, so the press cuts them every 6, 11 or 17 units.

**Solid means listed.** The drawing never decides what stops a car. Each place lists its walls as boxes, and driving, walking and flying all read that list. A box that begins higher than a person is a roof or an arch, and everyone passes under it.

## Developers and houses

| Developer data | What the player sees |
|---|---|
| Username | Search result, profile, plate on the door |
| Projects | One furnished room per project in their cutaway house. The name, the words and the language choose the room |
| Followers, commits, stars | Numbers in the profile, ranking on the title page |
| A home on Genesis Heights | Taken from one list, `RESIDENCES`. The owner then has no second home in town |

## Speed

Measured in the release build on AMD integrated graphics, 1280 x 800, High, with every new place in it.

| Place | Before Project Ink | Now, for one complete picture | Enough for |
|---|---|---|---|
| Main avenue | 21 frames a second | 12.9 ms | 78 frames a second |
| Bazaar, with its crowd | 21 | 12.5 ms | 80 |
| Bazaar at night | 21 | 12.0 ms | 83 |
| Mountain pass | 18 | 9.4 ms | 106 |
| Harbour | 18 | 11.1 ms | 90 |
| Food street, the heaviest place | did not exist | 13.7 ms | 73 |
| Genesis Heights | did not exist | 12.2 ms | 81 |

A screen shows at most what it can, often 60. Low and Medium need 10 to 13 ms at the same places: on this computer the number of shapes sets the pace, not the number of pixels.

At full screen, 1920 x 1080, the same laptop needs more time:

| Place | Medium, the start setting | High |
|---|---|---|
| Main avenue | 15.2 ms | 18.5 ms |
| Bazaar | 14.5 ms | 16.6 ms |
| Food street | 16.9 ms | 20.2 ms |

A computer starts on Medium, a phone on Low. Side by side, Medium and High look almost the same, because the last pass smooths the lines on both. Medium keeps about 60 frames a second at full screen. The game remembers the level a player picks (`lib/quality.ts`).

First start took 60 to 80 seconds. It now takes about 9, or 17 if the page loads in a hidden tab.

What made it fast:

- One material for everything the press builds.
- The flat colour of a triangle comes from its first corner. Asking for the last corner makes Windows add a step for every triangle.
- Lamps cost nothing extra, see above.
- Far things are dropped by square, not one by one. What stands behind the front houses is dropped too.
- People further than 68 units away are a small figure. Stones across the land are plain blocks.
- Only what stands near you throws a shadow. Low throws none.
- Everything that moves goes to the graphics chip in one parcel, see `components/city/parcel.ts`. Each separate list makes the processor and the chip wait for each other. A street used to send 88 lists for every picture, and that took a third of the time.
- Smoke, dust, specks in the air and tyre marks move in the shader, from the time alone.
- Changing to Low or back builds every shader again. They are built side by side while the last picture stays up.

Keep to the triangle budgets in [07-HOW-TO-DRAW.md](07-HOW-TO-DRAW.md).

## Checks

Run them in `web/`. All of them work without the live database.

| Check | Command | Takes |
|---|---|---|
| Types | `npx tsc --noEmit -p tsconfig.json` | 40 s |
| Every drawing, at three distances | `node --import ./scripts/map/hook.mjs scripts/check-drawings.mjs` | 3 s |
| No wall in a road, no place inside another | `node scripts/check-collisions.mjs` | 8 s |
| Road surfaces meet | `node scripts/check-road-edges.mjs` | 3 s |
| Nobody on the pavement walks through anybody | `node --import ./scripts/map/hook.mjs scripts/check-crowd.mjs` | 3 s |
| Genesis Heights: owners, plots, routes, search | `node --import ./scripts/map/hook.mjs scripts/check-genesis.mjs` | 8 s |
| Driving physics | `node scripts/physics-lab.mjs` | 1 s |
| Multiplayer smoothing | `node --experimental-strip-types scripts/check-multiplayer.mjs` | 1 s |
| Pictures | [qa/production/gallery/README.md](../../qa/production/gallery/README.md) | |
| Release build | `sh ../qa/production/gallery/tools/build.sh` | minutes. Needs free space on C: |

Test hooks in the page, with the test server or a build made with `NEXT_PUBLIC_RENDER_TEST=1`:

- `northstarSet(x, z, hour, weather, "high", heading)` jumps to a place. Weather: 0 clear, 1 cloud, 2 fog, 3 rain, 4 snow.
- `northstarProbe()` tells you where you are.
- `?room=tab` lets two tabs play together without the live service.
