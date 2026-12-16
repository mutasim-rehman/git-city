# Git City V3 — The Connected City

## Current integration status — 5 December 2026

The active application is `/`. `/district` now redirects to that same application, preserving a developer destination. The separate atlas described in the archived sections below is no longer a product entry point. The discrepancy in earlier screenshots came from this route separation and the pilot-only renderer integration. No browser-cache defect or remote deployment update has been established.

The driving world now loads complete local rosters and overlays the available live feed. It retains the existing road layout, terrain, cars, NPC traffic, route guidance, minimap and regional selection. Aerial and inspection modes keep the vehicle instance mounted. Inspection suspends its controls while traffic continues. Floors and repository windows have clickable controls positioned on the actual facade. Selecting a repository opens one illustrative cutaway studio in that world. Project data are public snapshot metadata, not a live GitHub activity feed.

| City | Local developers | Addresses | Shared addresses |
| --- | ---: | ---: | ---: |
| Islamabad | 19,455 | 19,127 | 264 |
| Lahore | 32,560 | 32,558 | 1 |
| Karachi | 25,844 | 25,843 | 1 |

Lahore and Karachi exports primarily contain aggregate counts. Unsupported residents retain independent buildings. Project overlap is explicitly inferred similarity. It does not establish collaboration. The world builder accepts `--capacity 1` through `--capacity 12`, defaulting to four. Every pair of roommates must have direct project evidence. `py -B web/scripts/check-world.py` checks occupancy, uniqueness and the cited repository evidence in the actual shipped shards.

Architecture uses regional materials, seven ordinary massing variants, nearby entrance/balcony/sunshade details and sparse larger silhouettes generated from the existing ten-family architectural grammar. The full city remains stylized. It has not reached the visual fidelity of the supplied architectural references. The park now includes an observatory viewpoint, a small computing gallery and a navigable underground archive, with a local discovery journal. These are starter spaces, not finished museum or observatory experiences. Day/night, orbit tour, field of view and image export are available in the main world.

Production validation uses `npm run build -- --webpack` because the default Turbopack build exceeded the host's available committed memory during this session. The comparison URL `/?version=2` selects the legacy roster/filter and building renderer in the current application shell. It is not a pristine checkout of an earlier V2 release. Browser captures and their validation scope are recorded in `qa/V3-validation.md`.

Remaining work includes richer landmark content, stronger regional form language, regional project-data enrichment, complete repository coverage beyond the shipped sampled metadata, incremental parcel preservation across changing communities, richer exploration challenges, weather/seasons and broader performance/mobile validation. V3 is not declared complete.

## Archived pilot notes

The following earlier descriptions are historical and are superseded by the integration status above.

## Islamabad implementation

The current atlas uses 140 developers selected from 8,008 eligible accounts in the local Islamabad research export. Its 80 addresses include 33 independent practices, 39 pairs, three groups of three and five groups of four. The sample deliberately includes some densely connected groups to exercise building capacity. Its occupancy distribution does not estimate city-wide collaboration rates.

The export supplies repository names, descriptions, topics, languages, counts, fork flags and update timestamps. The generator excludes forks when constructing project evidence. It indexes pairs of topics from the same repository, drops broad categories and common stack-only matches, and requires a shared non-generic term in the two project names or descriptions. More unusual topic combinations receive more weight. Each viewer-facing similarity cites both projects. The 411 edges in this snapshot are inferences. The export provides no individual follower edges, PR review records, README corpus or contributor memberships. A separate optional input accepts independently reviewed PR author/reviewer records and gives repeated collaborations higher weight.

A deterministic strongest-first merge requires evidence between every pair of occupants. This prevents chains of weak neighbours from becoming a single address. A configurable hard capacity limits every merge. A previous snapshot supplies stable building IDs and parcel numbers; new addresses prefer nearby linked peers. The generated history records changes in occupancy on refresh. The model uses explainable lexical evidence. Synonymous projects can be missed, and a technically related pair may never have collaborated.

Run these commands from the repository root with Python 3.

```powershell
py web/scripts/connected-city.py --capacity 4
py -B web/scripts/check-connected-city.py
```

The generator accepts capacities from 1 through 12. Use `--resample` to intentionally replace the cohort and address registry. Optional `--reviewed-collaborations file.json` accepts a JSON array of records with `author`, `reviewer` and a full GitHub `pull_request` URL. The importer expects provenance to have been reviewed upstream.

The atlas is available at `/district`. Search by developer or repository, inspect the evidence inside an address, select a floor, open a project window or follow a street route through the driving city. Floors are capped at three per occupant. The 713 sampled repository windows open a single generated workspace at a time. Interiors are artistic interpretations. Nearby project links are optional. The skyline uses ordinary arcaded street blocks, mid-rise campuses and a smaller set of landmarks around a planted avenue, a reflecting garden and a folded-roof pavilion inspired by Islamabad.

The regular Islamabad game maps matching live developers to shared parcels before road layout. It retains source-person search aliases and the existing navigation, minimap and driving systems. The atlas uses frozen research data and has its own illustrative spatial layout. Other cities and Islamabad accounts outside this cohort continue through the established renderer. Rebuilding all city datasets and benchmarking their rendering on representative hardware are separate rollout steps.

---

## Archived first pilot and V3 roadmap

## Architecture assessment
The Next app boots a city through the cached city API, direct database fallback, then local CSV. The mapper filters low-activity accounts, caps the population and scales height against the loaded cohort. The synchronous layout distributes lots across sectors, leaves a central park and emits road segments, terrain bounds and positioned buildings. CityCanvas coordinates terrain, street/orbit cameras, selection, signs and driving. A box per instance handles building picking while twelve field-specific mesh assemblies provide the visible city. The current additive username seed collides for anagrams. Neither the app source nor the public assets contain a custom layout worker or world-chunk streamer in this checkout. Deferred scene mounts, shared geometry, instancing and model preload/Draco decoding are the relevant existing optimizations.

## Reusable systems
Keep the positioned lot contract, road graph, A* routing, vehicle controller, NPC simulation, minimap, biome themes and existing WebSocket service at their current boundaries. Preserve instance-to-developer lookup when replacing a visual mesh. The old fixed part layers assume each member of a field shares an assembly; a variable-length parts list enables courtyards, offset wings and true negative space.

## Proposed architecture and generation
Prototype on a separately loaded /district route. Select three real accounts per family, deterministically, from the Islamabad source export. Version the selection and grammar together. Normalize username case and hash the ordered characters. Use independent seed bits for proportions and rhythm. Produce local-space parts with explicit shapes, dimensions, placement and material roles. Batch them by primitive and material, retaining an owner per instance. Inspect the same plan that the renderer consumes. For production, transform parts into existing rotated parcels and retain coarse building pick volumes and far silhouettes.

## Assets and data
Use shared low-poly primitives, warm masonry, muted glazing, planted roofs, screens and cornices. No new model downloads for the pilot. Future landmarks need bespoke silhouettes, interior exhibit modules and regional audio with documented licenses. Capture only displayed fields from source CSVs. Lifetime commits influence scale, public repository count influences facade rhythm, and sampled repository language influences glazing. Source language is a summary of available repository metadata. Missing metrics remain unknown. Live relationship edges require source/target IDs, edge type, direction, provenance and observation date; similar topics alone cannot establish collaboration.

## Phased roadmap and gates
1. Validate ten families across thirty lots. Check street and overview silhouettes, deterministic replay, bounds, draw calls, and picking. Keep deployment opt-in.
2. Extend identity mappings to the live data contract with explicit availability and provenance. Recheck existing profile and driving flows before adopting city-wide.
3. Place a mountain observatory, a repository museum and a planted overlook using terrain/road clearance rules. Give each an interaction and authored regional context.
4. Add proximity discoveries, collectibles, optional challenges and a versioned anonymous local journal. Test persistence, migrations and regional progress.
5. Load typed relationship edges on selection and distinguish verified directional edges from inferred similarity.
6. Stream one modular interior per visit with an exterior return point.
7. Layer seasonal atmosphere, weather, astronomical events, illumination and opt-in environmental sound onto existing biomes.
8. Add a photo camera, time/FOV/focus controls, tours and screenshot export.
9. Add favorites, stable profile links and opt-in discovery sharing; source featured landmarks and weekly challenges from curated records.

## Risks and validation
Cohort-relative scale can change between refreshes. Freeze pilot inputs and keep identity independent of row index. Source exports and live API schemas differ; preserve nulls and label snapshot scope. Bound geometry to its parcel before connecting to the road and collision systems. Sample main-thread generation time, triangles, draw calls and frame time on representative hardware before rollout. Compare the same V2 route on the same device. Exercise desktop, touch, keyboard navigation, missing data, direct links and return navigation. Exercise WebGL resource disposal on remount. Visual review of the thirty buildings precedes full-world integration.

## Pilot validation record

Open the showroom link or visit /district directly. Select a parcel, use the building index, or switch between district and building views. The checked-in pilot uses thirty source profiles, stratified by username hash into three structural variants per family. Refresh it with Python 3 using `python web/scripts/district-snapshot.py`. The full research export stays outside the route bundle.

Run `node web/scripts/check-district.mjs` with Node 24 from the repository root. The check covers ten families, thirty distinct geometry signatures, positive finite dimensions, rotated parcel containment, ground clearance, username case normalization, deterministic replay and missing metrics. The reviewed snapshot produces 1,427 architectural components. The district batches components by shape and surface; parcels and the selection outline render separately.

The production route rendered in desktop Chrome at 1280 × 860 with software WebGL. Picking the crown tower updated the inspector, previous/next and index navigation selected other buildings, and the building and district camera controls worked. At 390 × 844 the layout had no horizontal overflow. The production build, TypeScript check and district lint passed. This check establishes pilot functionality. An on-device GPU baseline and comparison against the live city remain gates for a city-wide rollout.

## Integrated driving world

The regular city entry point now joins the local full roster to the live city feed before deciding occupancy. Each city gets its own street-scale palette and facade treatment. The project index is fetched in small shards as floors are opened. The existing road graph remains the source for traffic, navigation and the minimap. The old atlas URL takes visitors to the game and passes developer destinations through. For a side-by-side comparison, launch the same game with the version query set to 2.

The installed roster contains 19,455 Islamabad, 32,560 Lahore and 25,844 Karachi entries before the live feed is joined. The local evidence yields 264 shared addresses in Islamabad and one each in Lahore and Karachi. The latter exports contain only aggregate account data. A small number of profiles have matching project records in the enriched Islamabad export. Residents without usable evidence are allocated individual addresses. Project similarities remain inferences.

Design references include Saidpur’s historic settlement at the base of the Margalla Hills, the Walled City of Lahore’s brick façades and projecting jharokas, and Frere Hall’s limestone and sandstone treatment. The current facade meshes and finishes are generated in the repository.

- [COMSATS research on Saidpur Village](https://psa.pastic.gov.pk/article/2599/revitalizing-historic-areas-lessons-from-the-renovation-of-saidpur-village)
- [Aga Khan Trust for Culture and the Walled City of Lahore Authority](https://the.akdn/bn/project/walled-city-lahore-preserving-heritage-and-catalysing-renewal)
- [Department of Archaeology and Museums on Frere Hall](https://doam.gov.pk/public/heritage-sites/528)

Regenerate the checked-in world data with `py -B web/scripts/build-world.py`. The data generator reads local source exports and never invents project relationships for accounts with missing data.
