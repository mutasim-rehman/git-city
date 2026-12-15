# Northstar City

![Meridian from the river](Northstar.jpg)

Open the root route and take the wheel. Drive north with W from Crown Park. The reservoir gives way to a long avenue framed by the clock gate. Drive underneath the gold diamond to restore the lights in Meridian, then follow the route east over the river to the market at Prospect Row. Use V for a different chase distance, M to find a developer and F to launch a kite. The signal chart lets you select a different destination.

![Clock gate approach](Meridian.jpg)

## Design notes

The river, park and skyline create three different ways to orient yourself. The long avenue runs between the two peaks of the skyline. The gap visible from the air is the park. The red bridge towers point across the rivers toward the other boroughs.

The [500 Fifth Avenue designation report](https://s-media.nyc.gov/agencies/lpc/lp/2427.pdf) informed the setback towers. The [CityEngine shape grammar tutorial](https://content.esri.com/resources/cityengine/tutorial_6_basic_shape_grammar.pdf) informed the separation of building mass, floor levels and repeating facade bays. All new meshes, signs and materials are generated in the game.

The three regional rosters share a street plan. Blocks, silhouettes and floor counts are decided in web/src/lib/city/sound.ts. The allocator in web/src/lib/district/world.ts houses linked groups together and uses field similarity to fill neighbouring floors. Sharing an address alone does not imply a collaboration. Repository windows appear when project data exists.

![Flight above Crown Park](Northstar-flight.jpg)

## Regression checks

From web run `node scripts/check-islands.mjs` to check parcels, addresses and road connectivity for each roster. Run `node scripts/check-skyline.mjs` for the kite routes. For visual checks, compare the clock gate, curtain walls, distant roofs and central opening over the park to the captures above. Select a developer, change floors and open a project window. Verify that returning to the car restores the driving view.
