# 10  /  Decision log

## Approved scope

- **Aesthetic selected.** The uploaded [comic sheet](approved.png) governs. Its yellow car, cobalt walker, South Asian arcades and eight scenes identify the study originally called Kite Press, regardless of ordinal. Project Ink is the working project name.
- **Playable proof before scale.** Keep Git City explorable and connected to actual GitHub developers. Preserve custom procedural vehicles. Review ordinary gameplay against the reference before any expansion.
- **Gate A is signed off for the lab.** The current Gate B submission requires changes. Keep INK-07, the street, all world expansion and any public rollout on hold.

## Revision review · adab3f1 → 7d15a3a

The two merges changed the control game. The screenshot reference and human review gates are unchanged. The control now has a painterly renderer, worker-backed terrain and predictive street generation, off-road physics, service traffic, fourteen destinations, dynamic weather and radio progression. Reuse these features where they serve the approved image.

D10 keeps the pulled addresses for comparison. D11 reserves the inherited pass obstruction for INK-16A. See the [assignment comparison](01-REPOSITORY-AUDIT.md) and [offline record](09-TESTING-AND-ACCEPTANCE.md). No source or roster changes were made for either result.

## Accepted decisions for Gate A

|Record|Accepted approach|Alternative and reason to revisit|
|---|---|---|
|D01|Make northeast Meridian the pilot. It connects eleven addresses, a pocket garden west of Grand Kohsar Cinema, an eastern channel and the Calder pass with an existing route.|The original clock avenue has strong staging but separates the garden, natural shore and first mountain bend. Revisit if its historic clock must be the only landmark.|
|D02|Use bounded preview records with a physical envelope and a separate logical directory. Keep all occupants and levels. Let the same front basis place clicks, labels and camera.|A tall recessed shaft behind every short arcade avoids a directory change but fills the sky wedge. If one physical storey per logical level is mandatory, prototype a setback test before committing.|
|D03|Keep existing renderer and gameplay owners. Replace selected asset generation and shading together. Use painted structural lines, selective hulls and controlled direct ramps.|A screen-wide edge filter rapidly reveals geometry but marks irrelevant intersections. Only test masked depth/normal assist against documented defects.|
|D04|Keep spatial queries resident. Add local vertical intervals and a deck-height override. Publish visual batches only after geometry and collision revisions agree.|Triangle-mesh collision tied to renderer detail risks inconsistent openings during streaming. Revisit only for precisely measured complex interaction needs.|
|D05|Keep the pulled graph, six curved corridors, role-based traffic, speed costs and three roundabouts. Further street realignment requires a migration plan.|A parallel showcase map makes controlled shots easy but cannot validate live search, mission reachability and transitions.|
|D06|Use a painted wet-road approximation, tinted shadow bands and one local shadow sun. Keep lamp emissions cheap.|Dynamic planar reflections require another scene draw. Reconsider only if P7 fails and a measured budget exists.|
|D07|Use the procedural cm1 Comet GT with a temporary yellow test color. Preserve cm4 as the taxi and all stored paints. Walk with an authored named-joint figure.|Changing vehicle scale to real-world dimensions would alter camera framing, handling expectations and road clearance.|
|D08|Keep quality changes separate from simulation. Preserve existing weather effects on grip, crowds, traffic and audio. Benchmark on target hardware before final cap selection.|Low presets currently also change traffic counts. Hold these constant for rendering comparisons and report actual presets independently.|
|D09|Use the uploaded P5 for the walking composition and a supplementary real flight chase. P8 provides regional intent, with only local roof and shoreline fidelity certified at E.|An invented flight reference or a full map redraw now would make approval ambiguous.|
|D10|Freeze `7d15a3a` assignments for pilot comparisons. Store the old revision as a second audit baseline. Across the three local rosters 73,150 lot IDs changed at the developer-entry level.|If historical associations take precedence, commission a separate occupancy migration before accepting data parity. Keep this out of the visual ticket.|
|D11|Make R16 a Gate D prerequisite. Test the existing pass and Ringway on the same mesh sampling. Maintain separate pre-fix and post-fix controls.|A successful navigation search does not resolve the measured roadbed intersection. Avoid art-only concealment.|
|D12|Extend the existing 144 m worker scheduler. Keep the current material and post effects as a comparison control.|Build a second scheduler only if a measured limitation cannot be resolved in the existing worker. No such evidence is established.|

## Unresolved issues and defaults

|When|Question|Default for review|
|---|---|---|
|A → B|Which hardware defines supported low and standard tiers?|Begin with the user's available hardware and a real constrained device. Record actual GPU and display. No final budgets before browser measurement.|
|B|Will the stock chase camera show enough of the yellow rear?|Compare existing V positions at normal speed. Keep normal field of view. Submit any lens or boom change separately.|
|B → C|Who validates shop type and language?|Use short verified lettering and painted trade symbols. Flag unreviewed Urdu as unfinished.|
|C|Do taller untouched lots behind the pilot spoil the skyline?|Show the reverse and skyline honestly. Require a separate bounded transition decision if needed.|
|Before D|Who owns clearance corrections across the pass, including the two regions beyond the pilot?|Use the evidence in R16. Keep a broader roadbed correction in its own review. Do not expand the artwork to solve it.|
|D|Can both boat footprints clear the seabed and keep the quay framing?|Survey hull extents and sightlines. Move moorings within the channel before requesting terrain work.|
|E|Does direct output match photo mode, legacy and nonpreview surroundings?|Capture mode swaps. If the preview changes the whole view excessively, gate the material transition by location and recheck seams.|
|F → G|How should live data refresh, old destinations and saved replays survive a revised regional plan?|Keep the current assignment behavior through F. Require a versioned migration dry run and explicit compatibility policy before G.|

## Review state

|Gate|State|Next evidence|
|---|---|---|
|A|Accepted · 2026-12-22|D01–D12 govern the lab. Preserve the pulled assignments and separate R16 correction.|
|B|Changes required · 2026-12-22|See the independent review below. Resubmit INK-01…06 with corrected evidence.|
|C|Not started (blocked on Gate B)|Nine-lot street (`INK-07`…`INK-12`)|
|D|Not started · known clearance failure|R16 clearance pass (`INK-16A`) and eleven-lot connected tour|
|E|Not started|Matched lighting, weather and flight|
|F|Not started|Regression and performance packet|
|G|Not authorized|Separate expansion proposal|

## Gate B submission record · 2026-12-21

The original submission is retained as history. The independent review below supersedes its claims of completion. The lab report, runtime files, sources and captures are separate from the approved Gate A package.

- **Gate:** B · Laboratory (`INK-01` through `INK-06`)
- **Base revision:** `7d15a3a`
- **Evidence paths:** `qa/ink/control/` (untouched control captures, checksums, address ledger, R16 trace, 4-tier timings) and `qa/ink/review/gate-b/` (`lab-01..20*.png`, `gate-b-metrics.json`)
- **Tested platform:** Windows 11 (`win32 10.0.26300`), Node `v24.11.1`, Chrome WebGL 2.0 on AMD Radeon Graphics (D3D11)
- **Submitted claims** included seven passing offline checks, the known R16 failure, zero chart error, successful shader and instancing tests, 8 px gutters with zero bleed, clay and lighting captures, DPR 1.5 contours and a 50-tree grove at 7.1 ms p95. See `11-GATE-B-REPORT.md` in the lab submission.
- **Open defects / holds:** Urdu sign lettering held (`pending-native-reviewer`); baseline R16 Calder clearance held for `INK-16A` before Gate D; per-tier GPU budget thresholds pending owner confirmation from `qa/ink/control/control-metrics.json`.
- **Decision at submission** Pending review
- **Date:** 2026-12-21

## Independent review · 2026-12-22

Reviewer · Codex, at the project owner's request. Control · `7d15a3a`. Candidate · local uncommitted Ink work on that base. Evidence · `qa/ink/control/` and `qa/ink/review/gate-b/`. Fixture manifest SHA-256 · `b653ad5222df4bb1d4dd9655d08bbff8f72e72b909c1ea69d01c49b07938ffc9`. The recheck matched all six fixture hashes.

### Gate A · Accepted

I confirm the recorded approval for D01–D12 against [the Gate A contract](09-TESTING-AND-ACCEPTANCE.md). The [approved sheet](approved.png) matches the original file. The art bible translates all eight panels into silhouette, depth, lighting and camera checks. The preview keeps the existing gameplay owners, requires atomic visual and collision changes, and has a rollback per work order.

The boundary is northeast Meridian, nine core lots and two additions, with the west garden beside the cinema and a subordinate clock at (407, −1179). One physical storey may represent multiple logical levels only while every level remains selectable and every identity is preserved. Keep the `7d15a3a` assignments. The [measurement protocol](06-PERFORMANCE-ARCHITECTURE.md) is accepted. Performance limits still depend on route evidence. This decision authorizes INK-01 through INK-06 only.

### Gate B · Changes required

**What passed.** I inspected the submitted frames and reran the development lab in headless Chrome on Windows at 1440 × 900, DPR 1. Normal, typo and legacy URLs stayed off. Slice passed through at the title. Only the lab requested the four Ink textures and mounted its canvas. The arch has a real opening, the low preset retains the basic linework and the sign-board frame shows readable trade lettering. Independently projecting and sampling all 20 centers in `lab-06-atlas-signs.png` and the live signs view gave a maximum channel error of 0 against the allowed 3. The six lighting times rendered with shadows both on and off without a page error. This was a visual check, separate from production performance testing.

**Why approval stops here.** In `lab-03-clay-arch.png` masonry, timber grain and paving patterns survive the gray override. The two arcade returns are hard to distinguish from the back wall. In `lab-08-tree-comparison.png` the near crown has obvious edge-on sprays and the middle crown reads as three faceted masses. During a live tree orbit the neighboring arch moved in front of the trunks. The current shots cannot demonstrate stable contours, unobstructed foliage or believable depth through a turn.

|Work order|Required before the next review|
|---|---|
|INK-01 · Control|The harness takes three 2.5 s forward drives per tier at 720p, drops the frame intervals and records an unexplained HTTP 503. Reproduce on the unchanged control. Identify the failed request and freeze the fixture. Follow 06 for 30 s warm-up, three 60 s repeats per route and tier, both resolutions, raw frames, effective Print scale, shadow changes, probe overhead and GPU timing where available. Agree budgets from that evidence.|
|INK-02 · Isolation|Keep the working mode whitelist. Verify default and preview production builds, full off and passthrough play, and a worker finishing after a session change. Record the active session and resource requests. The title-only check cannot establish gameplay parity.|
|INK-03 · Form and color|In `InkMaterial.ts` neutralize the whole material mask in clay. AO and accent still affect the output. Light the reveals and bracket returns so their geometry reads in gray. In `Lab.tsx` sample the complete signs view after rendering. The hero view contains only 4 centers. Reject missing samples and large errors, retain the measured result and remove the CPU color round-trip as a substitute for pixels. The first shadowed run went from 26 to 27 programs at dusk. Warm variants and verify a fixed count across repeated cycles within each shadow setting.|
|INK-04 · Atlas|The gutter check measures 16 trim bounds, checks sign orientation and counts four leaf regions without inspecting them. A direct base-level edge comparison found 822 of 64,512 gutter pixels in `leaves.png` differed from nearest-edge dilation, including 569 alpha differences. This is a padding discrepancy. Actual mip bleed remains unproven. Verify all sheets and the 2–100 m oblique sweep. Correct compressed masonry along the curb using the published physical repeat sizes.|
|INK-05 · Contours|Submit matched, continuous slow orbits with and without shadows at DPR 1 and 1.5. Include clay, color and the concave opening at 1080p. Keep the test object clear of the other stations. Check line width, corners, seams and split outlines through motion. The original set contains 20 PNG stills and no orbit recording.|
|INK-06 · Canopy|The tree kit builds a shadow proxy but the lab casts from the detailed meshes. Exercise the proxy, compare against the actual wind-driven planting, break up the mid crown and turn edge-on sprays into convincing leaf groups. Show a clear 360° backlit turn, roots and shadow contact. Record single-tree and 50-tree alpha overdraw and shadow costs separately.|

**Verification notes.** TypeScript passed. Targeted ESLint reported one unused `_drop` warning in `ink-baseline.mjs`. Seven of eight offline checks passed. The inherited Calder failure reproduced with 784 affected pilot samples and remains a Gate D prerequisite. The submitted JSON gives 7.4 ms p99 for golden and 7.6 ms for low. The report reverses those values. Keep these short samples separate from route budgets.

**Next decision.** Hold INK-07 until the revised lab packet passes the still and motion review. Keep the original submission for comparison. No street or world expansion is approved.

Record further decisions by appending reviewer, revision, evidence and consequences. Preserve the original sheet and rejected captures. A later generated variation cannot silently replace the approved reference.

---

[Project Ink index](00-MASTER-VISION.md) · [Approval gates](09-TESTING-AND-ACCEPTANCE.md)
