# Git City

An illustrated South Asian city you can drive, walk and fly through. Real GitHub developers live in its buildings.

![The city from the air in the late afternoon](qa/production/gallery/ink/city-air.jpg)

Everything you see is drawn by code while the game runs, in ink lines and flat printed colour. There are no downloaded 3D models.

| | |
|---|---|
| ![The avenue](qa/production/gallery/ink/avenue.jpg) | ![The food street at night](qa/production/gallery/ink/food-street-night.jpg) |
| ![Saffron harbour](qa/production/gallery/ink/harbour.jpg) | ![The palace on Genesis Heights](qa/production/gallery/ink/palace.jpg) |

## What you can do

| Do this | How |
|---|---|
| Visit a developer | Type a GitHub name on the title screen or in the map search. Stop at a building and press Z to see who lives there |
| Drive | Seven cars of our own design. Repair, repaint or swap them in eight garages |
| Walk | F to step out. Go into the market, the old quarter, the station, the observatory |
| Fly | H for the helicopter, K for a kite |
| Take pictures | N for photo mode |
| Find your way | M for the island map |

Press Esc in the game for all keys.

## Run it

You need Node.js 20 or newer to play. The checks below need Node.js 24.

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Setting in `web/.env.local` | What happens without it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The game reads the developer lists from `web/public/data/` instead of the database |

Driving with other players needs a second program:

```bash
npm run multiplayer:server     # ws://localhost:8787
```

## Where things are

| Folder | Holds |
|---|---|
| `web/src/ink/` | The drawing: colours, ink lines, houses, places, plants, land |
| `web/src/game/` | Cars, physics, traffic, flight, walking |
| `web/src/lib/city/` | The plan of the city: streets, plots, places, garages, Genesis Heights |
| `web/src/components/` | The 3D scene and the screens |
| `web/scripts/` | Checks, and the tools that build the world files |
| `web/server/` | Multiplayer server |
| `docs/` | Plans, how-to pages and the source data |
| `qa/production/gallery/` | Pictures of each stage, and the tools that take them |

## Before you commit

Run these in `web/`:

```bash
npx tsc --noEmit
npm run lint
node scripts/check-collisions.mjs
node scripts/check-road-edges.mjs
node scripts/physics-lab.mjs
node --experimental-strip-types scripts/check-multiplayer.mjs
node --import ./scripts/map/hook.mjs scripts/check-drawings.mjs
node --import ./scripts/map/hook.mjs scripts/check-crowd.mjs
node --import ./scripts/map/hook.mjs scripts/check-genesis.mjs
npm run build
```

## Read more

Start with [docs/production/00-START-HERE.md](docs/production/00-START-HERE.md). It links to the look, the architecture, how to draw a new place, the roadmap and what is still weak.

To refresh the developers from GitHub, read [docs/data-workflow.md](docs/data-workflow.md).

**This version is not ready for a public release.** The privacy notice, the opt-out, the licences and the database locks are missing. See M0 in the [roadmap](docs/production/04-ROADMAP.md).
