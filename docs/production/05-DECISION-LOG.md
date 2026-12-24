# Decision log

## Waiting on the owner

| # | Question | Recommendation |
|---|---|---|
| 1 | Is the GitHub repository public? | If yes, do questions 2 and 3 first, before pushing these documents. They describe the gaps |
| 2 | May we check and lock the live database? | Yes |
| 3 | May we remove the unused audio and car model files? | Yes |
| 4 | May we add a privacy notice and opt-out for developers? | Yes |
| 5 | ~~Is bold ink the look?~~ Answered: no, softer | Closed |
| 6 | Can disk space be freed so production builds run? | Yes |

## Decided

Dated 2026-12-24. The owner can overturn any of these.

| ID | Decision | Why | Cost to reverse |
|---|---|---|---|
| D1 | This plan replaces the Project Ink gates | Ink covers 11 buildings. Approving lot by lot cannot reach 1,823 | Low |
| D2 | Soft storybook is the base look. It replaces bold ink | The owner does not want a cheap or high-contrast cartoon | Low |
| D3 | Screen pass first, materials second | The whole world improves at once | Low |
| D4 | Keep the web stack | Data, driving and loading already work | High |
| D5 | Prove one district before the rest | Quality and speed are proven before cost multiplies | Low |
| D6 | Islamabad first. Lahore and Karachi get the shared look, not new districts | Islamabad identity, and 75% of its developers have project details | Medium |
| D7 | Real GitHub work shapes the buildings | It is the game's identity | Medium |
| D8 | Test soft animated character models in the first district | Block people look weakest. This is a judgement, not yet proven | Low |
| D9 | Traffic drives on the left | The city is in Pakistan | Medium |
| D10 | One main goal: find developers and light up their district | Too many goals compete today | Medium |
| D11 | The look sits between anime and comic | The owner asked for it, with five reference images | Low |
| D12 | Bend the picture, not the map | Streets look natural and crashes stay exact | Low |
| D13 | Start in a garage, then choose a car | The owner asked for it. Eight garages, each with its own three cars | Low |
| D14 | Other players' cars are played back slightly late | Smooth beats instant. The old way jumped 2.6 to 8.7 m between frames in the test | Low |
| D15 | Stop writing player positions to the database | Nothing read them, and it cost a write every five seconds per player | Low |

## Risks

| Risk | Response |
|---|---|
| Lines shimmer in motion | Test early in M2. Use thicker lines, edge smoothing and model outlines |
| The look is too slow on weak graphics | Measure early and keep a lighter Low setting |
| Production builds fail when drive C: is full | `build.sh` keeps temporary files on E:. Also build in a pipeline |
| Splitting `CityCanvas.tsx` breaks play | Small steps, each with a gallery run and a drive test |
| Developers object to appearing | Ship the opt-out before launch |
| Ambition outruns capacity | Cut districts, never quality |
