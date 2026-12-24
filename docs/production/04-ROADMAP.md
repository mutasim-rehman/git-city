# Roadmap

Updated 2026-12-25. M1 to M4 changed shape with Project Ink: the owner asked for the look and eight connected places at once. [06-PROGRESS.md](06-PROGRESS.md) holds the state of each milestone.

## Order

```
M0 Release blockers   (runs alongside everything)

M1 Foundation -> M2 Look -> M3 One district -> M4 World -> M6 Experience -> M7 Release
                                               M5 Gameplay (alongside M4)
```

A milestone is finished only when every "done when" line passes. Each one ends with a gallery run and a speed check.

## M0: Release blockers

| Work | Done when |
|---|---|
| Remove unused audio. The car models are gone. Record every remaining source and licence | Every shipped asset has a named licence |
| Lock database write rules | Anonymous add, change and delete all fail on the live database |
| Add privacy notice, opt-out and analytics consent | A developer can ask to be removed, and analytics stay off until consent |
| Remove old pages. Limit admin login attempts. Filter driver names | `/district` and `?version=2` are gone, and the admin and name fixes are tested |

## M1: Foundation

| Work | Done when |
|---|---|
| Get a production build working, locally and in a build pipeline | Build passes twice in a row |
| Write a benchmark script for the gallery shots | Two runs agree within 5% |
| Split `CityCanvas.tsx` into world, play and screens | Driving no longer re-renders the world |
| Free unused meshes | Memory stays flat over a long drive |

## M2 to M4: Project Ink

| Work | Done when |
|---|---|
| Drawing language, hours and weather | Each hour and each weather is obvious at thumbnail size. Nothing crawls in motion |
| Eight connected places | Commercial street, residential quarter, mountain pass, forest, waterfront, developer house, car showroom and night district each pass the seven questions in [02-VISUAL-BIBLE.md](02-VISUAL-BIBLE.md) |
| Genesis Heights | Every home can be searched, visited and driven to |
| Outskirts at the same quality as the centre | No bare ground or blank shapes on a full road tour |
| Speed | 60 frames a second on a mid-range laptop, 30 on integrated graphics, at every showcase place |

## M5: Gameplay

| Work | Done when |
|---|---|
| Drift, handbrake, suspension, off-road feel | A marked corner can be drifted on purpose |
| Collisions that match what you see | No invisible wall on a fixed test route. Pots and small hedges stop a car or give way |
| Traffic on the left | Cars, lanes, signs and the driver's seat all agree |
| Better camera, map, minimap and navigation | Opening the map keeps the car's state |
| Gamepad and touch | Every action works on keyboard and gamepad |
| One main loop with optional activities: kite, daily races, ghosts, rooftops, festival | A new player can say what to do next |
| Saves per driver | A new driver starts fresh |

## M6: Experience

| Work | Done when |
|---|---|
| Comic screens everywhere | No dark card screens remain |
| First-minute onboarding | New players learn that buildings are real developers |
| Sound mixer, full key remap, accessibility | Mute, reduced motion and a colour-safe map work |
| Audio direction delivered | Every layer in the visual bible is present |

## M7: Release

| Check | Done when |
|---|---|
| Look and stability | Gallery approved. No flicker or clipping |
| Controls and interactions | Full play-through with no broken action |
| Speed | All three quality levels meet budget |
| Loading and errors | Every failure has a way back |
| Data, privacy, licensing | M0 re-tested |
| Deployment | Hosted build passes the same checks |
| Trailer route | A real-gameplay tour: avenue at golden hour, bazaar, developer discovery, hill road, rooftop kite, rainy night, whole world |
