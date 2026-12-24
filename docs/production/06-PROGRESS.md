# Progress tracker

Update this page at the end of every work session.

## Status

| Milestone | Status |
|---|---|
| M0 Release blockers | Not started. Needs owner answers |
| M1 Foundation | Started: gallery, test scripts, working release build |
| M2 Look | Halfway-to-anime look across sky, clouds, trees, hills, water, roads and menus. Waiting for owner's review |
| M3 One district | Not started |
| M4 World | Started: bending streets, 8 garages, country roads, flats for developers |
| M5 Gameplay | Started: real gravity, grip and crashes, 6 different cars, live multiplayer code |
| M6 Experience | Started: title page, pause page, map, minimap, garage and flat screens in one paper style |
| M7 Release | Not started |

## Done on 2026-12-24

- Played the game and saved a baseline gallery.
- Reviewed code for rendering, gameplay, screens, data and release readiness.
- Built a comic-look prototype behind `?look=`. Type check passed. Lint found no errors.
- Drew 11 colour keys and cut 8 panels from the approved art sheet.
- Wrote this plan.

### Second session, same day

- Replaced the harsh look with the soft storybook look.
- Removed the horizontal lines. They came from drawing outlines at a different size from the picture.
- Fixed pale mint lawns, pavements and hills. City ground was being painted as a country-road verge.
- Redrew trees, pines, clouds, sky, sea, rivers and the park pond.
- Rewrote car handling: weight, drifting, hills, small jumps, tyre smoke and skid marks.
- Deleted the unused 3D model files, with the owner's approval. They can be restored from git.
- Release build, type check, physics test and collision test pass.

### Third session: the owner's nine-part list

| Asked for | Done |
|---|---|
| Anime sky, trees, grass, hills | Painted clouds for day, afternoon, dusk and night. Gnarled trees with leaf clusters and blossom. Flower beds. Far hills fade to violet |
| Water and waterfall | Clear turquoise lake with reflections and foam. A cliff waterfall with separate strands and mist |
| Natural city | Streets bend and tilt a little. Worn kerbs, patched tar, parked cars, power lines, stone walls |
| Real people and traffic | New people with local clothes and walking. Traffic uses the player's car models |
| Real physics | Gravity, tyre grip and weight. Walls push the car back. Crashes dent, spin and slow it |
| Garages and cars | Garage comes first, then the car. 8 garages. Each car has its own stats, handling and shape |
| Jitter | Car, camera and world now move on the same clock |
| Multiplayer | New sending and smoothing. Two test drivers share a street, see each other, and can crash |
| Road joins | One surface at each junction. No overlapping roads |
| Menus | Pause page, map, minimap and helicopter panel match the game |
| Flats | Every developer with project details has a cutaway flat, one furnished room per project. "Visit a flat" is on the main menu |

Start with these new files: `FlatScreen.tsx`, `GarageScreen.tsx`, `flatModels.ts`, `garageModels.ts`, `AnimeTrees.ts`, `PaintedSky.tsx`, `Water.ts`, `bend.ts`, `game/net/room.ts`, `game/net/track.ts`. [03-ARCHITECTURE.md](03-ARCHITECTURE.md) explains them.

### Fourth session: fresh GitHub data for Islamabad

The developer data was about seven months old. This session refreshed Islamabad only.

| Item | Result |
|---|---|
| Developers in the source file | 19,455 to 19,456. `FatimaMalik131` added |
| Refreshed from GitHub | 19,359. None unread |
| Changed username | 307, followed by GitHub ID |
| Accounts that no longer exist | 97, kept with their old numbers |
| Repositories | 201,342 to 225,521 |
| Commits | 5.76 million to 10.38 million |
| Followers | 69,579 to 77,166 |
| Stars | 82,389 to 99,444 |
| Developers with project details | 14,528 to 14,825 |
| Shared buildings | 264 to 406 |

- New tool: `refresh_github_users.py`. New agent: `github-data-refresher` in `.claude/agents/`. Steps are in `docs/data-workflow.md`.
- Files changed: `docs/github_users_islamabad_full.csv`, `web/public/data/islamabad.csv` and everything in `web/public/world/islamabad/`. Lahore and Karachi files are untouched.
- `web/scripts/build-world.py` and `build-homes.mjs` take `--city`.
- `web/scripts/migrate-to-supabase.mjs` takes `--city` and `--dry-run`. It saves the live rows first, renames by GitHub ID, never deletes a row, and reads the table back to confirm.
- Backups, the report and the log are in `docs/refresh/islamabad/`. Git does not track that folder.

Still open:

1. The live Supabase table still holds the old Islamabad data. The owner asked for the update. Auto mode blocked the script, so the owner has to run it or allow it: `node web/scripts/migrate-to-supabase.mjs --city islamabad --dry-run`, then the same without `--dry-run`.
2. Commit and deploy the changed Islamabad files close to the database update. The game joins the two by username, so each of the 307 renamed developers shows twice until both are live.
3. The owner decides whether the 97 deleted accounts stay in the city.
4. One rename waits. `i220988-abdurrehman` is now `IbneRaees` on GitHub, but a deleted account still has that name in the file. It clears when that row is removed.
5. One account, `Awan`, holds 6.86 million of the commits. A single repository of theirs has 4 million. The number is what GitHub reports.
6. Lahore and Karachi are not refreshed. The GitHub tokens in `.env` expire on 2027-01-23.

## Changed files, not committed

Second session only. For the third, use `git status`.

| File | Change |
|---|---|
| `web/src/components/city/Print.tsx` | Storybook finish and edge smoothing |
| `web/src/lib/city/artDirection.ts`, `Festival.tsx`, `Climate.tsx` | Light, sky and clouds by hour |
| `Boughs.ts`, `Planting.tsx`, `terrain.ts` | Trees, pines and hill colours |
| `Calder.tsx`, `Boulevard.tsx` | Sea, rivers and pond |
| `Surfaces.ts`, `painterly.ts` | Ground colour fix and softer shading |
| `VehicleController.ts`, `Impact.ts`, `cars.ts`, `StreetView.tsx`, `TyreTrail.tsx` | Car handling, suspension and tyre effects |
| `.gitignore` | Lets `docs/production/` be tracked |
| `qa/production/` | New: gallery, targets, scripts |

## Next

1. Owner answers the questions in [05-DECISION-LOG.md](05-DECISION-LOG.md).
2. Engineer continues M1: benchmark script, split `CityCanvas.tsx`.

## Known gaps

- Speed on AMD integrated graphics at 1600×900, driving, nothing else running: High 35 to 50 frames a second, Medium 45 to 64, Low 41 to 63. The baseline was 19 to 29. The main avenue is the slowest place, and Low does not help there, so the processor is the limit.
- Multiplayer has only been tested between scripted drivers on one computer. It needs two real players on the live service.
- Flats need project details. Islamabad has them for 14,825 people, Lahore for 28, Karachi for 8.
- Trees in the hills do not stop the car.
- `CarShowroom.tsx` has no use now.
- Lint still reports 28 older errors in 9 city files.
- `web/scripts/optimize-models.mjs`, `web/public/draco/` and the `/models/` rule in `next.config.ts` have no use now that the models are gone.
- The image links in these documents need `qa/production/` to be committed with them.
