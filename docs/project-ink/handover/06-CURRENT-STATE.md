# Working-copy snapshot before adding this package

Branch master, HEAD 9301a16baa3a6ec7648d64c65a5004a2d062fae2. Control 7d15a3a → A cb32f92 → B 40f93f0 → C 9301a16. Index empty at inspection. Local edits are essential. Never reset this tree to obtain a control. Compare using git show and separate builds.

## Inventory

- Modified docs/project-ink/10-DECISION-LOG.md, web/scripts/check-ink-sites.mjs, web/src/components/CityCanvas.tsx.
- Modified under web/src/components/city/ — Archipelago.tsx, Calder.tsx, LivingCrowds.tsx, PostScene.tsx, Radio.tsx, ink/Sites.ts, ink/Street.tsx, ink/Volumes.ts.
- Also modified web/src/game/airspace.ts, web/src/lib/city/relief.ts and scenery.ts in that same city library.
- Untracked under web/src/components/city/ink/ — CutBank.ts, Garden.ts, Market.ts, Person.tsx, Quay.ts. Under web/scripts/ — check-ink-clearance.mjs, gate-d-verify.mjs, gate-d-v2-verify.mjs, gate-d-v3-verify.mjs.
- Untracked evidence includes qa/ink/control/, extra control-v2 stills, earlier B, B v2/v3 and C artifacts and all three D folders. web/cinema/ contains unrelated-looking generated output and dependencies. Ownership unconfirmed. Exclude it from Ink changes. Use git status --short --untracked-files=all for exact expansion and git diff --cached for index verification.
- Root docs/ ignore rule hides the local [D report](../13-GATE-D-REPORT.md) and this package from ordinary Git status. A clone omits those, unstaged edits and untracked D files. Transfer the working copy or explicitly include reviewed paths when authorized. The v2 tour exceeds 100 MiB. Check host limits before publishing. Never bulk-stage outputs or secrets.

## Evidence ledger

Paths relative to [qa/ink](../../../qa/ink/). Open actual files. Metrics are observations at capture time, not guarantees for the current dirty tree.

|Evidence|Meaning|
|---|---|
|[Control](../../../qa/ink/control-v2/), [B v4](../../../qa/ink/review/gate-b-v4/)|Fixtures, offline baseline, gate-b-v4-metrics.json and isolation-gate-b-v4.json. Compare lab and default production.|
|[C v2](../../../qa/ink/review/gate-c-v2/), [C v3](../../../qa/ink/review/gate-c-v3/)|P1 gameplay pairs, floor/paint/flight checks and junction retest. Retain 9/9 sites, saved Cobalt after reload, repair 12→0 and both directions.|
|[D v1](../../../qa/ink/review/gate-d/), [D v2](../../../qa/ink/review/gate-d-v2/)|Compare p2-cafe-garden, p3-calder-bend and p5-garden-clock-sky slice/off pairs. gate-d-connected-tour-1080p.webm had 4,254 packets across 184.95 s, 136 ms maximum gap. Report records 573 samples and zero warps/reloads. Prior independent checks passed TypeScript, three cities and 121,968 pass samples, minimum gap 0.555 m. These apply to v2.|
|[D v3](../../../qa/ink/review/gate-d-v3/), [metrics](../../../qa/ink/review/gate-d-v3/gate-d-v3-metrics.json)|Local submission, empty failures and localErrors. Offline 9/9 reported. No fresh full browser run during handover. Inspect three WebMs, five stills, metrics and offline-baseline.json.|

## Immediate findings

1. **Flight proof fails.** All 40 samples have x=432 and z=−1148 while altitude reaches 151.8 m. This proves ascent inland. The [harness](../../../web/scripts/gate-d-v3-verify.mjs) checks engagement, count, maximum AGL and gaps. It accepts zero horizontal travel. The [low view](../../../qa/ink/review/gate-d-v3/p4-quay-waterline-underside-slice-1080p.png) shows masonry and ground. Require legible geometry and a real crossing. No evidence here of broken helicopter physics.
2. **Loops remain ambiguous.** Walker 10035 now uses x=312–346. Turns at x≈317,341,316,341 are real progress over v2. Starting mid-leg and dividing four turns by two can overcount complete returns. Validate the starting phase, full cycles and actual obstacles. Zero reported overlaps covers only the tested proxies.
3. **P4 improved, visual decision pending.** [South](../../../qa/ink/review/gate-d-v3/p4-quay-south-slice-1080p.png) and [reverse](../../../qa/ink/review/gate-d-v3/p4-quay-reverse-north-slice-1080p.png) show masts, cabins and gear. Hulls remain largely hidden, nets read as smooth green piles and workers are inconspicuous. Compare moving views against P4 before prescribing art changes.

## Live Gate D / E state · 2026-12-23

Independent D v4c review: **accepted**. Gate D is closed. Packet is `qa/ink/review/gate-d-v4c/`. Tour rerun is `qa/ink/review/gate-d-v4c-connected-tour/`. QA artifacts are `qa/ink/review/gate-d-v4c-qa/`. Documented D limits: reverse P4 hulls remain slivers under the rail; diagnostic waterline cameras compress the shore gap; untreated high-rises remain beyond the pilot.

Independent Gate E v1 review: **changes required**. Packet is `qa/ink/review/gate-e/`. QA artifacts are `qa/ink/review/gate-e-qa/`. Residues that hold: P6 walking midnight route/sky, P7 rain strokes and readable lane, live P8 overview, offline checks, negative tests. Blocking misses: HUD-hidden stills still show HUD; P7 lacks red taillight fragments; 24 h scrub freezes 6959 ms; shelter clip and P1 slice still show rain; latest H/flight assets missing; attempt-4 H stills are walking cameras; connected tour skipped.

**Paused 2026-12-24 00:21 PKT by owner request.** Gate E v2 started and left unverified partial edits in `CityCanvas.tsx`, `Wet.tsx`, `Street.tsx`, and unrun `web/scripts/gate-e-v2-verify.mjs`. No `qa/ink/review/gate-e-v2/` packet exists. Continuation brief: [11-PAUSE-HANDOVER.md](11-PAUSE-HANDOVER.md). Next assignment when resumed: [10-NEXT-IMPLEMENTATION-PROMPT.md](10-NEXT-IMPLEMENTATION-PROMPT.md) Gate E v2. INK-21 stays held. Outstanding beyond D are hardware budgets, the control inspection outlier, native Urdu validation, Fleet role/physics mismatch and regional P8 coverage. Gate G remains unauthorized. Preserve all historical evidence. Keep `TEMP`/`TMP` on `E:\git-city\qa\ink\tmp`.
