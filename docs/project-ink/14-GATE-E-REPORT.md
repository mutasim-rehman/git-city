# 14  /  Gate E Conditions and Air Report

**Milestone:** Gate E · Conditions and air (`INK-18`, `INK-19`, `INK-20`)  
**Base revision:** `9301a16` plus the existing uncommitted Gate D working copy. Index left empty.  
**Worker role:** implementation evidence only. No gate verdict.

Preview stayed off by default. Physics, routes, player camera, NPC behavior, saves, paints, and Gate D quay art were not changed to satisfy assertions. INK-21, INK-22, and Gate G were not started. The world was not expanded.

## Scope delivered

| Ticket | Visible work | Evidence |
|---|---|---|
| INK-18 | Six time keys, weather overlays, altitude haze, Ink sky in `?ink=slice`, night emission by stable phase and Relay bit, painted sidewalk pools, compact task-cue icons | `qa/ink/review/gate-e/p6-midnight-*.png`, `p2-day-control-hud-1080p.png`, `ink18-24h-scrub-1080p.webm` |
| INK-19 | Preview rain field, cover cull, wet road, puddles, storefront streaks, taillight strips, hull strips, Print wet-trace suppress, Air rain hidden while simulation stays mounted | `p7-rain-*.png`, `p1-dry-1755-hud-1080p.png`, `ink19-shelter-then-clear-1080p.webm`, `p4-rain-glints-hud-1080p.png` |
| INK-20 | Fuselage bands, distant roof merges, street microgeometry retired in flight, overview pick heights, aerial P8 | `p8-aerial-*.png`, `p1`–`p5` slice stills. Flight/H/tower/kite stills from the latest take are missing because capture aborted. |

## Commands and exit codes

All commands used `TEMP`/`TMP` = `E:\git-city\qa\ink\tmp`.

| Command | Exit |
|---|---|
| `node scripts/check-ink-clearance.mjs` | 0 |
| `node scripts/check-ink-sites.mjs` | 0 |
| `npx tsc --noEmit` | 0 |
| `npx eslint` on Gate E harness and changed Ink/source files listed below | 0 |
| `npx next build --webpack` with `NEXT_PUBLIC_RENDER_TEST=1 NEXT_PUBLIC_INK_PREVIEW=1` | 0 · BUILD_ID `LlyLauPuDzxE99L5sgyKk` |
| `npx next start -p 3099` | started, later stopped |
| `node scripts/gate-e-verify.mjs --port 3099 --out ../qa/ink/review/gate-e` | 1 · failures recorded below |
| `node scripts/ink-baseline.mjs --offline --out ../qa/ink/review/gate-e/offline-baseline.json` | 0 · 9/9. The baseline script treated the `--out` path as a directory, so files landed in `qa/ink/review/gate-e/offline-baseline.json/` |
| v2 connected tour into `qa/ink/review/gate-e-connected-tour/` | skipped · C: free space fell to about 11 MB |
| clean production rebuild with both flags absent | skipped · C: free space cannot hold it |

Clearance remained 121,968 pass samples, min gap `0.555 m`, Ringway `0.3894 m`. Three-city sites remained 11 Gate D lots and 181/242/304 workspaces.

## Affected files

Gate E touched:

- `web/src/components/city/ink/Palette.ts`
- `web/src/components/city/ink/InkMaterial.ts`
- `web/src/components/city/ink/Street.tsx`
- `web/src/components/city/ink/Wet.tsx` (new)
- `web/src/components/city/ink/Roofs.ts` (new)
- `web/src/components/city/Climate.tsx`
- `web/src/components/city/Festival.tsx`
- `web/src/components/city/Print.tsx`
- `web/src/components/city/Calder.tsx`
- `web/src/components/city/Kestrel.tsx`
- `web/src/components/city/Archipelago.tsx`
- `web/src/components/CityCanvas.tsx`
- `web/scripts/gate-e-verify.mjs` (new)

Gate D dirty files remain in the tree and were not reverted.

## Evidence paths

Latest live packet: `qa/ink/review/gate-e/`

- P6: `p6-midnight-hud-1080p.png`, `p6-midnight-hud-hidden-1080p.png`, canvas sidecars
- P2 daytime control: `p2-day-control-hud-1080p.png`
- INK-18 scrub: `ink18-24h-scrub-1080p.webm` (kept; continuity failed)
- Power still: `ink18-power-night-1080p.png`
- P7: `p7-rain-hud-1080p.png`, `p7-rain-hud-hidden-1080p.png`
- P1 dry 17:55: `p1-dry-1755-hud-1080p.png`
- INK-19 clip: `ink19-shelter-then-clear-1080p.webm`
- P4 rain: `p4-rain-glints-hud-1080p.png`
- P8: `p8-aerial-hud-1080p.png`, `p8-aerial-hud-hidden-1080p.png`
- P1–P5 slice: `p1-slice-1080p.png` … `p5-slice-1080p.png`
- Metrics: `gate-e-metrics.json`
- Negatives: `negative-tests/`
- Offline: `offline-baseline.json/offline-baseline.json`

Failed takes kept:

- `qa/ink/review/gate-e/attempt-1-failed/`
- `qa/ink/review/gate-e/attempt-2-failed/`
- `qa/ink/review/gate-e/attempt-3-failed/`
- `qa/ink/review/gate-e/attempt-4-failed/`

## Failed checks

1. Latest harness exit 1. `INK-18 24h scrub` WebM had `maxFrameGapMs=6959` and `gapsOver200ms=1`.
2. Latest live capture aborted during INK-20 flight after P8: browser was closed while `northstarProbe` ran. H, cockpit, tower orbit, landing, and kite stills were not written in the latest packet.
3. HUD-hidden stills still show Free roam / Scene chrome. Walking `C` does not toggle clean; the harness re-entry path did not produce a clean HUD-hidden frame.
4. `p1-slice-1080p.png` still shows rain after the P7 fixture. Weather had not fully returned to clear.
5. Connected tour rerun skipped.
6. Clean production rebuild skipped.

Negative tests behaved as required: frozen identical pair failed, empty WebM failed, daytime still submitted as P6 failed (`mean=91.34`).

## Visual comparison against approved P6 / P7 / P8

Approved sheet: `docs/project-ink/approved.png`. Daytime controls: `qa/ink/review/gate-d-v4c-connected-tour/` and `qa/ink/review/gate-c-v3/`.

**P6.** Latest midnight sidewalk still is ordinary walking height, hour 0, cobalt walker, warm shop openings, readable route, night sky. Mean luma `53.62`. Differences that remain: clock is cropped or absent from this sidewalk framing; approved P6 is a denser night street with stronger window pools and a clearer clock/sky separation; upstairs windows also glow; HUD-hidden capture is not actually HUD-free; film-dark road is readable but darker than the approved panel.

**P7.** Latest rain still is the P1 chase pose at 17:55, yellow rear, visible rain strokes, wetter/darker road, wetness `0.78`. Differences that remain: approved P7 has stronger red taillight fragments and shop-color streaks across the lane; current streaks are thin and pale; road is not a mirror, which matches the reject rule, but the illustrated red/cream wet read is weaker; HUD-hidden still still shows HUD.

**P8 / H.** Latest aerial still is a live overview, not an image plane. Coast, bridges, parks, and roof fields are visible. Differences that remain: approved P8 is a painted regional roofscape; current overview still shows stock distant fabric and the accepted Gate D limit of regional coverage; roof-merge boxes are a coarse overlay rather than a full connected roofscape; unchanged distant territory is the existing city and is not claimed as redesigned. H chase, cockpit, landing, tower orbit, and kite replay were not captured in the latest packet. Attempt-4 flight stills are walking-camera frames and are not flight proof.

## Holds and limits

No worker verdict. Root decides. Outstanding carried items remain: hardware budgets, control inspection outlier, native Urdu validation, Fleet role/physics mismatch, regional P8 coverage. Gate G stays unauthorized.

## Independent review · Gate E v1 · Changes required · 2026-12-23

Root architect. Independent QA: `qa/ink/review/gate-e-qa/`. Gate E is not closed. INK-21 stays held.

P6 HUD-on walking midnight keeps a readable route, warm shop opening and night sky. P7 HUD-on keeps yellow rear, rain strokes and a readable lane. P8 HUD-on is a live overview. Those residues do not close the gate.

Blocking misses: HUD-hidden stills still show HUD chrome; P7 asphalt lacks red taillight fragments; 24 h scrub freezes for 6959 ms; shelter clip still shows rain at the end; P1 slice still shows leftover rain; latest H/flight assets are absent; attempt-4 H stills are walking cameras; connected tour was skipped.

Next: Gate E v2 from `handover/10-NEXT-IMPLEMENTATION-PROMPT.md`. Preserve this v1 packet.

C: free space ended near 11 MB. `qa/ink/tmp/c-temp-rescue/` holds Local Temp files moved off C: so capture could continue.

---

[Decision log](10-DECISION-LOG.md) · [Gate D report](13-GATE-D-REPORT.md) · [Testing](09-TESTING-AND-ACCEPTANCE.md)
