# Roadmap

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
| Remove unused audio and models. Record every remaining source and licence | Every shipped asset has a named licence |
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

## M2: The look

| Work | Done when |
|---|---|
| Turn the prototype into the real screen pass | All 12 baseline shots have lines |
| Stop line shimmer and dot noise | None visible in a 30-second drive recording |
| Fix ground colour, golden hour, night and rain | Each time of day is obvious at thumbnail size |
| Build the shared toon materials | Every surface near the start point uses them |
| Keep it affordable | The look costs 2 ms or less per frame on integrated graphics |

## M3: One district to final quality

Scope: Blue Avenue and its bazaar, around the start point.

| Work | Done when |
|---|---|
| Final buildings, shopfronts and signs, driven by GitHub data | Owner approves side-by-side against the targets |
| Soft, animated people and left-hand traffic | Movement is visible from the start point |
| District sound and comic HUD | No old-style card appears during the district loop |
| One complete goal: find a developer and hear their story | At least 5 first-time players manage it within 2 minutes |
| Meet the budgets | 60 fps on the RTX 4050 laptop, 30 on integrated graphics |

**Stop rule:** if the district is not approved, improve it. Build nothing else.

## M4: The world

| Work | Done when |
|---|---|
| Districts with their own shape and colour | A tester names 7 of 8 districts from unlabelled screenshots |
| Low-rise sectors, hill backdrop, water, forests, viewpoints, hidden rewards | The view from the air reads as Islamabad |
| Outskirts at the same quality as the centre | No bare ground or blank shapes on a full road tour |
| Load and free districts as the player moves | Budgets hold on every gallery shot |

## M5: Gameplay

| Work | Done when |
|---|---|
| Drift, handbrake, suspension, off-road feel | A marked corner can be drifted on purpose |
| Collisions that match what you see | No invisible wall on a fixed test route |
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
