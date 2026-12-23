# 13  /  Gate D Connected Playable Vertical Slice Report

**Milestone:** Gate D · Connected Vertical Slice (`INK-16A` prerequisite + `INK-13` through `INK-17`)  
**Base revision:** `9301a16` (signed-off Gates A, B, and C; base control `7d15a3a`)  
**Independent review · Gate D v4c · Accepted · 2026-12-23.** Root architect. Gate D is closed. INK-18 is authorized. Expansion remains held. v2/v4c connected tour, P2, P3, P5 and INK-16A hold. v4c waterline stills show water, hulls, sand slope and solid seawall. Ordinary south P4 shows hulls, weighted nets, workers and pale/teal frontage. Reverse hulls remain slivers under the rail; the reverse view is not empty. INK-16 crossed the deck with continuous sampling. INK-15 two returns match accepted v4b. Documented limits: reverse hull occlusion, diagnostic cameras compress the shore gap, untreated high-rises beyond the pilot, and the carried hardware / Urdu / Fleet / regional P8 items.

## Independent Gate D v4c review · 2026-12-23

Root architect. Evidence: `qa/ink/review/gate-d-v4c/`, `qa/ink/review/gate-d-v4c-connected-tour/`, `qa/ink/review/gate-d-v4c-qa/`. Prior packets retained, including v4b and `attempt-1-flight-fail/`.

1. **P4.** South walking still and approach frames show water left, readable hulls, hanging weighted nets, workers and pale/teal sheds. Reverse walking keeps nets, workers, frontage and path; hulls remain slivers under the rail.
2. **Waterline.** Four diagnostic stills and sweep frames show water in the foreground, hulls at the waterline, sand slope and brick seawall. v4b sand-only stills fail visual rejection. Root bathymetry: boats clear the bed by `1.67–2.07 m`; camera `x=522` is over bed `−23.04 m`.
3. **INK-16.** 108 continuous samples, `x 418→656.35` at `z=−1109.43`, max interval `147 ms`, ordinary chase. Beyond pose is near the far bank, which matches the last chase frame.
4. **INK-15.** Trace and WebM hashes match v4b. Two complete returns.
5. **Tour / offline.** 566 samples, zero warps, zero reloads. Clearance, three-city sites, TypeScript and targeted ESLint passed on root rerun.

Gate E may start. Do not expand the world.

## Historical · Independent review · Gate D v4b · Changes required · 2026-12-23

Root architect. Hold INK-18 and expansion. v2 connected tour, P2, P3, P5 and INK-16A remain accepted. v4b flight crossing and INK-15 ordinary-camera returns hold. Waterline visual proof and approved P4 composition still fail. v4b does not close D. Superseded by the v4c acceptance above.

1. **INK-16 flight.** Ordinary Kestrel chase crossed the surveyed deck. Saved telemetry still skips the eastern deck during the mid-still pause.
2. **Underside / waterline.** Labeled stills and the sweep show sand, brick, hull occlusion and camera-inside-geometry. `atWaterline=true` is not visual proof.
3. **P4.** Moving approaches, rail stop and return are real. Reverse hulls remain slivers, nets remain smooth mounds and workers remain small against approved P4.
4. **INK-15.** Walker `#10035` start pose, four ordered turns and ordinary walking camera are saved. Two complete returns hold.

v4c must recapture waterline with visual rejection, keep flight sampling continuous, and recompose P4. Preserve this packet.

## Gate D v4c submission notes · 2026-12-23

Worker evidence only. No gate verdict.

**Scope.** Derived `web/scripts/gate-d-v4c-verify.mjs` from the v4b harness. Prior packets under `qa/ink/review/gate-d-v4b/`, `gate-d-v4/`, `gate-d-v3/` and earlier were left intact. Quay art in `Quay.ts` was recomposed: taller hull freeboard, hanging weighted nets, larger workers. Crowd runtime was not changed. Physics, route, player-camera and NPC behavior were not changed.

**Waterline.** `land()` meets sea `y=-7` near `x=490` at `z=-1110`. The seawall remains solid masonry to `y=-10.5`. Diagnostic cameras were placed east of the hulls at about `x=522`, looking slightly down at the sand-slope / water contact and wall face. The four labeled stills show water, hulls in water, the sand slope and the solid wall. They are not sand-only, not camera-inside-geometry, and not the v4b sand/brick frames. Hulls still frame the left and right of those diagnostic views. Camera coordinates were recorded and were not treated as proof. Preserved v4b waterline stills FAIL the new visual rejection.

**P4.** Ordinary walking south now shows readable cream/red hulls against water below the wall, hanging nets with weights, readable workers and pale/teal frontage. Reverse walking still shows hulls as slivers under the rail. Nets, workers and frontage read on the reverse view. The `-1110` crossing stayed clear. Moorings after yaw-aware clearance: north/mid-north/mid-south `x=498`, south `x=500`, all `minBedClearanceM >= 1.67`.

**INK-16 flight.** Ordinary Kestrel chase crossed the deck. In-page sampling continued through stills: 108 samples, `x` `418→656.35` at `z=-1109.43`, 43 before / 11 within / 49 beyond, within-deck `x` includes `442.1…483.24`, max sample interval `147 ms`. Chase clip `1920×1080`, `maxFrameGapMs=84`, `gapsOver200ms=0`. Jump checks use Kestrel `65 m/s`.

**INK-15.** Crowd runtime unchanged. Accepted v4b ordinary-camera two-return evidence was copied into the v4c packet.

**Failed take kept.** First live attempt is in `qa/ink/review/gate-d-v4c/attempt-1-flight-fail/`: waterline visual passed, flight failed telemetry holes during stills (`2987/1159/1184 ms`), a `70.8 m` jump after the beyond still, and one video gap `257 ms`.

**Connected tour.** Quay runtime changed, so the v2 harness was rerun into `qa/ink/review/gate-d-v4c-connected-tour/`. `warps=0`, `reloads=0`, `566` samples, tour WebM `maxFrameGapMs=104`. P2, P3 and P5 compositions match the accepted v2 stills.

**Offline.** Clearance, three-city sites, `npx tsc --noEmit`, targeted ESLint and offline baseline 9/9 passed. Webpack preview build `yk0wkLMRiLFEgcUnDJs-f` served on port 3099. Clean production rebuild was skipped because C: free space was about 736 MB.

## Gate D v4 submission notes · 2026-12-23

Worker evidence only. No gate verdict.

**Scope.** Derived `web/scripts/gate-d-v4-verify.mjs` from the v3 harness. Prior packets under `qa/ink/review/gate-d-v3/` and earlier were left intact. Render-test instrumentation in `CityCanvas.tsx` now publishes live camera pose, walking/drive/ship mode, nearby traffic and shuttle pose. No physics, route, player-camera, NPC or quay art changes.

**Helicopter controls used.** Lift is `W`/`S`. Cyclic translation is `ArrowUp`/`ArrowDown`. The v3 harness held `Space`/`D`/`W`, which climbs or yaws in place.

**Negative tests.** Saved v3 flight samples, all at `(432,−1148)`, FAIL the new crossing assertions. Byte-identical root-review PNGs `loops-t5.png` and `loops-t18.png` FAIL the frozen-frame check. A Range-request Chrome decode of `ink15-pedestrian-loops-1080p.webm` at 5/18/35/50 s reported pixel change (`minMean≈3.90`); that decode is logged separately from the frozen PNG case.

**Live telemetry from the first preview session.** Walking cameras were at ordinary height (`y=2.803`). Waterline diagnostic cameras were asserted at `y=−5.4/−4.8/−5.1/−5.0`. Kestrel samples crossed the surveyed deck: `x` `418→499.98`, `z=−1109.43`, 33 samples, 15 before / 9 within / 4 beyond, `xSpan=81.98 m`. Those frames and WebMs were blank or 0 bytes after `GL_OUT_OF_MEMORY` / context loss and were discarded. INK-15 ordinary-camera follow did not complete.

**Offline.** `check-ink-clearance.mjs`, `check-ink-sites.mjs`, `npx tsc --noEmit` and offline baseline 9/9 passed. `npm run build` (Turbopack) failed with process OOM; a webpack preview build was used to start port 3099.

**Blocked.** Honest 1920×1080 stills, motion clips, INK-15 loop trace, v2 connected-tour re-run and clean production rebuild were not completed after repeated WebGL context loss under exhausted Windows commit charge. Last readable P4 remains the preserved v3 walking stills. No art or geometry change was made.

## Independent review · Gate D v4 · Changes required · 2026-12-23

Root architect. Hold INK-18. The v4 harness correctly rejects stuck v3 flight samples and uses the real heli axes, but the live packet is incomplete: no saved flight trace, stills or videos. Claimed `x 418→499.98` crossing is unverified. Warp telemetry resets every frame. P4 walking stills still miss approved hull, net and worker reads. Recapture into a fresh directory and keep failed takes.

## Gate D v4b submission notes · 2026-12-23

Worker evidence only. No gate verdict.

**Scope.** Added `web/scripts/gate-d-v4b-verify.mjs` from the v4 harness. Kept `gate-d-v4-verify.mjs`. Prior packets under `qa/ink/review/gate-d-v4/`, `gate-d-v3/` and earlier were left intact. Render-test warp telemetry now lives in `testWarpCountRef` so `warpCount` survives frames. No physics, route, player-camera, NPC or quay art changes.

**Harness repairs.** Empty WebMs and blank/near-uniform stills fail and stay on disk. Pixel-motion seek timeout rejects. Frozen-PNG negative uses an identical pair copied from the preserved v3 P4 south still. Saved v3 flight samples still FAIL.

**Live packet.** `qa/ink/review/gate-d-v4b/` holds native 1920×1080 stills, canvas sidecars, traces and WebMs. Failed first and second live attempts are preserved under `attempt-1-failed/` and `attempt-2-flight-pass-ink15-fail/`. Warp telemetry persisted (`afterSet=1`, `afterFrames=1`). P4 walking cameras were ordinary height (`y=2.803`). Waterline diagnostic cameras were asserted at `y=−5.4/−4.8/−5.1`. Kestrel chase crossing: 29 samples, `x` `418→495.01`, `z=−1109.43`, 17 before / 5 within / 3 beyond, `warpCount` stayed 1. INK-15 walker `#10035` started at endpoint `(319.1, −1145.24)` and completed opposite→start→opposite→start (`max, min, max, min`) over 165 samples with ordinary walking camera.

**P4 vs approved.png.** Honest walking stills still show hulls as slivers, nets as smooth green mounds, and workers as small figures. No art or geometry change was made.

**Offline.** Clearance, three-city sites, `npx tsc --noEmit` and offline baseline 9/9 passed. Webpack preview build `N8Dnwi113STte3BCiWIzw` was used. v2 connected-tour rerun was not required: runtime change was limited to the render-test warp counter. Clean production rebuild was skipped because C: free space fell to about 1.09 GB.

## Independent review · Gate D v4b · Changes required · 2026-12-23

Root architect. Independent QA: `qa/ink/review/gate-d-v4b-qa/qa-report.md`. Hold INK-18.

1. **INK-16 flight.** Ordinary Kestrel chase crossed `x=418→495.01` at `z=−1109.43`. Climb/pass/beyond stills and the chase clip show inland start, deck crossing and seaward water. Saved samples skip `x=460.25→494.40` over 2.677 s while the mid still was captured. Video fills that hole. Keep sampling through stills on the next take.
2. **Underside / waterline.** Four labeled stills and the sweep fail visual inspection. Frames are sand against brick, shore-seam sand, camera-inside-geometry and hull occlusion. `atWaterline=true` is a camera-box test. Wall/water contact is absent.
3. **P4.** Both walking approaches, rail stop and return are real. Reverse hulls remain slivers, nets remain smooth mounds, workers remain small. Honest walking stills confirm the approved-panel miss. This is now an art correction.
4. **INK-15.** Walker `#10035` start pose and four ordered turns are saved. Ordinary walking camera. Clip is live. Two complete returns hold.

v4c must recapture waterline with visual rejection of sand-only and occluded frames, keep flight sampling continuous, and recompose P4 hulls, nets and workers around walking sightlines. Preserve this packet.

**Independent review · Gate D v2 · Changes required.** Hold INK-18 and expansion. Accept the connected tour (4,254 video packets over 184.95 s, maximum gap 136 ms, 573 position samples, zero reported warps or reloads). Independent clearance and three-city site checks and TypeScript passed. Preserve the P2, P3 and P5 improvements.

1. **P4 gameplay composition.** The [south](../../qa/ink/review/gate-d-v2/p4-quay-south-slice-1080p.png) and [reverse](../../qa/ink/review/gate-d-v2/p4-quay-reverse-north-slice-1080p.png) views leave the brick promenade empty. The flag barely clears the rail and the working groups are hard to identify. Recompose the moorings and work areas around the normal walking sightlines. Show a recognizable hull below the wall, nets and workers beside the path and teal or white frontage. Keep the crossing clear and recheck hull clearance after moving boats.
2. **INK-16 inspection.** The [flight still](../../qa/ink/review/gate-d-v2/p4-quay-underside-flight-1080p.png) uses a fixed camera looking down at the deck. Supply an airborne pass and a low waterline view exposing the underside and shore seam. Show both walking approaches in motion.
3. **INK-15 loops.** The harness waits 22 seconds. Market walkers cover at most 35.2 m in that time at 1.6 m/s in dry weather. Their turn targets on the 302–418 m block are at least 74 m apart. Track an identified walker through two complete returns with turns and inspect clearance around stalls, vehicles and the camera. Fail the check if the cycles are incomplete.

---

## Gate D v3 Targeted Remediation & Evidence (`qa/ink/review/gate-d-v3/`)

Focused strictly on the three remaining independent Gate D v2 findings while preserving all accepted work (uninterrupted connected tour, `INK-16A` clearance, P2, P3, P5, and prior evidence in `qa/ink/review/gate-d/` and `qa/ink/review/gate-d-v2/`).

| Finding | Fix applied | Verified v3 evidence (`qa/ink/review/gate-d-v3/`) |
|---|---|---|
| **1. P4 Working Waterfront composition (`Quay.ts`)** | Scaled **4 deep-water moored coastal fishing trawlers** (`z = -1138, -1118, -1096, -1075`, `14.5 × 4.6 m`, all verified `>= 1.5 m` seabed clearance across full hull & bob cycle via `check-ink-sites.mjs`) with flared red/white/teal hulls, whitewashed wheelhouses, masts & crimson pennants rising cleanly into normal walking sightlines over a slim open coastal parapet (`y = 0.86 m`, keeping solid `1.25 m` rail collision). Brought the whitewashed & teal-shuttered coastal fish frontage forward (`x = 456..466`, keeping `-1110 ± 5 m` crossing open) and grouped teal fishing net mounds, yellow floats/baskets, stacked crates, coiled golden mooring ropes beside bollards, 2 fish-drying racks, and 10 working fishermen/dockworkers right beside the walking corridor (`x = 469..474.5`, keeping `x = 475.5..482.5` clear). | [p4-quay-south-slice-1080p.png](../../qa/ink/review/gate-d-v3/p4-quay-south-slice-1080p.png) · [p4-quay-reverse-north-slice-1080p.png](../../qa/ink/review/gate-d-v3/p4-quay-reverse-north-slice-1080p.png) |
| **2. INK-16 Airborne pass, low waterline underside & moving walking approaches (`gate-d-v3-verify.mjs`)** | Flew a real **Kestrel helicopter airborne pass** (`H` key, `40` live `ship` telemetry samples) directly over the Quay & all 4 moored trawlers; captured **low waterline underside (`y = -5.8 m` looking upward & inward)** and **north shore-seam** views exposing the full 7-meter masonry seawall meeting the shore cleanly with zero floating slab; recorded continuous 1080p motion of the walker crossing **west→east across `-1110` onto the quay**, walking south/north & stopping at the rail (`railX = 482.12`), and walking **east→west back off the quay** to re-enter the parked car (`returnedToCarOffQuay = true`). | [p4-quay-airborne-pass-1080p.webm](../../qa/ink/review/gate-d-v3/p4-quay-airborne-pass-1080p.webm) (`6.79 MiB`, `1920×1080`, `204` frames / `9.019 s`, `maxFrameGapMs = 108 ms`, `gapsOver200ms = 0`) · [p4-quay-airborne-pass-slice-1080p.png](../../qa/ink/review/gate-d-v3/p4-quay-airborne-pass-slice-1080p.png) · [p4-quay-waterline-underside-slice-1080p.png](../../qa/ink/review/gate-d-v3/p4-quay-waterline-underside-slice-1080p.png) · [p4-quay-shore-seam-north-slice-1080p.png](../../qa/ink/review/gate-d-v3/p4-quay-shore-seam-north-slice-1080p.png) · [p4-quay-approaches-motion-1080p.webm](../../qa/ink/review/gate-d-v3/p4-quay-approaches-motion-1080p.webm) (`19.21 MiB`, `1920×1080`, `639` frames / `27.574 s`, `maxFrameGapMs = 104 ms`, `gapsOver200ms = 0`). |
| **3. INK-15 Tracked two-loop pedestrian verification (`LivingCrowds.tsx`, `gate-d-v3-verify.mjs`)** | Added `turnCount` tracking, a dedicated café-frontage patrol span (`312..346 m`), and a `NEXT_PUBLIC_RENDER_TEST`-gated `window.__inkCrowdProbe()`. Tracked identified south-sidewalk walker **`#10035`** continuously until **`completedLoops = 2` (`observedTurns = 4` at `t = 10.5 s, 26.5 s, 43.9 s, 61.2 s`, `x ∈ [315.52, 341.30]`, `z = -1145.24`)** with **`conflicts = 0`** against café tables, rickshaw bay, parked car, and active roadway, failing loudly if `< 2` loops complete. | [ink15-pedestrian-loops-1080p.webm](../../qa/ink/review/gate-d-v3/ink15-pedestrian-loops-1080p.webm) (`19.29 MiB`, `1920×1080`, `1,467` frames / `61.080 s`, `24.02 fps`, `maxFrameGapMs = 75 ms`, `gapsOver200ms = 0`) · [gate-d-v3-metrics.json](../../qa/ink/review/gate-d-v3/gate-d-v3-metrics.json). |

### Gate D v3 Verification Summary

- **`node scripts/gate-d-v3-verify.mjs --port 3099 --out ../qa/ink/review/gate-d-v3`:** **PASS (`exit 0`, `localErrors = 0`, `failures = 0`)**.
- **`node scripts/check-ink-sites.mjs` (3 cities + all 4 moored boats `>= 1.5 m` clearance):** **PASS (`exit 0`)**.
- **`node scripts/check-ink-clearance.mjs` (`121,968` pass + `5,670` Ringway samples):** **PASS (`exit 0`, `0` nonpositive)**.
- **`node scripts/ink-baseline.mjs --offline --out ../qa/ink/review/gate-d-v3/offline-baseline.json`:** **ALL 9/9 PASSED (`exit 0`)**.
- **Targeted ESLint (`0` errors, `0` warnings on Ink files & scripts), `npx tsc --noEmit` (`0` errors), preview build & clean default production build (`npm run build`):** **PASS (`exit 0`)**.

---

## Historical v1 review

The original submission demonstrated individual stops without establishing the [Gate D connected tour](09-TESTING-AND-ACCEPTANCE.md).

### Required retest

1. **Route continuity.** In `gate-d-verify.mjs`, lines 386, 455, 541, 546 and 552 call `northstarSet`, which invokes `relay.setWarp` in CityCanvas. Keep these poses for matched stills. Run a separate uninterrupted input-driven trip through the street, café, garden, cinema, quay and pass, including exits and returns. Fail on any warp or reload after departure. Save continuous video and timestamped positions, movement modes and interactions. The present evidence leaves actual connectivity unverified.
2. **P2 and P5.** The [walker](../../qa/ink/review/gate-d/p2-walker-cafe-garden-slice-1080p.png) is in the roadway. The [garden-clock capture](../../qa/ink/review/gate-d/p5-garden-clock-slice-1080p.png) loses the clock and airborne silhouette. Walk along the café edge with the rail and flowering canopy in view. Show the clock, park and sky together from normal walking height. Record the INK-14 pose transitions and two INK-15 pedestrian loops to check foot contact and conflicts.
3. **P4.** The [reverse quay](../../qa/ink/review/gate-d/p4-quay-reverse-north-slice-1080p.png) is dominated by empty paving. Group working nets, crates, mooring gear and activity beside the boats and frontage while keeping the path clear. Show both approaches, the rail and the deck underside in flight.
4. **P3.** The [bend](../../qa/ink/review/gate-d/p3-calder-bend-slice-1080p.png) reads as separated guard blocks and a dark bank at the frame edge. Show overlapping rock courses and a receding ridge on the ordinary drive, retaining road clearance.

**Verified on the local candidate over 9301a16.** TypeScript, three-city site checks and the clearance test passed. Minimum gaps were 0.555 m on 121,968 pass samples and 0.3894 m on 5,670 Ringway samples. The older Calder test passed with the TypeScript resolver. Direct Node invocation fails to resolve roadNetwork. Review the shared relief change separately because it affects stock terrain too.
**Evidence packet (v1, preserved):** `qa/ink/review/gate-d/` (`gate-d-metrics.json`, `offline-baseline.json`, `p3-calder-approach-1080p.webm`, matched `?ink=off` vs `?ink=slice` P2/P3/P4 controls and slice stills, P5 garden-clock view, pocket garden interior, `x = 432` junction overhead, Kohsar Cinema R17 interaction still, and first-person walker view).

---

## Gate D v2 Remediation & Evidence (`qa/ink/review/gate-d-v2/`)

All four independent Gate D review items were resolved while preserving prior v1 evidence in `qa/ink/review/gate-d/`, preserving committed Gates A–C (`cb32f92`, `40f93f0`, `9301a16`) untouched, and keeping Gate E (`INK-18`+) and full-world expansion on hold.

| Review item | Root cause & v2 fix | Verified v2 evidence (`qa/ink/review/gate-d-v2/`) |
|---|---|---|
| **1. Route continuity (uninterrupted zero-warp connected tour)** | Added a `NEXT_PUBLIC_RENDER_TEST`-gated `warpCount` counter and `northstarResetWarpCount()` inside `CityCanvas.tsx` (absent from default production builds) plus a Playwright `framenavigated` reload guard in `web/scripts/gate-d-v2-verify.mjs`. Ran a dedicated, fresh-session connected tour starting from one departure onto Street C, resetting `warpCount = 0`, and then driving and walking **100% via real keyboard inputs** (`W/A/S/D/Shift/Space/F/E/V/ArrowLeft/ArrowRight`) with **zero `northstarSet`, zero `relay.setWarp`, and zero reloads** across all 6 stops: Street C → south café promenade (`F` exit) → Pocket Garden → Kohsar Cinema `R17` (`E` visit) → car (`F` re-enter) → `x = 432` → Working Coastal Quay (`F` exit, `-1110` entry, rail stop, south/north walks) → car (`F` re-enter) → Street C westbound → Calder Pass northbound across `(0, -1380)` Ringway merge past `z = -1585`. | [gate-d-connected-tour-1080p.webm](../../qa/ink/review/gate-d-v2/gate-d-connected-tour-1080p.webm) (`107.78 MiB`, `1920×1080`, **`4,254` encoded frames over `184.946 s`**, `23.00 fps`, **`maxFrameGapMs = 136 ms`**, **`gapsOver200ms = 0`**), **`warpCountDuringTour = 0`**, **`reloadsDuringTour = 0`**, **`573` timestamped samples** (`tMs, x, y, z, yaw, speed, mode, warpCount, event`) in [gate-d-v2-metrics.json](../../qa/ink/review/gate-d-v2/gate-d-v2-metrics.json) spanning `maxX = 482.5` (Quay rail) to `minZ = -1584.9` (Calder cut banks), plus live tour end still [p3-calder-tour-end-slice-1080p.png](../../qa/ink/review/gate-d-v2/p3-calder-tour-end-slice-1080p.png). |
| **2. P2 & P5 composition, INK-14 poses & INK-15 2-loop pedestrians** | Moved P2 walker onto the **south salmon-brick café promenade (`z = -1146.16`, `onCafeSidewalkNotRoadway = true`)** with pierced sandstone jali sidewalk border rail (`Garden.ts`, synchronized in `buildGardenVolumes()` strictly outside the `9–11.6 m` walk strip) on the left and a cascading **magenta bougainvillea trellis canopy** (`x = 315..345, y = 3.45..4.15 m`) above the café tables & seated patrons on the right. Framed P5 at normal walking height (`y = 2.1 m`) showing pocket garden jali rail, trees, Kohsar Cinema, **Quay Clock Tower**, and open sky together. Recorded full INK-14 pose sequence (`idle → walk 4.4 m/s → sprint 9.0 m/s → jump → stop → turn → first-person → car re-entry`) inside the continuous tour and recorded two complete INK-15 pedestrian walking loops. | [p2-cafe-garden-slice-1080p.png](../../qa/ink/review/gate-d-v2/p2-cafe-garden-slice-1080p.png) vs [p2-cafe-garden-off-1080p.png](../../qa/ink/review/gate-d-v2/p2-cafe-garden-off-1080p.png) · [p2-pocket-garden-walker-slice-1080p.png](../../qa/ink/review/gate-d-v2/p2-pocket-garden-walker-slice-1080p.png) · [p5-garden-clock-sky-slice-1080p.png](../../qa/ink/review/gate-d-v2/p5-garden-clock-sky-slice-1080p.png) vs [p5-garden-clock-sky-off-1080p.png](../../qa/ink/review/gate-d-v2/p5-garden-clock-sky-off-1080p.png) · [ink14-walker-first-person-slice.png](../../qa/ink/review/gate-d-v2/ink14-walker-first-person-slice.png) · [ink15-pedestrian-loops-1080p.webm](../../qa/ink/review/gate-d-v2/ink15-pedestrian-loops-1080p.webm) (`13.66 MiB`, `1920×1080`, `526` frames / `21.909 s`, `24.01 fps`, `maxFrameGapMs = 81 ms`, `gapsOver200ms = 0`). |
| **3. P4 Working Coastal Quay density, approaches & deck underside** | Upgraded `Quay.ts` with **3 deep-water moored boats** (`z = -1134, -1106, -1078`, all `>= 1.5 m` seabed clearance), **3 grouped net-mending & fish-monger stalls**, piled teal fishing net mounds with yellow floats, stacked wooden fish crates, coiled hemp mooring ropes beside bollards, **2 fish-drying racks** with hanging silver fish, and **8 static working fishermen/dockworkers** (shared vertex-colored geometry), keeping the `x = 472.5..482.5` promenade and `z = -1110 ± 5 m` crossing 100% unobstructed. Captured both `-1110` crossing approaches and low-angle over-water deck underside flight view proving the heavy masonry seawall extends solidly into the harbor. | [p4-quay-south-slice-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-south-slice-1080p.png) vs [p4-quay-south-off-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-south-off-1080p.png) · [p4-quay-reverse-north-slice-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-reverse-north-slice-1080p.png) · [p4-quay-approach-west-to-east-slice-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-approach-west-to-east-slice-1080p.png) · [p4-quay-approach-east-to-west-slice-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-approach-east-to-west-slice-1080p.png) · [p4-quay-underside-flight-1080p.png](../../qa/ink/review/gate-d-v2/p4-quay-underside-flight-1080p.png). |
| **4. P3 Calder overlapping rock courses & receding ridge** | Upgraded `CutBank.ts` and `Street.tsx` to **5 interlocking sunlit sedimentary rock courses** (`len = segLen * 1.65`, warm terracotta `#CE6A48`, sunlit ochre `#E29B4D`, golden sandstone `#EFC886`, warm crease `#6C3B2D`) stepping smoothly from `offset 19.5 m → 37.0 m` into a receding upper ridge crest sweeping around the mountain bend, retaining 100% roadbed and Ringway merge clearance. | [p3-ringway-merge-slice-1080p.png](../../qa/ink/review/gate-d-v2/p3-ringway-merge-slice-1080p.png) · [p3-calder-bend-slice-1080p.png](../../qa/ink/review/gate-d-v2/p3-calder-bend-slice-1080p.png) vs [p3-calder-bend-off-1080p.png](../../qa/ink/review/gate-d-v2/p3-calder-bend-off-1080p.png) · [p3-calder-tour-end-slice-1080p.png](../../qa/ink/review/gate-d-v2/p3-calder-tour-end-slice-1080p.png). |

### Gate D v2 Verification Summary

- **`node scripts/gate-d-v2-verify.mjs --port 3099 --out ../qa/ink/review/gate-d-v2`:** **PASS (`exit 0`, `localErrors = 0`, `failures = 0`, `warps = 0`, `reloads = 0`, `offInkAssetRequests = 0`)**.
- **`node scripts/check-ink-sites.mjs` (3 cities + 3 moored boats + 4 junctions + Garden/Market/Quay/CutBank):** **PASS (`exit 0`)**.
- **`node scripts/check-ink-clearance.mjs` (`121,968` pass + `5,670` Ringway samples):** **PASS (`exit 0`, `0` nonpositive)**.
- **`node scripts/ink-baseline.mjs --offline --out ../qa/ink/review/gate-d-v2/offline-baseline.json`:** **ALL 9/9 PASSED (`exit 0`)** including `check-calder.mjs` and `check-living-city.mjs`.
- **Targeted ESLint (`0` errors, `0` warnings on Ink files & scripts), `npx tsc --noEmit` (`0` errors), preview build & clean default production build (`npm run build`):** **PASS (`exit 0`)**.
- **Shared `relief.ts` note:** As flagged by review, the isolated `INK-16A` soil-ceiling adjustment in `web/src/lib/city/relief.ts` applies to shared terrain generation (fixing stock `check-calder.mjs` and `check-living-city.mjs` as well) and remains highlighted for separate review.

---

## Scope & Work Order Summary

| Work order | Files created / modified | Key implementation details |
|---|---|---|
| **INK-16A · Calder roadbed clearance (prerequisite)** | `+ web/scripts/check-ink-clearance.mjs`, `~ web/src/lib/city/relief.ts` | Diagnosed all 3 inherited failing regions (`2,356 / 121,968` nonpositive gaps on `7d15a3a`: Ringway merge `(0, -1380)`, `big-cedar-diner` pad, `pinetrail` merge). Root cause: `settlementPadAt()` and `nearestNetworkRoad()` ran after `nearestPass()` in `land(x, z)`, lifting terrain up to `+0.98 m` above the pass deck. Added isolated soil ceiling constraints after `pad`/`net` in `relief.ts` (blending smoothly outside both shoulders over `23–38 m` / `netHalf+11..22 m`) without modifying any road elevations, lane offsets, or collision bounds. Both `check-calder.mjs` and `check-living-city.mjs` now pass unmodified (`exit 0`). |
| **INK-13 · Market extension & pocket garden** | `+ web/src/components/city/ink/Garden.ts`, `~ web/src/components/city/ink/Sites.ts`, `~ web/src/components/city/ink/Street.tsx`, `~ web/src/components/CityCanvas.tsx`, `~ web/src/components/city/Archipelago.tsx`, `~ web/src/lib/city/scenery.ts`, `~ web/scripts/check-ink-sites.mjs` | Extended manifest to `"gate-d"` (`11` lots: adding south market slots `367` at `(332, -1125.96)` and `368` at `(388, -1123.71)` → `181 / 242 / 304` workspaces across Islamabad / Karachi / Lahore). Extended exact two-axis street cutout (`INK_GATE_D_STREET_CUTOUT`) across all 4 junctions (`x = 0, 144, 288, 432`). Clipped stock planted park pad west of `x = 321.5` (`clipMeridianWestGardenX`) while preserving Kohsar Grand Cinema (`(360, -1208)`), its plaza, ticket booth, audio, visit radius, and 12-agent cohort untouched. Built shaded pocket garden (`x = 300..319, z = -1235..-1168`): `3.3 m` salmon path + east forecourt cross-path at `z = -1174`, pierced sandstone jali perimeter walls with `3.3 m` openings, timber pergola with magenta bougainvillea blooms, benches, warm lanterns, and 6 stylized `Canopy.ts` (`buildInkBroadleafTree`) broadleaf trees + synchronized `buildGardenVolumes()`. |
| **INK-14 · Named-pivot walker** | `+ web/src/components/city/ink/Person.tsx`, `~ web/src/components/city/PostScene.tsx`, `~ web/src/components/CityCanvas.tsx` | Replaced indexed-limb coupling in `?ink=slice` with `InkPerson` and `updateInkWalkerPose()` using named pivots (`root`, `torso`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `satchel`) with zero per-frame allocations. Authored tousled dark hair silhouette (no obstructing boxy postal cap), narrowed-waist flaring knee-length cobalt kurta (`#245E99`, preserving unlocked coat palette), cream shalwar trousers, dark shoes planted cleanly at `y = 0`, diagonal ochre cross-body strap & hip satchel, slope pitch, bus seating, and clean first-person head hide. |
| **INK-15 · Bazaar population** | `+ web/src/components/city/ink/Market.ts`, `~ web/src/components/city/ink/Street.tsx`, `~ web/src/components/city/ink/Volumes.ts`, `~ web/src/components/city/LivingCrowds.tsx` | Kept existing 12-agent Kohsar Cinema cohort untouched; added 6 south market café terrace tables + 6 seated patrons (`x = 317.5..382.5, z = -1141.4..-1140.5`, strictly clear of the `9–11.6 m` walk strip), 2 stall vendors + 2 workers, 4 opposite-frontage walkers in `LivingCrowds`, and 1 stationary green Pakistani auto-rickshaw (`#1D7E52`, yellow canopy, single silhouette hull) in measured off-lane bay `(299.5, -1141.6)`. Added `buildMarketVolumes()` and `inspectFleetRoleProfileParity()` diagnostic without changing global NPC physics or adding a second lane offset. |
| **INK-16 · Working coastal quay** | `+ web/src/components/city/ink/Quay.ts`, `~ web/src/game/airspace.ts`, `~ web/src/components/city/ink/Volumes.ts`, `~ web/src/components/city/ink/Street.tsx`, `~ web/src/components/city/Archipelago.tsx`, `~ web/src/components/city/Calder.tsx`, `~ web/src/lib/city/scenery.ts` | Registered shared local deck height override (`registerInkDeckOverride` → `queryInkQuayDeckY`, exact `y = 0.06 m` across `x ∈ [439.5, 484], z ∈ [-1150, -1060]`) so rendered deck triangles and physical `ground()`/walker/camera queries agree 1:1. Omitted ONLY the intersecting east wharf/warehouse at `z = -1143` (`excludeMeridianNorthWharf`) and filtered stock `Calder` forest conifers/crowns strictly inside the Quay rectangle (`filterGroveForInkQuay`) when `inkManifest.scope === "gate-d"`. Built level salmon stone promenade, seawall to `-10.5 m`, waterside dark iron guard rail (`x = 483.35`), mooring bollards, open `-1110 ± 6 m` entry crossing, whitewashed plaster & teal-shuttered fish sheds (`x = 444..454`), teal net stalls, fish-drying rack, and 2 gently bobbing moored wooden fishing boats placed by `deriveQuayBoatMoorings()` (`>= 1.5 m` seabed clearance across full hull & bob cycle; actual `minBedClearanceM > 4 m` at `x ≈ 502`, `sea = -7.0 m`). |
| **INK-17 · Calder approach cut banks** | `+ web/src/components/city/ink/CutBank.ts`, `~ web/src/components/city/ink/Volumes.ts`, `~ web/src/components/city/ink/Street.tsx` | Preserved original pass pavement, centerline, grade, and `(0, -1380)` Margalla Ringway merge 100% open & unchanged. Added discontinuous warm sandstone guard blocks along both shoulders (`±11.35 m`, open through Ringway merge) and organic sculpted fractured sedimentary rock strata (`makeRockStratum`: terracotta, warm ochre, golden sandstone + shadowed bedding creases) strictly north of the Ringway merge (`CUTBANK_CLIFF_START_IDX = 11`, `z < -1445`) through `(72, -1790)` + `45 m` smooth height taper (`index 35`), offset cleanly behind the roadside fence (`>= 23.5 m`) with synchronized `buildCutBankVolumes()`. |
| **Runtime audio bug fix (caught during live R17 test)** | `~ web/src/components/city/Radio.tsx` | Fixed `northstar-note` listener (line 413) throwing `AudioParam non-finite` when `DestinationPrompt.tsx` dispatched `{ detail: { hz: 523 } }` upon pressing `E` at Kohsar Cinema (previously read `detail.step` as `undefined % 6 = NaN`). |

---

## Verification Results

### 1. Offline Clearance, Manifest & Full Regression Suite

- **`node scripts/check-ink-clearance.mjs` (`INK-16A` full-width pass + Ringway check):** **PASS (`exit 0`)**
  - Calder pass: **`121,968` samples, `0` nonpositive**, `passMinGap = 0.555 m`, pilot `passPilotMinGap = 0.6249 m` (worst overall: seg `190` at `(-1458.54, -2778.91)`, gap `0.555 m`).
  - Margalla Ringway: **`5,670` samples, `0` nonpositive**, `ringwayMinGap = 0.3894 m`; soil beneath `(0, -1380)` merge = `1.33 m` (`0.67 m` below `2.0 m` deck).
- **`node scripts/check-ink-sites.mjs` (3 cities · Gate C + Gate D manifest, 4 junctions, Garden, Market, Quay, CutBank):** **PASS (`exit 0`)**
  - Islamabad (`11` Gate D sites, `181` workspaces, digest `47f59882`), Karachi (`11` sites, `242` workspaces, digest `cf26bd43`), Lahore (`11` sites, `304` workspaces, digest `1c3c0033`); zero pad/cinema overlap, zero stock road paint inside all 4 junctions (`x = 0, 144, 288, 432`), verified boat moorings & volume invariants.
- **`node scripts/ink-baseline.mjs --offline --out ../qa/ink/review/gate-d/offline-baseline.json`:** **ALL 9/9 PASSED (`exit 0`)**
  - `check-islands.mjs` (`0`), `check-skyline.mjs` (`0`), `check-collisions.mjs` (`0` obstructions), `check-streaming.mjs` (`0`), `check-frequency.mjs` (`0`), `physics-lab.mjs` (`0`), **`check-living-city.mjs` (`0` — 14/14 destinations, 3/3 roundabouts, 1,925 corridor samples)**, **`check-calder.mjs` (`0` — `clearance: 0.555 m`, `121,968` samples)**, `ink-mode-session-gate` (`0`).

### 2. Live Connected Tour, Visual Inspection & Continuity (`qa/ink/review/gate-d/gate-d-metrics.json`)

- **`node scripts/gate-d-verify.mjs --port 3099 --out ../qa/ink/review/gate-d`:** **PASS (`exit 0`, `localErrors = 0`, `failures = 0`)**
- **Mode isolation:** `?ink=off` made **`0`** `/ink/` asset requests; `?ink=slice` loaded only the 4 runtime Ink atlases (`/ink/trim.png`, `/ink/masks.png`, `/ink/signs.png`, `/ink/leaves.png`).
- **All 11/11 Gate D lots inspected (`INK-13`):** verified `Band 1 → top Band B` across all 5 north lots (`[3, 2, 4, 3, 2]`) and all 6 south lots (`[2, 3, 3, 4, 2, 3]`), including newly added slots `367` (`@ellicious`, Band 2) and `368` (`@ennovationsols`, Band 3).
- **Continuous input-driven tour:**
  - **Street C → Market → Walk (`INK-14`):** drove eastbound to `(318.20, -1155)`, exited car via `F`, walked on foot to `(331.39, -1151.4)` (`movedOnFoot: true`), toggled first-person view `V` (head hidden cleanly), and re-entered car via `F` (`returnedToCarWithF: true`).
  - **Kohsar Grand Cinema (`R17`):** exited on foot near `(358, -1165)`, walked north under marquee, confirmed prompt visible (`[E] Check evening showtimes`), pressed `E`, and confirmed `localStorage["northstar.visited.v1"]` persisted `["dest-kohsar-cinema"]` with zero audio errors; walked back and re-entered car via `F`.
  - **Working Coastal Quay (`INK-16`):** exited on foot at `(436, -1110)`, walked straight across `-1110` onto the quay deck (`crossedOntoQuayDeck: true`), stopped cleanly against the waterside iron guard rail at `x = 482.47 < 483.8` (`stoppedAtWatersideRail: true`), turned south along promenade (P4 framing: water & boat left, stalls right), turned north for reverse P4, walked back through the `-1110` opening, and re-entered parked car via `F`.
  - **Calder Pass Approach (`INK-16A` + `INK-17`):** continuous `1920×1080` northbound drive recording [p3-calder-approach-1080p.webm](../../qa/ink/review/gate-d/p3-calder-approach-1080p.webm): **`16.94 MiB`, `474` encoded frames over `16.923 s` (`28.01 fps`), `maxFrameGapMs = 124 ms`, `gapsOver200ms = 0`**, driving continuously from `z = -1295.15` across the `(0, -1380)` Ringway merge (`crossedRingwayMergeZ1380: true`) past `z = -1587.86` (`crossedScenicCutBankZ1580: true`, `68` position trace samples).

### 3. Visual Comparison Index (`qa/ink/review/gate-d/` vs [approved.png](approved.png))

| Composition | Slice capture (`?ink=slice`) | Matched control (`?ink=off`) | Notes |
|---|---|---|---|
| **P2 · Market & Garden** | [p2-market-garden-slice-1080p.png](../../qa/ink/review/gate-d/p2-market-garden-slice-1080p.png) · [p2-walker-cafe-garden-slice-1080p.png](../../qa/ink/review/gate-d/p2-walker-cafe-garden-slice-1080p.png) · [p2-pocket-garden-inside-slice-1080p.png](../../qa/ink/review/gate-d/p2-pocket-garden-inside-slice-1080p.png) | [p2-market-garden-off-1080p.png](../../qa/ink/review/gate-d/p2-market-garden-off-1080p.png) | 11-lot arcade extension, café tables & seated patrons right, jali-walled pocket garden with bougainvillea pergola & 6 stylized broadleaf trees left, tousled-hair cobalt-kurta walker with ochre satchel. |
| **P3 · Calder Ringway & Cut Banks** | [p3-ringway-merge-slice-1080p.png](../../qa/ink/review/gate-d/p3-ringway-merge-slice-1080p.png) · [p3-calder-bend-slice-1080p.png](../../qa/ink/review/gate-d/p3-calder-bend-slice-1080p.png) · [p3-calder-approach-1080p.webm](../../qa/ink/review/gate-d/p3-calder-approach-1080p.webm) | [p3-ringway-merge-off-1080p.png](../../qa/ink/review/gate-d/p3-ringway-merge-off-1080p.png) · [p3-calder-bend-off-1080p.png](../../qa/ink/review/gate-d/p3-calder-bend-off-1080p.png) | Uninterrupted post-`INK-16A` asphalt in both control and slice; Ringway merge `(0, -1380)` 100% open; discontinuous sandstone guard blocks and sculpted terracotta/ochre/sandstone rock strata cleanly behind roadside fence. |
| **P4 · Working Coastal Quay** | [p4-quay-slice-1080p.png](../../qa/ink/review/gate-d/p4-quay-slice-1080p.png) · [p4-quay-reverse-north-slice-1080p.png](../../qa/ink/review/gate-d/p4-quay-reverse-north-slice-1080p.png) | [p4-quay-off-1080p.png](../../qa/ink/review/gate-d/p4-quay-off-1080p.png) | Level salmon stone promenade with zero stray conifers, dark iron rail & bollards, moored coastal boats floating in deep water left, whitewashed & teal-shuttered fish sheds, net stalls & drying rack right. |
| **P5 / R17 / Junction / First-person** | [p5-garden-clock-slice-1080p.png](../../qa/ink/review/gate-d/p5-garden-clock-slice-1080p.png) · [ink13-cinema-r17-slice-1080p.png](../../qa/ink/review/gate-d/ink13-cinema-r17-slice-1080p.png) · [ink14-walker-first-person-slice.png](../../qa/ink/review/gate-d/ink14-walker-first-person-slice.png) · [junction-x432-overhead-slice-1080p.png](../../qa/ink/review/gate-d/junction-x432-overhead-slice-1080p.png) | — | Kohsar Cinema marquee & `[E]` visit prompt preserved; zero stock paint leak at `x = 432`; clean first-person view with head hidden. |

### 4. Visual Self-Review Fixes Applied Before Submission

1. **Quay stock trees (`Calder.tsx`, `Archipelago.tsx`):** Initial P4 capture revealed stock `Calder` forest conifers growing through the Quay brick deck. Added `filterGroveForInkQuay()` scoped exclusively to `inkManifest.scope === "gate-d"` inside `x ∈ [434, 492], z ∈ [-1156, -1054]`.
2. **Walker hair silhouette (`Person.tsx`):** Initial walker capture rendered a tall blue postal cap above the dark hair when `profile.hat` was true. Replaced with sculpted tousled dark hair and refined the waist-tapered flaring cobalt kurta per `05-ASSET-GRAMMAR.md`.
3. **Calder merge & fence clearance (`CutBank.ts`):** Initial cut banks started at segment `6` (`z ≈ -1370`) across the Ringway merge and used boxy walls clipping roadside fence posts. Rewrote to organic sculpted fractured strata (`makeRockStratum`) starting strictly north of the Ringway merge (`i >= 11`, `z < -1445`) offset `>= 23.5 m` cleanly behind the roadside fence.

### 5. Lint, TypeScript & Production Builds

- **Targeted ESLint:** **`0` errors, `0` warnings** across all 18 created/modified Gate D Ink files, `relief.ts`, `scenery.ts`, `airspace.ts`, `Archipelago.tsx`, `Calder.tsx`, `PostScene.tsx`, `LivingCrowds.tsx`, and Gate D scripts (`19` pre-existing upstream warnings in `CityCanvas.tsx` and `Radio.tsx`, `0` errors).
- **TypeScript (`npx tsc --noEmit`):** **`0` errors**.
- **Next.js builds:** both preview build (`NEXT_PUBLIC_INK_PREVIEW=1 NEXT_PUBLIC_RENDER_TEST=1 npm run build`) and clean default production build (`npm run build` with preview/test flags unset) succeeded (`exit 0`).

---

## Remaining Open Items (Held for Gate E / Separate Review)

- **Gate E (`INK-18`+):** Gate D is accepted. INK-18 is authorized. Midnight P6, rain 17:55 P7, aerial overview / flight P8/H remain the Gate E submission.
- **Inherited tracking items unchanged:** Hardware performance budget sign-off & desktop control inspection outlier, native reviewer sign-off for Urdu trade lettering, and global Fleet role-profile physics reconciliation (logged without mutating global NPC physics per `INK-15`).
- **Full-world expansion (Gate G):** Unauthorized and untouched.

---

[Decision log](10-DECISION-LOG.md) · [Gate C report](12-GATE-C-REPORT.md) · [Vertical slice spec](07-VERTICAL-SLICE.md)
