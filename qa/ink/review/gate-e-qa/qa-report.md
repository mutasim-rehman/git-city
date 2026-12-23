# Gate E independent QA · facts only

**Role:** independent read-only QA. No game-source edits, no recapture, no rebuild, no commit, no push, no gate verdict.  
**Workspace:** `E:\git-city`  
**HEAD:** `9301a16baa3a6ec7648d64c65a5004a2d062fae2` plus uncommitted Gate D+E work.  
**Packet inspected:** `qa/ink/review/gate-e/` latest files, plus `attempt-1-failed/` through `attempt-4-failed/`.  
**QA output:** `qa/ink/review/gate-e-qa/`  
**TEMP/TMP:** `E:\git-city\qa\ink\tmp`  
**Pixel inspection:** native 1920×1080 stills and Range-decoded WebM frames. Harness flags, camera coordinates, and `failures=[]` were not treated as visual proof.

This review does not accept or reject Gate E.

## Documents read

- `docs/project-ink/09-TESTING-AND-ACCEPTANCE.md` Gate E row and P6/P7/P8 reject rules
- `docs/project-ink/07-VERTICAL-SLICE.md` P6/P7/P8/H
- `docs/project-ink/08-IMPLEMENTATION-TASKS.md` INK-18/19/20
- `docs/project-ink/14-GATE-E-REPORT.md`
- `docs/project-ink/10-DECISION-LOG.md` Gate E submission record
- `docs/project-ink/approved.png`
- `docs/project-ink/handover/10-NEXT-IMPLEMENTATION-PROMPT.md`
- `web/scripts/gate-e-verify.mjs`
- Changed Gate E source listed in the report, including `Palette.ts` (`INK_TIME_KEYS` hours `0.0`, `7.5`, `12.0`, `16.75`, `17.92`, `18.58`), `Wet.tsx` (`RAIN_COUNT=720`, cover cull), `Roofs.ts` (coarse distant roof boxes; comment: untreated territory omitted from the merge)

## Latest packet inventory

Present in `qa/ink/review/gate-e/`:

- P6: `p6-midnight-hud-1080p.png`, `p6-midnight-hud-hidden-1080p.png`
- P2 daytime control: `p2-day-control-hud-1080p.png`
- INK-18: `ink18-24h-scrub-1080p.webm`, `ink18-power-night-1080p.png`
- P7: `p7-rain-hud-1080p.png`, `p7-rain-hud-hidden-1080p.png`
- P1 dry 17:55: `p1-dry-1755-hud-1080p.png`
- INK-19: `ink19-shelter-then-clear-1080p.webm`, `p4-rain-glints-hud-1080p.png`
- P8: `p8-aerial-hud-1080p.png`, `p8-aerial-hud-hidden-1080p.png`
- Slice stills: `p1-slice-1080p.png` … `p5-slice-1080p.png`
- Metrics, negatives, nested offline baseline

Absent from the latest packet:

- `h-chase-1080p.png`
- `h-cockpit-1080p.png`
- `h-landing-1080p.png`
- `kite-replay-1080p.png`
- `tower-orbit-0-1080p.png` through `tower-orbit-7-1080p.png`
- `ink20-flight-1080p.webm`
- `qa/ink/review/gate-e-connected-tour/`

Latest `gate-e-metrics.json` `recordedAt` `2026-12-23T17:44:23.964Z`. Failures recorded:

1. `INK-18 24h scrub` continuity: `maxFrameGapMs=6959`, `gapsOver200ms=1`, `encodedFrames=231`, `durationSpanMs=16951`
2. Live capture aborted during INK-20: `page.evaluate: Target page, context or browser has been closed` at `captureInk20` / `northstarProbe`

## 1. P6 midnight

Inspected: `p6-midnight-hud-1080p.png`, `p6-midnight-hud-hidden-1080p.png`, `p2-day-control-hud-1080p.png`, approved P6 panel, crops under `qa/ink/review/gate-e-qa/crops/`.

Pixel facts:

- Ordinary walking camera. Third-person behind the cobalt walker on the south sidewalk. Same sidewalk family as the P2 daytime control. Speed HUD reads `4 m/s`.
- Warm shop openings are present. One ground-floor window on the right frontage is a bright warm rectangle. Sidewalk in front of that opening is lighter than the road.
- Route is readable. Sidewalk tile joints, walker silhouette, curb, and road edge remain visible. Mean luma of the HUD-on still is `53.62`.
- Night sky is preserved: dark blue sky, distant towers, pale trees. No sky wipe.
- Shop lettering is not bloom-washed in this sidewalk framing. The sidewalk still does not show the cinema sign that appears in the later drive-camera night stills.
- Shadows are dark. The route is not film-black: tiles and the walker separate from the pavement.
- Clock is absent from this sidewalk framing. Approved P6 shows a clock tower against the night sky.
- Upper-floor windows on the inspected right frontage are dark. Approved P6 shows many glowing upper windows and stronger window pools.
- Approved P6 is a denser night street with a visible clock, more lit windows, and a clearer clock/sky separation.

HUD-hidden:

- `p6-midnight-hud-hidden-1080p.png` still shows `NORTHSTAR · FREE ROAM`, `Free roam`, `Scene`, Park guide, compass/minimap, `4 m/s`, and the bottom help bar.
- Crops `p6-hidden-hud-corner.png` and `p6-hidden-minimap.png` confirm those overlays.

Telemetry note, not used as visual proof:

- Harness stores `ink18.p6.probe` after `ensureDrive()`, so that stored probe is `mode: "drive"`, `walking: false`, `hour: 0`. The walking assertion uses a separate in-memory `p6walk` probe that is not persisted. Pixels of both P6 stills show the walking camera.

Power-night still `ink18-power-night-1080p.png` is a drive chase of an orange car at night, clock visible, HUD hour `23:30`. It is not the P6 walking pose.

## 2. P7 rain 17:55

Inspected: `p7-rain-hud-1080p.png`, `p7-rain-hud-hidden-1080p.png`, `p1-dry-1755-hud-1080p.png`, approved P7 panel, P7 crops.

Pixel facts:

- P1 chase pose. Camera behind the yellow coupe, yellow rear visible, street canyon toward the clock.
- Rain strokes are present: thin near-vertical white lines across the frame.
- Lane is readable. Center dashes and curb edges remain visible. Road is darker than the dry 17:55 control.
- Taillights on the car are two thin red bars. Road crop behind the car is dark navy. Distinct red taillight fragments on the asphalt, of the kind drawn in approved P7, are not visible.
- Rain particles are thin strokes, not hard squares.
- Asphalt is not a mirror. Shop colors do not reflect as a planar scene.
- This pose is an outdoor street. Indoor rain streaks were not observed in the P7 stills.
- Dry control `p1-dry-1755-hud-1080p.png` has no rain strokes. HUD hour `17:33` on both dry and rain stills.

HUD-hidden:

- `p7-rain-hud-hidden-1080p.png` still shows Free roam, Scene, climate bar, minimap, drive help, and `Fly a kite`.

Telemetry recorded with the P7 still, not used as visual proof: `hour: 17.55`, `rain: 0.946`, `wetness: 0.78`, `mode: "drive"`.

P4 rain still `p4-rain-glints-hud-1080p.png` shows outdoor rain strokes on the quay. Water is muted green-gray, not a vertical mirror.

## 3. P8 / H

Latest P8 stills:

- `p8-aerial-hud-1080p.png` is a live 3D overview. Coast, islands, bridges, parks, mountains, and roof fields are visible. It is not a flat image plane.
- Roof continuity: buildings sit on the islands; no blank cells were seen in the inspected overview. Distant fabric remains the existing city of towers and low blocks.
- `14-GATE-E-REPORT.md` states unchanged distant territory is the existing city and is not claimed as redesigned. The inspected still matches that limit: stock distant fabric remains.
- `Roofs.ts` builds coarse box roof merges for owned sites and a bounded distant set. The overview pixels show the live city, not a painted regional roofscape like approved P8.
- HUD-hidden P8 still still shows Drive, clock `16:45`, Clear/Cloud/Fog/Rain/Snow/Auto, High, Photo mode, Park guide, and the `ISLAMABAD · Git City` panel.

Latest packet H / flight:

- H chase, cockpit, landing, tower orbit, kite replay, and `ink20-flight-1080p.webm` are absent from the latest packet.
- Latest capture aborted in `captureInk20` after P8 stills.

Failed takes:

- Attempt-1, attempt-2, and attempt-3 do not contain H/flight stills.
- Attempt-4 contains `h-chase-1080p.png`, `h-cockpit-1080p.png`, `h-landing-1080p.png`, `kite-replay-1080p.png`, `tower-orbit-0`…`7`, and `ink20-flight-1080p.webm`.
- Attempt-4 metrics record `H did not enter helicopter: "walk"`. Flight samples stay `mode: "walk"`, `walking: true`, `ship: null`.
- Attempt-4 `p8-aerial-hud-1080p.png` is a walking camera looking down at the cobalt walker on the cinema plaza, with rain strokes. It is not an aerial overview.

Attempt-4 pixels, inspected at 1920×1080:

| File | What the pixels show | Camera class |
|---|---|---|
| `h-chase-1080p.png` | Cobalt walker on plaza, cinema prompt, walking HUD | walking |
| `h-cockpit-1080p.png` | Ground-level plaza/water, no helicopter cockpit | walking / first-person ground |
| `h-landing-1080p.png` | Ground plaza, water, brick path | walking / ground |
| `kite-replay-1080p.png` | Same ground plaza as landing | walking / ground |
| `tower-orbit-0-1080p.png` | Ground water and path, no tower orbit | walking / ground |
| `tower-orbit-4-1080p.png` | Ground plaza, distant walker | walking / ground |

Range-decoded attempt-4 flight WebM frames at `0.4s`, `2s`, `8s`, `16s`, `24s`, `32s`, `39.4s` are walking or ground cameras: walker on the plaza, first-person plaza, or ground path. No helicopter chase, cockpit, or aerial flight camera was seen.

## 4. WebM decode

Method: same-origin HTTP Range 206, one Chrome at a time, canvas extract at 1920×1080. Logs: `qa/ink/review/gate-e-qa/decode-log.json`, packet continuity in `qa/ink/review/gate-e-qa/packet-analysis.json`.

### `ink18-24h-scrub-1080p.webm` (latest)

- Bytes `7578807`, 1920×1080, encoded frames `231`
- Duration / span: `16.951 s`
- Max frame gap: `6959 ms` from `1435 ms` to `8394 ms`
- Gaps over 200 ms: `1`
- Range seeks at `1.485`, `1.5`, `3.0`, `4.915`, `5.0`, `8.344` returned identical SHA-256 `485245842ce016ddcec0667ccb9a5ceec9d5476c933a8b5ee05d0c1d6ecf6e39`
- Those frozen frames show a night drive chase of an orange car, clock visible
- Frame at `8.694 s` is a daytime yellow-car chase, different hash
- Frames at `15.0 s` and `16.5 s` return to a night orange-car chase
- The clip is a drive-camera hour scrub, not the P6 walking pose

Failed-take scrub clips also have multi-second gaps: attempt-1 `6727 ms`, attempt-4 `6668 ms`.

### `ink19-shelter-then-clear-1080p.webm` (latest)

- Bytes `4382378`, 1920×1080, encoded frames `167`
- Duration / span: `7.165 s`
- Max frame gap: `89 ms`
- Gaps over 200 ms: `0`
- Eight Range seeks from `0.3 s` to `6.8 s` all different hashes; identical consecutive seeks: `0`
- Pixels: drive chase of the yellow car; rain strokes remain visible at `0.3`, `3.6`, `4.4`, and `6.8 s`
- Last stored clear-drying sample: `rain: 0.4988`, `wetness: 0.891`
- End of clip still shows rain strokes

### `attempt-4-failed/ink20-flight-1080p.webm`

- Latest packet has no ink20 flight WebM
- Attempt-4 file: bytes `30965117`, 1920×1080, encoded frames `939`
- Duration / span: `39.954 s`
- Max frame gap: `140 ms`
- Gaps over 200 ms: `0`
- Twelve Range seeks all different hashes
- Decoded pixels are walking/ground cameras, as listed in section 3

## 5. Negative tests

Independently rechecked on disk:

| Test | Observation | Harness record |
|---|---|---|
| Frozen identical pair | `frozen-a.png` and `frozen-b.png` SHA-256 both `dca2b851381644b554fddc9792654c035397568dc880bb66ff4693eb1c5eae9c` | `failedAsRequired: true` |
| Empty WebM | `negative-tests/empty.webm` is `0` bytes | `failedAsRequired: true` |
| Daytime still as P6 | `daytime-submitted-as-p6.png` is a daytime walking still; packet mean `91.34`; same hash as the frozen pair | `failedAsRequired: true` |

These three negatives fail as required. Latest metrics `failures` does not list a negative-test miss.

## 6. Cheap offline checks

C: free space during this QA pass was above the original ~10 MB floor (about 81–90 MB while the checks ran). Browser recapture was skipped.

From `web/`, `TEMP`/`TMP` = `E:\git-city\qa\ink\tmp`:

| Command | Exit | Observed |
|---|---|---|
| `node scripts/check-ink-sites.mjs` | 0 | Three cities passed. Gate D sites `11`, workspaces `181/242/304` |
| `node scripts/check-ink-clearance.mjs` | 0 | `passSamples=121968`, `passMinGap=0.555`, Ringway `0.3894` |
| `npx tsc --noEmit` | 0 | no TypeScript errors printed |

`npx eslint` and production rebuild were not rerun in this QA pass.

## 7. Other recorded facts

- Leftover rain: latest `p1-slice-1080p.png` still shows rain strokes after the P7 fixture. Crop `p1-slice-rain.png` confirms strokes on the shop front. `p2-slice`, `p3-slice`, `p4-slice`, and `p5-slice` inspected in this pass did not show those strokes.
- Connected tour into `qa/ink/review/gate-e-connected-tour/` was skipped. Directory is absent.
- Clean production rebuild with both preview flags absent was skipped, per the Gate E report, for C: disk.
- C: pressure: assignment stated about 10 MB free. During this QA pass C: free space was about 76–149 MB. Worker report ended near 11 MB and moved Local Temp files to `qa/ink/tmp/c-temp-rescue/`.
- Latest HUD-hidden stills for P6, P7, and P8 still contain HUD chrome.
- Attempt-1 failures: scrub gap `6727 ms`; P7 rain index `0.454`; abort waiting for Aerial view.
- Attempt-2 failure: Scene button click intercepted by canvas.
- Attempt-3 failure: abort waiting for Aerial view.
- Attempt-4 failures: scrub gap `6668 ms`; `H did not enter helicopter: "walk"`.

## Evidence paths written by this QA

- `qa/ink/review/gate-e-qa/qa-report.md`
- `qa/ink/review/gate-e-qa/qa-metrics.json`
- Prior QA helpers retained in the same folder: `packet-analysis.json`, `decode-log.json`, `frames/`, `crops/`

No gate verdict.
