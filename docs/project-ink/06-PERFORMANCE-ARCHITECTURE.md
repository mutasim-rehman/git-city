# 06  /  Performance architecture

## Evidence before budgets

Offline CPU sample, commit `7d15a3a`, Windows, AMD Ryzen 5 8645HS, Node 24.11.1. Used the loader from `web/scripts/check-islands.mjs` with shipped rosters, no live overlay. Per city, load once, warm three iterations then measure 20 successive iterations of layout → road graph → airspace using performance.now(). Entries are **milliseconds p50 / p95** by nearest rank. Each column sorted independently. No forced collection. These short runs show setup scale and variability only.

|City|People|Layout|Graph|Airspace|Combined|
|---|---:|---:|---:|---:|---:|
|Islamabad|19,455|1.38 / 1.70|12.55 / 67.82|6.04 / 10.50|19.88 / 74.69|
|Karachi|25,844|1.02 / 1.51|11.78 / 17.83|4.78 / 9.65|17.68 / 30.57|
|Lahore|32,560|1.22 / 3.24|13.64 / 18.39|5.15 / 6.52|20.83 / 26.33|

All three yielded 1,823 lots, 990 road segments, 2,336 graph nodes and eight pads. The prior revision had 551 segments and 1,829 nodes. Graph construction now dominates this small sequential sample. Investigate the Islamabad p95 outlier with a longer run before attributing it to any particular change. Later cities benefit from warm code. Do not infer that more users cost less. CSV parsing, network, React, Fabric, Calder mesh generation, WebGL and frames are excluded. Reproduce by retaining the imports and load helper before the Post checks in a disposable copy of check-islands in the same directory and running this body.

```js
const use = name => load(path.resolve("src",name))
const {loadWorld}=use("lib/district/world")
const {computeCityLayout}=use("lib/city/layout")
const {createGridRoadGraph}=use("game/world/RoadGraph")
const {airspace}=use("game/airspace")
for (const city of ["islamabad","karachi","lahore"]) {
  const lots=await loadWorld(city,false), rows=[]
  for(let i=-3;i<20;i++) {
    const a=performance.now(), l=computeCityLayout(lots)
    const b=performance.now(), g=createGridRoadGraph(l)
    const c=performance.now(), s=airspace(l.buildings), d=performance.now()
    if(i>=0) rows.push([b-a,c-b,d-c,d-a])
    if(i===0) console.log(l.buildings.length,l.roads.length,g.nodes.size,s.pads.length)
  }
  console.log(city,[9,18].map(k=>rows[0].map((_,j)=>rows.map(r=>r[j]).sort((a,b)=>a-b)[k])))
}
```

**The measurement plan is approved. The route baseline and budgets remain open.** The initial Gate B submission recorded three 2.5 s samples per tier at 1280 × 720, with no retained raw frame series. Use them to check the harness only. See the [review](10-DECISION-LOG.md) for the missing evidence. Older `docs/northstar/streaming/README.md` reports 7.0 ms median and 14.0 ms p95 in one 960 × 540 Edge run after streaming changes. It predates this merged control.

Use `web/scripts/visual-route.mjs` and `NEXT_PUBLIC_RENDER_TEST=1` for fixed camera diagnostics only. It expects playwright-core and Edge, with test-specific poses and a default 1200 × 675 viewport. Neither a camera fixture nor `renderer-pair.mjs` proves a playable route. `benchmark-street.cjs` still expects older intro controls and may allow software rendering. Record ordinary player inputs separately. Keep test hooks out of production.

`check-streaming.mjs` measured 237 keys and 35 shops with a synthetic 45 m building fixture. Reported maximum block size was 558,956 bytes in all cities. Reported aggregate sizes across generated cases were 150,931,464 bytes (Islamabad), 151,109,608 (Karachi) and 151,376,520 (Lahore). These are generated buffers, not simultaneous GPU residency.

## Capture protocol before material work

- Use a production build of unchanged default route, stock roster fixture and a safe isolated profile. Record SHA, browser, actual adapter, OS, AC/battery state, refresh, resolution, zoom, DPR, shadow level and weather. Run desktop at 1920×1080 and constrained at 1280×720 DPR 1, then real target mobile if supported. Label emulation. Do not change live users or telemetry to create a benchmark.
- Record cold start through first input, then warm 30 seconds. Repeat each [09 route](09-TESTING-AND-ACCEPTANCE.md) three times for 60 seconds using identical input, times and data. Include crossing boundaries, fast reversal, inspection, warp and fast flight. Separate screenshot capture from timed runs.
- Store raw per-frame intervals including missed frames, p50/p95/p99, >50 ms stalls, longest stall, CPU simulation, build and upload times, calls, rendered triangles, programs, visible instances, texture and geometry counts, heap and estimated resident bytes. Aggregate all passes with gl.info autoReset disabled and one explicit reset per frame. Use asynchronous disjoint GPU queries where supported, discard disjoint samples and never block for results. Report unavailable metrics as unknown.
- Calculate the worst repeated scene by tier. Choose a target display interval with owner after measurement. Suggested investigation marks are 16.7 and 33.3 ms. Compute headroom as target minus observed p95 for the same scene. If negative, reduce measured bottlenecks first. Compare new p95 against both baseline and agreed target. Resolve any repeatable regression exceeding run-to-run spread. Re-run after thermal soak. Do not average away bad routes.

## Memory and pass accounting

|Shipped tier|DPR cap|Street shadow map maximum|Print samples|NPC count / view radius|
|---|---:|---:|---:|---:|
|Low|1|Off|Off|12 / 700 m|
|Medium|1.25|1024|0|20 / 950 m|
|High|1.5|2048|2|20 / 1000 m|
|Ultra|2|3072|4|20 / 1050 m|

The client initializer tests a width ≤768 px for low, otherwise medium. Verify effective tier after hydration. Print has an independent scale of .72–1, stepping by .1 every three seconds when the smoothed frame interval is above 24 ms or below 16.9 ms. AvenueSun samples six-second means and can halve the configured shadow resolution above 26 ms or restore below 17 ms. Log actual scale, sample count and effective shadow size. Keep nominal and constrained runs separate. Compare equal populations when isolating the GPU cost.

Estimate bytes from actual typed array lengths and texture descriptors, including mips, samples, resolve buffers, worker products and transition overlap. A 2048² RGBA8 texture with mips is ~21.3 MiB. A 1920×1080 RGBA16F plus 4-byte depth target is ~23.7 MiB single sample, potentially ~119 MiB with 4× storage plus resolve before driver overhead. DPR 1.5 multiplies pixel costs by 2.25. Verify actual allocation. The eligible street path already pays for a render target. A direct-output lab bypasses it. Compare pixel count and final image quality alongside timings.

## Residency and scheduling

**Extend the current scheduler.** `WorldBuildings.tsx` already groups details by 144 m `blocks.cell`, while `FabricCity` shells are in 340 m groups. Permanent collision, shops and distant silhouettes remain available as detail changes. `terrainCache` warms the landscape once. It is independent of the street-detail cache.

|Current decision|Threshold in this checkout|
|---|---|
|Predict|`ship ?? inspection ?? uiPose`, velocity or heading, lead min(9, (air ? 6 : 4) + lastJobMs × .01) seconds. Camera look point 165 m ahead. GPS neighborhood uses 700 m local and 90 m route distance.|
|Request|Tile-bound distances below 285 m local, 245 m goal, 310 m air or 230 m ground predicted, 180 m look, or GPS. Settled scans can wait 80 ms.|
|Mount and retain|Mount at 205 m local, 190 m focus or 155 m predicted. Retain to 265, 220 or 195 m respectively. Integrate at most one incoming and remove at most one outgoing block per pass.|
|Ready|Cells within 180 m of the goal must be active through four stable scans. `arrive` completes a pending travel request. SpawnBarrier also waits for three frames with draws before play.|
|Cache|Single worker job with synchronous fallback. Soft array limit 24 MiB for reported deviceMemory below 6, otherwise 56 MiB. Wanted and near cells can exceed that limit. This is not a total memory bound.|

**Pilot deltas.**

1. Retain the grid, manifest, worker, fallback, flight prediction, route prefetch, hysteresis and four-scan readiness. Extend each cell's culling bound for projecting trim. Only the five affected detail keys in 07 need custom developer frontage data. Keep new civic assets owned separately.
2. Apply projected size to extra trim within active cells. Estimate px = objectHeight × bufferHeight / (2 × depth × tan(fovY/2)). Hide microdetail below 2 px, keep clock and roofs. Pin inspection, pad and arrival. Use the existing retention margins before adding another threshold.
3. Observe F7 in development for late details, program cost and upload estimates, and F3 for frame samples. The F7 view changes the scan path and gl.info reset behavior. Close it for timing. Aim diagnostics at reversals, switch to helicopter, travel and night activation.
4. Extend `blocks.worker.ts` messages with a compact owner filter plus city, revision, night and request ID. Echo them on return. Reject stale results before cache insertion. Pass identical inputs to `prepare` fallback. Current progress counts active keys, so add a revision check before treating a replaced cell as ready. Keep existing coarse fallback on failed loads. Avoid a second worker or cache for Ink.
5. Commit on frame boundary when geometry, masks and materials are ready. Keep stable roof and ground footprints across all levels. Prefer swapping hidden detail, or complementary object-space coverage with fixed threshold for large changes. Avoid coplanar simultaneous faces. Never show an empty lot. Use a single shared upload queue with time and byte limits based on measured headroom.
6. Choose per-tier high-water memory after baseline and device tests. Reserve space for the largest simultaneous swap and mandatory buffers. Evict unpinned details by least recent use until below 80% of that limit. If reserve cannot fit, skip the upgrade. Reference-count shared material, texture and geometry owners. Dispose retired unique buffers and worker jobs. Test remount, Strict Mode, context restore and ten round trips.

```text
tick(view, actor, rev):
  desired = union(visibleBounds, predictedCorridor, pinned)
  discard stale results and deduplicate (city, rev, cell, night, lod)
  if measured slack > 0: submit highest priority work within reserve
  while ready and estimated upload fits available slack:
      if revision matches and still needed: publish complete batch
      else: release staging storage
  retire replaced owners after swap
  evict cold details if under memory pressure
```

## Adaptive ladder

Measure the existing adaptive controls first. Only replace their thresholds if the traces justify the change. Do not add a competing scale controller. Proposed alternative for evaluation follows. If sustained p95 exceeds the selected interval for three consecutive 2 s windows, reduce one step. Recover only after 10 s below 80% of target. Never oscillate during captures. Disable optional edge resolve first, reduce reflection accents and rain counts, shorten microdetail range, then reduce DPR or shadow samples. Preserve readable decals, player contour, true openings, route cues, interaction bounds and silhouettes. If these cannot fit, stop and reopen scope. Never silently remove gameplay.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 07-VERTICAL-SLICE](07-VERTICAL-SLICE.md)
