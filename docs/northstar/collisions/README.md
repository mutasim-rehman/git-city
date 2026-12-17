# Northstar driving collision audit

## Reproduction

On the original build, start the first car in Sandbox and hold W north from Crown Post through Orchard Steps. In the recorded run the speed dropped to 5 m/s and damage rose to 8% on an apparently clear avenue. Traffic timing affects this reproduction.

[Before](before0-3.jpg) · [Original physics trace](trace.txt) · [Repeat drive](after0-3.jpg)

The first contact was car 18. The player was at (0, −279.57) and traffic physics used (1.09, −283.57). The 4.4 m distance test directly fired an impulse. The mesh was drawn at (4.49, −283.39), offset sideways by 3.4 m. At that pose the visible bodies had clearance. Four consecutive approach speeds were 18.21, 7.15, 2.91 and 1.27 m/s. The repeat drive passed this point at 19 m/s with zero contacts. Separate straight runs at Prism Gardens and Westbank Pictures also registered zero contacts.

## What changed

* Fleet meshes, debug boxes and dynamic contacts use the traffic poses. Lane placement belongs to traffic routing. The timetable supplies the shuttle pose. Car dimensions come from the same six profiles used to build the models.
* Driving used three padded probes against aircraft and camera clearance data, including roof pads, plus inflated rectangles around stops. GroundIndex now holds only physical boxes. Its 64 m cells select candidates. Vertical overlap and the separating axes of both oriented footprints decide physical contact. Navigation, interaction distance, rendering bounds and mission checks cannot deliver an impulse.
* Ground floors use the visible shell depth. Multi-part landmarks use individual upright modules. Street fixtures use trunk, post, bench, bed, shelf and counter dimensions. Leaves, overhangs and decorative ground cover do not block driving. A survey exposed 16 rail and six tree overlaps with road segments. Guards now end before crossing streets and perimeter trees skip roads.
* The existing 60 Hz step bounds travel of a body corner to 15 cm per collision substep. Each body resolves once per substep sequence for impulse purposes. Correction is capped, sliding velocity is preserved, and the strongest speed change feeds the damage model. An overlapping spawn can move out. Water and steep slopes stop travel without crash damage. Curbs are traversable surface detail. Road membership affects grip only.
* The city owns a static index for the layout. Render LOD does not clone contact bodies. Scenery effects remove the objects they installed on unmount or regeneration, including when lamps fall. Traffic candidates are rebuilt each step. Terrain uses the same sampled surface across tile edges.

## Recheck

From web with Node 24 run both commands.

```sh
node scripts/check-collisions.mjs
node scripts/physics-lab.mjs
```

The generated fixture fills 1,823 lots and includes 2,874 trunks. Each of six vehicle profiles checks 107,199 positions at intervals of at most one metre on 551 road segments. Tests also cover clearance, overhead geometry, rotation, thin posts at 60 m/s, glancing contact, recovery, repeated registration and cleanup across a cell boundary, NPC impact, braking and crash damage.

Run the development server and open /?garage=1&sandbox=1. Select Drive and press **F8**. Yellow outlines show the player, pink traffic, blue buildings, green trunks, orange furniture, violet roads and rails, teal terrain samples and white stop triggers. The last impact is red. The panel records the object, full dimensions, base position, approximate planar contact point, outward normal, impulse, incoming speed and penetration. A fallen lamp retains a red outline at its impact position for diagnosis.

With F8 active, **F9** cycles through seven starting poses. Hold W at each start. Use Space to brake and Y to repair between impacts. Repeat with each garage model.

1. Cross the east bridge past x = 700. Check the perpendicular road at each end.
2. Follow the Calder climb through the bend. Watch the surface grid at tile crossings.
3. Pass the lamps near the edge of the Crown Park avenue.
4. Drive into the reading bench and planted bed. Approach slowly, then at speed.
5. Cross the curb onto park grass. Steer between trunks under foliage.
6. Strike the lamp at (10.18, −262). Verify its ID, then check that the fallen post no longer blocks travel.
7. Drive into the north frontage at x = 180. Reverse with S and verify the car clears the wall.

Use the map to repeat straight drives in other districts. Approach a visible traffic car from behind and compare the red outline with the body. Leave the district and return to check for duplicate contacts.

The route scan isolates static geometry. It does not simulate all traffic schedules, every possible steering input or every live city dataset. Browser checks use the local fallback city and first garage car. All six profiles run through the automated checks.

## Browser evidence

| Drive | Result |
| --- | --- |
| [Bridge span](finalspan.jpg) and [exit](finalbridge.jpg) | 0 contacts at 19 m/s |
| [Calder approach](finalbend.jpg), [curbside](finalcurb.jpg), [grass](finalpark.jpg) | 0 contacts |
| [Bench](finalbed.jpg) | 1 contact at 9.05 m/s, 3% damage |
| [Lamp](finalpost.jpg) | 1 contact at 9.35 m/s, 4% damage |
| [Building](finalwall.jpg) and [reverse](finalreverse.jpg) | 1 contact at 13.98 m/s, 11% damage, no additional damage backing out |
