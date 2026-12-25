# Pictures of the game

Same places, same hours, same camera. Compare every visual change with these pictures.

## Folders

| Folder | What it holds |
|---|---|
| `ink/` | **The current look.** Best pictures of every place. `before-after-1` to `-3` put old and new side by side |
| `anime/` | The look before Project Ink, 24 December. Use it as "before" |
| `refined-look/` | The soft storybook look, 24 December |
| `2026-12-24-baseline/` | The game before any of this work. `now-01` to `now-12` were taken at the same twelve spots as `ink/now-01` to `now-12`. Spot 11 is river now, so its new picture shows the street beside it |
| `tools/` | The picture tools |

## Take pictures

1. Start the test server: `node qa/production/gallery/tools/loop.mjs`. It serves the game on port 3100 without a build and without the live database.
2. Open `http://localhost:3100/darkroom` in one browser tab and leave it open. This page takes the pictures.
3. Ask for pictures from `qa/production/gallery/tools/`:

```
node shoot.mjs tag=a1 game=1 street@16.4=-4,3.4,-1040,4,16,-692 night@20.4=10,3.2,-1157,90,7,-1154
node shoot.mjs tag=a2 place=hospital d=2 hour=16.4 front=8,3.4,62,-4,8,10 air=44,46,70,-4,2,-8
node shoot.mjs tag=a3 home=noor land=1 d=2 gate=20,5,62,8,6,0
node shoot.mjs tag=a4 scene=garage is=northstar street@16.4=-1.5,4.4,27,0.2,5.4,0
```

- Six numbers are the camera and the point it looks at.
- `game=1` uses the real game and world coordinates. The others use the lab, where one place stands alone with its own coordinates.
- After the first `@` comes the hour, after the second the weather: 0 clear, 1 cloud, 2 fog, 3 rain, 4 snow.
- `d` is the level of detail: 2 near, 1 across the street, 0 skyline.
- `city=lahore` or `city=karachi` opens another city. It works with `game=1`.

Pictures land in `qa/ink/tmp/shots/`, one file each and one sheet for all. Git ignores that folder. Copy the best ones to `ink/`.

## If a picture looks wrong

| You see | Cause |
|---|---|
| A black picture of about 6 KB | The computer ran out of memory. Ask again |
| Black name boards | Same cause |
| "Signal Lost" | More than two game pages are open. Close one |
| First picture dark | Shaders are still loading. Ask for a throwaway view called `warm` first |
| A street without people, or a slow test drive | The preview browser rests. Call `__steady()` first: it hands out 60 frames a second |

## Older tools

`build.sh` makes a release build. `PORT=3200 sh build.sh start` runs it beside the test server. `bot.js` adds scripted players (open the game with `?room=tab`). `drive.js` holds keys and records a drive. `pilot.js` drives a whole route by itself and writes down every bump, stop and drop. `sheet.cjs` puts pictures on one sheet.

## Measure speed

Paste `/tools.js` into the page of the game, then:

| Call | Answer |
|---|---|
| `await __cost()` | Milliseconds the graphics chip needs for the world where you stand: with everything drawn, and as the game draws it |
| `await __costsAt(["avenue", "food"])` | The same at a list of places. The names are in `window.__S` |
| `await __whole()` | Milliseconds for one complete picture: game logic, world and ink. **Compare this number** |
| `__wholeAt([["avenue", "high"], ["food", "low"]])` | The same at a list of places and qualities. The answers land in `window.__wholes` |
| `__quality([["avenue", "low"], ["avenue", "high"]])` | Changes the quality while playing. `window.__changes` then lists complaints from the graphics driver and the longest stop |
| `await __real(5000)` | Real frames a second. A reading of 1 is the preview browser resting, not the game |
| `await __same()` | How many pixels change when hidden things are left out. It must not be more than the noise it reports |
| `await __proof(list)` | The same at a list of views |

Do not trust the first number: the chip saves power until it has been busy for two or three seconds. A preview browser that copies each frame slows the game down, so `__real` keeps the picture out of its reach. Set `window.__sharp = true` before you take pictures, or the game may lower the picture size to stay fast.
