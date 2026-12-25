# Northstar trailer: state

Mode: **Run it** (the owner asked for no routine questions). The owner approves the final film only.

## The idea

One star, one drive. On the observatory terrace a boy points at the evening star, and a woman stands beside him. The two get into a yellow car, leave the garage, cross the city in the rain, and drive on through a dawn and a day. At dusk the road out of the old quarter runs through a gate, and there it is: the star stands over a palace on a hill. They race up past the homes of Genesis Heights. At the end they stand at the foot of the palace, and the star climbs out of its lotus. The star becomes the title.

The owner asked for three things in this cut: redo the first trailer, show what is new in the game, and include the palace and Genesis Heights. So the whole last act, 6.3 of 30 seconds, plays there.

Every word in the film belongs to the world. The first line hangs in the sky with the star in its middle. The second is painted on a road and lights up when the headlamps pass. The title stands on a ridge as a big lit sign. The credit is lit by the star.

Loglines weighed:
1. **The star** (picked): a child points at a star, and they drive off to find it. It explains the name of the game and gives every shot a direction.
2. One day in the city, dawn to dusk. Killed: a postcard, nobody wants anything.
3. The lost signal, a hunt for a radio mast. Killed: needs words to be understood without sound.

## The grid

96 beats a minute, 4 beats a bar. One bar is 2.5 s, or 75 frames at 30 frames a second. 12 bars are exactly 30 s. The big cuts fall on beats (0.625 s), and the bat meets the ball on the beat where the drums return.

| Start | Shot | What we see | Why it is there |
|---|---|---|---|
| 0.00 | s01 | The camera glides under a telescope to a woman and a boy. He points at a star | The question |
| 2.50 | s02 | The city lights up under snow peaks. EVERY CITY (star) HAS A STORY. | The world, in one picture |
| 5.00 | s03 | Two headlamps come on where the star stood. The two sit in the car | The hero |
| 5.93 | s04 | The engine needle climbs | It wakes |
| 6.57 | s05 | The car bursts out of the garage into the rain | It leaves |
| 7.50 | s06 | A wheel on wet asphalt, then the two faces behind the glass | Speed, and who is driving |
| 8.43 | s07 | Umbrellas in the bazaar. The focus leaves a girl and finds the car | People live here |
| 9.70 | s08 | The gate of the food street. The car sweeps past in front of it | Colour and life |
| 10.63 | s09 | The bazaar from above. EVERY ROAD LEADS SOMEWHERE. is painted on the road | The way out |
| 12.50 | s10 | A steam train on the viaduct, right through the low sun | The world opens |
| 14.37 | s11 | The camera starts beside the car and rises until lake, bridge and falls lie open | The big breath |
| 15.93 | s14 | From above: a giant paper bird glides over the park and the cricket ground | The first surprise |
| 17.17 | s13 | A six. The blow falls when the drums return | A country at play |
| 18.00 | s13b | We fly behind the ball, towards the skyline | The second surprise |
| 18.73 | h1 | Dusk. The Anarkali gate frames the palace on its hill, and the star comes out over it | There it is: the goal |
| 20.00 | h2 | Up the hill beside a helicopter, past ten homes, with the car on the road below | Genesis Heights |
| 21.23 | h3 | The car slides through the last hairpin. Dust, and the lotus over it | The race |
| 22.50 | h4 | The two at the foot of the water stairs. The camera falls back over the fountains and the great falls until the whole palace stands there and the star climbs out of its lotus | The answer |
| 25.00 | title | NORTHSTAR, An Open-World Experience | |
| 27.50 | credit | A GAME BY MUTASIM UR REHMAN | |

The star stands at the same place in four pictures: the end of s02, the end of h4, the title and the credit. That is in the middle, a fifth below the upper edge.

## How it is made

- `film/studio.mjs` serves the game's own source to a hidden browser on the fast graphics card and takes orders.
- `film/shoot.mjs` asks for stills and takes. `film/roll.mjs` films every shot of the cut list.
- `film/shots/` holds the shot list: cameras, cast, weather, hour. `film/cast.js` says who sits in the car.
- `film/title/` holds the letters: the sign, the credit, the words in the sky and on the road.
- `film/sound/` writes the score and prepares the effects.
- `film/cut.json` is the cut. `film/finish.py` makes the film from it, `film/check.py` checks it. See `film/FINISHING.md`.
- `web/src/film/` is the film mode inside the game: a set that mounts the world and nothing else, a camera with splines and lenses, and a film stock that adds many exposures into each frame.
- `film/out/` holds everything made (not in git).

To make the film again: `node film/shoot.mjs open`, `node film/roll.mjs`, `python film/finish.py all`, `node film/shoot.mjs close`.

### Film alone

The laptop has little memory to spare. While the studio films, nothing else heavy may run: no sound, no export, no tests. Close the studio before `finish.py all`. If memory runs out, the browser stops itself and the take fails. The good take from before then stays, because a new one only gets its name when it is whole.

## Decisions

- Picture 1920 x 804 (2.39 to 1) inside 1920 x 1080, 30 frames a second, shutter half open.
- Every frame is the sum of 48 to 144 full pictures: moments while the shutter is open, times spots on the lens. Shots where something rushes past close to the camera get more moments (`moments` in the cut list).
- The picture is drawn a little larger than it is shown. Reflections on a wet road need to see what lies just outside the frame.
- The bend of the streets is pinned to each set, because it follows the camera in the game and would make the world swim.
- The browser that draws the film is started by the script itself, hidden, and never shows its window. No screen is recorded.
- The third suggested line, THE WORLD IS YOURS TO DISCOVER., is left out. The palace shot says it better without words.
- The plate GIT 001 stays. It is a wink to the developers who live in the city.
- Broke "text cards on top of the picture" because small type on a busy city could not be read on a phone. The words are now things in the world, about 1.5 times larger.
- Broke "ask first how involved" because the owner asked for a run without routine questions.

### Made for the film only

- The woman and the boy ride in the car. In the game the player's own figure sits at the wheel.
- The words in the sky (s02) and on the road (s09), and the ridge with the big sign.
- The flight path of the paper bird (s14).
- The first light on the viaduct (s10) is the game's evening sun.
- In the last act the star stands in the east, over the palace. In the game it stands in the north. It is drawn at the size of the title's lens, so it does not jump at the cut.
- The helicopter in h2 follows a path of the film.
- In the first second of h4 the lamps burn lower than in the game. Close to the stairs a dozen of them shine on the same steps, and the stone turned white.
- Left out for single shots: the pen line behind the ball, drifting motes and blown leaves, helicopter pads, one parked car in s08 and one in h3.

Everything else is the game as it is.

### Better in the game because of the film

1. The North Star is a real star with points, and its rings no longer look like grey discs.
2. The thin side falls drop from ledge to ledge.
3. The boy on the observatory terrace has the size of a boy.
4. The steam of the mountain train is one plume, not a row of balls.
5. Lamplight slides over a moving car softly. Before, it left marks like stains.
6. The fog-lamp panel of the Comet GT no longer flickers.
7. The two duelling kites keep an even speed.
8. People walk round parked cars, carts, kiosks and benches. Before, they walked through them.
9. Parked cars and traffic have closed wheels with rims.
10. The awnings of the food carts hang above the umbrellas, and the sugar cane lies inside the counter.
11. The figures on the dials no longer touch the ticks.
12. Tyres throw up low, see-through water on a wet road, not white balls.
13. Somebody sits behind the wheel, and the glass is clear enough to see them.
14. The seats are round and padded.
15. The steering wheel is on the right from outside too.
16. The cricket ball is round and has a stitched seam.
17. The jets over the palace canal are smooth arcs that break into drops. Before, they looked like bent pipes.

## Notes inbox
