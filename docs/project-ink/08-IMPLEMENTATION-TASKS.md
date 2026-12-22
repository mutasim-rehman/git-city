# 08  /  Implementation work orders

**Gate A accepted. Gate B requires changes to INK-01…06.** See the [review and retest requirements](10-DECISION-LOG.md) before continuing. INK-07 remains blocked. The plan uses `7d15a3a` as its baseline and keeps INK-16A as the clearance prerequisite before INK-17. Work in ID order. A gate dependency requires a recorded human decision on all preceding tasks. Each ticket inherits the tests and dimensions in the cited chapter. Review the actual source again if the commit changes. If a numeric check disagrees with current data, halt the dependent item and report the difference.

Paths relative to `web/src/`. `C/` is `components/city/`. `I/` is the **proposed** `components/city/ink/` directory. `+` creates a new artifact. `~` modifies a listed file. Files introduced by an earlier ticket are prerequisites, not claimed to exist today. Use one independently reversible commit per ticket with any necessary unit fixtures. Keep the preview off by default. Each rollback means reverting that ticket and its dependents in a review branch, retaining user data and unrelated changes. Record hashes, costs and screenshots in the gate evidence even when a task fails.

### Integration invariants

Work orders 07–10 prepare the new front, collision and visual code in isolation. Until 11 publishes a complete site, the running game must use the old visual, pick and collision data together. At 11 and each extension, build a new immutable site revision, validate it, upload its minimum meshes and swap the three consumers at a single simulation boundary. Reject a partial revision. The same rule applies when disabling the preview.

For the quay in 16, pass an optional ground sampler through `game/airspace.ts` and its callers in `C/PostScene.tsx`, `C/Post.tsx`, `C/Aviation.tsx`, `C/StreetView.tsx` and `components/CityCanvas.tsx` where they query the deck. Include those files in that ticket. Ensure `craft`, `tick`, camera clipping, walker entry and foot placement agree. Never install mutable global terrain state. In 15, inspect `game/ai/NpcTraffic.ts` before changing any separation behavior. Smoothed visual placement must not change the route index or simulation time.

For gate trials use a local fixture or reversible flag to show the chosen outfit even when it is not owned in the test save. Preserve entitlement checks in ordinary play. Keep production UI and route controls available for every acceptance run.

## INK-01 · Record a control build

**Requires** Gate A\
**Read** app/page.tsx, components/CityCanvas.tsx, ../scripts/visual-route.mjs, ../scripts/check-islands.mjs, ../scripts/check-living-city.mjs, ../scripts/check-calder.mjs\
**Changes** + ../scripts/ink-baseline.mjs and ../../qa/ink/control/

Follow `06` browser protocol. Capture untouched title, license, garage, departure, returning driver and actual gameplay. Record effective Print scale, shadow resizes, hardware renderer and missed frames across four tiers. Attach the two-revision address ledger from 09 and baseline failure R16. Keep a separate record for any later clearance fix. Save fixture checksums and cold and warm logs. Keep profile local and separate. Record missing tools as blockers.

- **Visible result** Unaltered game including current HUD and original QA route.
- **Cost check** Calibrate profiling overhead with probes disabled.
- **Test and pass rule** Run three repeats per route and tier. Verify valid images, raw timing counts and an agreed per-tier budget before continuing.
- **Rollback** Remove the harness from the run and retain dated control evidence.
- **Outside scope** No production instrumentation.

## INK-02 · Isolate the visual mode

**Requires** INK-01\
**Read** app/page.tsx, components/CityCanvas.tsx, C/Print.tsx\
**Changes** ~ app/page.tsx, components/CityCanvas.tsx · + I/Mode.tsx, I/Lab.tsx

Whitelist off, lab and slice, reject legacy and unknown query values. Only enable in a development or owner preview build. Retain destination, sandbox, hour, weather and garage parameters. Prevent any stale terrain, layout or detail worker result from marking a new session ready. Lab uses the same Canvas settings, one final renderer and no gameplay state mutation. Slice initially passes through.

- **Visible result** Three clearly labeled test states with identical off and passthrough presentation.
- **Cost check** Lazy import lab, no allocation off.
- **Test and pass rule** Reload normal, version 2, typo and lab. Check single render per view, fixed input handlers and zero new off-mode requests.
- **Rollback** Remove mode prop and conditional imports.
- **Outside scope** No menu redesign.

## INK-03 · Calibrate palette and light

**Requires** INK-02\
**Read** C/Climate.tsx, C/Festival.tsx, C/Surfaces.ts, C/painterly.ts, lib/city/artDirection.ts, lib/city/palette.ts, components/CityCanvas.tsx\
**Changes** + I/Palette.ts, I/InkMaterial.ts · ~ I/Lab.tsx

Implement `03` bindings, ramp and output conversion. Build numbered color patches, recessed wall, rounded fender, cloth and a cast-shadow step. Use the hour and weather parameters and current climate values. Assert shader anchors. Run the instanced-normal comparison in 03. No shared painterly material may be modified in place.

- **Visible result** Distinct material groups in warm sun and violet shadow.
- **Cost check** Share one uniform bank and cache by feature flags.
- **Test and pass rule** Capture six times with and without shadows. Verify unlit patch centers within 3 sRGB codes of target per channel, no black low-tier wall and constant program count over a cycle.
- **Rollback** Return lab to flat vertex materials.
- **Outside scope** No city shader replacement.

## INK-04 · Author the trim and lettering sheets

**Requires** INK-03\
**Read** C/HighStreet.tsx, C/Frontage.ts, C/blocks.ts, C/Fabric.tsx\
**Changes** + ../public/ink/trim.png, masks.png, signs.png in same folder · + I/Atlas.ts

Create `05` original brick, plaster, timber, roof, paving and sign regions. Publish UV bounds, physical size, mask meaning and gutter tests. Place sample signage on an extruded shop panel. Record language review status.

- **Visible result** Correct masonry scale and readable hand-shaped fascia.
- **Cost check** Count decoded bytes and verify mip isolation.
- **Test and pass rule** Orbit from 2 to 100 m at oblique angles. Reject color bleed, reversed words or identical noise on cloth and stone.
- **Rollback** Unload the three atlas handles. Keep editable sources.
- **Outside scope** No concept-image projection.

## INK-05 · Build structural ink

**Requires** INK-04\
**Read** C/Print.tsx, C/Fabric.tsx\
**Changes** + I/Contours.ts · ~ I/Lab.tsx, I/InkMaterial.ts

Generate welded normals for a closed proxy, tagged strips on lintel and bracket, no internal edges on coplanar triangles. Implement `03` projected width and fade. Include an orbiting concave opening.

- **Visible result** Line weight emphasizes support and overlap.
- **Cost check** Count extra draws and triangles per proxy. Keep optional resolve off.
- **Test and pass rule** Record slow orbit at DPR 1 and 1.5. Match `02` weights at 1080p, no diagonal seams or split extrusion.
- **Rollback** Disable hull variant and retain tagged strokes.
- **Outside scope** No full-screen edge filter.

## INK-06 · Prove the tree kit

**Requires** INK-05\
**Read** C/Calder.tsx, C/Archipelago.tsx, C/Planting.tsx, C/Boughs.ts\
**Changes** + I/Canopy.ts, ../public/ink/leaves.png · ~ I/Lab.tsx

Compare the current wind-driven kit first. Reuse its planting anchors and test a forked trunk, irregular lobe sections, sparse silhouette sprays, vine and pine sample per `05`. Author near and mid shapes sharing a contact point. Exercise shadow proxy and one planter.

- **Visible result** Negative spaces between boughs and grouped shadow under leaves.
- **Cost check** Test one tree and a 50-instance grove. Log alpha overdraw and shadow time.
- **Test and pass rule** Inspect 360° and moving backlight. No spheres, visible cards, floating roots or shadow holes. Submit Gate B.
- **Rollback** Disable canopy layer and restore previous lab fixture.
- **Outside scope** No procedural forest rollout.

## INK-07 · Compile the street manifest

**Requires** Gate B\
**Read** lib/city/sound.ts, lib/district/world.ts, lib/city/landUse.ts, lib/city/scenery.ts, C/Fabric.tsx, C/blocks.ts\
**Changes** + I/Sites.ts, ../scripts/check-ink-sites.mjs

Use the sector and bounds predicate from 07 for nine street lots, preserving their original slot indices. Diff against the chosen control by developer and lot ID. Never reconstruct or mutate housing based on a historic seed. Compute physical bands, both orientations, roof bounds and directory remap. Include the revised clock, cinema reserve and launch clearance for the four affected street-detail cells. Freeze records and emit hashes.

- **Visible result** Wireframe outlines on surveyed footprints in a debug layer.
- **Cost check** Build once per revision, no per-frame scans.
- **Test and pass rule** Check all three offline cities, 9 IDs, every tenant and logical floor retained, no pad intrusion. Flag unexpected count as failure.
- **Rollback** Opt out of the overlay manifest.
- **Outside scope** No edits to source roster or house.

## INK-08 · Synchronize physical queries

**Requires** INK-07\
**Read** game/airspace.ts, game/physics/Footprints.ts, C/CollisionView.tsx, C/PostScene.tsx, C/Post.tsx, C/StreetView.tsx\
**Changes** + I/Volumes.ts · ~ game/airspace.ts, C/PostScene.tsx, C/Post.tsx, components/CityCanvas.tsx

Provide an optional site override to both the existing GroundIndex and height bins. Skip old solids for replaced IDs. Populate ground boxes with half-width and half-depth, base, height and yaw. Use direct physical.add for raised shapes that should not occupy the ground. Add accurate intervals for corresponding airborne and camera obstacles. Release all registrations by owner ID. Query interval overlap for walker and swept camera, maximum occupied height for air. Validate exit candidates on both sides before walking. Preserve default behavior elsewhere.

- **Visible result** Debug solids align with floor, roof and visible openings.
- **Cost check** Reuse spatial bins, test neighbor cells at boundaries.
- **Test and pass rule** Automate passes under a high arch and collisions with its piers. Fly above new roof but below old height. Require unobstructed camera and no phantom roof.
- **Rollback** Unplug overrides with manifest disabled.
- **Outside scope** No global physics rewrite.

## INK-09 · Make inspection follow physical fronts

**Requires** INK-08\
**Read** C/WorldWorkspace.tsx, C/Buildings.tsx, components/CityCanvas.tsx\
**Changes** ~ C/WorldWorkspace.tsx, C/Buildings.tsx, components/CityCanvas.tsx · + I/Front.ts

Apply front basis to plaque positions, camera eye and peer anchors. Retain logical level selector. Use one visible suite plane for selected floor. Update proxy matrices, sign, pulse and focus bounds by original index.

- **Visible result** Directory faces viewer on both sides at the correct height.
- **Cost check** Only selected suites allocate overlays.
- **Test and pass rule** Inspect north and south, shared floor and top floor. Round-trip projects, camera and identity, verify unchanged outside picks.
- **Rollback** Switch all overlay consumers back together.
- **Outside scope** No project schema change.

## INK-10 · Construct the merchant elevation

**Requires** INK-09\
**Read** C/Fabric.tsx, C/WorldBuildings.tsx\
**Changes** + I/Arcade.ts, I/Clock.ts · ~ I/Lab.tsx

Use `05` bay enumeration, mirrored arch, projecting enclosed window, return walls, rooftop and `07` tower dimensions. Emit collision descriptors with each module, then near/mid/coarse meshes with common exterior profile.

- **Visible result** Three recognizable gray shop silhouettes and one readable clock.
- **Cost check** Merge static stone by material. Instance brackets and repeated bays.
- **Test and pass rule** Inspect shadow-only and color turntables. Verify true recesses, rear elevations, no open backfaces or missing lower detail proxy.
- **Rollback** Use original Fabric fallback on scene load.
- **Outside scope** No street installation until ownership passes.

## INK-11 · Install one exclusive street layer

**Requires** INK-10\
**Read** C/Archipelago.tsx, C/WorldBuildings.tsx, C/HighStreet.tsx, C/Fabric.tsx, C/blocks.ts, C/blocks.worker.ts, lib/city/scenery.ts\
**Changes** ~ C/Archipelago.tsx, C/WorldBuildings.tsx, C/HighStreet.tsx, C/Fabric.tsx, C/blocks.ts, C/blocks.worker.ts, lib/city/scenery.ts, components/CityCanvas.tsx · + I/Street.tsx

Pair slots before skipping Fabric emission. Pass a versioned ownership filter to worker and fallback before `prepare` generates shops, streetDetails or signs. Retain unowned members of each tile and the shop-shell colliders. Omit the planted cluster intersecting the clock, including its ground registration. Check night swaps and stale replies before publication. Split pavement by interval and union junction top faces. Build continuous sidewalk and add clock. Keep pads, road graph and overlays intact.

- **Visible result** Nine addresses, clean horizon and stable street with no double surfaces.
- **Cost check** Compare batches on both sides of x=144, x=288 and z=−1152. Reuse base slab where hidden.
- **Test and pass rule** Drive both ways, orbit each junction, inspect all nine. Require one visual owner per face, no flash and no blocked lane.
- **Rollback** Atomically restore original producers and queries.
- **Outside scope** No additional lots.

## INK-12 · Finish the playable coupe

**Requires** INK-11\
**Read** game/content/Coachwork.tsx, game/content/vehicleBuilder.ts, game/content/vehicleShapes.ts, game/content/automotiveMaterials.ts, game/content/vehicles/cometGT.ts, game/content/cars.ts, components/CarShowroom.tsx, C/StreetView.tsx\
**Changes** + I/Coupe.ts · ~ game/content/Coachwork.tsx, C/StreetView.tsx, components/CarShowroom.tsx

Dispatch cm1 Comet GT through the current builders. Reuse its wheel centers, glass, damage and lamp rig. Only for the reference run, pass `#FFCD32` explicitly through Motor. Build belt highlights, rear panel, tire shoulders, lamp recesses and painted stripes in local axes. No global palette mutation. Share near body between showroom preview and driving. Use unchanged model for other variants until reviewed.

- **Visible result** Distinct yellow rear in P1, brake lights visible against dark paint.
- **Cost check** One player hull and merged trim, no Fleet hulls.
- **Test and pass rule** Compare six choices, seven stock paints, finish previews, saved wear, service repair, narrow turn, braking and chase zoom. Check the yellow override leaves no stored change. Bounds and handling match control. Submit Gate C including street and inspection.
- **Rollback** Switch Motor to original recipe, keep paint data.
- **Outside scope** No downloaded models or new tuning.

## INK-13 · Extend market and garden

**Requires** Gate C\
**Read** C/Archipelago.tsx, C/HighStreet.tsx, lib/city/sound.ts, lib/city/scenery.ts, lib/city/landUse.ts, C/LivingDestinations.tsx, C/DestinationPrompt.tsx\
**Changes** ~ I/Sites.ts, I/Street.tsx, C/Archipelago.tsx, lib/city/scenery.ts, ../scripts/check-ink-sites.mjs · + I/Garden.ts

Add the two southern IDs in cell 2,−8. Preserve the existing Kohsar Cinema, its visit radius, plaza, bikes, ticket booth, sound and cohort. Reconcile the conflicting planted park and its physical registrations. Restrict the garden to the west strip. Lay paths and rail gaps, vines, trellis and tea stall sockets per `07`. Validate furniture and root volumes against walk strip.

- **Visible result** P2 framing with open green opposite café.
- **Cost check** Batch repeated rail segments and chairs by cell.
- **Test and pass rule** Check 11 IDs, 181/242/304 shipped workspaces by city as ordered in 07, clock visibility and clear crossings by swept capsule. Pass the cinema test R17.
- **Rollback** Revert site set to nine and restore reserved park.
- **Outside scope** No extra housing.

## INK-14 · Build the walker

**Requires** INK-13\
**Read** C/PostScene.tsx, C/Post.tsx, game/post.ts\
**Changes** + I/Person.tsx · ~ C/PostScene.tsx

Replace indexed limb coupling with named pivots inside preview. Apply `05` stature, stride phase, tunic, bag and coat selections. Hide near head in first person. Bind rider to bus as before.

- **Visible result** P2 character readable from behind with planted feet.
- **Cost check** One detailed rig, reuse materials. Profile per-frame allocations.
- **Test and pass rule** Record idle, walk, sprint, jump, stop, turn, slope, seat and first person. Reject foot slide, through-bus body, bag clipping or lost outfit.
- **Rollback** Restore Figure and old limb update together.
- **Outside scope** No movement tuning.

## INK-15 · Populate the bazaar

**Requires** INK-14\
**Read** C/HighStreet.tsx, C/PostScene.tsx, C/LivingCrowds.tsx, lib/city/schedule.ts, game/ai/NpcTraffic.ts, game/content/vehicleShapes.ts, game/content/Coachwork.tsx\
**Changes** + I/Market.tsx · ~ I/Street.tsx, game/content/Coachwork.tsx, C/StreetView.tsx

Keep the cinema agents and scheduled density. Deduct existing figures from the new `07` crowd allowances. Keep service poses within stall clearances. Add one stationary green rickshaw in a measured off-lane bay. Compare role-selected Fleet geometry with the ID-based physics profile. Use the same simulated center and role-correct dimensions in diagnostics. Do not add a second lane offset. Log inherited mismatches separately for review before changing global physics.

- **Visible result** Busy edges and an open drive center.
- **Cost check** Shared pose instances, no per-person path search.
- **Test and pass rule** Observe two complete walking loops and NPC turns. Reject overlap with stalls, camera, parked car and traffic. Verify existing signal and bus behavior.
- **Rollback** Remove local dressing and restore original traffic transform.
- **Outside scope** No new traffic class or selectable ID.

## INK-16 · Join the working quay

**Requires** INK-15\
**Read** C/Archipelago.tsx, C/Calder.tsx, C/Boats.tsx, lib/city/scenery.ts, game/airspace.ts, lib/city/relief.ts\
**Changes** + I/Quay.ts · ~ I/Volumes.ts, I/Sites.ts, I/Street.tsx, C/Archipelago.tsx, lib/city/scenery.ts, C/Calder.tsx

Survey `07` shore. Register deck and matching ground triangles, wall intervals, stalls and two hulls. Adapt the surveyed dock and shed along their full extents. Start with HarborVessel meshes and check minimum bed clearance against the entire hull. Mark mooring transforms for water streaks. Exclude walkable steps until reachable.

- **Visible result** P4 boats sit in water below stone footway.
- **Cost check** Merge fixed pier pieces. Only hull pivot moves.
- **Test and pass rule** Cross from either side at −1110, walk to rail, inspect underside by air and approach at low angle. No land clipping, sea walk or fall-through.
- **Rollback** Revert shore mesh and deck queries as one unit.
- **Outside scope** No boating controls.

## INK-16A · Establish a clear Calder roadbed

**Requires** INK-16 and the current R16 trace\
**Read** lib/city/relief.ts, lib/city/passEdges.ts, lib/city/roadNetwork.ts, C/terrain.ts, C/terrainCache.ts, game/airspace.ts, ../scripts/check-calder.mjs, ../scripts/check-living-city.mjs\
**Changes** + ../scripts/check-ink-clearance.mjs · ~ lib/city/relief.ts only in an approved, isolated correction or consume a verified upstream fix

Run the 09 resolver before either check. Reproduce the full-width signed gap using the actual pass triangles and the terrain cell diagonal. Test both roads at the Ringway merge. Identify conflicting road and settlement grades per vertex. Constrain the underlying soil to clear the lowest overlapping drivable deck with an interpolation margin, blending back outside both shoulders. Do not change road elevation, lanes or collision offsets to hide terrain. Verify the separate west-side failures independently. If the required fix crosses pilot scope, record it for the upstream owner and hold Gate D until the pass check is green. Keep unrelated work isolated.

- **Visible result** An uninterrupted asphalt surface through the junction and both shoulders, no terrain flashes at grazing angles.
- **Cost check** Keep the correction in generation and consistent surface queries. Compare terrain-worker time and memory to the control.
- **Test and pass rule** R16 and both original road checks pass without weakening assertions. Re-run collision and destination sweeps. Capture an unstyled control after correction before applying side art.
- **Rollback** Revert the separate correction and retain the failing coordinates and old comparison. Invalidate regenerated terrain before retesting.
- **Outside scope** No new routes, decoration, blanket terrain lowering or waiver of the baseline defect.

## INK-17 · Dress the Calder approach

**Requires** INK-16A\
**Read** lib/city/relief.ts, lib/city/passEdges.ts, lib/city/roadNetwork.ts, C/terrain.ts, C/Calder.tsx, game/airspace.ts\
**Changes** + I/CutBank.ts · ~ C/Calder.tsx, I/Volumes.ts

Select sample indices by `07` endpoint pins. Keep centerline and surface unchanged. Generate layered side faces outside shoulder, with matching obstacle intervals. Blend marks into original patch at outer edge. Reuse submitted terrain heights for distant ridge color.

- **Visible result** P3 broken guard line, cool distance and warm diagonal fault.
- **Cost check** Group rock strata into section meshes with simplified distant contour.
- **Test and pass rule** Drive out and back at maximum normal speed. Compare wheel contact, shoulder, camera, pass and grade checks. Submit Gate D with full connected tour.
- **Rollback** Restore route sides and original obstacle set.
- **Outside scope** No pass extension or terrain resampling.

## INK-18 · Unify clock, night and sky

**Requires** Gate D\
**Read** C/Climate.tsx, C/Festival.tsx, C/Relay.tsx, C/Motes.tsx, C/Surfaces.ts, lib/city/artDirection.ts, components/CityCanvas.tsx\
**Changes** ~ I/Palette.ts, I/InkMaterial.ts, C/Climate.tsx, C/Festival.tsx, components/CityCanvas.tsx, C/Archipelago.tsx

Apply six time keys plus overlays and altitude haze. Keep the existing ±76 m shadow snapping and adaptive size. Verify current snow and the dynamic cycle. Blend emission by stable phase and Relay bit. Localize preview changes, keep task cue positions and replace intersecting beacon columns with icons.

- **Visible result** P6 window pools separate silhouettes without losing the sky.
- **Cost check** One local shadow sun. Zero real lights per window.
- **Test and pass rule** Scrub 24 h, toggle power, enter and leave preview. Check for jumps, double fog, lost targets and program churn.
- **Rollback** Revert sky and material uniforms together.
- **Outside scope** No real-time global illumination.

## INK-19 · Complete rain and water

**Requires** INK-18\
**Read** C/Climate.tsx, C/Calder.tsx, C/Print.tsx, C/Surfaces.ts, C/StreetView.tsx\
**Changes** + I/Wet.tsx · ~ C/Climate.tsx, C/Calder.tsx, C/Print.tsx, I/Street.tsx

Apply `03` cover tests, streaks, puddle breakup, hull and storefront projections. Suppress duplicate wet ray traces and visible rain only where replaced. Keep the Air simulation and shared vehicle grip state. Keep wet state through mode changes and dry gradually.

- **Visible result** P7 red taillight streaks, readable road, P4 shorter horizontal glints.
- **Cost check** Bound field and spray counts, no reflected scene draw.
- **Test and pass rule** Drive under shelter then clear weather. Check HUD, drain contrast, absence of squares, disappearing wetness and no abandoned decals.
- **Rollback** Return to Climate Air and prior water variant.
- **Outside scope** No planar rerender.

## INK-20 · Prove aerial consistency

**Requires** INK-19\
**Read** C/Kestrel.tsx, C/Aviation.tsx, C/Skyline.tsx, game/airspace.ts\
**Changes** ~ C/Kestrel.tsx, I/Street.tsx, components/CityCanvas.tsx · + I/Roofs.ts

Preserve blade and cockpit pivots. Apply painted fuselage bands, distant roof merges and air-camera detail focus. Make overview selection reflect physical heights. Verify all eight landing pads and custom rooftop ending.

- **Visible result** P5 flyby sightline, H controllable chase and P8 connected roofscape.
- **Cost check** Retire street microgeometry in flight before expanding visibility.
- **Test and pass rule** Capture P1–P8 and H, all directions around tower, cockpit, landing and kite replay. Submit Gate E.
- **Rollback** Restore original air model and fixed coarse layer.
- **Outside scope** No claim of whole-region conversion.

## INK-21 · Bound detail residency

**Requires** Gate E\
**Read** C/WorldBuildings.tsx, C/Fabric.tsx, C/blocks.ts, C/blocks.worker.ts, C/terrainCache.ts, components/CityCanvas.tsx, ../scripts/check-streaming.mjs\
**Changes** + I/Residency.ts · ~ C/WorldBuildings.tsx, C/blocks.ts, C/blocks.worker.ts, I/Street.tsx

Extend the existing 144 m scheduler and cache per 06. Preserve its flight lead, GPS prefetch, retention, synchronous fallback, warp and departure readiness. Pin inspected pilot lots and account for retained GPU buffers separately from the array cache. Test cancellation, stale night/revision results and city switches. No second worker or cache.

- **Visible result** Stable storefronts during fast reversals and flight.
- **Cost check** Enforce measured tier high-water marks and upload queue limits.
- **Test and pass rule** Warp, reverse, cross thresholds and repeat ten loops. Require no holes, no collider changes and bounded memory after warmup.
- **Rollback** Use resident pilot batches only in preview and reopen failed budget.
- **Outside scope** No worker migration for unrelated terrain.

## INK-22 · Validate and freeze

**Requires** INK-21\
**Read** ../scripts/check-islands.mjs, ../scripts/check-skyline.mjs, ../scripts/check-calder.mjs, ../scripts/check-living-city.mjs, ../scripts/check-collisions.mjs, ../scripts/check-streaming.mjs, ../scripts/check-frequency.mjs, ../scripts/physics-lab.mjs, ../scripts/ink-baseline.mjs\
**Changes** + ../scripts/check-ink-regressions.mjs, ../../qa/ink/review/ · ~ I/Mode.tsx for quality only

Execute `09`, attach raw traces and comparisons. Fix threshold choices only from data. Exercise rollback with fixture profiles and production preview off. Document deviations and unresolved issues.

- **Visible result** Repeatable ordinary gameplay clips and matched reference pairs.
- **Cost check** Require baseline-approved p95, memory, stall and visual limits on each tier.
- **Test and pass rule** Re-run from a clean build. Gate F requires owner review of failures and explicit pass. Gate G is a separate scope decision.
- **Rollback** Disable preview and supply last accepted evidence.
- **Outside scope** No default enablement, city migration or distribution.

## Stop conditions

A missing dependency, a failed comparison, an unexplained interaction change or an unmeasured target tier stays open. Never mark a failed test passed because an optional effect was disabled without rerunning the same case. On a gate submission include the commit, all ticket outcomes, the precise unresolved differences and one recommendation. Await explicit review. No ticket here authorizes Gate G expansion.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 09-TESTING-AND-ACCEPTANCE](09-TESTING-AND-ACCEPTANCE.md)
