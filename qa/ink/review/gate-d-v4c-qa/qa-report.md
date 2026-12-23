# Independent QA report · Gate D v4c

**Role:** independent QA reviewer. This document records facts only. It does not sign off Gate D and it does not record a gate verdict.

**Date:** 2026-12-23  
**Workspace:** `E:\git-city`  
**HEAD:** `9301a16baa3a6ec7648d64c65a5004a2d062fae2` plus uncommitted Gate D work. Index empty.  
**TEMP/TMP:** `E:\git-city\qa\ink\tmp`  
**Live packet:** `qa/ink/review/gate-d-v4c/`  
**Connected-tour rerun:** `qa/ink/review/gate-d-v4c-connected-tour/`  
**QA extracts:** `qa/ink/review/gate-d-v4c-qa/`  
**No live recapture.** Existing stills and WebMs were readable. No rebuild. No commit. No push. One Chrome at a time. Large artifacts were not written to C:.

C: free space during this review was about 229–256 MB, tighter than the ~730 MB noted at dispatch. Offline checks and Range decode used E: temp.

## Inspected paths

Standards and prior reviews:

- `docs/project-ink/handover/07-QUALITY-STANDARDS.md`
- `docs/project-ink/09-TESTING-AND-ACCEPTANCE.md` (Gate D row and P4 reject line)
- `docs/project-ink/07-VERTICAL-SLICE.md` (P4 pose: walk south along quay near `(478, −1130)`, water left, stalls right)
- `docs/project-ink/13-GATE-D-REPORT.md` (v4c notes and independent v4b review)
- `docs/project-ink/10-DECISION-LOG.md` (independent D v4b review and v4c submission)
- `docs/project-ink/approved.png` (P4 is the quay panel on the right of the second row)
- `docs/project-ink/08-IMPLEMENTATION-TASKS.md` INK-16 pass rule: cross from either side at `−1110`, walk to rail, inspect underside by air and approach at low angle

Harness and runtime:

- `web/scripts/gate-d-v4c-verify.mjs`
- `web/src/components/city/ink/Quay.ts` (`deriveQuayBoatMoorings`, solid seawall notes)

Live packet:

- `qa/ink/review/gate-d-v4c/gate-d-v4c-metrics.json`
- `qa/ink/review/gate-d-v4c/p4-approaches-trace.json`
- `qa/ink/review/gate-d-v4c/ink16-flight-trace.json`
- `qa/ink/review/gate-d-v4c/ink15-loop-trace.json`
- Native 1920×1080 stills, canvas sidecars, four live WebMs
- `qa/ink/review/gate-d-v4c/negative-tests/`
- Preserved first take: `qa/ink/review/gate-d-v4c/attempt-1-flight-fail/`

Prior failed waterline stills:

- `qa/ink/review/gate-d-v4b/p4-quay-waterline-*-slice-1080p.png`

Connected tour:

- `qa/ink/review/gate-d-v4c-connected-tour/gate-d-v2-metrics.json`
- P2/P3/P5 stills versus `qa/ink/review/gate-d-v2/`

Harness success flags were not treated as visual proof. Camera coordinates were recorded and were not treated as visual proof.

## Decode method

WebMs were decoded with a same-origin HTTP server that answers `Range` requests with `206 Partial Content`, `Accept-Ranges: bytes`, and `Content-Range`. Chrome (`playwright-core`, one browser) loaded `http://127.0.0.1:<port>/clip.webm`, sought, and extracted canvas PNGs. `file://` and cross-origin canvas extracts were not used.

Script: `qa/ink/review/gate-d-v4c-qa/decode-range.cjs`  
Log: `qa/ink/review/gate-d-v4c-qa/decode-log.json`  
Frames: `qa/ink/review/gate-d-v4c-qa/frames/` (all extracted frames 1920×1080; consecutive identical frames: 0)

| Clip | Duration | Frames extracted | Range requests / 206 | Consecutive identical |
|---|---|---|---|---|
| `p4-quay-approaches-motion-1080p.webm` | 33.088 s | 17 | 11 / 10 | 0 |
| `p4-quay-airborne-pass-1080p.webm` | 10.707 s | 14 | 2 / 1 | 0 |
| `p4-quay-waterline-sweep-1080p.webm` | 20.116 s | 13 | 2 / 1 | 0 |
| `ink15-pedestrian-loops-1080p.webm` | 73.44 s | 14 | 13 / 12 | 0 |
| `gate-d-connected-tour-1080p.webm` | 184.373 s | 11 | 24 / 23 | 0 |

EBML packet analysis (`qa/ink/review/gate-d-v4c-qa/analyze-traces.cjs`, `trace-analysis.json`):

| Clip | Encoded frames | Span | Max frame gap | Gaps > 200 ms |
|---|---|---|---|---|
| approaches | 755 | 33088 ms | 125 ms | 0 |
| waterline sweep | 478 | 20116 ms | 86 ms | 0 |
| airborne pass | 250 | 10707 ms | 84 ms | 0 |
| INK-15 loops | 1741 | 73440 ms | 89 ms | 0 |
| connected tour | 4172 | 184373 ms | 104 ms | 0 |
| attempt-1 flight | 256 | 11509 ms | 257 ms | 1 |

---

## 1. P4 both walking directions

**Walking / motion: PASS.**  
**South P4 required reads: PASS.**  
**Reverse hulls: remain slivers (personally verified). Reverse view is not empty.**

Native stills `p4-quay-south-slice-1080p.png` and `p4-quay-reverse-north-slice-1080p.png` are 1920×1080. Walking cameras in metrics are ordinary height (`y=2.803`). HUD reads `Free roam`.

`p4-approaches-trace.json` has 6 samples:

| Event | Pose |
|---|---|
| exit-car | `(431.37, −1106.4)` walk, camera `y=2.743` |
| west-to-east at z≈−1110 | `(456.4, −1109.65)` deck `y=0.06`, camera `y=2.803` |
| p4-south | `(478.5, −1098.06)` |
| p4-reverse | `(478.57, −1114.5)` |
| rail-stop | `(482.23, −1114.44)` |
| east-to-west at z≈−1110 | `(459.84, −1110.14)` |

The saved 6-sample JSON stops at the east-to-west crossing. Metrics claim `returnedPose (436.84, −1109.98)` and `returnedToCarOffQuay=true`. Return off the quay is visible in the motion clip (`approach-t27.png` walker toward the yellow car; `approach-t32p8.png` chase camera behind the parked car).

Decoded approaches clip:

- `approach-t3.png`: walker approaching the quay opening from inland; water and far bank visible through the gap.
- `p4-quay-approach-west-to-east-slice-1080p.png`: ordinary walking camera on the approach, quay deck ahead.
- `approach-t15.png`: walker on the quay, pale/teal frontage left, path clear.
- South still: water left, stalls/frontage right, brick promenade, no wall crossing. Cream/red hulls sit below the wall against water. Hanging nets with ochre weights, yellow net piles, readable workers, pale sheds and teal shutters/doors are present. This matches the approved P4 required reads (water below wall, moored hull, working nets, white or teal frontage) more closely than the v4b walking stills.
- Reverse still and `approach-t21.png`: water right, frontage left, hanging nets, workers, path. Hulls remain thin cream/red slivers under the rail from walking eye height. Personally inspected. The reverse view is not empty.
- `approach-t23.png`: walker stopped at the waterside rail; hull tops and wheelhouses visible beyond the rail from this closer pose.
- `p4-quay-approach-east-to-west-slice-1080p.png` and `approach-t27.png`: return toward the parked yellow car off the quay.

`09` rejects an empty reverse view. This reverse is not empty. Remaining visual limit: reverse hulls stay slivers under the rail at ordinary walking height.

Connected-tour P4 south/reverse stills show the same recomposed quay.

---

## 2. Waterline / underside

**Diagnostic stills and sweep: PASS on the required pixels.**  
**v4b sand-only stills: FAIL the new visual check (confirmed).**

Four labeled diagnostic stills, all 1920×1080:

| Still | Pixels observed |
|---|---|
| `p4-quay-waterline-wall-water-contact-slice-1080p.png` | Foreground water. Two hulls in water. Tan sand slope and brick seawall behind. Hulls frame left/right and do not hide the bank/wall contact. Camera is not inside geometry. |
| `p4-quay-waterline-cross-section-slice-1080p.png` | Same composition, slightly higher. Water, hulls, sand slope, brick wall. |
| `p4-quay-waterline-shore-seam-north-slice-1080p.png` | Water across the foreground. Hull at left. Sand slope rising to the wall. Trees and far bank at right. |
| `p4-quay-waterline-south-wall-contact-slice-1080p.png` | Water in foreground. Tan bank and brick wall. Hull at right in water. |

Sweep decode frames `water-t0p4.png`, `water-t10.png`, and `water-t20.png` show the same water / hull / sand-slope / wall reads. No camera-inside-geometry fill. No floating slab. No invented cavity under the wall.

Independent rerun of the harness color thresholds on the native stills:

| Still | waterRatio | sandRatio | hullRatio | dominantRatio | threshold pass |
|---|---|---|---|---|---|
| v4c wall-water-contact | 0.4779 | 0.1615 | 0.2493 | 0.0796 | yes |
| v4c cross-section | 0.4704 | 0.1814 | 0.2121 | 0.0616 | yes |
| v4c shore-seam-north | 0.4772 | 0.2413 | 0.1032 | 0.1063 | yes |
| v4c south-wall-contact | 0.4740 | 0.2365 | 0.1593 | 0.0675 | yes |

Those ratios are a gate filter, not semantic proof. The pixel inspection above is the visual check.

Cameras around `x=522` looking back at the quay are diagnostic (`northstarView`). Metrics record `cameraBoxNote`: coordinates are not visual proof. Bathymetry at `(522, −1109.43)`: `land=−23.044`, sea `−7`, depth `16.044 m`. Low diagnostic cameras compress the shore gap, so hulls read close to the tan bank. Walking P4 and bathymetry at mooring `x=498/500` still place the hulls in water.

Hull occlusion: hulls frame the diagnostic views. They do not cover the water or the bank/wall contact in the four labeled stills.

v4b stills, personally inspected:

- underside-entry and wall-deck-junction: sand foreground, brick wall, little or no water.
- shore-seam-north: sand mound against brick; a small water corner only.
- south-wall-contact: camera tight on a hull/wall face; sand and brick; water not readable.

Independent threshold rerun on those v4b files:

| v4b still | waterRatio | sandRatio | result |
|---|---|---|---|
| underside-entry | 0.0377 | 0.5540 | FAIL sand-only |
| wall-deck-junction | 0.0468 | 0.4975 | FAIL sand-only |
| shore-seam-north | 0.0422 | 0.5729 | FAIL sand-only |
| south-wall-contact | 0.0344 | 0.5479 | FAIL sand-only and hull-occluded (`hullRatio=0.5858`) |

---

## 3. INK-16 flight

**Deck crossing onto water: PASS.**  
**Sampling continued through stills: PASS.**  
**Labeled beyond still over water: FAIL on pixels.**  
**x=656.35 bathymetry: still over water (depth 1.32 m). Opposite shore begins at x=659.5.**

`ink16-flight-trace.json`, independently recomputed:

- 108 samples, `t` 104–10814 ms
- `x` 418 → 656.35, `z` constantly `−1109.43`
- mode `ship`, `warpCount` stayed 1, `fixtureView` null on every sample
- 43 before / 11 within / 49 beyond deck `x∈[440,484]`
- within-deck `x` 442.1 … 483.24
- max sample interval 147 ms (sample 48, `x` 437 → 442.1)
- max jump 8.83 m in 141 ms (sample 80, `x` 601.4 → 610.23, speed 61.27 m/s)
- first beyond: `t=6025`, `x=489.11`
- end pose: `x=656.35`, `y=22.16`, `agl=30.47`, camera `(636.23, 30.712, −1109.432)`

Worker claims match these numbers.

In-page timer `window.__inkFlightTimer` samples every 100 ms and is cleared only after the beyond still. Mid-still window `x∈[455,475]` contains five samples at `t=5311, 5422, 5504, 5614, 5710` (`x=455.43 … 473.36`) with intervals 82–111 ms. Sampling continued through the mid still.

Climb still: Kestrel inland of the quay, water and far bank ahead, ordinary chase camera.

Pass still and `flight-t6.png`: Kestrel over water, quay deck and boats in the foreground. The craft crossed the quay onto water.

`flight-t4p4.png`: craft over the near water / quay edge, chase camera still inland of the far bank.

Labeled beyond still `p4-quay-airborne-beyond-slice-1080p.png`: Kestrel over the far bank / opposite shore. Water is in the foreground of the chase camera. The craft itself is over land in the pixels.

`flight-t8p4.png`: same far-bank read, water in the foreground.  
`flight-t10p5.png`: craft over inland far-bank paving; water is no longer in frame.

Bathymetry along `z=−1109.43`, sea `y=−7`:

| x | land | depth (sea−land) | over water |
|---|---|---|---|
| 484 | −3.994 | −3.006 | no (deck/wall) |
| 490 | −7.033 | 0.033 | yes |
| 522 | −23.044 | 16.044 | yes |
| 580 | −45.139 | 38.139 | yes |
| 636.23 (end camera) | −18.094 | 11.094 | yes |
| 656.35 (end craft) | −8.320 | 1.320 | yes |
| 658 | −7.508 | 0.508 | yes |
| 659.5 | −6.767 | −0.233 | no |
| 660 | −6.520 | −0.480 | no |

So: the craft crossed the quay onto water. At the last telemetry sample `x=656.35` the bed is still 1.32 m below sea level. The labeled beyond still and the late chase frames show the Kestrel over the opposite shore because the chase camera looks forward onto the rising far bank while the craft is still over the last metres of water. `flight-t10p5.png` is over the far bank with no water visible.

INK-16 ticket text requires underside inspection by air and a low-angle approach. It does not name a beyond still that must remain over water. The v4c harness captures a “beyond” still after `x>494`. The v4b independent review described seaward water on that still. If a seaward pass required the labeled beyond still to show the craft over water, that still fails the pixel check.

Attempt-1 remains failed and preserved: telemetry holes `2987 / 1159 / 1184 ms`, jump `70.8 m` in `0.11 s`, video `maxFrameGapMs=257`.

---

## 4. INK-15

**PASS. Copied v4b evidence matches byte-for-byte. No fresh capture.**

| File | Bytes | SHA-256 v4c | SHA-256 v4b |
|---|---|---|---|
| `ink15-loop-trace.json` | 64411 | `d01ebd462803b47981e9efe85ccbdc2ce75493c84f998691feb56b2e1e1596d1` | same |
| `ink15-pedestrian-loops-1080p.webm` | 36737133 | `15dffbe70cd814501686a0290e613e1f7bd8a171c9ec2c87beece8509762f048` | same |

Metrics: `preservedFrom` `qa/ink/review/gate-d-v4b`. Trace: walker `#10035`, start `(319.1, −1145.24)`, 165 samples, four ordered turns `max, min, max, min` at `x=340.99 / 318.44 / 341.89 / 317.71`. Player mode `walk`, ordinary camera `y=2.743`. Decode frame `loops-t17.png` shows ordinary walking chase on the market sidewalk.

---

## 5. Connected tour rerun after quay art change

**PASS on continuity metrics and P2/P3/P5 match to accepted v2.**

`qa/ink/review/gate-d-v4c-connected-tour/gate-d-v2-metrics.json`:

- 566 position samples
- `warpCountDuringTour=0`
- `reloadsDuringTour=0`
- `failures=[]`
- `localErrors=[]`
- modes include drive, walk, first-person
- quay reached `x=482.49`, rail stop recorded
- Calder end `z=−1583.92`

Tour WebM: 4172 frames, 184.373 s, `maxFrameGapMs=104`, `gapsOver200ms=0`. Decode frames `tour-t80.png` (street drive) and `tour-t183p5.png` (Calder bend, rain) are continuous ordinary cameras.

P2 café/garden, P3 Calder bend, and P5 garden/clock/sky stills match the accepted v2 compositions. Tour P4 south/reverse stills show the v4c quay art.

---

## 6. Harness integrity

**Negative tests failed as required. Live `failures=[]` is not visual proof.**

From `gate-d-v4c-metrics.json` and `negative-tests/negative-test-log.json`:

1. Saved v3 flight stuck at `(432, −1148)` → rejected (`xSpan=0`, 0 deck samples, 0 beyond samples).
2. Frozen identical PNG pair → rejected (`mean=0`, `max=0`).
3. 0-byte WebM → rejected.
4. Blank near-uniform still → rejected (`mean=0`, `variance=0`).
5. Seek timeout → rejected.
6. Four preserved v4b waterline stills → rejected (sand-only; south also hull-occluded). Independently reconfirmed above.

Jump checks use Kestrel `65 m/s`: `maxJump = 65*dt + 1.5`. Live max jump 8.83 m in 0.141 s is inside that allowance. Attempt-1 `70.8 m` jump was rejected.

`evaluateFlightCrossing` requires inland → deck → beyond sample order, continuous samples (`dt>0.9 s` hole), and chase camera. It does not inspect whether the beyond still shows water under the craft.

`inspectWaterlineStill` is a 320×180 color-threshold filter (`waterRatio<0.055`, sand-only, hull-occluded, dominant fill). It correctly rejects the v4b sand frames. It cannot prove wall/water contact by itself. This review judged the 1920×1080 pixels.

`Quay.ts` `deriveQuayBoatMoorings()` searches outward from `x=492` in 2 m steps, testing yaw-rotated hull corners and centers with 0.35 m bob margin, requiring `minBedClearanceM >= 1.5`. Independent rerun:

| Mooring | x | z | minBedClearanceM |
|---|---|---|---|
| north | 498 | −1138 | 2.01 |
| mid-north | 498 | −1118 | 1.90 |
| mid-south | 498 | −1096 | 1.67 |
| south | 500 | −1075 | 2.07 |

All four clear 1.5 m. Comment text still says “two moored” while four boats are derived. Search starts at `x=492`, not `x=484` as one comment line says.

Live packet `failures=[]` agrees with the harness assertions. Pixel inspection is recorded separately above, including the beyond-still / far-bank split.

---

## 7. Cheap offline checks

Run from `web/` with `TEMP`/`TMP` on `E:\git-city\qa\ink\tmp`.

| Check | Exit | Observed |
|---|---|---|
| `node scripts/check-ink-sites.mjs` | 0 | All 3 cities passed. Islamabad/karachi/lahore 9/11 sites OK, `clearancesOk=true`. |
| `node scripts/check-ink-clearance.mjs` | 0 | 121968 pass samples, 0 nonpositive, pass min gap 0.555 m; 5670 Ringway samples, 0 nonpositive, Ringway min gap 0.3894 m. |
| `npx tsc --noEmit` | 0 | No TypeScript errors. |

Clean production rebuild was not run (C: pressure). Worker notes already record that skip.

---

## Harness false-pass notes

- `failures=[]` records assertion success. It does not prove P4 composition, waterline contact, or that the beyond still is over water.
- Waterline `visual.pass=true` is a color-ratio filter. Camera `x=522` is diagnostic, not proof.
- Flight `beyondCount=49` means samples with `x>484`. It does not mean the labeled beyond still shows the craft over water.
- Approach JSON has 6 events and omits the return-to-car pose. Return is in metrics and in the motion clip.
- Encoded frame counts and `avgFps` do not establish rendering cost.

## Remaining blockers and limits

These are facts for the root architect. They are not a gate verdict.

1. Reverse walking hulls remain slivers under the rail at ordinary eye height. Nets, workers, frontage, water, and path remain readable.
2. Diagnostic waterline cameras compress the shore gap; hulls can read close to the tan bank. Walking P4 and bathymetry still show hulls in water.
3. Labeled INK-16 beyond still shows the Kestrel over the far bank with water in the foreground. Last craft sample `x=656.35` is still over water by bathymetry (`land=−8.320`, depth `1.320 m`). Opposite shore emerges at `x=659.5`. Late chase frame `flight-t10p5.png` is over the far bank with no water in frame. If a seaward-over-water beyond still was required, that labeled still fails the pixel check.
4. First live take `attempt-1-flight-fail/` remains a failed flight (telemetry holes, 70.8 m jump, 257 ms video gap).
5. Clean production rebuild was not completed under C: pressure. C: free space during this QA was about 229–256 MB.
6. Untreated high-rises remain beyond the pilot quay/far bank, visible in flight frames.

No gate verdict is recorded here.
