# Street streaming

The previous WorldBuildings rounded a velocity-biased focus to 90 m and replaced a keyed instance batch. HighStreet regenerated its shop parts synchronously on each focus change. Its 116 m and 182 m inclusion tests also controlled multi-storey civic shops. The architectural Fabric meshes already existed in merged 340 m batches. The original drive measured zero shader compilations after leaving the garage.

## Ownership

The layout worker supplies lots and roads. The mounted city owns the road graph, mission stops, terrain, procedural scenery and collision index. The street layer adds 144 m cells and 35 deterministic standalone shop locations. A shop has a permanent shell and a collider registered for the same lifetime. Streaming changes only its trim, furniture, lights and signs. Vehicle motion never waits on the decoration queue.

The garage mounts the city under the selector. Drive and Enter wait for the inner 180 m of cells to commit and four additional frames. A city change tears down the old worker. Map travel prioritizes the target before applying the warp. Geometry uses a single in-flight worker job, transferable instance transforms, RGB arrays and sign vertices. The main thread mounts at most one incoming cell per frame and throttles nonessential work during slow frames. The worker has a synchronous fallback.

Nearby geometry fades with screen-space dithering between 132 and 186 m. Detail mounts within 205 m, or earlier along the predicted path, and remains resident to 265 m. Prefetch considers surrounding streets, camera, route and 4–9 seconds of motion. Cold buffers are evicted above a 24 or 56 MiB soft limit, while nearby cells are protected. These limits cover generated arrays only.

## Reproduction

Run Node 24 from web using node scripts/check-streaming.mjs and node scripts/check-collisions.mjs. The first tests daytime and night generation, transferable buffers, finite transforms, index bounds and deterministic replay. The second sweeps six profiles through a full layout including the new shop shells.

In development press F7 for the queue, cache, trajectory, worker and frame counters. F8 shows collision geometry. F9 cycles driving test starts while F8 is active. A red F7 warning indicates missing detail within 90 m. Upload bytes describe queued payload, not GPU execution time. React latency includes scheduling delay.

[Original drive](beforeworld.mp4) · [Updated drive](afterworld.mp4) · [Travel diagnostic](tour1-3.jpg)

## Production measurements

Edge headless, 960 × 540, sandbox, first vehicle, 1.8 seconds settling, then hold W for 16.5 seconds from Crown Post. A page initialization script wrapped WebGL2 bufferData, bufferSubData and compileShader and measured requestAnimationFrame intervals. Screenshots collected during both runs were resampled to 24 fps for playback. Recording adds overhead. These are single runs at different times, with no control over GPU power state. Both used the local fallback and reached 19 m/s.

| Metric during motion | Before | Final |
| --- | ---: | ---: |
| Median interval | 6.9 ms | 7.0 ms |
| 95th percentile | 8.1 ms | 14.0 ms |
| Longest interval | 34.8 ms | 34.8 ms |
| bufferData array bytes | 4,024,420 | 1,741,208 |
| bufferSubData source array bytes | 235,323,152 | 219,065,584 |
| Shader compile calls | 0 | 0 |

The new bufferData volume fell by 56.7%. The 95th percentile regressed. Source array lengths include unrelated rendering work and may overcount partial writes. They do not measure GPU time. A first iteration measured 20.9 ms at p95. Batching the permanent shells, avoiding distant detail work, disabling decorative shadow casting and skipping idle scans improved that result.

[Walking](airwalk.jpg) · [Bridge](roadsbridge.jpg) · [Flight](helirise.jpg) · [Cockpit turn](heliturn.jpg)

The automated fixture generated all 237 tiles twice in both lighting modes with a peak payload of 268,560 bytes. The road scan reported zero obstructions across 643,194 vehicle positions. Browser checkpoints included Crown Park, Prism Gardens and Westbank. The live city endpoint was unavailable.

## Remaining scope

The scheduler covers storefronts and façade detail. Terrain, vegetation, traffic, navigation and base architecture retain their existing generation and detail systems. The active set can exceed the soft cache limit. The development counters measure estimates and do not verify GPU residency. Long-duration memory stability, all traversal speeds and complete elimination of visual transitions remain unverified.
The showroom switched from Islamabad to Lahore and reached Drive. A hard-turn test ended against a visible roadside bench before completing the U-turn.
