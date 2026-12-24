# Audit: where Git City stands

Date: 2026-12-24.

**Proof column.** *Played*: seen in the running game. *Checked*: confirmed in the code or files. *Read*: from a code review and not re-tested, so confirm before you rely on it.

## Verdict

The base is good: driving, data, loading and a large world. The game is not ready for the public, for three reasons:

1. It does not look like one game.
2. Most of it feels empty.
3. It has legal, privacy and security gaps.

![Twelve places and conditions in today's game](../../qa/production/gallery/2026-12-24-baseline/sheet-now.jpg)

## Look

| Finding | Proof |
|---|---|
| Three art styles clash: painted title screen, soft realistic game, comic preview on 11 of 1,823 buildings | Played |
| Colours are washed out. The pale ground reads as snow | Played |
| Golden hour looks the same as afternoon | Played |
| Night is dim and rain is hard to see | Played |
| The default game has no outlines | Played |
| Downtown from the air reads as Manhattan, not Islamabad | Played |
| People are block figures | Played |
| Sky, water, people and signs need replacing. Buildings, roads and trees need rework | Read |

## World

| Finding | Proof |
|---|---|
| Most streets away from the start point have no people and few or no shops | Played |
| One facade repeats down whole streets | Played |
| The high pass shows bare orange ground and blank pillars | Played |
| The west district has striped ground | Played |
| The map shows identical grid blocks, made-up English names and a hard square edge | Played |
| Glowing beams and floating diamonds mark places (`Archipelago.tsx:167-197`) | Read |

## Driving and play

Driving feel was not tested by hand. Handling findings come from the code.

| Finding | Proof |
|---|---|
| The driving and collision base is solid and worth keeping | Read |
| No drift, weak handbrake, no jumps or suspension. Top speed 68 to 81 km/h (`VehicleController.ts:72-118`) | Read |
| Walls stop the walker about 1 m early (`airspace.ts:148-149`) | Read |
| Some park landmarks can be driven through. Cars pass through people | Read |
| Water and cliffs stop the car with no message | Read |
| Opening the map or pausing stops the car dead (`Game.ts:48-51`) | Read |
| No gamepad or touch. Key remapping covers 10 keys | Read |
| Too many goals compete: mail, tapes, district lights, puzzles, kite, circuit. Stamps cannot be spent | Read |
| Saves live only in the browser. A new driver name inherits old progress | Read |
| Traffic drives on the right (`NpcTraffic.ts:280-291`). Pakistan drives on the left | Checked |

## Screens, sound and first minute

| Finding | Proof |
|---|---|
| The showroom is the best screen | Played |
| The pause menu is a plain dark card | Played |
| The title says Northstar. The air view says Git City | Read |
| Nothing tells a new player that buildings are real developers | Read |
| There is no master mute | Read |
| Loading, retry and crash screens work well | Read |

## GitHub data

| Finding | Proof |
|---|---|
| 77,859 developers: Islamabad 19,455, Lahore 32,560, Karachi 25,844 | Checked |
| Project details exist for 14,528 in Islamabad (75%), 28 in Lahore and 8 in Karachi | Checked |
| For everyone: lifetime commits, repository count, year group, field | Checked |
| With project details: name, description, language, topics, stars, forks, last update | Checked |
| Building height comes from the plot, not from GitHub work (`lib/district/world.ts:86-91`) | Checked |

**What this means:** Islamabad can show real work in its buildings now. Lahore and Karachi cannot until their project data is collected.

## Speed

Development build, AMD integrated graphics, 1600×900, high quality. The laptop's RTX 4050 was not measured.

| Place | Frames per second | Draw calls | Triangles |
|---|---|---|---|
| Avenue, afternoon | 44 | 556 | 3.9M |
| Avenue, golden hour | 46 | 553 | 3.9M |
| Avenue, night | 35 | 552 | 3.9M |
| Avenue, rain at night | 47 | 505 | 3.8M |
| Bazaar street | 43 | 451 | 3.2M |
| Cafe street | 54 | 406 | 2.7M |
| Mountain road | 51 | 255 | 3.1M |
| High pass | 51 | 142 | 1.7M |
| Marina | 45 | 346 | 2.2M |
| Quay | 44 | 312 | 2.5M |

JavaScript memory was about 337 MB at load.

## Code health

| Finding | Proof |
|---|---|
| `CityCanvas.tsx` is 2,122 lines and runs almost everything | Checked |
| The whole scene re-renders every 120 ms while driving (`CityCanvas.tsx:1028-1041`) | Read |
| Building meshes are never freed (`Fabric.tsx:409-428`) | Read |
| Lower quality settings do not reduce geometry (`CityCanvas.tsx:770-803`) | Read |
| About 360 material references across 53 files, with no shared look | Checked |
| When the live connection fails, updates fall back to about 20 requests a second | Played |
| No automated tests or build pipeline | Read |

## Release blockers

| # | Problem | Proof | Fix |
|---|---|---|---|
| 1 | 14 audio files are public. 11 never play, including a 65 MB song and files named after films and brands. There is no licence record | Checked | Remove the unused files. Record a licence for the rest |
| 2 | Unused 3D car models are public. One allows non-commercial use only. Others require credit | Checked | Remove |
| 3 | The database rules in the repository let anyone add, change or delete any player (`web/supabase_schema.sql:83-101`). The live database was not checked | Checked | Check live, then lock |
| 4 | Real people appear with no notice, consent or way to opt out | Read | Add notice and opt-out |
| 5 | Analytics record driver names and searches without consent. Anyone can write to those tables (`supabase_analytics_lockdown.sql:52-73`) | Read | Ask consent, lock tables |
| 6 | Admin login has no attempt limit, and sessions cannot be revoked (`adminAuth.ts:15-26`) | Read | Fix both |
| 7 | Old pages are public: `/district` and `?version=2` | Read | Remove |
| 8 | Driver names are not filtered | Read | Filter |
| 9 | The source of the title art, `northstar.webp` and the icon is unknown | Read | Confirm or replace |

Deleting a file does not remove it from git history.

## Keep, improve, redesign, remove

| Action | What |
|---|---|
| **Keep** | Driving and collision core, data loading, background workers, loading and error screens, generated radio, developer search, showroom, approved art sheet |
| **Improve** | Buildings, trees, terrain, map, camera, helicopter, kite |
| **Redesign** | Look, light and colour, people, water and sky, shops and signs, screens, onboarding, goals, audio |
| **Remove** | Unused audio and models, old pages, floating beams and diamonds, goals that compete with the main loop |

## Not checked

- ~~A production build.~~ It now passes.
- Frame rate on the RTX 4050.
- The live database.
- Whether the GitHub repository is public.
- Phones, gamepads and other browsers.
- Lahore and Karachi in play, and the story missions from start to finish.
