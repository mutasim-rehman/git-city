# 11  /  Gate B Laboratory Evidence & Progress Report (v4 Resubmission)

**Milestone:** Gate B · Laboratory (`INK-01` through `INK-06`)
**Base revision:** `7d15a3a`
**Gate B accepted · 2026-12-22.** See the [independent v4 sign-off](10-DECISION-LOG.md). Gate C has not started.
**Evidence preservation:** Prior packets (`qa/ink/control/`, `qa/ink/control-v2/`, `qa/ink/control-v3/`, `qa/ink/review/gate-b/`, `qa/ink/review/gate-b-v2/`, `qa/ink/review/gate-b-v3/`, and `qa/ink/review/gate-b-v3/recheck/`) — including the failed v3 clay recording (`qa/ink/review/gate-b-v3/orbits/orbit-clay-arch-1080p-dpr1.webm`) — are preserved intact. New v4 evidence is archived in `qa/ink/review/gate-b-v4/`.

---

## Resolution of Independent v3 Review Findings (2026-12-22)

| Finding | Root cause | v4 Fix & Verified Evidence |
|---|---|---|
| **1. INK-02 Blocker — Normal game stalled at `GENERATING TERRAIN · 35 / 36` on city switch (`?ink=off` & `?ink=slice`)** | In `web/src/app/page.tsx`, the shared page-level `prepareTerrain` effect (no `city` dependency) and the city-dependent layout effect (`[prepare, city, legacy]`) shared one `sessionToken` ref. Switching cities from Islamabad to Lahore while terrain generation was still pending ran the layout cleanup, advancing `sessionToken.current`. When `prepareTerrain` subsequently finished, its `sessionToken.current === token` check failed and dropped `ready(true)`, leaving `terrain === false` and `layout === null` indefinitely because the terrain effect never resubscribed on city change. | Split `sessionToken` in `web/src/app/page.tsx` into two independently scoped refs: `terrainSessionToken` (owned solely by the `[prepare, legacy, terrain]` effect + initial mode mount, NEVER invalidated on city switch) and `layoutSessionToken` (owned solely by `[prepare, city, legacy]`, preserving stale Islamabad layout/worker rejection). Extended `--isolation` in `web/scripts/ink-baseline.mjs` to delay the actual terrain worker chunk (`42593d25ee1ffd34.js`) by **4,000 ms** AND `/world/islamabad/roster.csv` by **2,500 ms**, switch to Lahore immediately on the license screen, click Drive, verify departure clears into live driving (no 35/36 stall), confirm `NORTHSTAR / LAHORE` in the live map, and verify live throttle acceleration (`0 → 19 m/s`) with `0` `/ink/` requests. **Passed on BOTH preview build (`qa/ink/review/gate-b-v4/isolation-gate-b-v4.json`) AND default production build (`qa/ink/review/gate-b-v4/default-prod/isolation-default-prod.json`) for both `?ink=off` and `?ink=slice`.** |
| **2. INK-05 Blocker — Clay recording continuity (`72` frames, `5,600 ms` freeze on cold first WebM clip)** | `orbit-clay-arch-1080p-dpr1.webm` was the first `MediaRecorder` VP9 capture in the fresh Chromium process; cold encoder initialization stalled frame encoding for 5.6 s while the 4 independently captured PNG keyframes still passed, and `probeWebmVideo` did not check per-frame WebM timestamps. | Added a `MediaRecorder` encoder warm-up pass (≥ 2.2 s / ≥ 2 encoded chunks, discarded, followed by clean `orbitSpec` angle reset) before every timed recording in `recordOrbitVideo`, plus a pure-JS Matroska/WebM EBML `Cluster` + `SimpleBlock` timestamp inspector (`inspectWebmContinuity`, validated to the exact frame/ms against v3's `72 frames / 5,600 ms` failure and `recheck`'s `242 frames / 58 ms` warmed pass). `recordOrbitVideo` now enforces `encodedFrames >= 160`, `maxFrameGapMs <= 200`, and `gapsOver200ms === 0`, retaining `FAILED-POST-*.webm` + JSON if violated. Re-recorded all 7 native `1920×1080` clips in `qa/ink/review/gate-b-v4/orbits/`: replacement **`orbit-clay-arch-1080p-dpr1.webm` has `240` frames, `48 ms` max gap, `0` gaps > 200 ms, `7.97 s`, `5.94 MiB`** (all 7 clips: `232–249` frames, `43–104 ms` max gap). Failed v3 take retained at `qa/ink/review/gate-b-v3/orbits/orbit-clay-arch-1080p-dpr1.webm`. |

---

## Gate B v4 Verification Summary

### INK-02 Delayed Terrain-Worker + City-Switch Live Driving (`qa/ink/review/gate-b-v4/`)

| Build & Mode | Terrain worker delayed (4 s) | Stale Islamabad delayed (2.5 s) | Garage city | Departed to live drive | Live city verified | Live throttle response | `/ink/` reqs | Passed |
|---|---|---|---|---:|---|---:|---:|---|
| Preview `?ink=off` | Yes (`42593d25ee1ffd34.js`) | Yes | Lahore | 8,965 ms | `NORTHSTAR / LAHORE` | `0 → 19 m/s` | `0` | **PASS** |
| Preview `?ink=slice` | Yes (`42593d25ee1ffd34.js`) | Yes | Lahore | 8,020 ms | `NORTHSTAR / LAHORE` | `0 → 19 m/s` | `0` | **PASS** |
| Default Prod `?ink=off` | Yes (`42593d25ee1ffd34.js`) | Yes | Lahore | 9,460 ms | `NORTHSTAR / LAHORE` | `0 → 19 m/s` | `0` | **PASS** |
| Default Prod `?ink=slice` (forced `off`) | Yes (`42593d25ee1ffd34.js`) | Yes | Lahore | 8,547 ms | `NORTHSTAR / LAHORE` | `0 → 19 m/s` | `0` | **PASS** |

- Standard live-play parity (`iso-play-off.png`, `iso-play-slice.png`) and delayed-switch live driving captures (`iso-delayed-switch-off.png`, `iso-delayed-switch-slice.png`) verified visually with `0` uncaught errors, `0` local HTTP ≥ 400, and `0` `/ink/` requests. (The single `console.warn` logged in `isolation-*.json` is a benign D3D11 HLSL `warning X4122: double precision` compiler info log from the unmodified base game.)

### INK-05 & INK-06 Continuous Native `1920×1080` Slow-Orbit Recordings (`qa/ink/review/gate-b-v4/orbits/`)

Verified by `__inkLabCheckHealth()` before & through each turn, Chromium `<video>` decoded resolution (`probeWebmVideo`), `sharp` keyframe PNG dimensions, and EBML packet-timestamp continuity (`inspectWebmContinuity`):

| File | Size | Viewport / DPR | Decoded `.webm` | Duration | Encoded frames | Max frame gap | Gaps > 200 ms | Solid / GL Err / Local Err |
|---|---:|---|---:|---:|---:|---:|---:|---|
| `orbit-clay-arch-1080p-dpr1.webm` | 5.94 MiB | 1920×1080 / 1.0 | **1920×1080** | 7.97 s | **240** | **48 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-color-arch-1080p-dpr1.webm` | 7.60 MiB | 1920×1080 / 1.0 | **1920×1080** | 8.25 s | **249** | **54 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-concave-shadows-on-1080p-dpr1.webm` | 5.83 MiB | 1920×1080 / 1.0 | **1920×1080** | 7.86 s | **237** | **59 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-concave-shadows-off-1080p-dpr1.webm` | 5.65 MiB | 1920×1080 / 1.0 | **1920×1080** | 7.85 s | **237** | **43 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-concave-shadows-on-1080p-dpr15.webm` | 5.86 MiB | 1280×720 / 1.5 | **1920×1080** | 7.92 s | **233** | **104 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-concave-shadows-off-1080p-dpr15.webm` | 5.49 MiB | 1280×720 / 1.5 | **1920×1080** | 7.82 s | **232** | **92 ms** | **0** | `4/4` · `0` · `0` |
| `orbit-tree-backlit-1080p-dpr1.webm` | 6.00 MiB | 1920×1080 / 1.0 | **1920×1080** | 7.92 s | **239** | **50 ms** | **0** | `4/4` · `0` · `0` |

- **Retained failed clay take (v3):** `qa/ink/review/gate-b-v3/orbits/orbit-clay-arch-1080p-dpr1.webm` (`72` frames, `5,600 ms` max gap, `1` gap > 200 ms — preserved intact for comparison).

### Gate B v4 Lab Invariants & Paired Canopy GPU (`qa/ink/review/gate-b-v4/gate-b-v4-metrics.json`)

- **Local runtime errors:** `0` (`localErrors: []`, `blockedExternalTelemetry: []`)
- **Pixel-only 20-patch sRGB calibration:** `20 / 20` sampled, **`maxChannelDelta = 0`** (`passed: true`)
- **Repeated 24h + weather program count invariance:** `shadowsOn` constant `[28]`, `shadowsOff` constant `[30]` across 2 full cycles × 8 states
- **Fresh-mount `color-arch` stress test (`qa/ink/review/gate-b-v3/color-arch-stress-15x.json`):** `15 / 15` passed across 0–80 ms PNG jitter (`glError = 0`, `solid = true`)
- **Atlas pixel & mip verification (`docs/project-ink/sources/atlas-verification.json`):** `0` RGB/alpha gutter diffs and `0` mip1/mip2/mip3 bleed pixels across all 4 sheets (`trim`, `masks`, `signs`, `leaves`)
- **Paired canopy GPU repeats (8 s warm-up, 5 alternating `ABC`/`CBA` repeats at 1920×1080 DPR 1):**
  - `single`: spray delta median `+0.072 ms` (`+0.030` to `+0.184 ms`, spread `0.154 ms`); shadow proxy delta median `+0.219 ms` (`+0.175` to `+0.335 ms`, spread `0.160 ms`); frame p50 `6.9 ms`
  - `grove50`: `noSpray_noShadow` `5.21–5.35 ms`, `withSpray_noShadow` `4.90–5.05 ms`, `withSpray_withShadow` `4.84–4.92 ms` (spray delta median `-0.340 ms`, shadow delta median `-0.035 ms` — within AMD Radeon iGPU DVFS power-state shift at ~5 ms whole-frame load; frame p50 pinned at `6.9 ms` / 144 Hz refresh)

### INK-01 Control Benchmark Evidence (`qa/ink/control-v2/` + `qa/ink/control-v3/`, Verified Closed in v3 Review)

- **24 comparable-start 60 s route traces** (`qa/ink/control-v3/control-v3-metrics.json`, `raw/*.json`, default production build, `0` `/ink/` requests): worst p95 **`21.5 ms`** at `1920×1080` medium (`drive-boundary-reversal` 21.0, `building-inspection` 21.5, `map-warp-fast-travel` 21.3, `helicopter-flight` 20.9) and **`14.5 ms`** at `1280×720` medium (`14.0 / 14.1 / 14.5 / 14.0`).
- **All-4-tier driving baselines & probe overhead calibration (`deltaP50 = 0.0 ms`):** archived in `qa/ink/control-v2/`.
- **Tracked control outlier (before agreeing budgets):** Desktop `building-inspection` run 1 in `qa/ink/control-v3/raw/desktop-1080p-building-inspection-run1.json` contains an **`8,027.5 ms`** single-frame interval (vs `777.8 ms` / `694.4 ms` on runs 2–3); tracked separately as an unmodified control inspection hitch prior to budget sign-off.

---

## Regression, Lint & Build Checks

- **ESLint:** `0` errors, `0` warnings across `web/src/app/page.tsx` and all Project Ink source & script files (`Mode.tsx`, `Palette.ts`, `InkMaterial.ts`, `Atlas.ts`, `Contours.ts`, `Canopy.ts`, `Lab.tsx`, `author-ink-atlases.mjs`, `ink-baseline.mjs`).
- **TypeScript (`tsc --noEmit`):** `0` errors.
- **Offline suite (`qa/ink/control-v3/offline-baseline.json`):** `8 / 8` active checks pass (`exit 0`); inherited R16 (`check-calder`) reproduced unchanged (`exit 1`, held for `INK-16A`).
- **Next.js builds:** Both preview (`NEXT_PUBLIC_INK_PREVIEW=1 npm run build`) and default production (`npm run build`) compile cleanly with `0` errors and both pass the delayed terrain-worker city-switch live-driving test.

## Follow-up after sign-off

1. Owner agreement on per-tier p95 budgets from `control-v2` + `control-v3` (tracking the `8,027.5 ms` control desktop inspection run 1 outlier separately).
2. Native Urdu typography review remains held (`pending-native-reviewer`) prior to adding Urdu shop lettering.
