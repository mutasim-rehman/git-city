# Northstar · World studies

[15 highlights](gallery.html) · [Drag to compare](index.html) · [Ordinary gameplay recording](drive.webm) · [Production drive](production.jpg) · [On foot](walk.jpg)

The playable test street follows Crown Park from (4, −190) north towards the clock. Enter the sandbox, choose a city and drive. F switches to walking. Continue north past the towers for the village and pass. The new construction, materials and planting run in the normal world. No extra camera-dependent scenery or imported images are involved.

## Reading the references at street level

The strongest difference between the reference streets and the earlier build was how the buildings met the pavement. A continuous wall of equal-height windows competed with the shops. Separate foreground thresholds, deep shaded bays, sunlit eaves and a softer silhouette behind them give a measure of scale. The new frontage generator works in local shop coordinates so the same details face the street after rotation.

- **Islamabad** uses projecting shade slabs, vertical fins, timber pergolas and pale walls. **Lahore** uses brick, projecting window bays, cut-through arches, diamond screens, timber and lanterns. **Karachi** uses horizontal louvres and open screened balconies. Compare [Saidpur](islamabad/storefront.jpg), [Anarkali](lahore/storefront.jpg) and [Saddar](karachi/storefront.jpg) from one position. The names are fictional storefront branding inspired by these places.
- The generator varies bay count, stair heads, roof tanks, shutters, corner treatment and planters. Real gaps in the arches and jali let the sky and shadows through. The same regional rules apply to selected commercial rows away from the park. Deeper residential setbacks and fewer empty floors soften the skyline. The existing tenant groups and road graph are preserved.
- At night a third local light follows the nearest window or billboard, alongside the two nearest lamps. Light reaches the ground and passing objects. It approximates spill and can switch noticeably between sources. Daylight, environment reflections, depth AO, wet reflections and height haze build on the [earlier renderer](../render/README.md). The largest changes here are geometry, materials and placement.
- The showroom has a panelled floor, overhead beams, revised highlights and contact shading. The vehicle remains procedural. Dashboard instruments, console details and the museum's display stands give closer views a finer scale.

## From the coast to the pass

The landscape references use connected slopes, broken silhouettes and gaps between groups of trees. Terrain height now combines a shared ridge direction, warped gullies, exposed shoulders, varying road cuts and a channel that releases the higher ridges upstream. The shader blends snow and rock by height and interpolated slope, with bedding, grass, soil and dampness at different scales. The same terrain sampling underlies visual placement and ground contact.

The road carries a gravel fringe, changing banks of grass, intermittent flowers and low shrubs. Mountain barriers and retaining walls share their placement with collision boxes. Outcrop size is constrained by the distance to the road. Stones and reed clumps interrupt the shoreline. Bridge supports, girders and rail details give the deck depth. Village houses have overhangs, timber galleries, garden planting, fences and shutters.

Two procedural leaf masks break up the edges of nearby crowns. Shared branch sprays, opaque cores and simpler distant shapes keep trees legible against haze. Exposure, elevation, moisture and road distance control groups of cedars, broadleaf trees, shrubs and grasses. Small shrubs no longer use full tree geometry. Camera movement still reveals some abrupt detail changes.

## Streaming and verification

- The 144 m block worker receives the city identity. City switches remount the block cache. Existing velocity, camera and route lookahead prioritise uploads. Permanent shells remain while detailed instances fade. Vegetation uses 512 m cells, frustum bounds, restricted shadow distance and three geometry tiers. This retains WebGL2 and the existing quality presets.
- The streaming test rebuilt 237 cells in daylight and darkness for each city. It checked finite transforms, indices, transferable buffers, deterministic replay and regional shape selection. The largest single payload was 558,956 bytes. The aggregate over both sets was 149,684,000 bytes in Islamabad, 150,129,056 in Lahore and 149,862,144 in Karachi. These totals measure generated data, not resident memory.
- The road scan found zero obstructions at 107,199 centre samples per vehicle for six profiles with 1,524 pass barrier sections registered. A second scan compared 121,968 samples on the actual paved triangles to the ground over the 6.38 km pass. Minimum clearance was 0.213 m. The island layout, contact, recovery, braking and slalom checks passed. These tests cover the sampled road surfaces and supported colliders. They do not exhaustively test free movement among decorative props.
- Run the Node 24 scripts `check-streaming.mjs`, `check-collisions.mjs`, `check-calder.mjs`, `check-islands.mjs` and `physics-lab.mjs` in [web/scripts](../../web/scripts). Use `node scripts/visual-route.mjs 3097 ../qa/world/islamabad medium` from web with playwright-core and Edge against a local webpack build using NEXT_PUBLIC_RENDER_TEST=1. The road filter is `medium road`. Other cities use `medium gameplay,storefront,monsoon Lahore` or `Karachi` as the last argument. The capture script blocks external connections and uses the offline roster. The deliberate city API 503 exercises the fallback path.

## Measurements

[Baseline](../render/after/timing.json) · [Updated](islamabad/timing.json) · [Moving routes](drive/timing.json)

The baseline is the previous graphics pass at 4e34ada. The viewer has 20 comparisons against its after set, two against its weather set and six comparisons between the current cities. Still cameras use the same coordinates, with moving traffic and animated weather. Live cameras can differ in framing. The cabin view is an inspection angle. The road captures use the chase and walk cameras with the HUD visible. The two alternate city sets were captured before the final rural refinements.

Edge on AMD Radeon Graphics via ANGLE D3D11, Medium, 1200 × 675 viewport and 1198 × 673 canvas. Each sample window lasts three seconds. Frame intervals come from animation callbacks with draws. GPU queries measure the main scene excluding the final resolve. Draws and triangles count all passes including shadows. Heap is sampled JavaScript memory and varies with garbage collection. No VRAM measurement was available.

| View | Build | Frame p50 / p95 ms | GPU scene ms | Draws | Triangles | JS heap MiB |
|---|---|---:|---:|---:|---:|---:|
| Driving | Previous | 7.0 / 13.8 | 5.09 | 377 | 3,905,480 | 166 |
| Driving | Updated | 7.0 / 14.0 | 5.74 | 363 | 3,905,529 | 173 |
| Park | Previous | 7.0 / 7.1 | 5.51 | 345 | 3,747,775 | 178 |
| Park | Updated | 7.0 / 13.9 | 5.53 | 339 | 3,787,750 | 171 |
| Rain | Previous | 7.0 / 7.1 | 4.88 | 287 | 3,650,127 | 174 |
| Rain | Updated | 7.0 / 13.9 | 5.71 | 285 | 3,902,087 | 184 |
| Night | Previous | 7.0 / 14.0 | 6.14 | 362 | 3,796,952 | 195 |
| Night | Updated | 7.0 / 14.0 | 7.49 | 357 | 3,876,765 | 155 |
| Pass | Updated | 6.9 / 7.1 | 3.25 | 107 | 1,380,030 | 199 |
| Forest | Updated | 6.9 / 7.0 | 3.33 | 128 | 2,118,720 | 187 |
| Valley drive | Updated | 6.9 / 7.1 | 4.01 | 198 | 2,574,681 | 166 |
| Rainy bazaar drive | Updated | 7.0 / 14.0 | 6.32 | 254 | 3,285,236 | 164 |
| Park walk | Updated | 6.9 / 13.8 | 5.49 | 380 | 4,198,879 | 166 |

The four paired views kept a 7 ms median. The park and rain p95 increased from 7.1 to 13.9 ms. Night had the highest GPU time in the paired views, up from 6.14 to 7.49 ms despite five fewer draws. That is a measurable cost for the revised scene. There are no equivalent prior timings for the two rural frames or the last three routes.

The final walk submitted 4.20 million triangles per frame after adding mixed roadside planting and revising the slope rules. An intermediate run had reached 3.68 million after reducing the shrub meshes. Both are below the first trial of roughly five million.

The test camera became available after 14.0 seconds on the main run. This includes page startup and local roster fallback. Initial compilation and streaming can still affect play outside these short measurement windows.

The normal webpack production build also passed. With the test controls disabled, the browser entered the sandbox, drove, braked and switched to walking. No page or shader errors were reported. The 12.68-second WebM captures this separate production check. All 28 pairs and 15 gallery images decoded in Edge.

## Asset provenance

| Material | Source and usage |
|---|---|
| Architecture, screens, vehicle parts, bridges, rocks and vegetation | Original project geometry generated in TypeScript and Three.js. No new model downloads. |
| Masks, surface patterns and shop lettering | Runtime data textures, shaders and the browser canvas using installed font fallbacks. No font files or third-party texture packs added. |
| Supplied screenshots | Visual study only. No reference pixels, backgrounds or game assets shipped. |
| QA images and recording | Captured from the local game. Existing renderer dependencies and their license terms are unchanged. |

## Limits and next work

The shop rows and valley road are the strongest areas. The shared city grid, repeated high-rise facades, sparse coast, regular plots and simple pedestrians remain visible, especially from the air. The cities are interpretations with common geography. The mountain generation approximates erosion, and distant rock groups and some tree silhouettes still look angular. The reference games remain a higher bar for detailed interiors, vehicle curvature, neighbourhood variation and forest density.

The next useful work is to validate district-specific street networks against navigation and collision tests, add more varied occupied ground floors outside the park, and profile fast transitions and long sessions on lower-end GPUs. Short desktop runs cannot establish mobile performance or rule out streaming stalls.
