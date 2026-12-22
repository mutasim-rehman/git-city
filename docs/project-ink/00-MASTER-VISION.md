# Project Ink  /  Git City

**Kite Press · Gates A and B accepted · Gate C not started**

The approved plan covers the art direction and technical architecture against `7d15a3a` (Northstar Rebirth and the painterly merge). The [decision log](10-DECISION-LOG.md) records the review on 22 December 2026. The [v4 lab report](11-GATE-B-REPORT.md) closes INK-01 through INK-06. The next review concerns one nine-lot street. Keep the image with this directory.

![User-selected generated comic sheet, eight panels in reading order](approved.png)

[Original approved image](approved.png) · 591 × 747 · generated artwork supplied by the owner. This exact upload takes precedence over gallery numbering, later variants and verbal palette guesses. The existing game can be compared in the [archived driving view](../../qa/avenue/avenueroad.jpg) and [street view](../../qa/avenue/avenueside.jpg). Neither is a new capture.

## What changed in this revision

- The control build now includes a painterly treatment, terrain and layout workers, predictive street detail, car contacts, wear, six procedural vehicle families and fourteen destinations. Preserve these when testing the comic treatment. The selected sheet remains authoritative.
- **Use the pulled assignments for preview parity.** With the same offline rosters, 73,150 of 77,859 city entries now map to a different lot ID than at `adab3f1`. All 727 current pilot entries are affected across the three fixtures. D10 preserves this mapping for comparison. Any historical migration requires a separate decision. [01](01-REPOSITORY-AUDIT.md) shows the breakdown and [09](09-TESTING-AND-ACCEPTANCE.md) explains how to reproduce it.
- The [pilot survey](07-VERTICAL-SLICE.md) retains eleven lots, fits the garden alongside Grand Kohsar Cinema and uses the Comet GT for the yellow coupe study. The new commercial frontage is an art treatment of an existing local road.
- **Open baseline defect.** An offline check finds terrain above the Calder asphalt inside the pilot. The [test record](09-TESTING-AND-ACCEPTANCE.md) includes reproduction steps and the [task list](08-IMPLEMENTATION-TASKS.md) separates clearance work from the art comparison. No fixes or game changes are included here.
- Review [current decisions](10-DECISION-LOG.md) before implementation. The historical QA images linked above are reference history only. New comparisons must use the pulled build.

## What we want a player to remember

At wheel height a yellow boot lid crosses a deep blue shadow. The next junction is legible by a clock above warm brick. Park there and the green box projecting above the pavement resolves into a timber window with a little awning, a café and an actual developer address. Follow the same brick coping down to fishing boats. From a helicopter the clock, garden and broken coastline still explain where you parked.

Three decisions carry the image. First give walls depth, especially where shop, arcade and upper house meet. Then place the concentrated dark ink where one form overlaps another. Finally let light group those shapes. Texture is valuable when the player can say what left the mark. A brick joint, a repair or a tire trace earns space. A global grit layer does not.

## Read in this order

- [01-REPOSITORY-AUDIT](01-REPOSITORY-AUDIT.md) — Current execution paths and risks
- [02-ART-BIBLE](02-ART-BIBLE.md) — Eight reference readings and visual rules
- [03-RENDERING-SPECIFICATION](03-RENDERING-SPECIFICATION.md) — Passes, uniforms, filters and fallbacks
- [04-WORLD-DESIGN](04-WORLD-DESIGN.md) — Regional plan and identity rules
- [05-ASSET-GRAMMAR](05-ASSET-GRAMMAR.md) — Dimensions, authoring recipes and variation
- [06-PERFORMANCE-ARCHITECTURE](06-PERFORMANCE-ARCHITECTURE.md) — Measurements, streaming and limits
- [07-VERTICAL-SLICE](07-VERTICAL-SLICE.md) — Playable boundary and camera tour
- [08-IMPLEMENTATION-TASKS](08-IMPLEMENTATION-TASKS.md) — Work orders and stop points
- [09-TESTING-AND-ACCEPTANCE](09-TESTING-AND-ACCEPTANCE.md) — Evidence and regression matrix
- [10-DECISION-LOG](10-DECISION-LOG.md) — Gate A and B sign-offs and review history

## Non-negotiable outcomes

1. Judge the running game from its ordinary cameras. A single static hero angle, a backdrop pasted onto geometry or a different art pass in photo mode cannot pass.
2. A gray model must already read as a Pakistani commercial lane through the reveals, brackets, roofline and alternating street widths. A yellow car and teal balconies alone are insufficient.
3. Preserve all three city rosters, actual community assignments, project sheets, search, inspection, routing, mobility, multiplayer hooks, activities, stored progress and user choices. A visual district cannot fork gameplay or issue new identities.
4. Keep the existing procedural vehicle lineage. Treat the figures, street activity, car and typography as equally important as the walls. Review lettering and cultural details with a fluent local reader before release.
5. First prove the method in a laboratory, then one street, then one connected area. Test rain and altitude there. A frame-time chart cannot excuse a visual miss. A good still cannot excuse a broken route.
6. Gate B accepts the laboratory. The street still needs its own gameplay comparison. Each later gate needs an explicit decision on its evidence. Keep the last accepted build available. Never use a failed slice as a city template.

## What counts as close

At thumbnail size the first reads should be player, destination and route. At native size the eye should find believable supports under projecting windows, cloth folds, alternating light and cool shade, grounded feet and tires. During movement the marks stay attached, the silhouettes survive turns and the city continues beyond the frame. Require side-by-side evidence for every panel and an extra helicopter chase. The reference’s fifth panel actually shows a walker looking toward an aircraft. The eighth is a regional design target. At the slice stage judge aerial continuity locally and disclose the remaining unchanged terrain.

All dimensions, hex swatches, quality thresholds and technical choices below are proposed working targets unless explicitly labeled observed or measured. The image does not specify a lens, a performance budget or street coordinates.

---

[Next → 01-REPOSITORY-AUDIT](01-REPOSITORY-AUDIT.md)
