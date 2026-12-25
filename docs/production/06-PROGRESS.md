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
| Its own way of drawing | Printed tones, pen strokes, ink outlines, wet mirrors, drawn rain and snow. 12 hours and 4 kinds of weather, each with its own day and night. Fog lies low over the land |
| City | Drawn houses, roofs with their own floor and things, signs, murals, streets and people. An old quarter with 320 family houses. Crown Park with four gardens and a cricket match you can watch |
| People | They shop, sit, queue, work and stroll in clothes from here, and carry umbrellas in the rain. The bazaars are full. They keep their distance and step aside for you |
| Places to visit | Cinema, food street, station with a train, market square, civic square, hospital, motor works, petrol oasis, building site, Anarkali gate, cricket club, mountain lodge, village, farm |
| Finds in the park | Observatory, museum and vault, inside and outside |
| Country | Banded mountains, cedar forest, streams, waterfalls, lake, terraces, and fields and meadows on the flat land |
| Waterfront | Saffron harbour with boats, jetties and a lighthouse |
| Cars | Our own designs, drawn like car illustrations, with a drawn driver's seat. Eight garages, inside and outside, four of them with a square or yard beside them |
| Flight | A rescue helicopter in truck-art paint with a working cockpit. The kite flight is Basant: bamboo gates, simurghs and a paper lantern |
| Pictures | Photo mode with printed frames |
| Developer houses | A cutaway house with one furnished room per project |
| Genesis Heights | The palace, five mansions and ten villas along Founder's Drive. See [08-GENESIS-HEIGHTS.md](08-GENESIS-HEIGHTS.md) |
| Screens | Title, loading, driver page, garage, driving, map, pause, radio, drawn island map |
| Speed | In the test window (1280 x 800, High) a picture of the main streets takes 12 to 14 ms, enough for more than 70 frames a second. It was 21. At full screen it is about 60. First start 9 seconds instead of more than 60 |
| Quality | Starts on Medium, which looks almost like High. The game remembers the level you pick |
| Low quality | Shows the whole world, without shadows. Before, choosing it during play made mountains, trees, people and your car vanish |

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
| Heavy places | The food street has 78,000 triangles of its own and the palace 82,000. Both are over the budget |
| Garages | A car drives through pots, benches and small hedges. The front of Corniche Boathouse lies in shade in the afternoon |
| Cricket | The scoreboard does not count, and the match makes no sound |
| Boat garden | Sails, nets and oars do not move |
| Fields | Only two tractors. A few long dark marks lie on the palace lawn |
| Helicopter | Hard to see against the houses at dawn |
| Kite flight | Your own kite can hide the middle of the next gate |
| Driver's seat | The mirror shows a drawn street, not the real one. The hands cover some numbers on the dials |
| Photo mode | Rain and snow take about 15 seconds to arrive. The camera passes through trees and people |
| Light | Jumps a little at 05:24 and 18:54, when sun and moon change places |
| Traffic | Keeps to the right. Pakistan drives on the left. A blocked lane stays blocked until you move |

## Not tested yet

- Two real players on the live service. Only scripted players on one computer.
- A phone or a gamepad.
- Urdu signs, read by a native speaker.

## History before Project Ink

On 24 December the game went through three looks: a harsh comic look, a soft storybook look and a look halfway to anime. The owner rejected the first two and then ordered Project Ink. The same day brought the car physics, the garages, the houses for developers, the smoother multiplayer and the bent streets. Pictures from that day are in `qa/production/gallery/`.
