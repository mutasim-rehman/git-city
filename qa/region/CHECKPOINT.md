# Northstar regional rebuild

Worktree on codex/northstar-rebirth, starting from e64bfc7. The pre-existing WorldBuildings exports and web/cinema work are unrelated. Keep both.

## Implementation record

- The before directory holds 20 reference poses in an isolated production build. The only source change at baseline added heading and disabled the 92-second automatic weather switch inside the opt-in test fixture. Reference boards 1–17 were supplied by the user.
- Phase 1 added outer corridors, offset side streets and new frontage coordinates. The same polylines feed graph edges, surface sampling, GPS, terrain, buildings and mobility. The traffic and atmosphere passes and initial housing were captured in [phase](phase/).
- Phase 2 changed the atlas, minimap, driver view, road contact and panel damage. [Controls](controls/) records the map, HUD, cockpit and Chinar Bagh road. The opening drive, first tape, journal, approach and reload passed in Edge.
- Integration fixed the slopes under the mountain approach and ramps, roadside grading, house and workshop access, landmark placement, guardrails, foliage collision, intersection paint, road edges, water response and district rooflines. See [audit](AUDIT.md) and [paired captures](compare.html).
- Performance follow-up addressed the rain slowdown recorded in [integration timing](integration-timing.json). Medium quality uses eight expanding depth samples for wet reflections. In heavy cloud, the light refreshes its shadow map about 30 times per second or immediately after a large camera move. Each planted area now uses its actual bounds for detail selection. Venue parts share five geometries, with progressively smaller details omitted at distance.
- Static terrain now registers one collision batch. The camera and aircraft read the same tree and cottage footprints as the car. Streamed props retain reusable empty cells. The terrain check also covers removal, remount and an aircraft passing the far corner of each rotated footprint.

- At six civic intersections, lights and vehicles now use the same coordinates and clock as the pedestrian approaches. On the pedestrian phase, a walker checks the crossing, anticipates the shuttle, crosses and continues on the opposite pavement. The shared sector seam at −420 m now has the missing pair of markings. One instanced draw updates the vehicle lights and pedestrian clearance bars.

## What passed

All 12 Node suites, the Edge opening journey, the screenshot tour and the gallery check passed. Both the opt-in capture build and the standard production build compiled and passed TypeScript. The final local build is the standard one. The build config now supplies an explicit disabled value for the test flag. The production client chunks contain none of the four camera and capture globals. All local links in this record and the audit resolved. `git diff --check` passed.

| Area | Evidence |
| --- | --- |
| Layout and streaming | The rosters for Islamabad, Karachi and Lahore retained 19,455, 25,844 and 32,560 developer records respectively on 1,823 plots per city. The streaming check covered 237 tiles per city and deterministic buffers. The largest tested block was 531,140 bytes. |
| Navigation and terrain | A* reached all 15 destinations and all three circles across 3,081 graph nodes. The 6.38 km pass cleared terrain by at least 0.67 m across 121,968 samples. Another 63,819 samples checked the outlying roads. |
| Walking and driving | 7,500 traffic lane samples and 5,285 walking paths cleared their checks. The simulation test advanced 1,080 steps. Each of 12 timed crossings cleared before green. A separate approach test checked front bumper clearance at a red light. Six vehicle configurations passed centerline sweeps of 122,324 positions each, obstacle contact and recovery. The physics suite exercised braking, drift, handling, surface grip, support and damage. |
| Buildings and flight | 261 homes, 2,203 venue solids and 12 SUV approaches passed the placement test. A separate sweep checked 18,992 terrain solids and barriers. The flight suite covered 12 daily routes and 33 rooftop approaches. |
| Missions and climate | Checked 33 signals across seven tapes, schedules, opening hours and weather transitions. Model visibility at sea level measures 3,200 m in clear weather, 1,270 m in rain and 467 m in fog. |
| Viewer | Edge decoded all 20 pairs and three additional images. The location links, next and previous controls, divider, side-by-side mode and 375 px layout passed. |

## Browser measurements

[Original](before/performance.json) → [final build with crossings](after/performance.json). Each scene ran for about 3.2 seconds on medium in headless Edge on AMD Radeon Graphics via D3D11, at 1200 × 675 with a 1198 × 673 canvas. The benchmark counts animation frames that submitted WebGL work and includes shadow draws. Internal resolution and shadow quality adapt. JS heap is a point sample subject to garbage collection. These are short observations on one machine.

| Location | Median ms | p95 ms | Draws/frame | Triangles/frame, millions | JS heap, MiB | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Downtown | 7.0 → 7.0 | 14.0 → 20.8 | 357 → 362 | 2.78 → 2.86 | 197 → 244 | 367 → 337 |
| Bazaar | 7.0 → 13.7 | 14.0 → 14.0 | 525 → 541 | 3.56 → 3.77 | 207 → 265 | 424 → 393 |
| Highway | 7.0 → 6.9 | 7.4 → 7.1 | 275 → 331 | 2.21 → 2.12 | 248 → 265 | 377 → 347 |
| Village | 7.0 → 6.9 | 7.1 → 7.2 | 150 → 210 | 1.68 → 1.80 | 227 → 257 | 386 → 355 |
| Country at night | 7.0 → 6.9 | 7.1 → 7.1 | 237 → 300 | 1.87 → 1.91 | 261 → 270 | 396 → 364 |
| Bazaar in rain | 7.1 → 7.0 | 14.0 → 13.9 | 382 → 327 | 3.36 → 2.55 | 209 → 235 | 460 → 421 |

Rain measured 34.7 ms median and 35.2 ms p95 in the [first integration pass](integration-timing.json). With the rendering changes and the extra shots moved into a separate profile, both the [optimization pass](optimized-timing.json) and the final run measured 7.0 and 13.9 ms. Rain submissions fell from 464 to 327 draws and from 3.56 to 2.55 million triangles per frame between integration and the final run.

The dry bazaar fell from 338 to 301 submitted frames. Its median tick moved from 7.0 to 13.7 ms while p95 held at 14.0 ms. Downtown submitted 245 frames versus 252, with p95 rising to 20.8 ms. In the optimization pass the same two locations submitted 360 and 325 frames respectively. These runs show variability and do not isolate the cause. Housing and local activity cost extra draws, especially in the village. Heap samples increased in every final view, even as geometry and texture counts fell.

The opening drive passed in Edge through the first tape, journal and next approach. Reload preserved progress at signal 3. The screen tour exercises the garage, road and flight cameras, map and rain on the local Islamabad data. The two fixed studies isolate the car model and hood. The [playable cockpit](after/driver.jpg) uses the actual camera switch. Live multiplayer, remote API availability, a complete campaign, hours of streaming and performance on mobile or lower-end devices remain unverified.

## Remaining work

- The harbor and civic cores retain planned grids. The new connectors and ramps meet at grade. There is no stacked interchange.
- Timed pedestrian crossing is limited to the civic avenue. Walkers check a vehicle already in the crossing and the approaching shuttle. They cannot predict a player driving onto the stripes mid-crossing. Multi-block walking routes remain open.
- Vehicle damage and suspension are approximations. Wet road reflections require visible depth and a nearly level surface.
- For the next performance pass, profile continuous driving through the dry bazaar and downtown. Separate initial shader compilation and streaming from steady-state activity, and measure retained heap after a long run. The short benchmarks above cannot establish a memory leak.

## Reproduction

Use Node 24 from `web`. Build with `NEXT_PUBLIC_RENDER_TEST=1` for the screenshot run only. Start the production server on loopback port 3177 and run `node scripts/region-tour.cjs 3177 ../qa/region/replay` with playwright-core available on NODE_PATH and Edge installed. The second disposable profile starts on the ground after flight. The third isolates the additional shots so they cannot change the rain benchmark. Pass comma-separated stop IDs as the last argument for a subset. Keep the original before directory intact. Use `node scripts/check-rebirth.cjs 3177` for the opening journey. Rebuild without the fixture flag before deployment.

The [Meridian crossing](after/crossing.jpg) capture waits for a live pedestrian on one of the two striped paths in front of the car. It does not advance the clock or assign a pedestrian position. Use `node scripts/check-region-gallery.cjs` to validate the saved comparison in Edge.

Run the local regression suites from PowerShell in `web`.

```powershell
foreach ($suite in 'check-islands','check-frequency','check-calder','check-atmosphere','check-living-city','check-mobility','check-venues','physics-lab','check-collisions','check-terrain-contact','check-streaming','check-skyline') {
  node "scripts/$suite.mjs"
  if ($LASTEXITCODE) { throw $suite }
}
```
