# Northstar trailer: state

Mode: **Run it** (the owner asked for no routine questions). Owner approves the final film only.

## The idea

One star, one drive, no words. A child on the observatory terrace points at the evening star. A yellow car leaves the garage, crosses the city in the rain, and follows that star through a night and a day, up to the pass. The film ends under the same star, and the star becomes the title.

Loglines weighed:
1. **The star** (picked): a child points at a star, a driver goes to find it. It explains the name of the game and gives every shot a direction.
2. One day in the city, dawn to dusk. Killed: a postcard, nobody wants anything.
3. The lost signal, a hunt for a radio mast. Killed: needs words to be understood without sound.

## The grid

96 beats a minute, 4 beats a bar. One bar is 2.5 s, or 75 frames at 30 frames a second. 12 bars are exactly 30 s.

| Bars | Time | What happens | Music |
|---|---|---|---|
| 1 to 2 | 0 to 5 | Observatory, the star over the city. EVERY CITY HAS A STORY. | Night air, drone, the star motif alone |
| 3 | 5 to 7.5 | Garage: headlights, wheel, dials, out of the door | Hit on 5.0, engine, pulse starts |
| 4 to 5 | 7.5 to 12.5 | The city in the rain | Drums, string figure, building |
| 6 to 7 | 12.5 to 17.5 | Dawn beyond the city. EVERY ROAD LEADS SOMEWHERE. One landscape breathes | Drums fall away, wide warm chord, melody |
| 8 | 17.5 to 20 | Forest, village, people | Drums return |
| 9 to 10 | 20 to 25 | Kites, helicopter, driver's seat, mountain road, last rise to the star | Climax, then one beat of silence before 25.0 |
| 11 | 25 to 27.5 | NORTHSTAR, An Open-World Experience | Great chord on 25.0 |
| 12 | 27.5 to 30 | A GAME BY MUTASIM UR REHMAN | Motif alone, last note rings out |

## How it is made

- `film/studio.mjs` serves the game's own source to a hidden browser on the fast graphics card and takes orders.
- `film/shoot.mjs` asks for stills and takes.
- `film/shots/` holds the shot list: cameras, cast, weather, hour.
- `web/src/film/` is the film mode inside the game: a set that mounts the world and nothing else, a camera with splines and lenses, and a film stock that adds many exposures into each frame.
- `film/out/` holds everything made (not in git).

## Decisions

- Picture 1920 x 804 (2.39 to 1) inside 1920 x 1080, 30 frames a second, shutter half open.
- The bend of the streets is pinned to each set, because it follows the camera in the game and would make the world swim.
- The browser that draws the film is started by the script itself, hidden, and never shows its window. No screen is recorded.
- Broke "ask first how involved" because the owner asked for a run without routine questions.

## Notes inbox
