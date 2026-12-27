# Beyond the Front Door

Read alongside [the owner register](08-GENESIS-HEIGHTS.md). Dimensions below are local game units, width by depth, from the collision plans. +Z faces the street. These are design targets. A stage is verified only when its evidence is recorded.

## Site survey and commissions

| Key | Existing fabric and constraints | Interior commission |
|---|---|---|
| bougainvillea | 20 × 11.2 rear range, arcade below flower terrace, east tower beside open garage, star fountain | Centre the salon on the fountain. Place a rose atelier under the terrace and cobalt tile baths in the quiet west return. |
| jharoka | 6.4 wide axial arch between carved bays, swing court, west garage, rear pool | Keep the view through the arch. Use two private shoulders, a coloured glass textile room and an upstairs reading bay. |
| steps | 11 × 8.6 west block, 14.4 high tower, two blue glazed vaults above parking, five descending terraces | A cobalt stair links a sculpture landing, linen rooms and a reading terrace. Keep the through arch clear. |
| liner | Hull rotated 0.3 radians, 21.6 × 13 central block, gangway and stepped decks under funnel | Long chart salon with brass instruments. Put cabins aft, mess forward and a lookout above. |
| pomegranate | Axis x=4 through street arch, side ranges 6 wide, upper loggia and west garage | Pair a tea salon and a tiled hammam across the fountain. Keep private rooms off the pool axis. |
| sixteen | Cedar slopes narrow above 15.4 × 9.8 great room, side entry and turf garage | Preserve the actual triangular window and walk-in shell. Extend the library and add a reading collection to the loft. |
| pavilion | 15 and 18.4 wide wings separated by open water passage, cedar roof, stilt tea room | Low tea seats, lanterns and a music alcove along the water. Screen the private end. |
| nine | 13.2 wide central drum, offset glazed discs, east core, ramp to 2 | Stack a different use per level. Preserve garden at 6 and pool at 9. |
| observatory | 14.4 drum, slit dome and external stair, 11.2 × 10.4 workshop beside garage | A midnight-blue instrument library leads up to the telescope. Keep domestic rooms below the gallery. |
| wind | Six scoops over curved earth range about (4.6,3.4), 28 high shaft, west garage | Cool the terracotta majlis with screened air shafts. Wrap reception and bathing around the water. |
| winter | 18 × 27.8 palm nave, peacock glazing, apse over pond, copper wings, east garage | Tall planted walk with a glass dining end. Flank with a botanical drawing room and sleeping gallery. |
| cypress | Raised 22 × 14 ochre block, west kitchen, square 24 high tower and coach house | Terracotta kitchen, antique collection and library with a tower reading retreat. Preserve the vine outlook. |
| skyline | Concrete garage bar, 26 × 16 rear hall, elevated walnut wing 14 × 61, copper stair | Cross a studio with a media lounge. Keep the cantilever end for a quiet panoramic suite. |
| gulmohar | Open 24 × 18 hall on timber posts, covered walks, lily ponds and tea terraces | Separate garden rooms with woven screens. Frame the flame tree from the swing and tea table. |
| noor | Mirrored arcades along a canal, pierced lantern tower and scalloped city opening | Paired pale marble galleries, fountains and a private lantern library. Preserve the canal sightline. |
| palace | 30.8 wide open spring hall below lotus, two 35 × 24 wings, 15 × 18 end houses and 46 high towers | Preserve the open spring. Split public reception, banquet and recital from the library, cinema, baths, private apartments and elevated collection. |

## Evidence and handoff

- Survey of all sixteen plans and drawing sources started. Exact aperture and elevation reconciliation still required before cutting shells.
- Baseline uses a separate visit layer at +80 for fifteen houses. Sixteen Beams alone uses physical entry. Keep this distinction visible in QA.
- Prototype order: Bougainvillea, Winter Garden, Genesis Palace.
- Pending for each row: physical alignment, gameplay entry and exit, stair and camera walkthrough, daylight and night contact sheets, multiplayer and frame timing.
- From web run node --import ./scripts/map/hook.mjs scripts/check-interiors.mjs and scripts/check-genesis.mjs with the same hook. The flood fill checks free floor, not visual quality.

## Implementation checkpoint

The visit-layer homes now use individual room maps and bay spans in suites.ts. The compiler pairs wall openings, rotates groups towards exterior walls, sets room-specific lighting and inserts stair wells. H is the arrival point and S is a stair landing. A slash starts a row and each string is a floor. The separate Sixteen Beams plan still follows the cedar roof. L dims the current room locally. A crossing refreshes the mesh visibility in the same frame. Furniture and room checks use the same plan as the renderer.

### Verification record

The 15 visit-layer properties passed F to exit the vehicle, I to enter, L to dim and restore, I to leave and F to drive again in the offline client. This run used the test warp to place the vehicle and predates the last bay and finish changes. It did not drive the route, walk every stair or verify network replication. The final plans passed TypeScript, check-interiors, check-room-clearance and check-genesis. Checks cover floor reachability, drawing, bounding boxes, paired openings and furniture separation. Door leaf sweeps, railings and full camera paths still need manual inspection.

All 167 room views plus one night view per home were rendered in isolation with the game mesh builder, masonry material, room lamp texture and daylight palette. These proof sheets omit the world, player and Finish pass. The last image per sheet is the same entrance at 22:00. Gameplay frames live separately under qa/genesis-tour. Measurements are single cold mesh builds while other QA was running. They exclude GPU upload and are not frame times.

| Residence | Rooms including landings | Triangles | Mesh build ms | Review |
|---|---:|---:|---:|---|
| bougainvillea | 7 | 32,363 | 94 | [Sheet](../../qa/genesis-proofs/bougainvillea-sheet.jpg) |
| jharoka | 9 | 50,426 | 82 | [Sheet](../../qa/genesis-proofs/jharoka-sheet.jpg) |
| steps | 8 | 36,382 | 48 | [Sheet](../../qa/genesis-proofs/steps-sheet.jpg) |
| liner | 8 | 30,420 | 112 | [Sheet](../../qa/genesis-proofs/liner-sheet.jpg) |
| pomegranate | 9 | 45,586 | 144 | [Sheet](../../qa/genesis-proofs/pomegranate-sheet.jpg) |
| sixteen | 7 | 27,922 | 41 | [Sheet](../../qa/genesis-proofs/sixteen-sheet.jpg) |
| pavilion | 6 | 29,719 | 72 | [Sheet](../../qa/genesis-proofs/pavilion-sheet.jpg) |
| nine | 18 | 69,524 | 130 | [Sheet](../../qa/genesis-proofs/nine-sheet.jpg) |
| observatory | 9 | 32,320 | 106 | [Sheet](../../qa/genesis-proofs/observatory-sheet.jpg) |
| wind | 8 | 40,471 | 79 | [Sheet](../../qa/genesis-proofs/wind-sheet.jpg) |
| winter | 10 | 55,097 | 112 | [Sheet](../../qa/genesis-proofs/winter-sheet.jpg) |
| cypress | 12 | 45,480 | 92 | [Sheet](../../qa/genesis-proofs/cypress-sheet.jpg) |
| skyline | 11 | 38,898 | 72 | [Sheet](../../qa/genesis-proofs/skyline-sheet.jpg) |
| gulmohar | 10 | 49,411 | 97 | [Sheet](../../qa/genesis-proofs/gulmohar-sheet.jpg) |
| noor | 11 | 51,977 | 96 | [Sheet](../../qa/genesis-proofs/noor-sheet.jpg) |
| palace | 24 | 120,874 | 289 | [Sheet](../../qa/genesis-proofs/palace-sheet.jpg) |

### Remaining architecture

- The fifteen elevated plans are intermediate. They still use gate entry at LEVEL 80. Their rooms do not follow the original shell openings, and a window can see the sky or a neighbouring room through an unfinished wall. Do not remove the separate visit layer until the corresponding roof, collision blocks, openings and approach are rebuilt in local coordinates.
- Start with the arcade of Bougainvillea. Keep its fountain axis open. Replace the rear solid in the ground plan and replace the identical volume in the drawing together. Test the approach on foot, then update INSIDES to select the physical plan. Sixteen Beams is the working example.
- Winter Garden needs the glass nave, curved wings and apse. The palace needs a physical connection to the spring hall and more distinctive wings. Level Nine needs round plates, a planted sixth floor and actual rooftop pool. White Steps needs all five terraces. Several kitchens, studies and bathrooms share furniture groups. Review each commission above before approval.
- Final passes still needed for terraces, parking and garage transitions, door and lighting replication, independent camera walkthroughs, room culling, memory and frame-time comparisons. Local lamp state is client-only. No multiplayer run has been performed.

### Reproduce

Run commands from web. The browser scripts require Edge and playwright-core. The offline bundle and proof renderer also use esbuild. Both were installed outside the project in the temporary genesis-tools directory and resolved via NODE_PATH. Run the full game and proof renderer separately on memory-constrained machines.

    node --import ./scripts/map/hook.mjs scripts/check-interiors.mjs
    node --import ./scripts/map/hook.mjs scripts/check-room-clearance.mjs
    node --import ./scripts/map/hook.mjs scripts/check-genesis.mjs
    node scripts/genesis-proofs.mjs
    node scripts/genesis-sheets.mjs

Set GENESIS_OFFLINE=1 and GATES_ONLY=1 for the offline control route. Pass the desired residence keys after the script name. The offline harness loads the real client and workers with a React lazy import adapter and local assets. It skips the Next server, hosted services and multiplayer.

    node --import ./scripts/map/hook.mjs scripts/genesis-tour.mjs winter palace bougainvillea

### Physical entry test

Sixteen Beams passed the offline gameplay route on the final geometry. The fixture places the car beside the front path at local (8.3, 4.7), facing away from the doorway. F exits the vehicle. Walking through the hinged door reached the entry zone at (4.80, -4.26) at world elevation 65.44. The player walked back outside to (4.80, 4.36) and F returned to driving. A previous deck approach put the car in the walking path. The successful route uses the driveway. See [outside](../../qa/genesis-tour/sixteen-walk.jpg) and [inside](../../qa/genesis-tour/sixteen-arrival.jpg).

The remaining paired gameplay captures use the same key-walk.jpg and key-arrival.jpg convention. HUD and camera position can obscure part of the frame. The proof sheets above are more useful for composition. All sixteen sheets have been inspected. Major visual follow-ups include the repeated stair cores, oversized bathrooms, repeated furnishings and small art relative to the palace walls.
### Three-space redesign checkpoint, 86db8546

The palace opens its upper reading room into the Gallery of the Sun, with a stepped dais, a green and gold throne against a radial fan, and a ribbed vault. Winter Garden moves the bedroom out of the void and wraps a planted walk around the conservatory. Sixteen Beams keeps its physical A-frame shell, with a masonry hearth, library mezzanine and upholstered conversation group.

The three homes pass check-interiors with 163,106, 110,527 and 39,782 triangles respectively. TypeScript and check-room-clearance passed. The [benchmark directory](../../qa/genesis-benchmark) holds three isolated WebGL views per home at 15 and 22 hours. Run genesis-proofs.mjs with BENCHMARK=1 and the keys palace winter sixteen. Build times on this run were 119, 76 and 35 ms. The per-view ms field times WebGL submission and finish, not sustained gameplay FPS. Exterior geometry is absent from this harness, especially visible from the alpine loft.

The offline gameplay tour with GATES_ONLY=1, GENESIS_OFFLINE=1 and BENCHMARK=1 lost WebGL in the garage. GENESIS_GPU=1 also timed out at garage capture. No revised gameplay route is certified. Repeat on a working graphics context, test stair access and gallery edges on foot, verify multiplayer and measure sustained frame times. Improve botanical canopy, palace side walls, upholstery and contact shadows before extending to the other thirteen homes. Earlier route results apply to the previous geometry.
