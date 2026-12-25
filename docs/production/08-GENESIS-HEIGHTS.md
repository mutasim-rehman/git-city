# Genesis Heights

The hillside district east of the city. **Founder's Drive** climbs 1.8 km from the foot of the hill to the Genesis Palace at 194 units above the city.

## Who lives where

From the foot of the hill to the top. The list in `web/src/lib/city/genesis/index.ts` decides. This table only repeats it.

| Home | Kind | Owner | What you remember |
|---|---|---|---|
| Bougainvillea | Villa | Aqsa-Fayaz | An Andalusian hill house under a flood of pink flowers |
| Jharoka House | Villa | Hamza-Jehangir | A haveli with carved bays and coloured glass |
| White Steps | Villa | laraib-b | White cubes and vaults that fall down the hill in five levels |
| The Liner | Villa | Armubakh | An ocean steamer that ran aground on the hill |
| Pomegranate Court | Villa | manal-aamir | One straight line from the street door through fountain, hall and pool to the city |
| Sixteen Beams | Villa | short-int-ali | A lamp on each of 16 roof beams. One stays dark, because the largest short integer is 15 ones |
| The Long Pavilion | Villa | yayaq1 | A low cedar houseboat in a still pond |
| Level Nine | Villa | aarab-malik | Nine round floors, stacked off centre like records |
| The Observatory | Villa | ahmadinho11 | A concrete drum with a steel dome and a telescope |
| Windcatcher House | Villa | ammar-kashif | Slim wind towers like sails |
| The Winter Garden | Mansion | muntaha-asim | A peacock's tail of stained glass in front of a palm house |
| Cypress Hall | Mansion | ArhumKhan10 | A wine estate with a square stone tower |
| Skyline House | Mansion | mohammad-malik | A wing of walnut that ends in the air above the city |
| Gulmohar House | Mansion | iffah-kashif | Open halls under steep tiled roofs, round a flame tree |
| Noor Court | Mansion | FatimaMalik131 | White marble round a canal, with the city framed in an arch |
| Genesis Palace | Palace | mutasim-rehman | A stone lotus over an open hall, and water that falls from the edge of the hill |

Iffah Kashif has no GitHub account, so Iffah's page shows the house and no numbers.

## Add a home in four steps

1. **Plot.** Add one line to `RESIDENCES` in `web/src/lib/city/genesis/index.ts`: key, owner, title, tier, position, turn, view and gate. The pad must lie beside Founder's Drive.
2. **Ground.** Write `web/src/lib/city/genesis/<key>.ts`: what is solid, trees, parked cars, where people walk. List it in `GROUNDS` in the same `index.ts`.
3. **Drawing.** Write `web/src/ink/build/genesis/<key>.ts`. List it in `HOMES` in the `index.ts` beside it.
4. **Nameplate.** Add `home_<key>` in `web/src/ink/build/boards.ts`.

Then run `check-genesis.mjs`. It tells you if a plot touches a road or another plot, if the gate cannot be reached, or if somebody has two homes.

The rest follows from the list: the slope, the driveway, the search, the profile, the map, the minimap and the address in town, which is given up.

**Owner without a GitHub account:** add `guest: "Their Name"`. Search still finds them.

## Where the parts are

| Part | File under `web/src/` |
|---|---|
| The road, its corners and heights | `lib/city/genesis/drive.ts` |
| The shape of the hill | `lib/city/genesis/hill.ts` |
| Walls, lamps, planting and signs along the road | `lib/city/genesis/roadside.ts`, `ink/build/genesis/road.ts` |
| Look-outs and stopping places | `lib/city/genesis/stops.ts`, `ink/build/genesis/stops.ts` |
| Addresses, gates and helipads | `lib/city/genesis/homes.ts` |
| The hill on the map | `lib/city/genesis/chart.ts` |

## Numbers

- Founder's Drive: 1,838 long, from 6 up to 173. Steepest part 10%.
- Private drive to the palace: 294 long, up to 194.
- Plots: villa 48 x 40, mansion 72 x 60, palace 160 x 128.
