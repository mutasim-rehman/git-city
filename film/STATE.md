# Northstar trailer: state

Mode: **Run it** (the owner asked for no routine questions). The owner approves the final film only.

## The idea

One star, one drive. A child on the observatory terrace points at the evening star. A yellow car leaves the garage, crosses the city in the rain, and drives on through a dawn and a day until the road ends at a lake. The child stands there under the same star. The star becomes the title.

Every word in the film belongs to the world. The first line hangs in the sky with the star in its middle. The second is painted on a road and lights up when the headlamps pass. The title stands on a ridge as a big lit sign. The credit is lit by the star.

Loglines weighed:
1. **The star** (picked): a child points at a star, a driver goes to find it. It explains the name of the game and gives every shot a direction.
2. One day in the city, dawn to dusk. Killed: a postcard, nobody wants anything.
3. The lost signal, a hunt for a radio mast. Killed: needs words to be understood without sound.

## The grid

96 beats a minute, 4 beats a bar. One bar is 2.5 s, or 75 frames at 30 frames a second. 12 bars are exactly 30 s. Cuts fall on half beats (0.3125 s).

| Start | Shot | What we see | Why it is there |
|---|---|---|---|
| 0.00 | s01 | An astronomer at the telescope. The focus moves to a boy who points at a star | The question |
| 2.50 | s02 | The city lights up under snow peaks. EVERY CITY (star) HAS A STORY. | The world, in one picture |
| 5.00 | s03 | Two headlamps come on where the star stood | The hero |
| 5.93 | s04 | The engine needle climbs | It wakes |
| 6.57 | s05 | The car bursts out of the garage into the rain | It leaves |
| 7.50 | s06 | A wheel on wet asphalt | Speed you can touch |
| 8.43 | s07 | Umbrellas in the bazaar. The focus finds the car | People live here |
| 9.70 | s08 | The gate of the food street, a taxi, a giant kettle | Colour and life |
| 10.63 | s09 | The bazaar from above. EVERY ROAD LEADS SOMEWHERE. is painted on the road | The way out |
| 12.50 | s10 | A steam train on the viaduct at dawn | The world opens |
| 14.37 | s11 | The bridge over the lake, snow peaks, waterfall | The big breath |
| 17.50 | s12 | A cedar forest in mist. The car tears past, leaves whirl up | Drums return |
| 18.73 | s13 | A six in the evening | A country at play |
| 20.00 | s14 | From above: a giant paper bird glides over the park and the cricket ground | The surprise |
| 20.93 | s15 | A helicopter crosses the clock tower and the sun | The icon |
| 21.87 | s16 | From the driver's seat, the lake opens up | We are the driver |
| 22.50 | s18 | The boy, the woman and the car under the star. The lamps go out | The answer |
| 25.00 | title | NORTHSTAR, An Open-World Experience | |
| 27.50 | credit | A GAME BY MUTASIM UR REHMAN | |

The star stands at the same place in four pictures: the end of s02, the end of s18, the title and the credit. That is in the middle, a fifth below the upper edge.

## How it is made

- `film/studio.mjs` serves the game's own source to a hidden browser on the fast graphics card and takes orders.
- `film/shoot.mjs` asks for stills and takes. `film/roll.mjs` films every shot of the cut list.
- `film/shots/` holds the shot list: cameras, cast, weather, hour.
- `film/title/` holds the letters: the sign, the credit, the words in the sky and on the road.
- `film/sound/` writes the score and prepares the effects.
- `film/cut.json` is the cut. `film/finish.py` makes the film from it, `film/check.py` checks it. See `film/FINISHING.md`.
- `web/src/film/` is the film mode inside the game: a set that mounts the world and nothing else, a camera with splines and lenses, and a film stock that adds many exposures into each frame.
- `film/out/` holds everything made (not in git).

To make the film again: `node film/shoot.mjs open`, `node film/roll.mjs`, `python film/finish.py all`, `node film/shoot.mjs close`.

## Decisions

- Picture 1920 x 804 (2.39 to 1) inside 1920 x 1080, 30 frames a second, shutter half open.
- The bend of the streets is pinned to each set, because it follows the camera in the game and would make the world swim.
- The browser that draws the film is started by the script itself, hidden, and never shows its window. No screen is recorded.
- The third suggested line, THE WORLD IS YOURS TO DISCOVER., is left out. The last shot is quiet, and the boy who points at the star already says it.
- Broke "text cards on top of the picture" because small type on a busy city could not be read on a phone. The words are now things in the world, about 1.5 times larger.
- Broke "ask first how involved" because the owner asked for a run without routine questions.

### Made for the film only

Water thrown up by the tyre in s06, leaves in the forest in s12, the flight path of the paper bird in s14, the words in s02 and s09, the ridge with the sign. The pen line behind the cricket ball is left out in s13. Everything else is the game as it is.

### Better in the game because of the film

- The North Star is a real star with points, and its rings no longer look like grey discs.
- The thin side falls drop from ledge to ledge.
- The boy on the observatory terrace has the size of a boy.
- The steam of the mountain train is one plume, not a row of balls.
- Lamplight slides over a moving car softly. Before, it left marks like stains.
- The fog-lamp panel of the Comet GT no longer flickers.

## Notes inbox
