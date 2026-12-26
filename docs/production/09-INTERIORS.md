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
