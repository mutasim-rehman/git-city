# 04  /  World design · Beyond the pilot

This is a plan for **after Gate G**. The slice uses the existing graph. North is −Z. Keep three selectable city datasets. A shared fictional geography can give each a different emphasis without mixing residents. Islamabad favors ridge gardens and pale stone, Lahore brick courtyards and kite roofs, Karachi marine plaster, shade screens and boatyards. These are design themes, not factual maps.

## Existing regional infrastructure at 7d15a3a

Seven shores are already joined to new curves. Preserve `ringway`, `corniche`, `chinar`, `farmtrack`, `pinetrail` and `southspur` in `lib/city/roadNetwork.ts`. Westbank, Prospect Row and Exchange Point have working roundabouts. Keep enter/exit connectivity and the physical island clear. The northern ringway meets Calder at (0,−1380). The new terrain clearance finding in chapter 09 must be incorporated into any road migration.

Treat the fourteen `WORLD_DESTINATIONS` as pinned sites, each with ID, pose, ground, prompt, opening hours, traffic, sound and crowd space. In particular, Meridian already has a cinema and an active construction site, Prospect Row has Anarkali Bazaar, and Chinar Village, the railway, roadside diner and farmstead already supply rural anchors. Check each against `LivingDestinations` collision bounds before layout proposals. An empty slot in `parcels()` only establishes absence of a developer building. Also query `scenery`, `design`, shops, terrain features, Post stops, Frequency arcs, pads, destination footprints and approach paths.

## Move by landmarks

|Current shore|Proposed built form and activity|Recognize from the air|
|---|---|---|
|Crown Park|Garden avenue, formal water channels, cricket lawn, post kiosks and low museum edge. Keep the shuttle and kite start through the green.|An elongated planted void crossed by two pale axes|
|Meridian|Merchant arcades, clock market, dye lanes, bookshops and rooftop kite workshops. Small courtyards open toward the garden beside Kohsar Cinema.|Brick roof terraces stepping toward a clock and river elbow|
|Prospect Row|Cloth bazaar, food lane, music courtyard and evening cinema. Anchor this sequence on the existing Anarkali circle. Alternate double-height halls with tight shop runs.|Sawtooth market roofs and one broad lit square|
|Westbank|Canal-side courtyard homes, schools, garden apartments and shaded footbridges. Transition to orchards, farm tracks and terraced settlements on the Calder descent.|Broken green fingers between cream walls|
|Exchange Point|Modern offices and transit concourse above active masonry podiums. Group tall profiles around the crossing rather than a solid skyscraper wall.|Three distinct crowns separated by a gap|
|Prism Quay|Fishing fleet, ice sheds, seafood stalls, painted hillside stairs, ferry plaza and sheltered cove at Saffron Marina.|Pale crescent and two long jetties|
|Red Hook Works|Freight Basin, mill trusses, boat repair and converted performance sheds. Keep truck routes away from the pedestrian waterfront.|Long sheds, cranes and one lit chimney|

Along Calder use three beats. Leave the urban edge through fruit plots and a roadside tea stop. Climb past a cut slope toward a turnout with the next bridge in view. Turn away from traffic into a compact lake village with slate roofs. Preserve the pass between Meridian and Westbank, the lake, ridge landings and a blue distant watershed. Alternate sheltered intervals with a view every few bends. Never distribute cabins on unbuildable cliffs.

## Generation contract

1. Snapshot the ordered output of `house` before proposing any road changes. Store an immutable manifest per city and data revision with lot ID, anchor, all occupant IDs, workspace start/end, logical floors, sector and existing destinations. Names and profile links stay in the data layer. Structural seed = hash of city, stable lot ID and art revision. Keep separate variation streams so adding a bench cannot move a tower.
2. Establish watershed and keep-out polygons for water, existing activities, gardens, pads, bridge heads and skyline corridors. Trace a small authored skeleton through district centers and saddles. Connectors follow contours. Add service lanes only where a parcel needs access. Keep two choices around a major market, a ring around the park and dead ends only for pedestrian courts or explicit turnarounds.
3. Design in metres. Begin with 20–26 m civic routes, 15–18 m commercial roads, 4–7 m pedestrian passages, at least 2.4 m clear sidewalks. These reflect oversized game vehicles. Validate curves by swept largest body at its configured steering limits. Widen or move control points when a test fails. New ordinary routes target grades below 8%. Preserve tested existing steeper pass sections. Sample curves adaptively until chord error <.15 m. Store distance along centerline for markings, lights and bus anchors.
4. Find line intersections with a spatial index. Split only same-level crossings, give bridges explicit deck and clearance, weld endpoints by authored junction ID. Avoid 10 m proximity merging across parallel lanes. Emit directed lane paths with turn arcs, bidirectional navigation links where allowed, walk polygons and a profile for terrain. Preserve speed-aware costs for compatibility. The current heuristic uses unweighted straight-line distance, which can overestimate the cost of fast edges. For a future graph update, derive an admissible bound from the minimum edge cost per metre and compare its answers to Dijkstra. Do not change routing in the art pilot. Confirm reachability in both directions. Use the same samples for mesh, vehicle projection, NPC paths, minimap, signage and camera barriers.
5. Polygonize blocks between route offsets. Reserve entrances, corner sight triangles, deliveries and park access before splitting frontage. Start at 70–115 m walkable block lengths. Break runs with passages or a small court. Increase frontage depth at industrial edges. At least one usable street entrance per assigned lot. Reject overlapping footprints with exact polygon tests after spatial broad phase.
6. Match original lots within sector to feasible envelopes using deterministic ordered candidates by distance to old entrance, capacity and preferred family. Use augmenting paths to resolve contested slots. If unmatched, split an oversized **vacant** parcel or reject the seed. Never silently drop a developer, repack a community or move a person because a façade failed. Render multiple logical suites through a shared directory. Store old-to-new destination aliases only in an explicitly approved geography migration.
7. Compose blocks by a repeating material family, then vary depth, roof, passage spacing and canopy line. Keep dominant landmarks hand placed. Use shadowed courtyard gaps near the core, larger yards toward edges, then walls, field strips and irregular tree belts. Validate sightlines along sampled cameras before accepting a seed.
8. Compile deterministic chunks from the accepted plan. Keep a versioned checksum over parcels, connections, solids and task anchors. Changing a visual quality level may never change it. Emit a report listing disconnected entrances, overlapping solids, changed occupants, duplicate IDs, grade failures, pad infringements and missing activity links. Require zero unexplained differences before rollout.

## One location record

```ts
type Front = { origin: XYZ, tangent: XYZ, outward: XYZ, span: number }
type Volume = { polygonXZ: XZ[], bottom: number, top: number,
  channels: ('walker'|'camera'|'air'|'vehicle')[] }
type Site = { lotId: string, slotIndex: number, revision: number,
  front: Front, roofY: number, entrance: XZ, routeNode: string,
  physicalBands: Front[], suiteToBand: number[], solids: Volume[],
  sockets: Record<string,XYZ>, bounds: Bounds }
```

These are proposed types. XYZ, XZ and Bounds represent metre positions and min/max extents. Position origin is the façade's ground center. Tangent points to the viewer's right when facing it. Outward points into the street. Both are unit vectors with Y up. Derive inspection, collision and GPU transforms from this record. Keep it resident even with no visible mesh. Separate civic features without developer IDs from assigned buildings. A site split by chunk edges has one owner and references in all touched spatial bins.

Before full-world work test Relay adjacency and timed jobs, Post stops and shuttle motion, the initial spawn, custom flight courses, saved discoveries, free-look, signal paths and inspection from the revised graph. Current hand-written coordinate assumptions are migration blockers. Version any changed replay separately and keep old progress readable.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 05-ASSET-GRAMMAR](05-ASSET-GRAMMAR.md)
