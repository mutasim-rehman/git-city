# Northstar graphics review

[Compare all 20 views](index.html) · [Walk at Crown Park](tiers/walk.jpg) · [Production gameplay](production.jpg)

Open the local HTML file in a browser. Drag the divider, select a view, or use the arrows. The Before and After links open each capture at its original size.

## What made the old scene look flat

The active route is the connected city in `web/src/components/CityCanvas.tsx`. The baseline is revision `4e2c73d` with camera instrumentation. Several useful rendering systems were already working. The mismatch between light, surface and geometry mattered more than the number of effects.

- **Lighting.** Fill, ambient and hemisphere contributions lifted the shaded side of the street. A low-resolution 256 × 128 procedural environment gave glossy surfaces little to reflect. Warm windows and lamps read as bright even at noon. The Medium directional shadow covered roughly 184 m with 1,024 texels across, and many visible objects did not participate.
- **Surfaces.** Standard, basic and custom shader materials were mixed. The canvas sign atlas carried the lettering, but many large meshes carried little besides instance or vertex colour. Distant procedural windows looked much like nearby ones, shop glazing had little behind it, and metal, paint and trim on a merged car shared a finish. Repeated tree polyhedra and smooth roads made scale hard to judge.
- **Geometry and cost.** Permanent shells, procedural facade shaders, worker-generated detail in 144 m cells and instancing were already present. Very large vegetation batches weakened frustum rejection. A single Medium park frame submitted over five million triangles across all passes. Adding components to every distant lot would increase shadow work, uploads and overdraw.
- **Pipeline.** The R3F WebGL2 canvas uses sRGB output. The direct path used the renderer's filmic transform. Medium and High street play went through a linear half-float target and depth texture, a custom curve, paired depth AO, neighbour blending, glow and a vignette. High requested 4× MSAA there. The street perspective range of 0.35–6,500 m favours nearby precision. The broader flight range and distant coplanar details remain sensitive to depth quantization. Transparent overlays and water generally bypass depth writes. The water already marched an elevation atlas, with coarse reflections and separate distance colouring.

## Playable test street and rollout

The benchmark follows the patisserie and park along the avenue from (4, −190) towards the clock. Enter the sandbox with the Comet GT and drive, or press F to walk. The scene menu includes the graphics selector. Day, sunset, rain and night share the view from (1, 4.5, −214) towards (6, 4, −255). The captures use the game's traffic, people, streaming and collisions. No camera-specific geometry or material swaps are used.

The direction is warm stone, oxide reds, deep blue shaded glass, and cooler green planting. The Tiny Glade reference informed deep sills and layered shop construction. Art of Rally and Firewatch informed the warm–cool palette and layered ridges. Forza Horizon guided body reflections and road wear. The density of GTA V and the material separation of modern Unreal environments remain aspirational, particularly away from the park. No separate reference images were available to compare pixel by pixel.

- **Light and exposure.** A sun shadow map that follows the camera in texel-sized steps uses a tighter 152 m shadow area. Sky and ground colours stand in for indirect bounce. A procedural half-float sky or studio reflection map is prefiltered by Three. A bounded pair of street lights, instanced pools, a headlight cone, shop pendants and selected lit rooms keep the light count manageable. High clouds, haze that thins with altitude, and rain visibility separate the skyline. The final resolve applies the renderer's ACES transform and output conversion once, with restrained highlights and a small lift near black.
- **Contact.** Retain twelve depth taps in the existing resolve, bound their reach and darkness and fade distant AO. Local foundation, sill, canopy and vehicle shading helps where screen depth is missing. This reuses the depth buffer and avoids a second normal or denoise pass. GTAO, N8AO and separate SSAO were considered for wider occlusion. There was no isolated timed run of those alternatives. The numbers below cover the whole revised scene. Motion blur, depth of field and heavy volumetrics were left out to preserve road readability.
- **Construction.** The block worker adds layered reveals, fins, sills, fire escape details and commercial frontage. Mill bays are wider and framed in metal, row buildings use warm lintels, and historic styles gain stone piers. Sloping glass towers use their own shader. Blinds and view-dependent room depth supplement geometry. Patisserie trays, shelf contents, lights, signage, doors, awnings and aprons put detail at eye height. Existing walk-ups, civic, tower and industrial layouts retain their distinct massing. The park gets two parked procedural vehicles with matching collision shapes. Trees overlapping visitable interiors were removed from the common placement data.
- **Materials.** A shared 256² seeded linear texture packs aggregate, normal perturbation and multi-scale variation. Material-specific shaders use it for tire wear, patching, sidewalk joints, masonry, wood, leaves, soil and rock. Rain darkens asphalt, lowers roughness and adds ripples. The resolve traces up to twelve steps for visible reflections on level wet streets. Other surfaces rely on the environment. Animated water uses depth, transparent shallows, Fresnel, foam, weather, sun glints and a terrain/roof height lookup. All generated assets stay local.
- **Vehicles.** The procedural mesh now separates shoulder and end normals, rounds panels and arches and encodes finish parameters per vertex. Clearcoat, glass, metal, rubber, rims, lighting, mirrors, dashboard, wheel and damage shading are shared by gameplay and showroom. The cockpit image uses an inspection camera inside the live car. There is no new driving mode.
- **Spatial cost.** Vegetation is split into 512 m cells with shared geometry, frustum bounds, distance tiers, restricted shadow casting, wind and fading close grass. The existing background worker, permanent building silhouettes, streamed instancing and dithered transitions are retained. Shader program variants are reused by finish. The tradeoff is more draws and more data in each detailed block.

## Measured on this machine

Microsoft Edge, ANGLE D3D11 on AMD Radeon(TM) Graphics, 1200 × 675 viewport, 1198 × 673 canvas, Medium. These are short three-second windows on one desktop. Frame intervals use animation callbacks with a draw. Main scene GPU medians use disjoint timer queries and exclude the final fullscreen quad. Calls and triangle submissions include shadows and post passes. Heap is sampled JS heap, sensitive to collection. WebGL resource counts are in the JSON. VRAM bytes and individual pass occupancy were unavailable.

| View | Run | Frame p50 / p95 ms | GPU scene ms | Calls | Triangles | Heap MiB |
|---|---|---:|---:|---:|---:|---:|
| Park | Before | 7.0 / 13.9 | 5.61 | 243 | 5,119,481 | 170 |
| Park | After | 7.0 / 7.1 | 5.51 | 345 | 3,747,775 | 178 |
| Drive | Before | 7.0 / 13.9 | 5.32 | 260 | 4,886,837 | 181 |
| Drive | After | 7.0 / 13.8 | 5.09 | 377 | 3,905,480 | 166 |
| Rain | Before | 7.0 / 14.0 | 5.81 | 251 | 5,107,899 | 142 |
| Rain | After | 7.0 / 7.1 | 4.88 | 287 | 3,650,127 | 174 |
| Night | Before | 7.0 / 14.0 | 6.70 | 258 | 5,121,499 | 142 |
| Night | After | 7.0 / 14.0 | 6.14 | 362 | 3,796,952 | 195 |

At the park the revised scene submitted 26.8% fewer triangles, with 102 extra draws. Night was the most expensive revised GPU sample. The driving comparison uses the same inputs and duration, with traffic still running.

| Preset | Shadows | Requested MSAA | Render size | Frame p95 ms | GPU scene ms |
|---|---|---:|---|---:|---:|
| [Low](tiers/low.jpg) | Off | 0 | 1198 × 673 | 7.1 | 5.07 |
| [Medium](tiers/medium.jpg) | On | 0 | 1198 × 673 | 7.1 | 5.39 |
| [High](tiers/high.jpg) | On | 2 | 1198 × 673 | 13.9 | 6.18 |
| [Ultra](tiers/ultra.jpg) | On | 4 | 1198 × 673 | 14.0 | 7.85 |

[Original readings](before/timing.json) · [Updated readings](after/timing.json) · [Preset readings](tiers/timing.json)

The presets use DPR caps of 1, 1.25, 1.5 and 2. Low uses the direct path with shadows disabled. Medium, High and Ultra request 1,024, 2,048 and 3,072 shadow maps and zero, two and four offscreen MSAA samples. The adaptive resolve ranges from 72% to full linear resolution. Shadow size can halve after six seconds of sustained slow frames. The preset run changes the real menu in one session. Device pixel ratio was 1, so this does not measure HiDPI cost.

## Renderer decision

Keep WebGL2. The [R3F canvas](https://r3f.docs.pmnd.rs/api/canvas) supports asynchronous initialization, but Northstar depends on WebGL shader patches, raw GLSL, depth target access and a fullscreen quad. Adopting Three's WebGPU renderer would require porting this work to node materials and TSL, validating shadow and colour parity, replacing timing instrumentation and retaining a tested fallback for [browser and secure context limits](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API). Compute visibility lists and vegetation updates are candidates if profiling shows that CPU submission is limiting play.

The isolated [backend script](../../web/scripts/renderer-pair.mjs) draws 34,339 instances using city transforms and four blocks of street furniture, a moving camera, common standard material, sun, hemisphere, fog and ACES. It verifies the native WebGPU backend. It skips custom GLSL, traffic, post and game logic. Each ABBA run warms up for 30 frames and samples 120 intervals.

| Work per refresh | WebGL FPS, two runs | WebGPU FPS, two runs | WebGL / WebGPU p95 ms |
|---|---:|---:|---:|
| [One render](backends/timing.json) | 143.9, 143.9 | 144.0, 144.0 | 7.2–7.4 / 7.3–7.4 |
| [Ten renders](stress/timing.json) | 144.0, 141.7 | 93.4, 91.9 | 7.3 / 14.0 |

The [WebGL](backends/webgl.png) and [WebGPU](backends/webgpu.png) foregrounds are similar. Distant contrast differs. The ordinary workload hits the refresh ceiling and the artificial stress case favours WebGL on this driver. Neither demonstrates a full-game WebGPU speedup.

## Reproduction and checks

From `web`, use Node 24 with the project's dependencies, Edge and `playwright-core` available to Node. Build a dedicated QA copy with `NEXT_PUBLIC_RENDER_TEST=1` and the normal local app configuration. Run `npm run build -- --webpack`, then `npm run start -- -p 3097`. Leave the flag unset in regular builds. From a second terminal run the following.

```sh
node scripts/visual-route.mjs 3097 ../qa/render/capture medium
node scripts/visual-route.mjs 3097 ../qa/render/presets medium tiers
node scripts/renderer-pair.mjs 1
node scripts/renderer-pair.mjs 10
```

The regular webpack production build also passed. A separate sandbox drive in that build with test controls disabled and the local roster produced no uncaught page or shader errors. Online features were outside the test.

The route deliberately returns HTTP 503 for the city API to use the bundled roster. The 16 position-controlled views fix eye, aim, weather and hour. The showroom fixes turntable rotation. Spawn, drive and the museum use live cameras. NPC positions, loading and animation are not synchronized. The originals are preserved here because the baseline revision predates the fixture.

Collision scans passed 107,199 centre samples for each of six profiles and contact/recovery checks. Streaming passed deterministic day and night replay for 237 tiles and 35 shops. Peak generated tile size was 545,048 bytes. The Calder road, island and vehicle physics checks passed. The island script was updated to use current flight controls after the old bindings also failed on the baseline. Flight behaviour was unchanged.

## Visual review and remaining limits

The clearest gains are the shaded shop side of the avenue, legible contents behind glass, daylight versus evening windows, and wet reflections. The aerial view still exposes repeated tower footprints and regular roof spacing. The close trees, pedestrians and small stalls remain visibly geometric. The cockpit is sparse. Distant reflections and contact shadows can disappear when their source leaves the screen. Slopes use material reflections, and the water lookup cannot reflect moving cars. Dense scenes still need longer drives and tests on mobile, high-DPI and other browser/GPU combinations. The fixed views cannot certify every streaming transition or rule out all depth artifacts.
