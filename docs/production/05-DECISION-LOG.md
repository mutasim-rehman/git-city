# Decision log

## Waiting on the owner

| # | Question | Recommendation |
|---|---|---|
| 1 | Is the GitHub repository public? | If yes, do questions 2 and 3 before pushing these documents. They describe the gaps |
| 2 | May we check and lock the live database? | Yes |
| 3 | May we remove the unused audio files? | Yes |
| 4 | May we add a privacy notice and an opt-out for developers? | Yes |
| 5 | May we copy the new Islamabad data to the live database? | Yes, together with the release of this version |
| 6 | Should traffic keep to the left, as in Pakistan? | Yes. Today it keeps to the right |

Answered: bold ink with high contrast is not the look. The unused car model files may go, and they are gone.

## Decided

The owner can overturn any of these.

| ID | Decision | Why | Cost to reverse |
|---|---|---|---|
| D3 | One screen pass draws the ink, materials draw the paint | Lines stay the same everywhere, and nothing swims | High |
| D4 | Keep the web stack | Data, driving and loading already work | High |
| D6 | Islamabad first. Lahore and Karachi share the world | Most developers with project details are in Islamabad | Medium |
| D7 | Real GitHub work shapes the houses | It is the game's identity | Medium |
| D10 | One main goal: find developers and visit them | Too many goals compete | Medium |
| D12 | Bend the picture, not the map | Streets look natural and crashes stay exact | Low |
| D13 | Start in a garage, then choose a car | The owner asked for it. Eight garages, each with its own three cars | Low |
| D14 | Other players' cars are played back slightly late | Smooth beats instant | Low |
| D15 | Stop writing player positions to the database | Nothing read them, and it cost a write every five seconds per player | Low |
| D16 | The look is a graphic novel: 70% comic, 25% anime, 5% realism | The owner's Project Ink brief and its approved image | High |
| D17 | Replace the lighting of every material with printed tones | A filter over ordinary models looks cheap | High |
| D18 | Fix pen strokes to the ground, not to the screen | Screen patterns crawl. The owner had them removed once | Low |
| D19 | Draw every building in code with one tool, the press | No downloads, one material, fast, and nobody else has these shapes | High |
| D20 | One file for what is solid, one for the drawing | Walls you see and walls you hit can no longer drift apart by accident | Low |
| D21 | One picture of the ground holds all lamplight | A thousand lamps cost the same as one | Medium |
| D22 | 14 special places are drawn by hand | The city needs places to steer by. Generated blocks alone feel the same | Low |
| D23 | An old residential quarter behind the market | A city of shops only is not a city | Low |
| D24 | Genesis Heights reads one list of homes | The owner wants to add homes later without touching the engine | Low |
| D25 | An owner without a GitHub account can have a home | The owner asked for it. Their page shows the house and no numbers | Low |
| D26 | Hospital and ambulances carry a white H on blue | The red cross and the red crescent are protected signs | Low |
| D27 | Cars keep their own drawings, no downloaded models | The owner's brief | Medium |
| D28 | The kite flight is Basant, the spring kite festival | A kite over rooftops belongs here. The old ray creature and its light beam did not | Low |
| D29 | One plan of the fields feeds the paint, the plants and the map | A row of wheat always stands on a painted furrow, and the map tells the truth | Low |
| D30 | Fog lies low | You see hills above it from the palace, and the streets stay readable | Low |
| D31 | Orange smoke marks a landing site | The brief rules out artificial light beams. Smoke shows from 785 metres | Low |
| D32 | Low quality keeps every drawing and line, and leaves out shadows | The look must survive on a slow computer | Low |
| D33 | Everything that moves shares one parcel to the graphics chip | Many small lists cost a third of every picture | Medium |
| D34 | People on a pavement go round in one loop and mind the person in front | In a full bazaar 12 in 100 stood inside somebody else. Now it is 1 in 100 | Low |
| D35 | A computer starts on Medium, and the game remembers what you pick | Medium looks almost like High and keeps 60 frames a second at full screen. High drops to 50 | Low |

## Overturned

| ID | Old decision | Replaced by |
|---|---|---|
| D1 | The production plan replaces the Project Ink gates | D16. Project Ink is the look, without its lot-by-lot approvals |
| D2 | Soft storybook is the base look | D16 |
| D5 | Prove one district before the rest | The owner asked for eight connected places at once |
| D8 | Test animated character models from outside | People are drawn in code like everything else |
| D9 | Traffic drives on the left | Open, see question 6. The code keeps to the right |
| D11 | The look sits halfway between anime and comic | D16 |

## Risks

| Risk | Response |
|---|---|
| Release builds fail when drive C: is full | `build.sh` keeps temporary files on E:. Free space on C: first |
| New places slow the game down | `check-drawings.mjs` counts triangles. Measure the frame rate after every new place |
| The first start loads all shaders in one go, about 3 seconds | The loading page covers it. The first picture shows only when everything is ready |
| Developers object to appearing | Ship the opt-out before launch |
| Urdu mistakes on signs | A native speaker reads every sign before release |
