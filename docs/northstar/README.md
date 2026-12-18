# Northstar development ledger • 16 December 2026

Branch codex/northstar-stories. Baseline adab3f1. First street fixes b857f9d. Stories and Sandbox 6188208. [Verification and open issues](issues.md).

## Design and architecture

The first evening follows a bakery key from Noor at Crown Post to Sana at Orchard Steps. Her shop reopens, the rain clears and she offers a recipe for Rafi. The nine resident stops, daily work and district relay already existed. The opening now introduces a person and a tangible consequence before the park guide appears. The long-term design is to connect each neighbourhood's residents with its restoration work. Relay tasks still advance separately.

CityCanvas coordinates one renderer, road graph, weather and movement stack. Stories tracks mail, Sandbox suppresses automatic mail and relay progression. Switch from pause. Following mail from the map returns to Stories. The post1 city profile remains compatible. Continue uses the current sender's street as a checkpoint, including while carrying an item. It does not restore an arbitrary vehicle pose. The garage preference uses northstar.garage.v1. Garage links still open the garage on reload.

Stop coordinates feed travel, proximity, labels and checkpoint placement. Mail travel currently assumes the nine counters are east of parallel avenues. New road layouts need explicit curb anchors and walkable paths. The slower clock, free vehicle return and different car values are tuning decisions to revisit after player feedback. The clock now runs about four times slower than before.

## Playtest and performance

[Before](evidence/before.jpg) and [after](evidence/drive.jpg) show the Crown spawn. [Garage](evidence/garage.jpg), [street](evidence/garage-drive.jpg), [arrival](evidence/arrival.jpg), [Sana](evidence/reward.jpg), [checkpoint](evidence/resume.jpg), [Sandbox](evidence/sandbox.jpg). Captures span development checkpoints. The final minimap cue appears in the garage street view.

- Headless Edge on Windows, Next development server, 1280 × 720. Baseline H launched flight, H returned, F opened kite flight, Escape returned, R showed radio off and M opened Open Road. T after these transitions put the walker 19 m away. Fresh T reached Noor. See traversal.txt and baseline.txt.
- story.log records T, E, E, T, M, Orchard Steps, Fast travel, T, E, E, reload and Continue. free.log records W, Space, pause and return to Stories. The production build is a separate compile check. Run npm run start in web after npm run build. With Edge and playwright-core available, run node scripts/check-stories.cjs 3000 from a writable output directory using the script's absolute path. It writes garage screenshots. Both Drive and --enter passed at 1080 × 648. See enter.log.
- The fresh baseline title was observed at 2.86 s, the revised title at 9.90 s. Street snapshots at 19.33 and 20.29 s include a deliberate 6 s delay and screenshot overhead. The earlier cold run observed the title at 30.99 s with a 12 s delay. Compilation, caching and simultaneous processes varied. These are elapsed observations, not a measured rendering regression or time to interaction. No defensible FPS, heap, draw calls, download, generation or routing benchmark yet.
- Headless screenshots show a Next development issues badge. No page exceptions in the successful Drive test. Browser audio, pointer lock, visual smoothness and long sessions need hardware checks.

## Phase gates and release assessment

0. Partial. Review package located on Desktop, contact sheet inspected. Finish equivalent production profiling and missing baseline scenarios.
1. Partial. Key handoff via map and checkpoint verified. Next action is to repeat the route entirely on foot, then driving without fast travel, including a missed turn and a reload while carrying. Audit prop and camera collisions before extending the chapter.
2. Partial. Slow town tuning tested on Comet. Test sustained highway trips, all cars, gait, camera, helicopter landing and kite control.
3. Partial. First restoration and mode switch tested. Build a resident-led district chapter with several activity types and an outcome tied to the district power state.
4. Pending. Validate one street, interior and countryside destination before broader generation changes.
5. Partial. Rain, pacing and market lights changed. Rendering, interiors, water, environmental audio and radio work remain.
6. Partial. Guidance, garage and bearing cue changed. Reconcile manual routes with story pins, inspection, and small screens.
7. Pending. Profile equivalent production sessions, generation, quality settings and long-run memory.
8. Partial. Regression script covers one journey. Complete the remaining matrix and independent scorecard with blind players.

Suitable for a focused opening playtest. The release gate remains open. The local successes do not establish 30-minute engagement, full restoration, long-session stability or independent quality scores.
