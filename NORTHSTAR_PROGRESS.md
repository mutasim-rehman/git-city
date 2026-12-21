# Northstar · Project Momentum

Resume in `web` on `codex/northstar-rebirth`. Preserve the [regional work](qa/region/CHECKPOINT.md) and cinema edits. P0–P5 are integrated. Keep the existing 60 Hz loop, spatial index and terrain sampler. A second engine would duplicate streaming and control ownership. Swept planar rigid bodies handle impact and yaw. Four spring contacts handle heave, pitch, roll and landings.

- **P0–P1** VehicleController, Ride, Footprints, Impact and WheelRig drive six distinct cars, surface grip and braking, off-centre impulses, animated procedural wheels, local panel and mechanical damage, sound and crash feedback.
- **P2–P3** Momentum and TrafficPhysics handle sleeping props, a 192-effect pool, breakable fixtures, parked cars, nearby traffic impacts and return to AI. Walking uses capsule and door clearance checks. Crowds react to horns and impacts.
- **P4–P5** Airspace and Hydro add helicopter inertia, wind, hard landings, rotor wash, wave motion, drag, grounding and dock response. Recovery checks the last clear road pose. Refuelling preserves damage.

## Try it

Drive north along the right edge of Crown Park’s central avenue toward Meridian. Start near x 7.24, z −307 for the cones and barricades. Stop and use **Shift+Y** to tow with damage intact or **Y** to repair. In development, **F8** displays contacts, suspension rays, velocity, impact vectors and timings. With it open, **F9** cycles test starts.

## Verification

Standard production build, TypeScript and whitespace checks passed. The production client bundle contains no QA fixture exports.

From `web`, run `node scripts/check-momentum.mjs`, `node scripts/momentum-endurance.mjs`, `node scripts/physics-lab.mjs` and `node scripts/check-collisions.mjs`. Passed suspension, surface, braking, slalom, collision, breakage, traffic handoff, flight and buoyancy cases. Six cars cleared 122,324 centreline samples each. The endurance run covered 4,377 m and 30 streaming transitions in 21,600 simulated ticks with a four-block cache. It excludes traffic and rendering. The separate traffic and props test ran 10,800 ticks.

For Edge QA, build with `NEXT_PUBLIC_RENDER_TEST=1`, serve on loopback port 3177 and run `node scripts/momentum-drive.cjs 3177` and `node scripts/check-rebirth.cjs 3177` with playwright-core available. Rebuild without the flag afterward. The [drive](qa/momentum/drive.json) moved six cones at zero damage, toppled a lamp at 9% cumulative damage and hit a wall for 18% total. Towing preserved 18% and repair cleared it. Opening mission and reload passed. [Contact sheet](qa/momentum/contact.jpg) · [Wheels](qa/momentum/exterior.jpg) · [Flight](qa/momentum/aerial.jpg)

### Browser measurements

Medium, Edge on AMD Radeon, 1200 × 675 viewport. Frame times in ms, median / p95. The [matched route](qa/momentum/recheck/performance.json) follows the [regional baseline](qa/region/after/performance.json). The separate drive samples include rolling callback costs for nearby traffic, props, contacts and Ride, excluding the main controller, walking and rendering. Peak counts include player, nearby simulated vehicles and awake props during timed samples.

| Scene | Baseline | Matched route | Drive harness | Callback ms | Peak bodies |
|---|---|---|---|---|---|
| Downtown | 7 / 20.8 | 7 / 14 | 7 / 14 | 0.188 / 0.216 | 1 |
| Market | 13.7 / 14 | 13.8 / 14 | 20.4 / 69.2 | 0.317 / 0.530 | 6 |
| Highway | 6.9 / 7.1 | 7 / 13.9 | 13.8 / 20.6 | 0.304 / 0.361 | 5 |
| Cones | — | — | 13.8 / 20.7 | 0.230 / 0.350 | 6 |
| Rain | 7 / 13.9 | — | 7 / 14 | 0.271 / 0.307 | 5 |

## Follow-up · prop contacts and profiling

Fallen props now track their changing width and height during roll. Cones fall with the shove and stay on that side. Restoring a displaced prop waits for its home to clear of other props. InteractionLayer reuses sleeping instance buffers until motion, breakage, restoration or a camera cell change. Effects still animate independently.

`check-momentum.mjs` passed including isolated thresholds, skip-to-bin transfer, cone orientation, sleeping and blocked restoration. The 10,800-tick traffic and prop run peaked at four nearby bodies with 0.018 / 0.071 ms median / p95.

For 20-second stationary samples run `node scripts/momentum-drive.cjs 3177 --profile` and repeat with `--touch`. The harness checks renderer frame advancement and context loss. These Edge runs used a webpack fixture build after memory pressure interrupted Turbopack.

| Profile | Market frame p50 / p95 ms | Highway frame p50 / p95 ms | Market / highway callback p95 ms |
|---|---|---|---|
| [Desktop](qa/momentum/desktop.json) | 6.9 / 7.2 | 6.9 / 7.3 | 0.226 / 0.207 |
| [Touch emulation](qa/momentum/touch.json), 844 × 390 DPR 2 | 6.9 / 7.3 | 6.9 / 7.3 | 0.171 / 0.165 |

Both profiles peaked at one active body. They do not explain the earlier busy market spike. Touch emulation uses the desktop GPU.

**Next** Add a repeatable moving traffic benchmark with a minimum nearby count, verify on physical mobile hardware and expand interactions beyond authored sites. Planar collisions omit full tumbling. NPC damage and pedestrian reactions are simplified, and boats remain ambient. The extended drive was simulated. Browser checks cover a subset of scenarios.
