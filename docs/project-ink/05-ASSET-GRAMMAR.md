# 05  /  Asset grammar

All dimensions are in existing game metres. Asset order is silhouette, interaction clearance, overlap, color groups, ink, then wear. Use each approved kit in daylight, backlight and rain before releasing variants. Author measured elevations and a gray turntable for each family. The dimensions below are first-pass ranges for the kit, subject to the collision envelope.

## Reuse first

Before authoring a replacement, inspect `Frontage.streetHouse`, `blocks.prepare` and `HighStreet.lettering` for storefront detail, `Planting` and `Boughs` for leaf groups and wind, `LivingDestinations` for the curved cinema marquee, `LivingCrowds` for roles and umbrella timing, and `Boats.HarborVessel` for moving hulls. These files live in `web/src/components/city/`. Capture each in clay, full color and motion. Preserve useful silhouettes and behavioral anchors. Replace only the part that fails a panel comparison. Keep the cinema's ticket lightboxes, fluted pilasters and sign hierarchy legible beneath a shared brick-and-teal street rhythm.

## Architecture

|Family|Plan and profile|Openings, material and placement|
|---|---|---|
|Merchant arcade|4–7 bays at 3.6–4.8 m per shop unit. 4.8–5.4 m ground, 3.3–3.8 m upper. Two to four upper stories. Flat parapet interrupted by stair head.|Deep brick piers, cream spring course, recessed timber doors, teal upper bay. Repeat a cornice across two units then drop a floor. Market frontage only.|
|Jharokha house|2.2–3.8 m wide enclosed timber bay, .75–1.2 m projection, two or three carved brackets and a sloped hood.|Sill above shop fascia, three to five recessed lights and alternating shutters. Attach at real piers on one or two upper bays. Leave corner sightlines open.|
|Shop and tea stall|2.8–5 m opening, .4–.9 m reveal, 1.1 m counter, cloth drop at least 2.6 m above path.|Timber frame, recessed shelf silhouettes, a single sign strip and a scalloped 1.2–2 m awning. Align brackets with sockets. No sign clipping a window.|
|Courtyard home|10–20 m frontage wrapping a 5–9 m void. One shoulder taller by one level, stair tower, roof tank on supports.|Street wall with a shaded portal, small lattice panels and an inward veranda. Lime wash with a rubbed brick base. Keep nonenterable portals visibly closed.|
|Garden apartment|4–8 levels around a stepped U or L. Recess one bay every three. Service core above parapet.|Stacked 1.4 m loggias, screens on sunny sides, cream concrete, terracotta infill. Turn short end toward the garden.|
|Office|Two-storey shop plinth, narrower shaft, upper setback at .6 height, crown as fin, open lantern or sunshade.|Deep vertical fins at 2.5–4 m rhythm and slate glazing with grouped reflective bands. Pair a narrow and a broad profile. Keep out of civic sight cones.|
|Hill cottage|6–11 m span, stepped stone footing, one or two levels, 32–46° asymmetric gable, .8 m projecting eaves.|Small clustered openings, timber gallery on downhill side, slate steps. Align ridge along contour. Reject unsupported corners.|
|Fishing house|5–9 m whitewashed bays, one to three tiers, external stair, shade pergola or shallow pitched roof.|Marine teal shutter pairs, coral patches, drying rail and mooring hardware. Upper dwelling set back from working quay.|
|Clock pavilion|Square plinth → octagonal lantern → scalloped canopy with finial. Four readable clock faces, narrow illuminated drum.|Brick reveals and pale bands, teal rim, face recess. Refer to slice dimensions. No generic spire substitution.|
|Mill and cultural hall|Long trussed span with repeated north lights, lower ticket arcade and one freestanding chimney.|Dark punched steel windows, warm brick, marquee lettering, shaded public apron. Keep service and audience entrances separate.|

**Assembly algorithm.** Project the usable footprint into frontage coordinates. Split runs wider than 26 m into related tenancies while retaining one lot and shared entry plaque. Enumerate integer bay counts satisfying width limits. Pick the one nearest 4.1 m pitch, breaking ties with the lot seed. Reserve corner piers and the entrance. Select a compatible roof and alternating deep/shallow bay sequence. Reject adjacent repeats of the same roof, bay count and projection mask. For an overconstrained frontage use a plain terminating bay. Reject a missing entry. Generate rear and side elevations, rainwater pipes and roof volumes for flight.

**Arcade construction.** Use 0.48–0.7 m side piers, spring at 2.65 m, rise 1.3–1.7 m. For a half span r, sample the left half from (−r,0) to (0,rise) using cubic controls (−r,.52 rise), (−.38r,.8 rise). Mirror about center. Build 8 segments per half nearby, 4 midrange. Stitch clear opening to lintel band, return through .45 m depth and cap soffit. Slightly projecting voussoirs are grouped into one trim mesh. Keep true hollow space where walking is allowed. Back a decorative opening with a shutter and collision plane at the same depth.

## Hand work that cannot come from a shader

Deliver a small original sRGB paint atlas and aligned linear masks. Start at 2048² for built surfaces, 1024² for greenery, a separate 1024² legible shop lettering sheet. Use at least 8 px source gutters with color dilation, generate per-region mip padding and clamp to safe mip levels. Keep editable vector or layered originals outside the runtime bundle. No imagery baked from the concept camera.

- Brick sheet covers 4 × 4 m per 512² patch. Draw staggered running courses, occasional broken mortar and chips at edges. One alternate repair patch per two or three units. Keep head joints sparser than bed joints.
- Lime plaster uses broad hand-painted washes, lower damp tide and localized cracks radiating from a fastener. Stone uses large irregular warm faces with cool edge cuts. Paint slate rows in overlapping strips with three broken corners per repeat.
- Reserve hatching for a reveal, timber return or fractured rock. Orient to the surface flow, limit to one shadow family per patch, remove as the spacing aliases. Stipple at a moisture transition. Cloth needs seams, hem highlights and fold shadows anchored at supports.
- Asphalt has wheel tracks and irregular patched islands aligned to the road tangent. Curb stones are modeled in short grouped lengths. Use shallow saw cuts on walk tiles, flush drain grates and an interrupted ivory center stripe. Mount road paint in a shared material layer to avoid overlapping planes.
- Use a short reviewed sign list for tea, books, repair and fabric. Store text separately, check shaping and right-to-left layout before baking Urdu. No generated pseudo-writing, misleading developer endorsements or invented profile data.

## Nature

|Asset|Construction|Placement and simplification|
|---|---|---|
|Broadleaf|Sweep a tapering bent trunk into two uneven forks, then five to nine asymmetric lobes built from irregular scalloped sections. Tilt normals upward within each crown. Add sparse cutout edge sprays.|Plant in groups of 2, 3 or 5 with an open side toward the route. Use a single lobed mass midrange and crossed canopy profiles at long range.|
|Pine|Bent leader with off-center drooping bough fans in staggered whorls. Leave holes exposing trunk. Blue underside and thin pale tips.|Group by elevation and lee slope. Distant clumps retain a broken top line. Never stack cones.|
|Flowering tree and vine|Angular branch sweeps, connected sprays of dark leaves, two dense magenta flower masses and a few warm pinpoints.|Hang over one café corner or trellis. Remove pinpoints before removing the bright mass.|
|Shrub, grass and wildflower|Lobed basal brush with toothed cap, bent blade ribbons and grouped color spots.|Sample soil moisture and light. Cluster along drains and fence bases, thin near foot traffic, zero in lanes or clear paths. Fade blades into a painted ground patch.|
|Cliff and mountain|Author ridge polylines with saddles and spurs. Displace broad shelves along sloping strata. Cut one dominant diagonal fault, add two subordinate breaks. Use rock-local band coordinates and sharp shadow shelves.|Protect road clearance and shared boundary vertices. Highest contrast on near switchback. Merge distant strata into three value bands.|
|River and lake|Follow low channels with bank, shallow shelf, channel center and foam seam. Keep lake level horizontal. Short transverse marks on flowing water, broad gaps on still lake.|Use `surface` level and shore-distance mask. Avoid animated water running up a vertical face.|
|Falls and coast|Solid rock lip with two broken water ribbons, impact fan and foam. Fit quays against a stepped sea wall, alternate worn steps and working piers.|Match walkable deck polygons. Hide the seam with rock and mooring details, never a floating slab.|

Seed candidates by stable cell plus point index. Consider one neighbor ring for minimum spacing, reject roads, roof pads, portals, camera sweeps and signs, then score remaining groups by desired view frame. Keep an open sky wedge over the clock and at least one gap onto water every 25 m of rail.

## Motion and people

Preserve the six procedural builders in `web/src/game/content/vehicles/` and the `vehicleBuilder.ts` dispatch for body, glass, lamp covers and light rig. Keep `autoGeometry.ts` creased normals and material slots, `vehicleShapes.ts` bounds, `cars.ts` tuning and `Coachwork.Motor` damage, tire contacts and lamp behavior. Use a separate set of preview materials because `automotiveMaterials.ts` caches shared objects with painterly hooks. Do not mutate them in place.

Use `cm1` Comet GT for P1, P3 and P7. Pass `#FFCD32` as an explicit preview color to Motor and its garage view. No yellow entry exists in the pulled seven-paint palette. Confirm default player paint returns outside the test profile. `cm4` is the Crosstown Taxi. Retain Arrow RS (cm3), Pip Hatch (cm5), Summit 4x4 (cm6) and Regent 58 (cm7) as separate families. Keep original wheel centers, bounds and forward axis for each existing profile. Full-size game cars are unusually wide. Fit a new body inside its measured extents. Use a rounded rectangular section with defined rocker, fender bulge, belt crease and inset glass. Break the rear into a trunk lip, recessed lamp strip, grouped red lenses, plate recess and metal bumper. Use circular tire shoulders, 16–24 segments near, 10 mid, dark sidewall and one painted rim graphic at range. Rotate by distance/radius and steer fronts only when separate near wheels are affordable. Never bake white reflections onto every panel.

|Type|Primary read|Secondary detail|
|---|---|---|
|Sports|Low nose, tapered greenhouse and broad rear haunches|Short paired lights, slim highlight along shoulder|
|Classic reference|Yellow notchback, twin dark longitudinal marks, upright rear glass|Black rear panel, rectangular lamps, bright thin bumper, dark tire contact|
|Taxi|Upright sedan with roof sign and colored lower door|Service stripe and subdued glass|
|Bus|Long rounded roof with a steady rhythm of tall windows|Two inset doors at actual boarding points and readable destination|
|Delivery truck|Short cab separated from tall cargo box|Hinges and corner protectors grouped with rear graphic|
|Rickshaw|Single front wheel, open side, fabric hood, green rear shell|Yellow hood edge, small rear window and patterned kick plate|
|Helicopter|Retain Kestrel fuselage and pivot hierarchy, dark bubble glass and tapered boom|Painted panel break, skid contact and translucent rotor arc only at speed|
|Boat|Tapered keel and flared gunwale, cabin offset from mast|Painted rub rail, net drape, two coils and chipped waterline. Pivot bob at mooring|

Only the selected coupe, supporting street traffic, existing bus and helicopter, and moored boats need slice treatments. Keep contextual taxi, ambulance, police, delivery, truck, construction and scooter meshes synchronized with their actual bodies. Preserve the existing cinema shopper cohort and reuse scheduled crowd animation before adding new walkers. Additional classes are grammar for future expansion. Do not assign new selectable IDs or simulation roles.

**Player.** Aim for 7–7.5 heads, 1.75–1.85 m, narrowed waist under a flaring knee-length cobalt kurta, side slits, warm loose trousers, dark shoes and an ochre cross-body bag resting opposite the strap shoulder. Use contoured sectional meshes, shaped cuffs, ears, brow, jaw, hair silhouette and thumb mass. Keep unlocked coat choices. NPC silhouettes vary by posture, garment length, shoulder width, hairstyle and occupation. Include seated readers, workers, café patrons and travelers. Never randomize culturally important dress elements as interchangeable decoration.

**Animation.** Preserve controls and root displacement. Use named pelvis, chest, neck, paired hip, knee, ankle, shoulder and elbow pivots. Phase advances by distance divided by stride length, initially 1.45 m per walk cycle. Oppose arm and leg swing, soften knees on contact, plant each foot through stance using terrain samples, clamp reach before pelvis correction. Blend to idle over .18 s. Lag bag and hem by a damped, bounded angle. Use hand-keyed idle, serve, talk and seated poses. Use a shared palette of phase-offset baked poses farther away. Avoid a unique skeleton update per distant pedestrian. Test back, profile, three-quarter, stair edge, bus and close-camera proximity.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 06-PERFORMANCE-ARCHITECTURE](06-PERFORMANCE-ARCHITECTURE.md)
