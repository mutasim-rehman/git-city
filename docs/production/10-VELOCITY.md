# Project Velocity | production performance report

27 December 2026 · project-ink · baseline 50dd7d36

## What the measurements support

The largest repeatable improvement was first entry into Genesis Palace. With the unmodified client the delay from pressing I until the Leave control appeared was **6,124 and 7,391 ms** in two fresh browser runs. With the correct shader already linked, this took **155 and 154 ms**. Re-entry had already been fast. Four subsequent visits took 165, 180, 159 and 174 ms on the final build. This includes the UI polling interval, so it measures player-visible readiness, not pure shader time. The game still has the existing visit layer for 15 properties and physical entry at Sixteen Beams.

The palace entrance also had the heaviest repeated wasted work. At one identical camera pose with identical actors, the new visibility pass reduced the world draw from 1,361 to 1,075 submissions. The color target matched on all 518,400 pixels. The palace gained the most in the final short run. Its 1% low rose from 30.6 to 47.8 FPS. Frame times still exceeded the 16.67 ms budget in Genesis Heights. The most uneven street sample was a vehicle collision near the showroom.

## Reproducibility and measurement boundaries

Edge 159.0.4402.78 headless on Windows used hardware ANGLE D3D11, AMD Radeon Graphics device 0x1900, Ryzen 5 8645HS, 16 GB system RAM. No dedicated GPU run. WebGL reported the AMD adapter. Neither SwiftShader nor a simulated GPU supplied the frame rates here. The browser used a 960 × 540 drawing buffer, Medium, Islamabad free roam, full scale via the existing test fixture, one browser tab, with external requests and WebSockets blocked. This is the minified Next production Webpack build with camera instrumentation, including render-test shader checks. It is not a measurement of public hosting, live Supabase, mobile, or a 1080p player display.

The [control](../../qa/velocity/control/game.json) and [final](../../qa/velocity/final/game.json) runs used the same inputs, quality, viewport, weather requests and fixed views. Each sample follows a 2.5 s settle and covers 240 requestAnimationFrame intervals. The raw arrays hold interval in ms, calls and triangles. Counts include shadows and post-processing via Three info.autoReset=false. Median FPS is reciprocal median interval. The 1% low is reciprocal mean of the slowest three intervals. The actor simulation, random traffic and weather transition continue between captures. The arrival and forest poses depend on the controller. The downtown W test hits a street obstacle and is labeled accordingly.

Control and final ran near a 144 Hz ceiling. An [intermediate build](../../qa/velocity/optimized/game.json) ran near 120 Hz. Small FPS changes, forest throughput near the refresh ceiling, and tail changes must be treated cautiously. The extra paired render probes run outside each timed sample, so they also affect subsequent elapsed game time and heap pressure. An [earlier run](../../qa/velocity/baseline/game.json) varied from the control even on the same build. Do not infer causality from these short samples alone.

### Frame distribution

Each pair gives control then optimized. Milliseconds are wall time between frames.

| Scene | Mean FPS | Median FPS | 1% low FPS | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|---:|---:|
| Downtown spawn | 100.2 / 136.1 | 142.9 / 144.9 | 53.7 / 71.4 | 7.0 / 6.9 | 14.0 / 13.6 | 14.1 / 14.0 |
| Drive into obstacle | 76.1 / 103.2 | 72.5 / 142.9 | 24.0 / 26.8 | 13.8 / 7.0 | 34.7 / 27.9 | 41.7 / 34.9 |
| Overhead city | 81.9 / 114.4 | 71.9 / 142.9 | 48.0 / 71.3 | 13.9 / 7.0 | 14.0 / 13.9 | 20.8 / 14.0 |
| Night rain request | 97.6 / 113.3 | 140.8 / 142.9 | 70.4 / 71.4 | 7.1 / 7.0 | 14.0 / 13.9 | 14.0 / 14.0 |
| Cedar forest | 142.2 / 142.8 | 144.9 / 144.9 | 72.3 / 84.7 | 6.9 / 6.9 | 7.1 / 7.1 | 13.8 / 7.6 |
| Palace gate | 48.3 / 63.0 | 48.1 / 71.9 | 33.1 / 46.9 | 20.8 / 13.9 | 27.8 / 20.9 | 27.9 / 21.2 |
| Palace entry | 43.0 / 73.8 | 47.8 / 71.9 | 30.6 / 47.8 | 20.9 / 13.9 | 27.9 / 14.4 | 28.3 / 20.9 |

| Scene | Mean draws | Triangles, millions | Visible nodes | Geometries | Textures | JS heap MB | Main task ms/frame |
|---|---:|---:|---:|---:|---:|---:|---:|
| Spawn | 410 / 409 | 1.69 / 1.68 | 932 / 931 | 257 / 255 | 19 / 19 | 443 / 427 | 10.1 / 7.4 |
| Collision | 407 / 406 | 1.73 / 1.72 | 931 / 931 | 275 / 271 | 19 / 19 | 354 / 451 | 13.2 / 9.8 |
| Overhead | 600 / 591 | 1.92 / 1.89 | 1184 / 1176 | 609 / 605 | 22 / 22 | 366 / 453 | 12.3 / 8.8 |
| Night rain | 474 / 476 | 1.61 / 1.63 | 1000 / 1000 | 634 / 634 | 22 / 22 | 389 / 316 | 10.3 / 8.9 |
| Forest | 221 / 223 | 1.09 / 1.10 | 904 / 904 | 671 / 670 | 22 / 22 | 334 / 351 | 7.1 / 6.7 |
| Gate | 1499 / 1387 | 3.97 / 3.68 | 1826 / 1708 | 1153 / 1153 | 25 / 25 | 347 / 392 | 20.9 / 16.0 |
| Palace | 1384 / 1099 | 3.83 / 3.03 | 1751 / 1463 | 1169 / 1169 | 26 / 26 | 349 / 408 | 23.5 / 13.6 |

CDP TaskDuration includes driver waits and instrumentation. Visible nodes use traverseVisible, including groups, before Three frustum tests. Heap is a snapshot without forced GC. The paired sample reads multiple half-float buffers into JS for comparison. Heap was higher and these runs cannot establish a memory leak or a total memory reduction. After four revisits geometry and texture counts remained 1,169 and 26. No >50 ms long tasks were observed in the short timed windows. Startup and entry stalls fall outside those windows. Across the final session, 29 long tasks were recorded through the end of the diagnostic trace. The largest lasted 5,314 ms during startup. In a separate six-second main thread trace after repeat visits, 16 minor GCs took 0.70–1.35 ms each. Heap after forced collection was 259 MB. No matching post-GC control was taken.

The showroom control became available at 4.15 / 3.53 s from navigation. The first drive-mode probe with a live scene appeared at 29.67 / 31.29 s. This includes automation and showroom time. Local asset transfers reached 9.54 / 5.97 MB by the gate according to Resource Timing. Entries can be omitted or served from cache, so this is not evidence of a download size reduction. Startup was 1.62 s slower on this sample. Precompilation shifts work into loading.

## Diagnosis and engineering choices

1. **First-use shader stall.** The home material was missing from Finish's initial compile. An empty primer compiled a different program because Three selects flat shading when normals are missing. It still took 6,397 ms to enter. The corrected hidden primer has a normal attribute and uses the exact shared material, actual scene lights, shadow configuration and half-float target. It submits no triangles. In the first optimized run the program count stayed at 43 from gate to chamber. The first release loaded 42 then 43.
2. **Geometry visible to the renderer behind walls.** At the gate the control draw census included 740 non-instanced masonry draws with 2.56 million triangles, 293 distant vegetation draws with 214k triangles and 36 terrain draws with 437k. In the palace, 689 masonry draws still submitted 2.39 million triangles outside the home. CDP sampling frequently found renderer submission, VAO binding, uniform setup, matrix updates and world bending. The first paired GPU measurements below suggest meaningful work on both CPU and GPU. They do not isolate vertex versus fragment cost.
3. **Packing and adoption.** [Original](../../qa/velocity/baseline/mesh.json) and [packed](../../qa/velocity/packed/mesh.json) microbenchmarks generate all homes sequentially under Node 24.11.1, warm once and report the median of five passes. The fourth aligned 16-bit position lane now carries the room number, previously in a separate padded stream. The 512 possible IDs fit exactly. The worker records min/max from the final packed integers. Static world geometry gets its bounding sphere from this box, and the render thread transforms a copy of the same box for culling. The index, all reconstructed position and room values, normals, surface parameters, UVs and colors hash identically across 1,321,117 vertices and 912,744 triangles including door leaves.

| All homes combined | Baseline | Packing change alone |
|---|---:|---:|
| Typed geometry arrays | 46,097,890 B | 40,881,294 B |
| Build time including packing | 632.1 ms | 493.4 ms |
| Packing time | 283.9 ms | 94.7 ms |
| Geometry and bounds adoption | 49.8 ms | 6.9 ms |

The [final microbenchmark](../../qa/velocity/final/mesh.json) confirmed the same hash and byte count with 429.6, 81.1 and 4.3 ms medians respectively for build, packing and adoption. The packing comparison excludes subsequent visibility metadata, worker scheduling and GPU uploads. It measures the mesh payload alone. The camera-independent face cache is weakly keyed by the transferred array and can be released with its owner.

### Visibility

City workers extract large opaque triangle pairs from the most detailed cells. The interior worker also emits indexed runs of room geometry with bounds taken from actual vertices, including stairs, furniture and double-height spaces. Each visible home keeps a single vertex/index allocation and material. Adjacent runs are recombined without sorting or rewriting indices. Doors stay independent. Hidden homes skip idle door work. The original 78/118 m approach/exit hysteresis, collision plans, worker and lamp sheet stay in place.

The renderer resets a 128 × 72 CPU depth grid per camera. It considers only convex, front-facing opaque quads fully inside the depth range. Cells must be inside every edge with a rounding margin. A cell records a conservative far depth, and a box is rejected only when its entire projected footprint is behind cover or off screen. Windows and openings retain their geometry. This avoids assumptions about which doors or galleries connect. The city retains its horizon test and shadow-only caster list. Partial bend transitions bypass the extra test. Blade motion, water, vehicles, people and plants never provide occlusion.

The first prototype recomputed curvature per face vertex, erased the draw savings in CPU work and was rejected. The replacement caches static curvature and combines the remaining camera rotation with projection. A further refinement caches the static centres of original world pieces. The same formulas still update camera orientation and blend every frame. A 100-pose equality test over 2,048 synthetic bounds gave 0.741 / 0.061 ms median for calculating the offsets repeatedly versus reusing them. This is a CPU microbenchmark.

### Isolated visibility test

The first optimized build alternated the additional culling off/on/on/off for four blocks of 36 frames in each steady scene. The pairs below are median values from the same browser. The renderer wall time includes possible driver blocking. The GPU time uses EXT_disjoint_timer_query_webgl2 around the world render including shadows, excluding Finish. The raw per-RAF gpu arrays in the full run also include time between commands and must not be read as pure GPU work. Never add the two timings.

| View | Main color draws | Renderer wall ms | World GPU ms |
|---|---:|---:|---:|
| Spawn | 364 / 352 | 8.0 / 8.8 | 5.29 / 5.60 |
| Aerial | 570 / 562 | 8.4 / 8.2 | 5.12 / 5.01 |
| Rain | 406 / 405 | 8.6 / 8.1 | 5.38 / 5.38 |
| Forest | 210 / 210 | 5.8 / 6.3 | 4.55 / 4.50 |
| Heights | 1451 / 1341 | 15.3 / 15.3 | 11.00 / 10.87 |
| Palace | 1364 / 1078 | 15.2 / 15.7 | 11.23 / 11.35 |

The extra visibility pass saved few draws at spawn and none in the forest. The final revision skips the additional exterior coverage work below 128 candidate static pieces. This is a work threshold only. It can only retain more geometry. Room visibility still uses its own coverage.

### Validation evidence

The [room sweep](../../qa/velocity/rooms/game.json) tested 168 fixture viewpoints across the 16 properties on the first optimized build. Each capture asserts the render-time camera position. F and I exercised all 15 visit-layer entrances and exits. Sixteen Beams was inspected with the camera inside from a driveway spawn. This sweep did not traverse its physical door on foot. A previous tour's walking camera overwrote the fixture, so those readings were discarded. These checks measure the new coverage pass against the same geometry with coverage disabled. They do not assert pixel identity across independent launches.

* The total of one main color pass per view fell from 146,014 to 109,594 draw calls and from 396,067,579 to 283,778,145 triangles. No timed FPS claim is made for this sweep.
* All 168 full-resolution half-float targets were populated. Comparing two successive control renders yielded 462 differing pixels total. Comparing control with coverage enabled yielded 450 across 87,091,200 pixels, with a maximum of 40 in one image. Repeated renders are not bit-exact. The test reads RGBA before post-processing. The regular screenshots include the HUD and final effects.
* [Control turn](../../qa/velocity/rooms/unculled.webp) and [optimized turn](../../qa/velocity/rooms/rotation.webp) follow the same 180 camera directions. The recorder sampled every third presented frame. Manual inspection of sampled frames found no obvious missing architecture or vegetation. Different capture cadence and moving actors prevent frame-by-frame identity. See the [palace](../../qa/velocity/rooms/palace-room.png), [conservatory](../../qa/velocity/rooms/winter-room.png) and [lodge](../../qa/velocity/rooms/sixteen-room.png).
* The physics lab passed all vehicle checks. Interior checks found no plan or clearance errors. The bounds test covered 902,916 static triangles in 198 contiguous ranges, including a front/back-face test and a bend transition. A separate 10 s W run from the centre road peaked at 31 world units/s and covered roughly 194 m before a collision. A short helicopter flight reached altitude 171 and speed 63.86, with 81.7 average FPS, 22.7 FPS 1% low, and 24.2 ms p99. It lacks a matched original flight.

## Final cross-check

The [matched captures](../../qa/velocity/compare.png) show control on the left and final on the right. From top to bottom they cover the showroom transition, downtown, collision, aerial, night rain, forest, palace gate and interior. The showroom row caught different points in the fade. The other scenes retained the visible architectural trim, foliage, vehicle details, shadows, outlines and surface patterns on inspection. Moving actors differ. The final camera recordings with [coverage disabled](../../qa/velocity/final/unculled.webp) and [coverage enabled](../../qa/velocity/final/rotation.webp) showed no obvious gaps in the sampled frames. They test rotation at the gate, not long-range streaming. See the separate [drive and flight samples](../../qa/velocity/travel.json) and [airborne frame](../../qa/velocity/tour2/flight.png).

The main final run had mixed GPU results at the gate. Its paired median went from 9.37 to 10.37 ms while the palace went from 9.17 to 7.89 ms. I repeated the test six times in [one focused session](../../qa/velocity/steady/game.json) using the same off/on/on/off sequence. I discarded an earlier direct jump that recorded animation callbacks before the first world draw. The harness now waits for the renderer on direct jumps and rejects empty samples. Every timed frame in the original control and final runs had at least 200 draw calls.

| Final focused test | Gate | Palace |
|---|---:|---:|
| World draws off / on | 1,455 / 1,345 | 1,365 / 1,079 |
| Repeats with lower median GPU time | 5 of 6 | 6 of 6 |
| Range of GPU medians off, ms | 8.57–9.73 | 8.01–8.43 |
| Range of GPU medians on, ms | 8.42–8.76 | 7.04–7.37 |
| Changed pixels in paired capture | 0 | 0 |
| Mean FPS with coverage | 65.1 | 75.1 |
| 1% low FPS with coverage | 33.2 | 47.7 |

The [fully drawn showroom](../../qa/velocity/steady/drawn.png) appeared 12.37 s after navigation in the focused test. Its subsequent 240 browser callbacks averaged 144 Hz. This is presentation cadence only. First palace entry took 156 ms. Different route and warm-up conditions exclude this run from the main comparison.

## Other systems and remaining risks

* The [room simulation](../../qa/velocity/room.json) ran the shipped Room logic with 2, 4, 10 and 12 clients for 60 simulated seconds at 60 Hz. Sending and processing JSON plus stepping all 12 clients averaged 0.105 ms per simulated frame combined. Per-player outgoing pose payload averaged 537 B/s with two players and 161 B/s with twelve, excluding provider framing and fan-out. Adaptive pacing is already active. The separate interpolation tests measured 0.10–0.13 m path error and 180–577 ms playback delay under simulated conditions. These delays can feel significant. No live RTT, server load or packet-loss measurements were available.
* The two Web Audio contexts reported mean callback intervals close to 10 ms and renderCapacity below 0.041 during the final moving and stationary samples. These snapshots did not implicate audio. No music, voice lifecycle, simulation rate, collision proxy or network behavior changed.
* Layout and style recalculation together took about 0.21 s over the 240-frame collision window and under 0.02 s in the other final windows individually. A React component profile and input-to-display latency measurement are still missing. The collision and the gate remain priorities for longer traces. The 16.67 ms frame target leaves little margin with gate main-thread tasks averaging 16 ms. GPU and CPU overlap, so their timings cannot be summed into a frame budget.
* Existing worker generation, spatial batches, shared materials, instanced vegetation, shadow selection and indexed collision queries already limit repeated work. The evidence did not justify replacing these systems, changing LOD, re-encoding textures, baking sunlight, changing post-processing or pooling actors. No quality defaults changed. Worker-side packing and renderer adoption were measured in isolation. Transfer overhead was excluded. Per-chunk upload latency, total GPU memory and long-distance pop-in remain unquantified.
* The test suite did not cover a 30-minute soak, a complete high-speed multi-chunk drive, sustained mountain driving, full-map helicopter travel, a live multiplayer session or a second GPU. Verify on a dedicated GPU and at native player resolutions before generalizing these results. Compare repeated cold launches and sustained frame-time tails under controlled power and thermal conditions. A stable 60 FPS across the world remains unproven.

## Reproduction

Run in PowerShell from web with the repository dependencies installed, Edge available and playwright-core and esbuild resolvable by Node. The test installation used a temporary prefix. Port 3179 must be free. The harness starts and closes Next locally. Use fresh output labels to preserve recorded evidence.

~~~powershell
$env:NODE_PATH="$env:TEMP/genesis-tools/node_modules"
$env:NEXT_PUBLIC_RENDER_TEST="1"
$env:NEXT_TELEMETRY_DISABLED="1"
npm.cmd run build -- --webpack
$env:FRAMES="240"
$env:COMPARE="1"
$env:TRACE="1"
node --import ./scripts/map/hook.mjs scripts/velocity.mjs local
Remove-Item Env:TRACE
$env:FOCUS="1"
node --import ./scripts/map/hook.mjs scripts/velocity.mjs local-focus
Remove-Item Env:FOCUS
$env:TOUR="1"
$env:SHORT="1"
node --import ./scripts/map/hook.mjs scripts/velocity.mjs local-rooms
Remove-Item Env:TOUR,Env:SHORT,Env:COMPARE
foreach ($test in 'check-coverage','velocity-bend','velocity-room','check-interiors','check-room-clearance') {
  node --import ./scripts/map/hook.mjs "scripts/$test.mjs"
}
node scripts/physics-lab.mjs
node scripts/check-multiplayer.mjs
node -e "require('esbuild').buildSync({entryPoints:['scripts/velocity-mesh.mjs'],bundle:true,platform:'node',outfile:'node_modules/.velocity.cjs'})"
node node_modules/.velocity.cjs local
~~~

For original rendering use the engine at 50dd7d36 with the benchmark harness and COMPARE, TRACE, TOUR and FOCUS unset. For a tour including driving and flight omit SHORT. REFERENCE on the final build disables only the new coverage pass. It cannot recreate the original packing, bend calculations or shader loading.
