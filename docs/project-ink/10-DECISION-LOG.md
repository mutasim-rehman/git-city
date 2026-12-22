# 10  /  Decision log

## Approved scope

- **Aesthetic selected.** The uploaded [comic sheet](approved.png) governs. Its yellow car, cobalt walker, South Asian arcades and eight scenes identify the study originally called Kite Press, regardless of ordinal. Project Ink is the working project name.
- **Playable proof before scale.** Keep Git City explorable and connected to actual GitHub developers. Preserve custom procedural vehicles. Review ordinary gameplay against the reference before any expansion.
- **Gates A through C accepted.** Keep Gate D, world expansion and public release on hold.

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
|B|Accepted · 2026-12-22|INK-01 through INK-06 passed independent v4 review. See the [lab report](11-GATE-B-REPORT.md).|
|C|Accepted · 2026-12-22|INK-07 through INK-12 pass. See [Gate C report](12-GATE-C-REPORT.md).|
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

## Gate B resubmission record (v2) · 2026-12-22

- **Gate:** B · Laboratory (`INK-01` through `INK-06`) — revised packet preserving original v1 captures in `qa/ink/control/` and `qa/ink/review/gate-b/`
- **Base revision:** `7d15a3a`
- **Evidence paths:** `qa/ink/control-v2/` (default production build check, probe overhead calibration, 30 s warm-up + 3 × 60 s repeats at 1920×1080 & 1280×720, 26 raw frame JSONs, GPU timer queries, Print scale & shadow sizes, offline checks + `ink-mode-session-gate`) and `qa/ink/review/gate-b-v2/` (`isolation-v2.json`, `iso-play-{off,slice}.png`, 1080p stills, `oblique-002m..100m.png`, six 1080p `.webm` continuous orbits + keyframes, `gate-b-v2-metrics.json`), plus `docs/project-ink/sources/atlas-verification.json`
- **Resolved items:**
  - **INK-01:** Eliminated HTTP 503 via clean HTTP 204 on `/api/city/**`; executed full 30 s warm-up + 3 × 60 s repeats across 4 tiers at 1080p and 720p with raw frame dumps, `EXT_disjoint_timer_query_webgl2` GPU timings, Print scale, shadow tracking, and `deltaP50 = 0.0 ms` probe overhead calibration; removed `_drop` lint warning.
  - **INK-02:** Verified default production build forces `off` on all `?ink=` variants; verified full live driving gameplay parity and `0` `/ink/` requests on both `off` and `slice` in preview build; verified stale-worker rejection in both unit test and live 2.5 s delayed-roster city-switch race.
  - **INK-03:** Neutralized all mask channels (`vec4(1,0,0,0)`) in clay mode with directional bounce-fill and deeper 0.92 m modeled arch reveals/counters; replaced CPU swatch fallback with strict pixel-only 20/20 `readPixels` verification (`maxChannelDelta = 0`); pre-warmed night pools and verified constant program count across two full 24h+weather cycles (`shadowsOn: [30]`, `shadowsOff: [35]`).
  - **INK-04:** Dilated 8 px gutters on `leaves.png` and verified 0 RGB/alpha gutter diffs and 0 mip1/mip2/mip3 bleed pixels across all 4 sheets; fixed curb masonry compression using physical-metre tiled geometry + dedicated stone curb lip; captured 2–100 m oblique sweep.
  - **INK-05:** Added stage isolation for unobstructed 360° orbits and recorded matched 1080p `.webm` continuous slow orbits (clay, color, concave shadows ON/OFF at DPR 1 and DPR 1.5).
  - **INK-06:** Exercised `shadowProxy` for single trees and 50-tree grove; compared against actual wind-driven `<Planting>`; upgraded mid crown to 5 scalloped lobes and replaced flat sprays with crossed cupped 3D leaf tufts; recorded isolated 1080p 360° backlit tree orbit and separated 1-tree & 50-tree overdraw/shadow GPU costs.
- **Decision:** Pending principal architect re-review (INK-07 held)
- **Date:** 2026-12-22

## Independent v2 review · 2026-12-22

Codex reviewed the uncommitted candidate on `7d15a3a`. Gate A stands. Gate B requires changes. Keep INK-07 on hold. This decision supersedes the submission claims above.

**INK-05 blocks approval.** Compare [the intact still](../../qa/ink/review/gate-b-v2/lab-04-color-arch.png) with [the first orbit frame](../../qa/ink/review/gate-b-v2/orbits/kf-color-arch-q0.png) and [the recording](../../qa/ink/review/gate-b-v2/orbits/orbit-color-arch-1080p-dpr1.webm). All four saved orientations and video samples at 2.60, 4.35, 6.10 and 7.85 seconds show sky through the walls and ground. Only thin edges and a dark upper box remain. The PNGs rule out video compression as the sole cause. The underlying render failure is still undiagnosed.

1. Reproduce in a fresh isolated arch session. In `recordOrbitVideo`, collect page, shader, context and asset errors on each new page. The ready attribute is unconditional and a fixed delay does not establish a valid render. Confirm the requested state, texture upload and solid coverage before recording and through the turn. Retain failures. Repeat matching clay and color turns.
2. Five videos decode at 1920 × 1080. The DPR 1.5 clip decodes at 1280 × 720 because recording size uses the CSS viewport. Capture the native drawing buffer at 1920 × 1080, verify the decoded size and include the missing DPR 1.5 shadows-off pair. Upscaling cannot verify stroke widths.
3. INK-01 now has 24 one-minute driving traces and two calibration files. Recomputed p95 ranges are 27.4–27.9 ms at 1080p and 14.0–21.0 ms at 720p. The harness runs one driving sequence, continuing from the preceding run. Record comparable starts, inspection, warp and flight traces under 06 before declaring route coverage or agreeing budgets. Separate blocked external telemetry from local errors.

**Verified progress.** Targeted lint and TypeScript passed. The gray override removes painted detail, the curb tiling reads better and the isolated tree is clear of the arch. The v2 records show all 20 chart centers sampled with zero error, no Ink asset requests in off or slice, and successful stale-city rejection. The canopy comparisons measure whole-frame differences. With sprays enabled the grove measured 6.080 ms without shadows and 4.835 ms with shadows. Repeat paired runs to establish spread before attributing a GPU cost to the proxy. Preserve the v2 evidence.

## Gate B resubmission record (v3) · 2026-12-22

- **Gate:** B · Laboratory (`INK-01` through `INK-06`) — v3 resubmission addressing every finding from the 2026-12-22 independent v2 review (Gate A remains staged; prior `control/`, `control-v2/`, `review/gate-b/`, and `review/gate-b-v2/` evidence preserved intact)
- **Base revision:** `7d15a3a`
- **Evidence paths:**
  - `qa/ink/control-v3/` (`control-v3-metrics.json`, `offline-baseline.json`, `fixtures.json`, `24` raw 60 s comparable-start frame series in `raw/`, route screenshots)
  - `qa/ink/review/gate-b-v3/` (`gate-b-v3-metrics.json`, `color-arch-stress-15x.json`, `lab-01..19*.png`, `oblique-002..100m.png`, and `orbits/` containing all 7 native `1920×1080` `.webm` clips + 28 native `1920×1080` cardinal keyframes)
  - Detailed tables & root-cause analysis in [11-GATE-B-REPORT.md](11-GATE-B-REPORT.md)
- **Summary of verified v3 fixes:**
  - **INK-05 color-orbit blocker:** Reproduced and fixed `GL_INVALID_OPERATION (1282)` (`sampler2DShadow` texture/sampler mismatch caused by bare `gl.compile(scene, camera)` before `gl.shadowMap.render()`, dynamic `<Canvas shadows={...}>`, and premature `tex.needsUpdate = true`). Verified `15/15` fresh isolated `color-arch` stress mounts across 0–80 ms PNG jitter (`glError = 0`, `solid = true`). Gated `[data-ink-lab-ready="1"]` on all 4 atlases loaded + `>= 4` clean GL frames and verified pre-/mid-orbit `__inkLabCheckHealth()` with failure retention. Re-recorded matching clay and color 1080p turns (`4/4` solid keyframes, visually inspected).
  - **INK-05 native `1920×1080` DPR 1.5 pair:** Switched orbit recording to `canvas.captureStream(30)` + `MediaRecorder` capturing the native WebGL drawing buffer 1:1 and verified decoded `.webm` `videoWidth === 1920 && videoHeight === 1080` via Chromium `<video>` for all 7 clips, including both `orbit-concave-shadows-on-1080p-dpr15.webm` and the previously missing `orbit-concave-shadows-off-1080p-dpr15.webm`.
  - **INK-03 invariance:** Pre-warmed rain `LineBasicMaterial` via opacity (`0 → 0.42`), restoring `constant: true` across 2 full 24h + weather cycles (`shadowsOn: [28]`, `shadowsOff: [30]`) and `20/20` pixel-only sRGB patches (`maxDelta = 0`).
  - **INK-06 paired canopy GPU runs:** Ran 5 alternating (`ABC`/`CBA`) paired repeats after 8 s warm-up for `single` (spray `+0.060 ms` median, shadow proxy `+0.097 ms` median) and `grove50` (within `~0.4 ms` AMD Radeon iGPU DVFS clock-step variance; frame p50 pinned at `6.9 ms`).
  - **INK-01 comparable-start route coverage:** Recorded 24 × 60 s comparable-start traces (fresh browser context & spawn before every repeat) on the default production build across `drive-boundary-reversal`, `building-inspection`, `map-warp-fast-travel`, and `helicopter-flight` at `1920×1080` (worst p95 `21.5 ms`) and `1280×720` (worst p95 `14.5 ms`), separating blocked external Supabase telemetry (`1,600` + `24`) and stock `PCFSoftShadowMap` deprecation warnings from local errors (`0` local app/HTTP/WebGL errors).
- **Decision:** Pending principal architect independent v3 review (`INK-07` / Gate C remain on hold)
- **Date:** 2026-12-22

## Independent v3 review · 2026-12-22

Codex reviewed the local candidate on `7d15a3a`. Gate A stands. Hold Gate B and INK-07 for two targeted corrections.

**INK-02 · Normal game can stall on departure.** In a fresh Chrome development session at 1280 × 720, load `?ink=off&sandbox=1`, delay only the terrain worker script by four seconds, start the license screen, select Lahore immediately and click Drive from the garage. The [departure screen](../../qa/ink/review/gate-b-v3/recheck/city-switch.png) remained at 35 / 36 through all six five-second checks and offered Retry. The submitted switch test stops at the garage.

In `web/src/app/page.tsx`, the city-dependent layout cleanup changes the shared session token. The pending terrain completion then fails its token check. Its effect has no city dependency, so nothing subscribes again and the layout stays gated. Give the shared terrain operation a lifetime independent of the city layout or resubscribe to the cached terrain promise on city change. Preserve stale layout rejection. Extend the delayed-switch test through live driving in off and slice and verify the selected city and input response.

**INK-05 · Native resolution passes, continuity fails on the first clay recording.** The submitted clay WebM contains 72 encoded frames and a 5,600 ms timestamp gap. The other six have gaps of at most 98 ms. A fresh development run using the submitted capture function reproduced a [6,335 ms gap](../../qa/ink/review/gate-b-v3/recheck/review-0-orbit-clay-arch-1080p-dpr1.webm). The [warmed repeat](../../qa/ink/review/gate-b-v3/recheck/review-2-orbit-clay-arch-1080p-dpr1.webm) produced 242 frames with a 58 ms maximum gap. Warm the recording path, check frame timestamps across the full turn and reject frozen clips even when four independently captured PNGs pass. Submit the continuous replacement with the failed take retained.

**Closed findings.** All seven submitted clips decode at 1920 × 1080. The color orbit retains solid surfaces. Both DPR 1.5 shadow states are present. The packet includes 15 successful mount checks and paired canopy runs. Targeted ESLint and TypeScript passed. All 24 medium-quality route traces cover approximately 60 seconds with zero Ink asset requests. Recomputed worst p95 was 21.5 ms at 1080p and 14.5 ms at 720p. Desktop inspection run 1 contains an 8,027.5 ms interval. Track that control outlier separately before agreeing budgets.

## Gate B resubmission record (v4) · 2026-12-22

- **Gate:** B · Laboratory (`INK-01` through `INK-06`) — v4 resubmission resolving the two targeted blockers from the 2026-12-22 independent v3 review (Gate A remains staged; all prior `control/`, `control-v2/`, `control-v3/`, `review/gate-b/`, `review/gate-b-v2/`, `review/gate-b-v3/`, and `review/gate-b-v3/recheck/` evidence preserved intact)
- **Base revision:** `7d15a3a`
- **Evidence paths:**
  - `qa/ink/review/gate-b-v4/` (`gate-b-v4-metrics.json`, `isolation-gate-b-v4.json`, `default-prod/isolation-default-prod.json`, `iso-delayed-switch-{off,slice}.png`, all 18 lab stills, 5 oblique stills, and `orbits/` with all 7 continuous native `1920×1080` `.webm` clips + 28 keyframes)
  - Retained failed v3 clay clip: `qa/ink/review/gate-b-v3/orbits/orbit-clay-arch-1080p-dpr1.webm` (`72` frames, `5,600 ms` max gap)
  - Full details in [11-GATE-B-REPORT.md](11-GATE-B-REPORT.md)
- **Summary of verified v4 fixes:**
  - **INK-02 city-switch departure stall (`page.tsx`):** Decoupled `terrainSessionToken` (page-level shared terrain lifetime) from `layoutSessionToken` (city-dependent layout cleanup) so switching cities while terrain generation is pending never drops `ready(true)`, while stale city rosters/layout workers remain rejected. Verified by delaying the actual terrain worker chunk (`42593d25ee1ffd34.js`) by 4 s and `/world/islamabad/roster.csv` by 2.5 s, switching to Lahore immediately on the license screen, departing through garage into live driving (no 35/36 stall), verifying `NORTHSTAR / LAHORE` on the live map, and verifying live throttle acceleration (`0 → 19 m/s`, `0` `/ink/` requests) for both `?ink=off` and `?ink=slice` on **both** the preview build (`8,965 ms` / `8,020 ms` departure) and the default production build (`9,460 ms` / `8,547 ms` departure).
  - **INK-05 clay recording continuity (`ink-baseline.mjs`):** Added a `MediaRecorder` warm-up pass (followed by clean orbit-angle reset) and an exact EBML Matroska/WebM packet-timestamp continuity gate (`inspectWebmContinuity`, requiring `encodedFrames >= 160`, `maxFrameGapMs <= 200`, `gapsOver200ms === 0`, with failure artifact retention). Re-recorded all 7 native `1920×1080` clips: replacement `qa/ink/review/gate-b-v4/orbits/orbit-clay-arch-1080p-dpr1.webm` has **`240` encoded frames, `48 ms` max gap, `0` gaps > 200 ms, `7.97 s`, `5.94 MiB`**; all 7 clips range `232–249` frames and `43–104 ms` max gap (`glErr = 0`, `solid = 4/4`, `localErrors = 0`).
  - **Budget outlier note:** Desktop control `building-inspection` run 1 `8,027.5 ms` interval (`qa/ink/control-v3/raw/desktop-1080p-building-inspection-run1.json`) is explicitly tracked separately in [11-GATE-B-REPORT.md](11-GATE-B-REPORT.md) prior to budget agreement.
- **Decision:** Pending principal architect independent v4 review (`INK-07` / Gate C remain on hold)
- **Date:** 2026-12-22

## Independent v4 sign-off · 2026-12-22

**Gate B accepted for the laboratory.** Codex, reviewing at the project owner's request, verified the local candidate against control 7d15a3a. This decision closes the two v3 blockers and supersedes earlier holds. Gate A stands.

- **INK-02.** Terrain preparation keeps its own lifetime across city changes. The roster and layout retain their own cancellation token. In two new Chrome development sessions at 1280 × 720, delaying the terrain worker by four seconds and switching to Lahore during license entry led to live driving within the second five-second check. Throttle reached [17 m/s with Ink off](../../qa/ink/review/gate-b-v4/recheck/city-switch-off.png) and [18 m/s with slice selected](../../qa/ink/review/gate-b-v4/recheck/city-switch-slice.png). The supplied preview and default production logs also show live Lahore, working input and zero Ink asset requests in all four delayed runs.
- **INK-05.** I decoded all seven v4 videos in Chrome, sampled the turns and independently read the WebM packet timestamps. All decode at 1920 × 1080 with 232–249 frames and maximum gaps of 43–104 ms. The [clay turn](../../qa/ink/review/gate-b-v4/orbits/orbit-clay-arch-1080p-dpr1.webm) has 240 frames over 7.972 s, with a maximum gap of 48 ms. The [colored arcade](../../qa/ink/review/gate-b-v4/orbits/orbit-color-arch-1080p-dpr1.webm) retains solid surfaces. Both shadow settings at each DPR and the isolated tree remain readable.
- **Checks and limits.** Targeted ESLint and TypeScript passed independently. Submitted lab measurements show 20 of 20 swatches with zero maximum error and stable program counts of 28 and 30. The production runs are supplied evidence. Final hardware budgets await owner agreement and investigation of the desktop inspection outlier. Urdu lettering awaits native review. R16 remains assigned to INK-16A before Gate D.

The next scope is INK-07 through INK-12, one street. No street work, full-world rollout or performance guarantee follows from this sign-off.

## Gate C submission record · 2026-12-22

- **Gate:** C · Nine-Lot Commercial Street (`INK-07` through `INK-12`) — Gates A and B remain staged untouched; Gate D (`INK-13`+) remains held
- **Base revision:** `7d15a3a` (layered on signed-off Gate A + Gate B v4)
- **Evidence paths:**
  - `qa/ink/review/gate-c/` (`gate-c-metrics.json`, `offline-baseline.json`, `fixtures.json`, `p1-drive-through-1080p.webm`, matched 1080p & 720p `?ink=off` vs `?ink=slice` P1 pairs, reverse/junction/clock/braking stills, `INK-10` clay/color/rear turntables, `INK-09` north & south inspection captures, `INK-08` overflight capture, and `INK-12` showroom captures)
  - Full implementation & test breakdown in [12-GATE-C-REPORT.md](12-GATE-C-REPORT.md)
- **Summary of verified Gate C deliverables:**
  - **INK-07 (`Sites.ts`, `check-ink-sites.mjs`):** Frozen 9-lot Gate C / 11-lot Gate D manifest validated across Islamabad (`149/181` workspaces), Karachi (`200/242`), and Lahore (`251/304`) with zero source mutation, zero pad intrusion, zero cinema plaza overlap, and 3 conflicting clock-base trunks flagged.
  - **INK-08 (`Volumes.ts`, `airspace.ts`, `PostScene.tsx`, `Post.tsx`, `CityCanvas.tsx`):** Interval-aware collision & swept camera clipping verified across all 3 cities (hollow arch passage, brick pier collision, zero phantom roof/spire above replaced lots, 39 m clock registration & `releaseOwner()`, dual-side car exit check, and live Kestrel overflight at `75 m AGL` over originally 208 m slot 297).
  - **INK-09 (`Front.ts`, `WorldWorkspace.tsx`, `Buildings.tsx`, `CityCanvas.tsx`):** Verified outward physical-front inspection on both North (`Meridian · Chinar Works 299`, `+Z`) and South (`Meridian · Chinar Works 301`, `-Z`) rows with band plaques (`F1–F8`, `F9–F15`), logical floor switching, real GitHub project windows, and physical pick/signboard/pulse bounds.
  - **INK-10 (`Arcade.ts`, `Clock.ts`, `Lab.tsx`):** Cubic-Bezier hollow mirrored arches, recessed shops/counters, awnings, signs, teal Jharokhas, shaded portals, watertight rear/side elevations, 39 m Quay Clock Tower, verified in clay & color turntables.
  - **INK-11 (`Street.tsx`, `Fabric.tsx`, `blocks.ts`, `blocks.worker.ts`, `WorldBuildings.tsx`, `scenery.ts`, `Archipelago.tsx`):** Exclusive single visual owner per face with versioned worker ownership filter + stale-reply rejection, split east-west asphalt roadbed, continuous salmon sidewalks, cut-stone curbs, overhead bunting, and `0` Ink asset requests in `?ink=off`.
  - **INK-12 (`Coupe.tsx`, `Coachwork.tsx`, `StreetView.tsx`, `CarShowroom.tsx`, `page.tsx`):** Kite Press `cm1` Comet GT (`#FFCD32`, twin dark stripes, dark rear panel, chrome bumpers, single player hull) shared between showroom and driving with zero `localStorage` or global palette mutation; all 6 cars and 7 stock paints preserved.
- **Open review items / honest limits:** Unchanged stock high-rise towers behind the 9-lot strip and clock remain visible per Gate C boundary (no silent expansion); `p1-drive-through-1080p.webm` recorded 1 streaming-boundary gap (`412 ms`, 268 frames / 9.76 s); budget agreement, control inspection outlier, Urdu native review, and R16 (`INK-16A`) remain tracked separately.
- **Decision:** Pending principal architect independent Gate C review (`INK-13` / Gate D on hold)
- **Date:** 2026-12-22

## Independent Gate C review · 2026-12-22

Codex reviewed the unstaged street on the accepted A/B baseline at `7d15a3a`. **Changes required.** The site checks and TypeScript pass. The ordinary driving comparison still misses the P1 composition. Correct paint selection and complete the interaction and motion evidence described in the [report](12-GATE-C-REPORT.md). Preserve the nine-lot boundary. Gate D remains on hold.

## Gate C resubmission record (v2) · 2026-12-22

- **Gate:** C · Nine-Lot Commercial Street (`INK-07` through `INK-12`) — remediation of all five 2026-12-22 independent review findings while preserving the nine-lot boundary (`x = 0..288, z = -1155`) and prior v1 evidence in `qa/ink/review/gate-c/`
- **Base revision:** `7d15a3a` (staged Gates A + B v4 intact; Gate C remains unstaged; no commits created or pushed)
- **Evidence paths:** `qa/ink/review/gate-c-v2/` (`gate-c-metrics.json`, `offline-baseline.json`, `p1-drive-through-1080p.webm`, matched 1080p & 720p `?ink=off` vs `?ink=slice` P1 pairs, reverse/junction/clock/braking stills, `INK-10` clay/color/rear turntables, `INK-09` 9-lot + project cutaway + outside pick captures, `INK-08` live flight trace & still, and `INK-12` reference + Cobalt garage/live/reload captures) and [12-GATE-C-REPORT.md](12-GATE-C-REPORT.md)
- **Summary of verified v2 corrections:**
  - **P1 composition, street activity & clock silhouette (`Arcade.ts`, `Volumes.ts`, `Clock.ts`, `Street.tsx`, `LivingCrowds.tsx`):** Added sub-tenancy facade splitting, varied bay pitches (`3.65–4.75 m`), 4 distinct upper-story fenestration grammars, staggered single/double-band projecting teal Jharokhas synced 1:1 with raised collision volumes, stepped parapets & chhatri caps, tucked shop-apron bazaar stalls, clean slate asphalt crop, bounded Gate C sidewalk pedestrians via existing `LivingCrowds` (12-agent Kohsar Cinema cohort untouched), and higher-contrast Quay Clock Tower quoins, `r = 2.55 m` luminous dials & bright cream cupola.
  - **INK-12 custom paint persistence (`Coachwork.tsx`, `CarShowroom.tsx`, `StreetView.tsx`):** Restricted `#FFCD32` yellow to untouched reference profiles (`savedPaintOf("cm1") === null`); verified Cobalt (`#465D83`) persists in showroom, live `?ink=slice` driving, and after full page reload, plus 6 cars, 7 paints, 3 finishes, and wear/repair (`12 → 0`).
  - **INK-09 & INK-11 complete fail-loudly coverage (`Sites.ts`, `gate-c-verify.mjs`):** Mapped physical bands over occupied logical floors (`max(w.end)`) so all bands host selectable developers; verified all `9/9` Gate C IDs (`Band 1 → Band B`), shared & highest logical floors, project cutaway round-trip (`AHB_Lite_VIP`), outside unchanged pick (`islamabad-address-khurrumsaleem`, `noInkBandRemap: true`), and both eastbound (`80.1 → 320.16`) and westbound (`304.74 → 114.04`) crossings through `x = 144` and `x = 288`.
  - **INK-08 live flight crossing proof (`CityCanvas.tsx`, `gate-c-verify.mjs`):** Logged 44 continuous 50 ms helicopter telemetry samples (`14` inside slot 297 footprint at `y = 62.53–62.67 m`, strictly between `maxPhysicalY = 18.95 m` and `oldStockHeight = 208 m`) via `NEXT_PUBLIC_RENDER_TEST`-gated probe.
  - **Motion & 720p control (`CityCanvas.tsx`, `gate-c-verify.mjs`):** Removed full-height 1 px border so `<canvas>` and `p1-drive-through-1080p.webm` decode at exact **`1920×1080`** (`382` frames / `14.22 s`, `26.87 fps`, **`maxFrameGapMs = 83 ms`**, **`gapsOver200ms = 0`**, `71` logged position samples); added matched `p1-x055-off-720p.png` (`0` Ink assets) alongside `p1-x055-slice-720p.png`.
  - **Checks:** `check-ink-sites.mjs` (3 cities), `gate-c-verify.mjs` (`0` errors, `0` failures), `ink-baseline.mjs --offline` (8/8 non-R16 pass), ESLint (`0` errors/warnings), `tsc --noEmit` (`0` errors), preview build & clean default production build (`npm run build`) all pass.
- **Decision:** Pending principal architect independent Gate C v2 review (`INK-13` / Gate D remains on hold)
- **Date:** 2026-12-22

## Independent Gate C v2 review

Codex reviewed the unstaged nine-lot candidate against the approved A/B index on 7d15a3a. The revised street composition and five v1 remediation areas show substantial improvement. The remaining issue is visible stock road paint across the new intersection. Retest INK-11 as specified in the [report](12-GATE-C-REPORT.md). Keep the current pilot boundary. No skyline expansion or Gate D work is approved.

## Gate C resubmission record (v3 · INK-11 junction fix) · 2026-12-22

- **Gate:** C · Nine-Lot Commercial Street (`INK-11` focused junction surface ownership fix on accepted v2 street)
- **Base revision:** `7d15a3a` (staged Gates A + B v4 intact at 180 files; Gate C remains unstaged; no commits created or pushed)
- **Evidence paths:** `qa/ink/review/gate-c-v3/` (`gate-c-v3-metrics.json`, `offline-baseline.json`, `p1-drive-through-1080p.webm`, overhead + SW/NE low-orbit captures for all three junctions `x = 0, 144, 288`, chase still `p1-junction-x144-slice-1080p.png`, matched `?ink=off` overhead stock controls) and [12-GATE-C-REPORT.md](12-GATE-C-REPORT.md)
- **Summary of verified v3 correction:**
  - Defined single shared two-axis ownership cutout `INK_GATE_C_STREET_CUTOUT` (`Sites.ts`) matching actual perpendicular street widths (`x = 0` `20 m` `[-10, 10]`, `x = 144` `15 m` `[136.5, 151.5]`, `x = 288` `15 m` `[280.5, 295.5]`, `z ∈ [-1162.5, -1147.5]`).
  - Clipped stock horizontal (`1h-3`) AND perpendicular (`1v0`, `1v1`, `1v2`) road slabs, edge stripes, bike lanes, and center dashes strictly to the apron edges in `scenery.ts` / `Archipelago.tsx`, aligned Ink aprons/spans/curbs flush in `Street.tsx`, and added a 3-city geometric zero-intrusion assertion in `check-ink-sites.mjs`.
  - Verified all 3 junctions overhead and in SW/NE low orbits (zero stray stock markings inside any apron), drove both eastbound (`x = -27.83 → 325.45`, `1920×1080`, `568` frames / `20.23 s`, `maxFrameGapMs = 100 ms`, `0` gaps > 200 ms) and westbound (`x = 315.85 → -21.91`) across all three junctions, confirmed matched `?ink=off` stock controls (`0` Ink assets), and passed ESLint (`0` errors/warnings), `tsc --noEmit`, 3-city `check-ink-sites.mjs`, `ink-baseline.mjs --offline`, preview build, and clean default production build (`npm run build`).
- **Decision:** Pending principal architect independent Gate C v3 review (`INK-13` / Gate D remains on hold)
- **Date:** 2026-12-22

## Independent Gate C v3 sign-off · 2026-12-22

Codex accepts INK-07 through INK-12 for the nine-lot street and Quay Clock Tower on the local candidate based on 7d15a3a. The [junction review](12-GATE-C-REPORT.md) closes the remaining INK-11 finding. Earlier holds on Gate C are superseded. Keep the surrounding skyline unchanged. Hold INK-13 and retain the R16 clearance prerequisite for Gate D.

Record further decisions by appending reviewer, revision, evidence and consequences. Preserve the original sheet and rejected captures. A later generated variation cannot silently replace the approved reference.

---

[Project Ink index](00-MASTER-VISION.md) · [Approval gates](09-TESTING-AND-ACCEPTANCE.md)
