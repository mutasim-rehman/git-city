# Independent QA report · Gate D v4b

**Role:** independent QA reviewer. This document records facts only. It does not sign off Gate D.

**Date:** 2026-12-23  
**Workspace:** `E:\git-city`  
**HEAD:** `9301a16baa3a6ec7648d64c65a5004a2d062fae2` plus uncommitted Gate D work. Index empty.  
**TEMP/TMP:** `E:\git-city\qa\ink\tmp`  
**Live packet:** `qa/ink/review/gate-d-v4b/`  
**QA extracts:** `qa/ink/review/gate-d-v4b-qa/`  
**No live recapture.** No rebuild. No commit. No push.

## Inspected paths

Standards and prior reviews:

- `docs/project-ink/handover/07-QUALITY-STANDARDS.md`
- `docs/project-ink/09-TESTING-AND-ACCEPTANCE.md` (Gate D row and P4 reject line)
- `docs/project-ink/13-GATE-D-REPORT.md` (v3/v4/v4b notes)
- `docs/project-ink/10-DECISION-LOG.md` (independent D v3 and v4 reviews; v4b submission record)
- `docs/project-ink/approved.png` (P4 is the quay panel on the right of the second row: water below wall, moored hull, working nets, white or teal frontage)

Harness and runtime:

- `web/scripts/gate-d-v4b-verify.mjs`
- `web/src/components/CityCanvas.tsx` (`testWarpCountRef` at lines 1278, 1501–1525)

Live packet:

- `qa/ink/review/gate-d-v4b/gate-d-v4b-metrics.json`
- `qa/ink/review/gate-d-v4b/p4-approaches-trace.json`
- `qa/ink/review/gate-d-v4b/ink16-flight-trace.json`
- `qa/ink/review/gate-d-v4b/ink15-loop-trace.json`
- Native 1920×1080 stills listed in the metrics `capturedFiles` array
- Four live WebMs: approaches, waterline sweep, airborne pass, INK-15 loops
- `qa/ink/review/gate-d-v4b/negative-tests/`
- Preserved takes: `attempt-1-failed/`, `attempt-2-flight-pass-ink15-fail/`

## Decode method

WebMs were decoded with a same-origin HTTP server that answers `Range` requests with `206 Partial Content`, `Accept-Ranges: bytes`, and `Content-Range`. Chrome (`playwright-core`, one browser) loaded `http://127.0.0.1:<port>/clip.webm`, sought, and extracted canvas PNGs. `file://` and cross-origin canvas extracts were not used.

Script: `qa/ink/review/gate-d-v4b-qa/decode-range.cjs`  
Log: `qa/ink/review/gate-d-v4b-qa/decode-log.json`  
Frames: `qa/ink/review/gate-d-v4b-qa/frames/` (55 PNGs, all 1920×1080)

| Clip | Duration | Frames extracted | Consecutive identical | Range 206 |
|---|---|---|---|---|
| `p4-quay-approaches-motion-1080p.webm` | 29.648 s | 16 | 0 | 1 |
| `p4-quay-airborne-pass-1080p.webm` | 10.961 s | 13 | 0 | 1 |
| `p4-quay-waterline-sweep-1080p.webm` | 19.354 s | 12 | 0 | 1 |
| `ink15-pedestrian-loops-1080p.webm` | 73.44 s | 14 | 0 | 13 |

Harness success flags were not treated as visual proof.

---

## 1. P4 both walking directions

**Walking / motion: PASS.**  
**Approved P4 composition: FAIL.**

Native stills `p4-quay-south-slice-1080p.png` and `p4-quay-reverse-north-slice-1080p.png` are 1920×1080. Walking cameras in metrics are ordinary height (`y=2.803`). HUD reads `Free roam`.

`p4-approaches-trace.json` has 6 samples:

| Event | Pose |
|---|---|
| exit-car | `(431.35, −1106.4)` walk |
| west-to-east at z≈−1110 | `(456.15, −1109.85)` deck `y=0.06` |
| p4-south | `(478.34, −1098.46)` |
| p4-reverse | `(478.50, −1114.45)` |
| rail-stop | `(482.22, −1114.04)` |
| east-to-west at z≈−1110 | `(459.86, −1110.00)` |

The saved trace stops at the east-to-west crossing. Metrics claim `returnedPose (436.69, −1109.91)` and `returnedToCarOffQuay=true`. Return to the yellow car is visible in the motion clip (`approach-t24.png`, `approach-t28.png`), not in the 6-sample JSON.

Decoded approaches clip:

- `t=2` walker approaching the quay opening
- `t=4` crossing onto the brick deck, water and rail ahead
- `t=6` on the deck facing water
- `t=8` / `t=12` south promenade, ordinary chase camera
- `t=14` reverse north promenade
- `t=20` / `t=22` at the waterside rail
- `t=24` walking west off the quay toward the parked car
- `t=28` walker at the yellow coupe

Both directions, rail stop, and return are real in the video.

Visual comparison with approved P4 (top-right panel: water below wall, large moored hulls, working nets with people, white or teal frontage):

| Read | South still / south motion | Reverse still / reverse motion |
|---|---|---|
| Water below wall | Present | Present |
| Moored hull | Nearest boat readable (cabin, red/green hull) below the rail; farther boats smaller | Hulls read as thin slivers under the rail |
| Working nets | Smooth teal mounds; no readable mesh, floats as work, or mending | Same smooth mounds |
| Workers | Small figures, easy to miss | Small figures |
| White or teal frontage | White wall, teal shutters, striped awnings on the inland side | Same frontage on the left |
| Rail | Intact iron rail | Intact iron rail |

P4 reject line in `09-TESTING-AND-ACCEPTANCE.md`: floating boats, vertical mirror on water, broken rail, or empty reverse view. Reverse is not empty. The remaining miss is approved-panel readability: hulls from reverse walking height, working nets, and workers. The v4b worker notes already record this miss. No quay art change is in this packet.

Harness flags `crossedWestToEast`, `crossedEastToWest`, `stoppedAtWatersideRail`, `returnedToCarOffQuay` match the motion clip. They do not establish approved P4 composition.

---

## 2. INK-16 real horizontal flight

**PASS, with a telemetry hole and a loose jump threshold.**

`ink16-flight-trace.json`: 29 samples, all `z=−1109.43`, `mode=ship`, `fixtureView=null`, `warpCount=1` throughout.

- Inland start: `x=418` (`< 440`), first landed then climb in place to `y=45.06`
- Before deck: 17 airborne samples with `x<440`
- Within deck `x∈[440,484]`: 5 samples at `x=443.01, 448.09, 452.53, 459.16, 460.25`
- Beyond `x>484`: 3 samples at `x=494.40, 494.85, 495.01`
- End: `(495.01, 21.33, −1109.43)`, `agl=30.88`, chase camera `fixtureView=null`

This is not the v3 stationary climb at `(432, −1148)`.

Climb / pass / beyond stills (native 1920×1080, Kestrel chase, HUD `Kestrel / Chase`):

- Climb: helicopter inland of the quay, sheds and water ahead, `AGL 45 m`
- Pass: helicopter over water looking back at the quay, four boats, deck below
- Beyond: helicopter over open water, quay edge at the bottom of frame

Decoded `p4-quay-airborne-pass-1080p.webm`:

- `t=0.4` Kestrel over inland quay sheds
- `t=2.5` / `t=4.0` climb, still inland, boats and water visible
- `t=5.0` crossing the deck toward water
- `t=5.6` over the promenade and boats
- `t=6.8` / `t=7.4` / `t=8.0` over open water
- `t=10.5` still airborne over water

Video shows continuous ordinary chase flight from inland, across the surveyed deck, to seaward water. No warp is visible.

**Sample gap.** After `t=5652`, `x=460.25` the next sample is `t=8329`, `x=494.40`. Interval `2677 ms`, travel `34.15 m`, implied speed `12.76 m/s`. The harness paused sampling to capture `p4-quay-airborne-pass-slice-1080p.png` (`gate-d-v4b-verify.mjs` around the mid-still). Within-deck telemetry therefore stops at `x=460.25`. The eastern deck `x∈(460.25, 484]` has no saved sample. Video fills that interval.

A second telemetry hole sits on the inland climb: `t=1253` to `t=4017` (`2764 ms`) at `x=418`, jump `0 m`. That matches the climb-still pause.

**`maxJump = max(28, 90*dt)` is not an honest continuity test.** The script comment says Kestrel cyclic max is about `65 m/s`. The 28 m floor lets a 130 ms sample accept about `215 m/s`. Across the 2.677 s hole the allowed jump is `240.93 m`. The observed `34.15 m` is physically plausible and the video is continuous, but the assertion would also accept a much larger unexplained jump. Quality standards reject continuity gaps above 200 ms; this trace has two sample gaps above 200 ms that the harness does not fail.

Harness `evaluation.pass=true` is consistent with a real crossing. It is not consistent with continuous saved telemetry across the deck.

---

## 3. Underside / waterline visibility

**FAIL.**

Harness assertion (`gate-d-v4b-verify.mjs` lines 1156, 1174, 1183–1198): camera `y ∈ (−8.5, −3.2)`, `x>488`, `fixtureView` present, stills non-blank. Metrics write `atWaterline=true` and `allLabeledShotsAtWaterline=true`. Those flags record camera coordinates and non-blank pixels. They do not record wall/deck junction, underside, water contact, hull occlusion, or camera-inside-geometry.

All four labeled stills are native 1920×1080 and non-blank. HUD on every labeled still reads `Free roam` and drive prompts (`W drive · A/D steer`). `notWalkingFreeRoam` is computed only from `camera.y < 0.5`.

| Still | Camera (metrics) | What the frame shows |
|---|---|---|
| `p4-quay-waterline-underside-entry-slice-1080p.png` | `(496.5, −5.4, −1110)` | Sand foreground, brick wall face, rail at the top, stock towers. Tiny water glint at the lower right. No underside. No readable water plane. |
| `p4-quay-waterline-wall-deck-junction-slice-1080p.png` | `(495.0, −4.8, −1118)` | Sand foreground, brick courses filling the frame, rail at the top. No water. No underside. |
| `p4-quay-waterline-shore-seam-north-slice-1080p.png` | `(492.5, −5.1, −1158)` | Sand bank against the masonry corner, stock towers. Water only as a sliver at the lower left. |
| `p4-quay-waterline-south-wall-contact-slice-1080p.png` | `(493.0, −5.0, −1054)` | Left half filled by a beige vertically striped surface: camera inside geometry. Right side sand and wall. |

Decoded `p4-quay-waterline-sweep-1080p.webm`:

- `t=0.4` sand and wall face (underside-entry)
- `t=2.2` sand and wall, no water
- `t=5.0` sand bank and wall corner (shore-seam)
- `t=9.0` hull occlusion: dark red and beige fill most of the frame
- `t=11` / `t=13` sand and wall face, no water contact
- `t=15` camera under/inside a hull: dark red band across the top
- `t=17` sand and wall
- `t=18.8` hull occlusion with wall visible through a gap

The seawall is described in metrics as solid masonry from `y=0.06` to `y=−10.5`. Even under that reading, the required visual is a cross-section and terrain/water contact. The live stills and sweep show sand-dominated frames, hull occlusion, and at least one camera-inside-geometry still. Wall/deck junction is only the rail sitting on brick from a sand-level camera. Underside is absent. Waterline contact is absent.

This repeats the v3 waterline failure in a new camera-coordinate wrapper.

---

## 4. INK-15 two complete pedestrian returns

**Telemetry loop: PASS. Video identity of walker `#10035` turning: not confirmed from pixels.**

`ink15-loop-trace.json`:

- Saved start pose: walker `#10035` at endpoint `(319.1, −1145.24)`, `turnCount=1`, `startSide=min`, `z=−1145.24`
- 165 samples, every sample `id=10035`, `idSwitches=0`, `fixtureView=null` on all samples
- Camera `y=2.743` on every sample (ordinary walking height)
- Four turns after the saved start:

| Turn | t | x | side | next target |
|---|---|---|---|---|
| 1 | 16.984 s | 340.99 | max | opposite |
| 2 | 35.301 s | 318.44 | min | start |
| 3 | 54.268 s | 341.89 | max | opposite |
| 4 | 73.349 s | 317.71 | min | start |

Observed sides `[max, min, max, min]` match `expectedSides`. That is two complete returns after an endpoint start. No ID switch.

Decoded `ink15-pedestrian-loops-1080p.webm` (ordinary third-person walking camera, not diagnostic):

- `t=1` player on the café sidewalk, heading toward the clock tower / park end, NPCs present
- `t=8` player side-on; yellow coupe on the road. This heading change is before turn 1 and matches standoff repositioning
- `t=16.5` / `t=17.0` / `t=17.5` near turn 1: opposite heading from `t=1`, player standing, cream-shirt NPC nearby
- `t=25` player walking the opposite sidewalk direction
- `t=34.8` / `t=35.3` near turn 2: heading returned to the `t=1` direction
- `t=45` player standing; green-shirt NPC walking away
- `t=53.8` / `t=54.3` near turn 3: opposite heading again, player standing
- `t=64` player walking
- `t=72.8` / `t=73.2` near turn 4: heading returned to the start direction

The clip is live motion. Consecutive extracted frames are not identical. It is not a frozen clip and not a diagnostic camera. The player-camera heading reverses between the two sidewalk directions at the four turn windows.

Walker ID `10035` is not painted in the pixels. Nearby NPCs change pose between samples, but no extracted frame uniquely identifies `#10035` turning. Near the four turn timestamps the player is often standing because `keepInk15Standoff` holds a 10–20 m gap. Visual confirmation of the tracked walker changing direction therefore rests on telemetry plus ordinary-camera motion, not on a labeled walker in the frame.

Notes:

- Player pose in the 165 samples has only 19 unique positions.
- Sample interval max is `3810 ms` (`t=9675` to `t=13485`); 64 intervals exceed 200 ms. Walker x still advances in the saved samples. Video `maxFrameGapMs=89`.
- Last samples hold the player at `(336.03, −1145.08)` while the walker finishes turn 4.

---

## 5. Harness integrity

**Negative tests: PASS (they fail as required).**  
**Live `failures=[]`: inconsistent with visual evidence.**

`negative-tests/negative-test-log.json` and metrics:

| Case | Required | Observed |
|---|---|---|
| Stuck v3 flight | FAIL | `xSpan=0`, 1 unique airborne xz, `failedAsRequired=true` |
| Identical PNGs | FAIL | `mean=0`, `identicalBytes=true`, source v3 P4 south still, 1920×1080 |
| Empty WebM | FAIL | `empty-0byte.webm` is 0 bytes |
| Blank still | FAIL | `blank-near-uniform.png` is 1920×1080, 6143 bytes, inspect `variance=0` |
| Seek timeout | FAIL | `video seek timeout at t=1`, timeout not treated as a grab |

Warp telemetry: `CityCanvas.tsx` stores the counter in `testWarpCountRef`. Metrics `warpTelemetry.afterSet=1`, `afterFrames=1`, `persisted=true`. Flight samples keep `warpCount=1`. This repairs the v4 per-frame reset.

Preserved failed attempts (not the live packet):

- `attempt-1-failed/`: `warp-like jump 152.0 m`; INK-15 start turn timeout; `failures` length 4
- `attempt-2-flight-pass-ink15-fail/`: flight recorded; INK-15 start turn timeout; `failures` length 3

Those takes are honest earlier failures.

**Harness false-pass notes**

1. Live metrics `failures=[]` while waterline stills and sweep fail the visual requirement. The waterline check never inspects pixels for wall, water, underside, hull, or clipping.
2. Live metrics `failures=[]` while P4 walking stills still miss approved net, worker, and reverse-hull reads. The harness does not compare P4 to `approved.png`.
3. `maxJump = max(28, 90*dt)` passed the 2.677 s / 34.15 m hole. The 28 m floor is far above Kestrel speed at normal sample intervals.
4. `atWaterline=true` is a camera-box test. HUD still says `Free roam`.
5. P4 approaches JSON omits the return-to-car sample; the flag is taken from a later probe, while the video does show the return.
6. INK-15 `ordinaryPlayerCamera` only checks `fixtureView` absent and camera `y` in `(0.8, 6)`. Video independently shows an ordinary walking camera. The harness does not paint or crop walker `#10035`, so a live clip can pass without a readable tracked-walker turn.
7. Blank-still inspect reports `width:160, height:90` because inspection downsamples; the file on disk is 1920×1080.

---

## 6. Offline / regression

Run from `web/` with `TEMP`/`TMP` on `E:\git-city\qa\ink\tmp`. No rebuild. No live recapture.

| Check | Result |
|---|---|
| `node scripts/check-ink-sites.mjs` | exit 0. Islamabad / Karachi / Lahore Gate D 11 sites, digests `47f59882` / `cf26bd43` / `1c3c0033`. Console line also prints `9/11 sites OK` for the Gate C subset. |
| `node scripts/check-ink-clearance.mjs` | exit 0. 121,968 pass samples, 0 nonpositive, min gap 0.555 m; 5,670 Ringway samples, 0 nonpositive, min gap 0.3894 m |
| `npx tsc --noEmit` | exit 0 |

Re-run in this QA pass used `TEMP`/`TMP` on `E:\git-city\qa\ink\tmp`. C: free space at re-check was about 831 MB.

Node printed a `MODULE_TYPELESS_PACKAGE_JSON` warning. It did not change exit codes.

---

## Remaining blockers

1. **Waterline / underside visual fail.** Four labeled stills and the sweep WebM do not show underside, readable wall/deck junction as a waterline inspection, or terrain/water contact. Frames are sand-level wall views, hull occlusion, and camera-inside-geometry. `atWaterline=true` is not visual evidence.
2. **P4 approved composition miss.** Walking approaches, rail stop, and return are real. Reverse hulls remain slivers. Nets remain smooth mounds. Workers remain small. Approved P4 still does not read from ordinary walking height.
3. **INK-16 telemetry hole.** Crossing is real in video and in before/within/beyond counts, but saved samples skip `x=460.25→494.40` over 2.677 s, including the eastern deck. `maxJump` does not police that hole.
4. **Harness `failures=[]` over-claims.** Coordinate and non-blank checks passed; visual Gate D waterline evidence did not.
5. **INK-15 video identity.** Telemetry records two complete returns of walker `#10035` with ordinary camera and no ID switch. The WebM is live and not diagnostic, but `#10035` is unlabeled and the tracked walker turn is not uniquely readable in the extracted frames.

No gate verdict is recorded here. The root architect decides.
