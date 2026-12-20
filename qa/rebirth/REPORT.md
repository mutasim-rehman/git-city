# Northstar • The Lost Frequency

[Watch the opening drive](gameplay.mp4) · [Music credit](../../web/public/music.txt) · [Signal definitions](../../web/src/game/frequency.ts)

A clock rings over Crown Avenue. Drive through its amber arch and a note answers. Two more notes recover Mina's first message. Her father's missing broadcast leads from the market to the snow line, then to two harbours on opposite sides of the map.

**Start in Lost Frequency.** Choose a name, a city and a car. Hold **W** to start the first sprint. Steer with **A/D**, brake with **Space**, and stop before pressing **F** to walk. Open **M → Field tapes** for messages, the sprint time and a return to the next approach. At a local signal, stop, walk and press **T**. The keys light in sequence so the melody can also be solved visually. **R** opens the radio, **H** launches the helicopter and **P** opens the pause menu. Follow mail and Free roam remain available from the map.

## What changed after playing the original

The baseline test began on the existing game at `cf41c24`. I loaded the city, entered a name in the garage, drove, walked to Noor, delivered the bakery key to Sana, flew the Kestrel and resumed the save. I also visited the pass and lake. The old title depended on a city build. The garage mixed identity, map, biome and vehicle decisions. The car spawned facing a long avenue while the first objective asked me to step out and turn toward a counter. A player who simply drove away left the story behind.

The new opening makes the action suggested by the camera advance the story. The first three arches establish how to collect a sound. The north road teaches longer sight lines, the pass asks for controlled turns, and the harbour route requires a player to read the map. Five optional listening sites reward getting out of the car. At Saffron, restoring the local melody changes the lighthouse lamp. The scenes share one question about who answered the station's last call.

| View | Original | Rebirth |
|---|---|---|
| Arrival | [Data screen](before-load.jpg) | [Illustrated departure](final-load.jpg) |
| Title | [Stories](before-title.jpg) | [The Lost Frequency](final-title.jpg) |
| Vehicle selection | [Garage](before-garage.jpg) | [Motor Club](final-garage.jpg) · [Cockpit](probe-cabin.jpg) |
| First street | [Crown Post](before-road.jpg) | [Crown Avenue](final-road.jpg) · [First tape](final-avenue.jpg) |
| Map | [Map](before-map.jpg) | [North-up atlas](final-atlas.jpg) · [Journal](final-journal.jpg) |
| Flight | [Kestrel](before-air.jpg) | [Climb](final-air.jpg) · [Night light test](probe-illumination.jpg) |

### Implemented

- The server-rendered title uses a new illustrated mountain scene. The licence starts city and terrain work while the player makes choices. The required showroom renders one procedural vehicle, with orbit, wheel, cabin and rear views, paint, lights, revs and driving notes. I removed the biome selector from this flow and chose the alpine environment across the three city rosters. Continue uses a local save. A different name on this browser shares the city's progress.
- The loading layer lives outside WebGL. It reports roster and layout stages, terrain tiles, local block readiness and first frames. A moving line covers unmeasured work. Terrain geometry and heights transfer from a worker, with a synchronous fallback. The game retains predictive block streaming, instanced scenery, map search and the GitHub community floors. Local play can start without Supabase credentials.
- Seven tapes contain 33 ordered crossings. Each crossing persists immediately. A missed gate can be approached again without receiving credit for the jump. Restoring the final tape unlocks 88.4 FM. The five optional field recordings earn 35 stamps each once. Mina's messages are written dialogue with musical cues. No spoken performances were recorded.
- The road surface adds repairs, seams, worn tracks, cracks and wet patches. The north-up minimap separates the mint player heading from the amber bearing. Cross traffic checks the player's projected path at junctions. Damage information moved off the car and into the speed display.
- Azure's former stepped fall and large box collider were removed. A shaped hanging valley feeds four overlapping animated chutes, foam, spray and an outflow into the lake. The water is procedural geometry and shader animation. Saffron gained a striped lighthouse, moving birds and a reactive lantern. [Falls](probe-falls.jpg) · [Cliff](probe-cliff.jpg) · [Lighthouse](probe-mast.jpg)
- Cloud, rain, mist and snow approach targets at different rates. Wet roads dry more slowly than rain fades. Automatic fronts and manual controls are available. Flight uses a shadow-casting spotlight with distance falloff and a translucent light volume. Sound includes proximity and direction at the falls, harbour and forest cues, wind, tyres, rain, thunder, steps and impact sounds. Menu music fades into the drive. The five existing synthesized stations remain.
- The music on the title and restored station is [Dreams Become Real by Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1500027), distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), transcoded and faded for the game. The title image is generated artwork. The cars are still built in code. Existing third-party assets outside this addition have not had a new licensing audit.

## What the browser run showed

These checkpoints are elapsed time **from the first playable HUD**. A fresh Edge profile ran the first Rebirth build, `35d29c0`, for 30 minutes of wall time. I used Playwright for keyboard and mouse input, including steering from the displayed minimap, assisted helicopter landings, map travel and pauses to inspect scenes. The run includes time spent looking at menus and waiting between actions. It is an engineering playtest, with no independent player retention data.

| Time | Observation |
|---|---|
| [10 seconds](trip-10s.jpg) | Two notes collected, third arc 58 m ahead. Cross traffic caused 8% damage on this run. The damage label covered the car, which prompted the later HUD change. |
| [20 seconds](trip-20s.jpg) | First tape complete. Mina described the tape in the clock. Clock Arcade was 46 m ahead. The in-game sprint timer measured 10.67 s between the first and third signals. |
| [1 minute](trip-60s.jpg) | Two tapes recovered, Juniper Rise 136 m away and two of seven districts lit. The long straight is easy to learn but asks little of the driver. |
| [5 minutes](trip-300s.jpg) | After walking, tuning Mehr FM and testing the cockpit, the Kestrel had landed at [Azure Float](trip-land186.jpg) and [Snowcap Lodge](trip-land253.jpg). It was climbing in snow toward Harbor Exchange. The old bright beam in this run led to the separate night-light fix. |
| [15 minutes](trip-900s.jpg) | The run included [Harbor Exchange](trip-land424.jpg), a [walk at Freight Basin](trip-freight-walk.jpg), [developer search](trip-people.jpg) and a drive along the [mountain road](trip-run711.jpg). Four tapes were complete. The car had stopped 16 m short of the fourth arc in Snow line, in the rain. |
| [30 minutes](trip-1800s.jpg) | Six tapes and 28 of 33 signals persisted. [Last light](trip-parking1034.jpg) was recovered at roughly 17 minutes. The remaining time was idle with Saffron Marina selected on the map. The last 13 minutes establish session stability only. |

The coast-to-coast jump was a weak point. I added **Return to the signal**, which loads an approach with the car facing the next crossing. A later separate browser run started with the saved count of 28 in a disposable profile, drove the final five signals, stopped to solve [Salt wind](pier-solved.jpg), recovered [Homecoming](pier-ending.jpg) and [unlocked the station](pier-radio.jpg). That run exposed a warehouse intersecting the road. I removed the conflicting wharf buildings, added a test and drove the [cleared approach](pier-approach.jpg) again.

## Measurements

The paired runs used headless Edge, 1080 × 648, localhost production builds and fresh browser contexts. Each timestamp is the start of a screenshot relative to navigation, including scripted interactions. Both paths waited 0.5 s on arrival, 1.3 s around vehicle selection and 4.3 s after the first HUD. Timing varies with scheduling and cache state. These are single samples, not medians.

| Milestone or sample | Original | Rebirth |
|---|---:|---:|
| Title captured | 15.266 s | 0.695 s |
| Garage captured | 24.389 s | 3.838 s |
| First driving HUD | 26.381 s | 16.383 s |
| Garage capture to first HUD | 1.992 s | 12.545 s |
| Parked at Crown Post, browser frame callbacks per second | 97.3 | 110.3 |
| Kestrel climb, browser frame callbacks per second | 102.0 | 109.0 |

The player saw the street about 10 s sooner overall. A cost moved to departure. The old build did more work before showing the title. Selecting a car immediately can still mean a 12 s wait after the new garage. The release smoke test with no screenshot delays reached the HUD at 15.528 s.

Frame samples count requestAnimationFrame callbacks over the preceding three seconds. The two spawn scenes have different weather and the climb samples are at different locations. The revised moving avenue sample was 100.7 callbacks/s. These readings do not establish GPU throughput or a general speedup. There were hitches during the longer trip, including a sample with zero callbacks in the preceding three seconds after landing at the summit. The final JS heap reading on that run was about 215 MiB. GPU and worker memory are outside that figure.

## Checks and evidence

- Production Next.js webpack build including TypeScript passed. Node 24 checks covered the 33 signal positions and approach headings, 1,524 barrier sections, 107,199 road samples per car, streaming for three rosters, islands, 12 daily flights, 33 rooftop approaches and 30 district designs. These checks exercise defined routes and contacts. They cannot prove the absence of every visual overlap.
- A clean browser test covered the required name and garage, first tape, journal, return and [reload](final-resumed.jpg). The mail test used Enter in the garage, followed Noor's bakery-key story, earned 50 stamps and resumed at Orchard Steps. A second session selected Lahore, changed to Karachi, drove a painted Arrow RS in [Free roam](final-free.jpg), and entered the [observatory](inside-0.jpg), [computer museum](inside-1.jpg) and [vault](inside-2.jpg). The desktop browser was also resized to [390 × 844](phone-bay.jpg) and [844 × 390](short-jade.jpg).
- The main recording is an uncut, roughly 67-second browser capture of a separate fresh run. Game audio was captured from the page, level-adjusted and aligned against signal changes. It includes a traffic collision. Images beginning with `probe-` are from a separate render-test build, including controlled location, camera and time settings for inspection. The other evidence uses normal game controls except for the explicitly restored final checkpoint.
- A release run selected Rain through Scene, waited for the [front](weather-front.jpg) and [downpour](weather-rain.jpg), then selected Clear. [Ten seconds later](weather-drying.jpg) the rain had diminished and puddles still reflected the buildings.

### Reproduce locally

From `web` with dependencies installed, run `npm run build -- --webpack`, then `npm run start -- -H 127.0.0.1 -p 3253`. Open [Northstar](http://127.0.0.1:3253/). Use a new browser profile to see the licence again without clearing a save.

Run `node scripts/check-frequency.mjs` and `node scripts/check-collisions.mjs` under Node 24. With Playwright Core resolvable and Edge installed, run `node scripts/check-rebirth.cjs 3253` and `node scripts/check-stories.cjs 3253 --enter`. The story check writes two diagnostic JPEGs in its working directory.

## Limits and open work

- Northstar still needs real players to judge pacing, especially the long stretches between the mountains and docks. The approach shortcut can bypass much of that distance. The 30-minute session does not demonstrate 30 minutes of sustained interest.
- The title, garage and main route received the largest changes. The park rooms, several secondary panels, parts of the skyline, the shuttle and much of the rural architecture remain from the earlier game. The three rosters share geography. This is a fictional landscape with stylized terrain, repeated structures and simplified interiors.
- Junction yielding reduces some conflicts. Traffic can still cross the opening sprint and cause damage. Off-road contact, distant scenery alignment, tile arrival and frame pacing need more coverage at speed. No guarantee of invisible-collision-free travel or seamless LOD is warranted.
- Water, weather, sound propagation and light scattering use approximations. No new hydroplaning model, weather-driven business schedules, comprehensive NPC routines or detailed indoor acoustics were implemented. The lighthouse lens flashes without casting a rotating beam.
- Testing used desktop Edge. Small-screen layouts were inspected with viewport resizing. Driving and flight remain keyboard-first. Live multiplayer, production analytics, externally hosted GitHub services, physical phones and a broad GPU matrix were outside this verification. Saves are local to this browser and origin. No production deployment was made.
