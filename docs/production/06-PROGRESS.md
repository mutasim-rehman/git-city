# Progress

Update this page at the end of every work session. Updated 2026-12-25.

## Milestones

| Milestone | State |
|---|---|
| M0 Release blockers | Not started. Needs the owner's answers in [05-DECISION-LOG.md](05-DECISION-LOG.md) |
| M1 Foundation | Mostly done: checks, picture tools, fast test loop. Open: a build pipeline, splitting `CityCanvas.tsx` |
| M2 Look | Done as Project Ink. Tuning goes on |
| M3 and M4 Places and world | Done as a connected world, see below |
| M5 Gameplay | Driving, crashes and other players work. Open: gamepad, touch, one main goal |
| M6 Experience | Title, garage, map, pause and driving screens are drawn. Some rare screens are not |
| M7 Release | Not started |

## Project Ink, 24 and 25 December

| Asked for | Done |
|---|---|
| Its own way of drawing | Printed tones, pen strokes, ink outlines, wet mirrors, drawn rain and snow, 12 hours and 4 kinds of weather |
| City | Drawn houses, signs, murals, streets and people. An old quarter with 320 family houses. Crown Park with four gardens |
| Places to visit | Cinema, food street, station with a train, market square, civic square, hospital, motor works, petrol oasis, building site, Anarkali gate, cricket club, mountain lodge, village, farm |
| Finds in the park | Observatory, museum and vault, inside and outside |
| Country | Banded mountains, cedar forest, streams, waterfalls, lake, terraces |
| Waterfront | Saffron harbour with boats, jetties and a lighthouse |
| Cars | Our own designs, drawn like car illustrations. Eight garages, inside and outside |
| Developer houses | A cutaway house with one furnished room per project |
| Genesis Heights | The palace, five mansions and ten villas along Founder's Drive. See [08-GENESIS-HEIGHTS.md](08-GENESIS-HEIGHTS.md) |
| Screens | Title, loading, driver page, garage, driving, map, pause, radio, drawn island map |
| Speed | About three times the frame rate on the main streets. First start 8 seconds instead of more than 60 |

## Data

- Islamabad was refreshed from GitHub on 24 December: 19,456 developers, 225,521 repositories, 10.4 million commits.
- Six owners on Genesis Heights were missing. They were added from GitHub: 19,462 developers now.
- **The live database was not changed.** It still holds the old list. The steps are in `docs/data-workflow.md`.
- Copy the new list to the live database and release this version on the same day. Until both are live, 307 renamed developers show twice.
- 97 accounts no longer exist on GitHub. They keep their old numbers. The owner decides if they stay.
- Lahore and Karachi were not refreshed. The GitHub tokens in `.env` expire on 2027-01-23.
- Projects are known for 14,831 people in Islamabad, 28 in Lahore and 8 in Karachi. The others get a house without project rooms.

## Known weak points

| Where | What |
|---|---|
| City from the air | Many small roofs of the same size |
| Mountains | Some steep slopes are plain |
| Food street | 78,000 triangles, the heaviest place |
| Palace | Heavy. The guest wing can show less detail for a moment up close |
| Garages | A car drives through pots and small hedges |
| Light | Jumps a little at 05:24 and 18:54, when sun and moon change places |
| Traffic | Keeps to the right. Pakistan drives on the left |
| Start | Stops for about 3 seconds while the last shaders load |

## Not tested yet

- Two real players on the live service. Only scripted players on one computer.
- Medium and Low quality with the new places.
- A phone or a gamepad.
- Urdu signs, read by a native speaker.

## History before Project Ink

On 24 December the game went through three looks: a harsh comic look, a soft storybook look and a look halfway to anime. The owner rejected the first two and then ordered Project Ink. The same day brought the car physics, the garages, the houses for developers, the smoother multiplayer and the bent streets. Pictures from that day are in `qa/production/gallery/`.
