# Architecture

## Decision

Keep the web stack: Next.js 16, React 19, React Three Fiber, three 0.183, WebGL2. Rebuild the look and the structure, not the engine.

## Today

```
roster files + live database
  -> lib/district/world.ts packs developers into fixed plots
  -> CityCanvas.tsx runs world, play and screens
  -> components/city/* draws each feature with its own materials
  -> Print.tsx filters the screen (street view only)
```

| Job | Where (under `web/src/`) |
|---|---|
| Start-up and loading | `app/page.tsx` |
| Developer data | `lib/data/csvClient.ts`, `app/api/city/[city]/route.ts`, `web/public/world/` |
| Plots and layout | `lib/city/sound.ts` (plots, despite the name), `lib/district/world.ts` |
| Scene and game loop | `components/CityCanvas.tsx` |
| Driving and input | `game/physics/`, `game/input/` |
| Traffic | `game/ai/NpcTraffic.ts` |
| Cars | `game/content/` (numbers for each car are in `cars.ts`) |
| Garages | `lib/city/garages.ts` (where, what, which cars), `components/GarageScreen.tsx`, `components/city/garageModels.ts` |
| Developers' flats | `components/FlatScreen.tsx`, `components/city/flatModels.ts`, `web/public/world/<city>/homes.json` |
| Other players | `game/net/` (messages and smooth playback), `components/city/Peers.tsx` (what you see) |
| Curving streets | `components/city/bend.ts` |
| Menu look | `app/paper.css` |
| Screen filter | `components/city/Print.tsx` |
| Project windows on buildings | `components/city/WorldWorkspace.tsx` |

Cars, people and buildings are all built in code. The game loads no 3D model files.

## Three ideas worth knowing

**Curving streets.** The city is still planned on a straight grid, because traffic, crashes and the map rely on it. Only the picture bends, and it bends around the camera. Whatever is close is drawn exactly where the game thinks it is, so crashes stay true while the street ahead curves away.

**Other players.** Each car sends its position 3 to 10 times a second and goes quiet when alone. Your screen plays those messages back about a quarter of a second late and draws a curve between them, like a video buffer. Late or lost messages no longer show as jumps. Nothing is written to the database.

**Flats.** One room per project. The project's name, words and language choose the kind of room, so a game project gets an arcade and a data project gets a map room. Rebuild the list of featured flats with `node web/scripts/build-homes.mjs`.

## Target: five layers

| Layer | Job | Rule |
|---|---|---|
| City data | Turn developers into district files before the game runs | No layout work during play |
| World | Load, show and free the districts near the player | Build in background workers |
| Look | One set of materials and one screen pass | No feature makes its own material |
| Play | Driving, traffic, people, goals | Update every frame without re-rendering the React tree |
| Screens | HUD, map, menus | Read game state, never own it |

## Drawing order

| Step | What | Status |
|---|---|---|
| 1 | Shadows | Exists |
| 2 | World drawn with shared toon materials | New |
| 3 | Extra outlines for cars and characters | New |
| 4 | Screen pass: lines, tones, haze, colour, dots | Prototype |
| 5 | Screens on top | Exists |

Rules for the screen pass:

- Leave the sky alone.
- Use separate settings for the view from the air.
- Scale line width with screen size and smooth the edges.
- Apply haze once. Today it is applied twice.
- Low quality keeps lines and flat tones.
- Add a surface-direction buffer only if depth-based lines miss corners.

## Migration

1. Keep the game playable after every step. No full rewrite.
2. Split `CityCanvas.tsx` first.
3. Move materials to the shared set one district at a time.
4. Delete old code only after its replacement passes the gallery.

## From GitHub work to city

| Developer data | What the player sees |
|---|---|
| Lifetime commits | Height and size of their space, on a log scale |
| Field | Building style (exists today) |
| Top project | Shop sign and door plaque |
| Language | Trim colour |
| Last project update | Lit windows |
| Stars | Rooftop feature |
| Known links between developers | Shared courtyards, wires, bridges |

A developer without project data still gets a complete home. Height is set by the plot today, so changing it also changes collisions and the skyline.

## Budgets

Proposed limits. Confirm them on real hardware in the first milestone.

| Limit | High | Medium | Low |
|---|---|---|---|
| Target | 60 fps at 1080p, RTX 4050 laptop | 60 fps, mid-range graphics | 30 fps, integrated graphics |
| Triangles per frame, all passes | 1.5M | 1.2M | 0.8M |
| Draw calls | 400 | 320 | 250 |
| Texture memory | 512 MB | 384 MB | 256 MB |
| JavaScript memory | 600 MB | 500 MB | 400 MB |
| Screen pass cost | 2 ms | 2 ms | 1 ms |

First playable within 10 seconds on a 20 Mbps connection. Today the street view draws 1.7M to 3.9M triangles in 142 to 556 calls.

Ways to get there:

- Draw repeated props in one batch.
- Use simpler versions of buildings, trees and people at distance.
- Split terrain and scenery so off-screen parts are skipped.
- Share and compress textures.
- Lower resolution automatically when frames drop.

## How to test

| Need | How |
|---|---|
| Jump to a place, time and weather | Build with `NEXT_PUBLIC_RENDER_TEST=1`, then `window.northstarSet(x, z, hour, weather, tier, heading)`. Weather: 0 clear, 1 cloud, 2 fog, 3 rain, 4 snow |
| Read the current state | `window.northstarProbe()` |
| Turn the storybook look off | Add `?look=plain` |
| Test multiplayer without the live service | Open two tabs with `?room=tab`, or use `qa/production/gallery/tools/bot.js` for a scripted driver |
| Check physics, collisions, road edges, multiplayer | `node scripts/physics-lab.mjs`, `check-collisions.mjs`, `check-road-edges.mjs`, `check-multiplayer.mjs` in `web/` |
| Make a release build | `sh qa/production/gallery/tools/build.sh`, then the same with `start` |
| Repeat the screenshots | `qa/production/gallery/README.md` |
| Type check | `npx tsc --noEmit -p tsconfig.json` in `web/` |
