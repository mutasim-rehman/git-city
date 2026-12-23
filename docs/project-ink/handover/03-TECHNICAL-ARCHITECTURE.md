# Runtime map

Paths below start at [web/src](../../../web/src/). See [dependencies](../../../web/package.json), [audit](../01-REPOSITORY-AUDIT.md), [render specification](../03-RENDERING-SPECIFICATION.md) and [world design](../04-WORLD-DESIGN.md). Audit describes the control. Verify individual migrations in source. Next 16.1.6, React 19.2.3, TypeScript, Three ^0.183.2 and React Three Fiber ^9.5.0. Install from web lockfile. Reproduce with Node 24 where available.

~~~text
roster + communities + optional live rows
  -> lib/district/world.ts -> lots/workspaces -> CityCanvas addresses -> map/search/projects
                                    |                  |
                                    v                  v
                            ink/Sites manifest     WorldWorkspace + Front
                             |            |
                 Volumes / ground         Street / visible art
                    |                       |
      physics, camera, airspace       Archipelago + stock exclusions
                    |                       |
           Game / input / pose ------> R3F camera -> surfaces / effects -> display
~~~

## Existing owners

- app/page.tsx and components/CityCanvas.tsx coordinate entry, mode, city, profiles, cameras and scene. Under components/city, ink/Mode.tsx admits off, lab and slice in development or builds with NEXT_PUBLIC_INK_PREVIEW=1 or NEXT_PUBLIC_RENDER_TEST=1. Unknown modes and version=2 stay off. Never ship diagnostic globals by default. Query flags require the matching build.
- lib/district/world.ts joins shipped roster.csv and communities.json with lib/data/csvClient.ts using lowercased login. The city API can use Supabase with CSV fallback. lib/city/scaling.ts and parcel packing determine stable assignments for fixed inputs. Live updates can shift anchors. OpenRoad.tsx combines local and GitHub search, app/api/road-search handles project titles, WorldWorkspace loads 32 project shards by uid. Preserve neighbors, collaborators, shared floors, IDs and selection order.
- lib/city/scenery.ts, relief.ts, Archipelago.tsx and Calder.tsx own terrain and street surfaces. ink/Sites.ts scopes parcels and maps occupied workspace ranges into physical bands. Front.ts aligns picking with the face. Volumes.ts expresses physical limits. A tall logical directory may occupy a short building. Keep arrays indexed and resident even when visual batches retire. Remove stock geometry only inside the owned footprint. Clip both road axes including dashes without deleting route edges.
- game/Game.ts, state.ts, input, physics, ai, routing, directions.ts and airspace.ts govern the player, traffic, navigation and flight. Check lane snap, A*, route height, minimap, rotor and camera independently of rendered meshes. Keep activity state in post.ts and frequency.ts. Preserve browser storage across entry, reload, city swaps and rollback. Coachwork in game/content owns saved paint and wear. Keep reference yellow transient. Test returning profiles, license, garage, northstar.visited.v1 and key bindings. No save schema changes for a preview.
- WorldBuildings.tsx predicts 144 m cells. blocks.worker.ts and synchronous fallback share blocks.ts preparation. Frontage.ts and HighStreet.tsx supply stock detail. Preserve nonpilot neighbors in mixed cells. Readiness, SpawnBarrier and stale worker replies matter during warp. Do not couple simulation density to drawing quality.

## Ink in the tree

[Ink modules](../../../web/src/components/city/ink/) sit alongside the stock painterly path. Lab calibrates Palette, InkMaterial (versioned MeshLambertMaterial onBeforeCompile with shared uniforms), Atlas, Contours and Canopy. Authoring SVGs and verification live in [sources](../sources/). Inspect generated assets and mask sampling against the source. Check converted display color once across direct and post paths. Keep the stock painterly hook separate. Watch shader anchors on Three upgrades, instanced normals, negative scales, alpha edges, shadow variants and program churn.

Street assembles Arcade, Clock and Coupe with physical site ownership. Local D adds Garden, Market, Person, Quay and CutBank, plus LivingCrowds changes. Trace ground height and collision through scenery, relief and airspace before moving a mesh. A visible rail alone cannot stop a walker. Inspect PostScene and Radio diffs for incidental behavior changes. Keep camera presets separate from input-driven evidence.

## Planned or incomplete

E integrates sky, emission, wet reflections and regional flight LOD. F bounds retained buffers and visual detail using the existing scheduler, measures all passes and proves rollback. Avoid a second streamer, synchronous GPU reads and per-lot materials. Track transition overlap, disposal and stale uploads. Read [performance architecture](../06-PERFORMANCE-ARCHITECTURE.md) before setting thresholds. Global Fleet role meshes versus ID-based collision profiles, borrowed height assumptions, stale data and shader patch drift remain risks.
