# Pause handover · 2026-12-24 00:21 PKT

The owner stopped work. Do not resume implementation, QA, capture, or gate review until the owner asks. This file is the continuation brief.

## Role

Act as Git City's root architect, creative director, and independent gate reviewer through Gate F. Preserve `docs/project-ink/approved.png` (SHA-256 `5A95D426BCA2AF4BFD07467C3D77CA70FB0ADEBD9F8743B731188CCDC114FA5E`). Preserve gameplay, saves, and unrelated code. Do not commit, push, reset, or clean the tree. Do not start Gate G. Stop after Gate F with an evidence package.

For every later iteration: dispatch implementation from `10-NEXT-IMPLEMENTATION-PROMPT.md`, commission a separate read-only QA subagent, personally inspect diffs/captures/traces, record the verdict in `docs/project-ink/10-DECISION-LOG.md`, correct if inadequate, advance only if accepted.

## Workspace

- Path: `E:\git-city`
- Branch: `master` tracking `origin/master`, ahead 3
- HEAD: `9301a16baa3a6ec7648d64c65a5004a2d062fae2`
- Index: empty. Working copy is dirty with uncommitted Gate B–E work. Never reset to obtain a control.
- `TEMP`/`TMP` must be `E:\git-city\qa\ink\tmp`. C: was ~559 MB free at pause; E: ~112 GB. Recheck C: before any build.
- One Chrome at a time. Decode WebMs with same-origin HTTP Range 206.

## Gate status

| Gate | Status |
|---|---|
| A Art and architecture | Accepted |
| B Laboratory | Accepted |
| C Street | Accepted |
| D Connected slice | Accepted · 2026-12-23 · packet `qa/ink/review/gate-d-v4c/` |
| E Conditions and air | **Changes required** after v1. V2 started, then paused mid-edit. |
| F Play and cost | Held. INK-21 and INK-22 not started. |
| G Expansion | Unauthorized |

Documented D limits that remain: reverse P4 hulls stay slivers under the rail; diagnostic waterline cameras compress the shore gap; untreated high-rises remain beyond the pilot.

Outstanding beyond D: hardware budgets, control inspection outlier, native Urdu validation, Fleet role/physics mismatch, regional P8 coverage.

## What Gate E v1 proved and failed

V1 packet: `qa/ink/review/gate-e/`. Independent QA: `qa/ink/review/gate-e-qa/`. Root verdict: changes required. Full review is in `10-DECISION-LOG.md` and `14-GATE-E-REPORT.md`.

Holds: P6 walking midnight route/sky; P7 rain strokes and readable lane; live P8 overview; offline checks; negative tests.

Blocking misses:
1. HUD-hidden stills still showed HUD. Walking/drive `C` is rear view. Helicopter `C` already toggled `clean`.
2. P7 lacked red taillight fragments on asphalt.
3. `ink18-24h-scrub-1080p.webm` froze 6959 ms.
4. Shelter clip and `p1-slice-1080p.png` still showed rain.
5. Latest H/flight assets missing. Attempt-4 H stills were walking cameras.
6. Connected tour skipped.

P6 must stay the P2 walking pose at midnight. Do not reframe it as a drive shot to chase the approved clock. The accepted P2 daytime control also crops the clock.

## Pause state · partial unverified Gate E v2 edits

Two v2 workers ran. The first aborted during reading and wrote nothing. The second, after the stop order, claimed it had changed no files. That claim is false. Writes landed at 00:19–00:20:

| File | What landed | Verified? |
|---|---|---|
| `web/src/components/CityCanvas.tsx` | Walking/aerial `C` and `O` toggle `clean`; `data-clean`; Radio `hidden={clean}` | No build, no capture |
| `web/src/components/city/ink/Wet.tsx` | Ten broken red tail-fragment planes behind the coupe | No capture |
| `web/src/components/city/ink/Street.tsx` | Night pool opacity raised toward `0.44` | No capture |
| `web/src/components/city/Post.tsx` | Help text already says `O hide HUD` | Confirm it matches runtime |
| `web/scripts/gate-e-v2-verify.mjs` | New unrun harness: `O` hide, HUD-hidden pixel/text asserts, ship-mode asserts, rain-clear waits | Never executed |

Not present at pause:
- `qa/ink/review/gate-e-v2/`
- `qa/ink/review/gate-e-v2-connected-tour/`
- v2 submission in the decision log
- v2 evidence section in the Gate E report
- preview rebuild after these edits

Treat every v2 edit as incomplete until inspected, built, captured, QA'd, and root-reviewed. Do not revert them blindly; inspect first. Do not overwrite `qa/ink/review/gate-e/` or `web/scripts/gate-e-verify.mjs`.

## Resume sequence when the owner asks to continue

1. Reconcile HEAD, dirty tree, and the four files above. Read `10-NEXT-IMPLEMENTATION-PROMPT.md`.
2. Finish Gate E v2. Keep preview off by default. No physics, route, player-camera, NPC, save, paint, or Gate D quay-art changes to satisfy assertions.
3. Required v2 evidence in `qa/ink/review/gate-e-v2/`:
   - P6 P2-pose midnight, HUD-on then actually HUD-hidden
   - continuous 24 h scrub, no gap over 200 ms, hour visibly changes
   - P7 rain 17:55 with readable red fragments, lane readable, not a mirror
   - shelter-then-clear clip that ends clear
   - dry P1–P5 slice stills
   - P4 rain walking quay, coupe not blocking the path
   - live P8 overview
   - Kestrel H chase, cockpit, landing, eight tower orbits, kite replay, flight WebM from `mode === "ship"`
   - negatives, traces, metrics
4. Rerun the connected tour into `qa/ink/review/gate-e-v2-connected-tour/`.
5. Independent QA, then root review. Accept E only if the packet meets `09`.
6. Only then start Gate F: INK-21 Bound detail residency, then INK-22 Validate and freeze.
7. Stop after F. Do not start G.

## Read first

1. This file
2. `docs/project-ink/handover/00-START-HERE.md` then the rest of the handover
3. `docs/project-ink/10-DECISION-LOG.md` independent Gate E v1 review
4. `docs/project-ink/14-GATE-E-REPORT.md`
5. `docs/project-ink/handover/10-NEXT-IMPLEMENTATION-PROMPT.md`
6. `qa/ink/review/gate-e-qa/qa-report.md`
7. `docs/project-ink/approved.png` P6/P7/P8
8. `docs/project-ink/09-TESTING-AND-ACCEPTANCE.md` Gate E/F rows

## Hard constraints

- No staging, commits, or push
- No Gate G, no world expansion
- No worker self-verdict
- Preserve every prior packet, including failed takes
- Root decides progression
- Owner paused the session at 2026-12-24 00:21 PKT
