# Visual regression gallery

Same places, same times, same camera. Compare every change against the baseline.

## Folders

| Folder | What it holds |
|---|---|
| `2026-12-24-baseline/` | The game before the transformation, plus the three comic-look experiments |
| `refined-look/` | The soft storybook look. Use `n4-`, `n5-` and `n6-`. Lower numbers are earlier attempts |
| `anime/` | The halfway-to-anime look. Start with `before-after.jpg` and `highlights.jpg`. Later letters are newer |
| `tools/` | Scripts to repeat the shots |

## Read the file names

| Prefix | Meaning |
|---|---|
| `now-` | Today's game, 12 places and conditions |
| `look-` and `view-` | Same frame under: 0 today, 1 bold ink, 2 clean line, 3 print pop |
| `ui-` | Menus and screens |
| `sheet-` | Side-by-side summaries |

## Repeat the shots

1. `sh tools/build.sh`, then `sh tools/build.sh start`. This runs the game offline on port 3100.
2. `node tools/receiver.mjs <new-folder-name>` saves the screenshots.
3. Open `http://localhost:3100/?sandbox=1`.
4. Paste `tools/capture.js` into the page and run `__enter()`.
5. Run `__run("name", Object.keys(__S))`. Poll `__log` until it ends with `done`.

Other scripts: `bot.js` adds scripted players (open the game with `?room=tab`), `drive.js` holds keys and records a drive, `sky.js` tries a new cloud shader, `joins.js` checks road joins and `sheet.cjs` makes contact sheets.

The 2026-12-24 shots were taken at 1600×900, high quality, on AMD Radeon integrated graphics, with a development build.
