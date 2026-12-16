# Northstar • driving and navigation build

Start a new game from the title with Choose your car or Git City · Sandbox. Pick a model, paint, city and biome, then Drive. Returning couriers can continue at a mail checkpoint. The existing destination deep link remains available.

## Inputs

| Context | Default keys |
|---|---|
| Street | W accelerate, S brake/reverse, A/D steer, Space handbrake, E horn, J lights, C hold rear view, V camera, F exit/enter, Y stationary repair |
| Walking | WASD relative to camera, Shift sprint, Space jump, E interact, B shuttle, F enter |
| Exploration | M map, Q or R radio, H helicopter from car, K kite, P pause and key swaps |
| Helicopter | W/S collective, A/D yaw, arrows or keypad 8/5/4/6 pitch and roll, X hover, V view, G next site, L landing assist near destination, H switch after landing |

[PC reference](https://gta-top.com/en/gta-5/controls). Northstar reserves H for aviation and E for contextual interactions. The settings panel swaps ten core keys. Auxiliary keys remain fixed. Some help strings still describe defaults.

## Reproduction and evidence

Run npm run build -- --webpack and npm run start from web. Run node scripts/physics-lab.mjs with Node 24. The Edge story script uses playwright-core installed separately. Run node scripts/check-stories.cjs 3000 from web or invoke it by absolute path from a writable scratch folder. The browser test saves two screenshots in its working directory.

- [Earlier garage](../evidence/garage.jpg) and [new garage](showroom.jpg). [Earlier street](../evidence/garage-drive.jpg) and [new street](street.jpg).
- [Recorded Sandbox drive and flight](sandbox.webm), [log](sandbox.txt), [Arrow RS](over-show.jpg), [spawn](over-spawn.jpg), [impact](over-offroad.jpg), [map](over-map.jpg), [radio](over-radio.jpg), [flight](over-flight.jpg), [cockpit](over-cockpit.jpg).
- [Story test](story.txt), [fixed-step results](physics.txt), [music and rights notes](music.md).

Production Edge, 1152 × 700, screen recording active. A 6.2 s drive sampled 676 requestAnimationFrame intervals, median 7 ms, p95 14 ms, max 62.5 ms. This measures browser callback spacing, not GPU time. Arrow RS reached a displayed 23 m/s. A turn into street furniture stopped the car with 29% damage. The helicopter reached 111 m AGL. The recording contains no audio channel. Audio graph probes recorded nonzero outputs while Blue Hour displayed Corner booth. The earlier build has no equivalent frame benchmark. Do not infer a frame-rate improvement.

The showroom snapshot at 16.46 s and street snapshot at 18.61 s include scripted waits, changing vehicles, browser startup and recording. They are not time-to-interactive measurements. The remote Supabase hostname failed DNS resolution. The bundled roster loaded, while live activity, multiplayer and analytics were unavailable. A concurrent development server and Turbopack build exhausted memory. The production test used Webpack after stopping the development server.

## Implementation and acceptance ledger

| Checks | Result and remaining work |
|---|---|
| 1 • depth | Removed overlapping crossing sets in three districts, adjusted camera clipping ranges for altitude, disabled depth writes on car glass and transparent destination beam. Street, chase and cockpit samples exist. No whole-world flicker clearance. Distant shadows and roof intersections still need a systematic sweep. |
| 2–3 • entry and cars | New Stories and Sandbox sessions route through the showroom. The rotating platform has an architectural surround, zoom, lights and a synthesized rev preview. Both scenes use Motor, shared paint and streetTuning. Arrow RS selection verified in the recorded run. Other five model and finish combinations need visual checks. No full reflection pass or animated model crossfade. |
| 4–5 • world readiness | A layout worker falls back to the main thread. The selected city stays mounted under the showroom. Street geometry participates in the main scene import. The transition waits for three rendered frames. Detail selection looks up to 65 m ahead. This does not guarantee shader or texture residency. No full route-aware streaming cache, aerial LOD benchmark or long-distance stress pass. |
| 6–10 • dynamics | Kept the 60 Hz controller. Added damped yaw, lateral grip, mass-based tuning and impact wear, body pitch and roll, road moisture and terrain grip estimates. Terrain, spatial bins, tree trunks, beds, benches, counters, poles and nearby cars replace road confinement. Hard impacts can knock down boulevard lamps. Wear persists per model, reduces power and deforms the nose. Stationary Y repairs. Tests cover braking, slalom, wall rebound and a roadside impact. Pole fall, all buildings, rock and fence coverage and repair persistence need testing. Suspension is visual, the damage model does not localize side and rear dents, and there is no repair garage. |
| 11–13 • simulation | Traffic completes graph edges with lane offsets and intersection blending. Signal checks, separation, obstacle rejection and blocked-route backtracking are active. Local walkers follow counter paths and wait near vehicles or turn at solids. No full pedestrian crossing graph. Long runs, congestion, vehicle overlap and the full NPC spawn set remain unverified. |
| 14–15 • controls | F, jump, horn, rear view, lights, key swaps and flight controls are integrated. Chase and cockpit reached. No controller support or complete landing and focus regression pass. |
| 16 • music | Five station pairs use longer original procedural arrangements. See music.md. No external artist catalogue or independent licensing clearance. A 20-minute listening test is pending. |
| 17–19 • navigation | The terrain atlas fills the screen, search collapses, map locations and pins can be selected. The radar rotates and zooms with speed and mode. Existing road graph, route arrays, mail and custom target selection are reused. Mail travel tested. Missed turns, developer searches and every target override need further verification. |
| 20 • progression | Tested the first delivery, 50 stamps and return to the saved counter. Remaining chapters and all cities unverified. |

The physics lab runs the live controller and impact resolver at 60 Hz. It is a deterministic command-line harness. A playable test district with ramps, moving hazards and a landing pad remains outstanding. The current build is suitable for another limited playtest.

### Final production retest

The first production story attempt missed the initial F input. A diagnostic run could not reproduce it. The final build keeps a single listener bound across HUD changes and passed the full test in story.txt. Repeat on additional machines before closing this risk. The Sandbox video predates the last listener, turn-clearance, map pin and radio overlay adjustments. In the final production build, reversing and turning at 4.6 s stopped at a [lamp](lamp.jpg) with 1% wear. Turning at 6.3 s instead reached [the park beside a tree](park.jpg) with 1% wear. F allowed [walking](walker.jpg) there. These tests show off-road access and obstacle contact, without establishing full collision coverage.
