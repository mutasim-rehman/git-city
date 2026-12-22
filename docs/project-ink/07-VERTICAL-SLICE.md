# 07  /  The Clock and the Quay

**One opt-in environment on the current map.** First fixture is the shipped Islamabad roster. Fictional Meridian uses Lahore-inspired arcade details. Keep the rest of the world accessible and visually unchanged. Do not install a new default spawn, invisible perimeter, portals or separate driving controller. The following locations were checked against the current source layout. New structures are proposals.

## Survey and plan · 7d15a3a

Coordinates are (x,z) metres, Y up. North is negative Z. This diagram is schematic. The table below controls placement.

```text
                  first Calder bend (72,-1790)
                         /
                        +───── Margalla Ringway (0,−1380)
               (0,-1260)──────────────────────────────┐
                    │   upper shops   │garden cinema │
                    │                 │         clock│    boats
 z -1155   ─────────┼────────┼────────┼──────────────┼── quay
                   x0      x144     x288           x432  x484
                    │  arcades   bazaar  café tables │     water
 z -1050   ─────────┼────────┼────────┼──────────────┘
                    ↓
             existing Meridian center and Crown Park
```

`1h-3` is a 15 m residential local road at −1155. Keep its 15 speed-limit value and two lanes. The shops are visual frontage. `1v0` is the four-lane 20 m avenue, `1v3` the two-lane 15 m waterfront arterial. On all three shipped rosters, A* in both directions from the nearest node to (0,−200) reached x=0,144,288,432 at z=−1155, the return at (432,−1050), pass entry (0,−1260), bend (72,−1790) and the snapped lanes of all 11 pilot addresses. These are graph results. They do not establish asphalt clearance or walkable entrances. Resolve nodes from position, never persist generated node numbers.

|Zone|Exact work boundary|Content and clearance|
|---|---|---|
|Street C|x=0…288 along −1155, frontage rows as surveyed below|Nine existing lots. North centers rounded x=35,72,109,188,244. South x=44,100,188,244. Keep exact source coordinates. Ground level tea, books, hardware, fabric, bakery and repair. One shaded portal and at least two projecting windows on each side.|
|Market extension|x=288…432 south frontage near −1125|Two existing lots at x=332,388. Fruit stalls, canopy, café, working doors for directory interaction. No claim of explorable interiors.|
|Cinema reserve|Plaza x=323…397, z=−1236…−1180|Preserve `dest-kohsar-cinema` at (360,−1208), its box, showtime prompt, marquee, bikes and planters, sound, role traffic and crowd. No path through its auditorium. Reserve an unobstructed approach at x=354…366 from the market side.|
|Garden|Proposed west strip x=300…319, z=−1235…−1168|Fit a shaded pocket garden beside the cinema. Keep a 3 m route at x=310, connect south to the sidewalk and east at z=−1174 to the forecourt. Place a rail with 3 m openings, trellis and planted seats outside the walking strip. Verify against actual crowd trajectories and sightlines.|
|Quay clock|center (407,−1179), base 12 × 12, top 39 m|Proposed civic landmark, no tenants. Base x=401…413, z=−1185…−1173 leaves 4 m between base and plaza. 5 m plinth, 19 m paneled shaft, 6 m four-face clock band, 6 m octagonal lantern, 3 m canopy and finial. West face visible driving east. Keep existing Boulevard gate at −692 and tower at (65,−895).|
|Waterfront|x=442…484, z=−1150…−1060|Enter by crossing x=432 at −1110. Low fish sheds on inland side x=444…454 except entrance ±6 m. Step down toward water with guard and accessible level promenade. Two boats beyond retaining wall and a net stall. The dock near (471.59,−1143) and warehouse near (469.59,−1143) extend north beyond this strip. Adapt their full extents or retain the northern edge with a surveyed seam. Never stack new faces across them.|
|Scenic road|Follow `pass` from (0,−1260) through (72,−1790), including connector on x=0 from −1155. Dress within 36 m of centerline, taper last 45 m.|Keep original pavement, curve and pass grade. Outside guard blocks, fractured warm bank, one framed valley opening and cool ridges on existing distant mesh. Keep the real Ringway junction at (0,−1380) open. Clearance failure R16 must be resolved before the road can pass Gate D.|

**Why this location needs engineering.** Original street lots range from 57.5 to 208 m high, inconsistent with the image. The former empty-block assumption is invalid. `scenery` still plants the park while `LivingDestinations` adds the cinema. The nominal coast is not the visible waterline. At z=−1100, `ground` sampled ~−1.6 at x=480, −6.8 at 490 and −9.3 at 495. Sea is −7. Put a structurally supported level deck over the strip, top aligned with adjoining walk datum, stairs down only behind a solid rail unless the steps are navigable. Derive boat positions by searching outward for a full hull footprint with bed at least 1.5 m below surface across the bob cycle. Never set boats on the land mask. If no such position is inside the channel, adjust moorings and record coordinates. Remove intersecting old scenery and solve the seam rather than layering a slab through it.

## Measured lot map

The pulled `parcels()` offsets z and varies depth. This survey uses the shipped Islamabad layout. Rows list index, rounded (x,z) metres, height and proposed upper bands. These are diagnostics. Resolve the actual record at full precision and preserve lot ID and occupants.

|Cell|Surveyed slots in street order|
|---|---|
|0,−9|297 (34.67,−1185.90) 208 m / 3 · 298 (72,−1184.61) 57.5 m / 2 · 299 (109.33,−1187.05) 155.5 m / 4|
|0,−8|300 (44,−1125.95) 57.5 m / 2 · 301 (100,−1125.30) 71.5 m / 3|
|1,−9|331 (188,−1185.07) 162.5 m / 3 · 332 (244,−1185.76) 68 m / 2|
|1,−8|333 (188,−1124.21) 152 m / 3 · 334 (244,−1124.77) 78.5 m / 4|
|2,−8|367 (332,−1125.96) 99.5 m / 2 · 368 (388,−1123.71) 113.5 m / 3|

Select `sectorId === 1 && x > 0 && x < 432 && abs(z + 1155) < 35`, split by sign of `z + 1155` and sort each row by x. Restrict x < 288 for Gate C. Assert 9 then 11 unique IDs and compare actual member lists to the same-revision control. Offline, the 11 sites contain 181, 242 and 304 workspaces for Islamabad, Karachi and Lahore respectively. Across all three pilot fixtures each current occupant has a different lot ID than on the pre-pull revision. Use the current IDs as the preview control while preserving the comparison in 01. No free-standing `shops().map(shell)` center lies in the survey. Do not drop an entire tile to replace a few lots.

**Conflict checks.** `scenery(layout,1)` produced nine trunk centers within the 74 × 56 plaza and one around (401.81,−1175.97) inside the proposed clock base. Remove or relocate only conflicting planted clusters together with their trunk collisions and shadows. Check full crown shapes and center distances. Retain the cinema site at yaw zero, its 24 × 20 half-extent collider and all gameplay anchors. Its registered 26 m collider height does not cover every upper detail. Compare against the actual roof and sign in flight. Validate lighting masks and both approaches before considering the garden placement final.

## Physical and logical separation

- Choose sites using sector and coordinates with an epsilon, assert exactly 11 with original IDs and 9 in Gate C. Pair every original slot before excluding geometry. Keep an immutable source array. Start with physical **upper band counts** north west-to-east [3,2,4,3,2] and south [2,3,3,4,2,3]. Body height = 5 + 3.5 × bands. Cap parapets at 1.1 m, stair heads at 2.7 m extra and inset them from street. Use +Z fronts on north row and −Z on south row. Keep primary structures within original footprints.
- Map logical level L to zero-based band `min(B-1, floor((L-1)*B/max(1,floors)))`. Keep workspace identities, levels and shares unchanged. Display bands with floor ranges, then show the selected logical level and its occupants in the existing directory. Avoid stacking clickable plaques. Project the selected suite onto one dedicated plane with the correct outward normal. Adapt WorkspaceCamera and FacadeWorkspaces, focus, picking, signboards and pulses together. If this interpretation of floors is declined, return to Gate A for a podium solution.
- Update physical pick transforms and collision volumes for these IDs only. Replace the `GroundIndex` box and the separate height-bin records, including phantom spires, at compilation. Keep the original registrations for all unselected lots. Use actual roof height in water atlas and visual targets. Keep authored kite course logic and stored target IDs. Verify the ending frames against the lower roof and highest obstacle. Do not change replay coordinates silently. The sampled Meridian Roof pad is at (244,−494.01), elsewhere. Compare all pad IDs and heights for each fixture.
- Preserve the original curb line ±7.5 m from street axis. Reserve a continuous walking strip on both sides, initially 9–11.6 m from axis. Place shop objects in the remaining depth only when clear. Keep junction corners open within 12 m of side-road centerline, extending setback if the swept body requires it. One 3 m gap per stall cluster. Maintain pedestrian access across side streets. Place strings above 9 m, offset from clock face. Towers and decorative volumes may not block a lane.
- Ground checks require a shared local override for the promenade deck and transitional edges. Use the same triangles for render and physical height, with one explicit sole clearance. Test both entry directions from land. Keep the quay edge closed at actual rails. Register vertical intervals for new piers, trunks, counters, supports, parapets and canopies. Walkers collide only within body height, camera rays only where intersecting, aircraft with tops and lateral extent. Keep the original default for unrelated sites. Sweep the camera segment against thin objects between existing samples.
- Preserve the cinema cohort of 12 generated agents and its schedule. Count existing seats and role traffic before adding a maximum of six café patrons, two vendors, two workers and four walkers on the opposite frontage. Use limited pose variations and shared shading. Extend to higher density only after profiling. No crossing into active lanes. Preserve real mission and traffic state. Use cm1 Comet GT with the explicit preview color `#FFCD32` for repeatable captures. Never overwrite a saved paint.

## Tour and comparison

|Shot|Start / action|Evidence|
|---|---|---|
|P1|Car near (55,−1155), face east toward clock. Drive through both junctions. Repeat at x=190.|Rear, arcade depth, open sky and corner silhouettes on the move|
|P2|Park legally near market, exit via normal control. Walk east on south side near (300,−1145) then cross toward the garden when clear.|Café to right, green to left, cobalt figure and readable doors|
|P3|Drive west to x=0, turn north. Check the Ringway merge first. Record near −1580 and along the first actual curve.|Guard spacing, cut layers, bend and shoulder grounding|
|P4|Walk **south** along quay near (478,−1130).|Water left, stalls right, no crossing the wall|
|P5|Walk back west along north footway near (390,−1165), then turn toward the clock, enter the cinema approach and follow the cross-path west into the garden.|Garden rail, kite gap, tree edge, optional passing craft|
|P6 / P7|Repeat P2 at midnight and P1 in rain at 17:55.|Same pose, framing and player. Check troughs of darkness and rolling wheels|
|P8 / H|Use normal aerial overview then fly from Meridian Roof toward garden using existing controls. Check nadir, chase and a return landing.|Roof continuity, correct occupants on selection and no false obstacles. Mark unchanged distant territory explicitly.|

At Gate C the clock can be the completed first landmark across the garden boundary. Gate D opens the garden and coast work. At every gate show the main route before and after, including ends of treated blocks. If adjoining unchanged high rises overwhelm the clock, record the failure and request a bounded transition decision. Never spread a treatment silently to hide the mismatch.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 08-IMPLEMENTATION-TASKS](08-IMPLEMENTATION-TASKS.md)
