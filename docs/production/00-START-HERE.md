# Git City: start here

Updated 2026-12-25.

## The game in one line

An illustrated South Asian city you can drive, walk and fly through, where the buildings house real GitHub developers.

## Where we stand

| Part | State |
|---|---|
| Look | New. The whole world is drawn in ink and flat printed colour. The name of this work is Project Ink |
| World | City, old quarter, harbour, lake, forest, mountain road, fields, village, farm and the hill district Genesis Heights |
| Things to visit | 14 special places, 3 finds in the park, 8 garages, 16 homes on the hill, a cutaway house for every developer with projects |
| Play | Driving, walking, helicopter, kite, map, photo mode, driving with other players |
| Speed | About 60 frames a second at full screen on the main streets with a laptop's built-in graphics. In a small window more than 70, where it was 21 |
| Public release | **Blocked.** Privacy notice, opt-out, licences and database locks are missing. See M0 in [04-ROADMAP.md](04-ROADMAP.md) |

[06-PROGRESS.md](06-PROGRESS.md) says what is finished, what is weak and what nobody has tested.

## Read next

| You need | Read |
|---|---|
| How it should look and sound | [02-VISUAL-BIBLE.md](02-VISUAL-BIBLE.md) |
| How it is built, and every check | [03-ARCHITECTURE.md](03-ARCHITECTURE.md) |
| How to draw a place, a home or a garage | [07-HOW-TO-DRAW.md](07-HOW-TO-DRAW.md) |
| Who lives on Genesis Heights, and how to add a home | [08-GENESIS-HEIGHTS.md](08-GENESIS-HEIGHTS.md) |
| What to do in what order | [04-ROADMAP.md](04-ROADMAP.md) |
| Why we chose this, and open questions | [05-DECISION-LOG.md](05-DECISION-LOG.md) |
| What was wrong on 24 December | [01-AUDIT.md](01-AUDIT.md) |

## Run it

```
node qa/production/gallery/tools/loop.mjs      then open http://localhost:3100
```

This starts the game without a build. The live database is switched off. For the real thing use `npm run build` and `npm start` in `web/`.

## Rules for anyone working on this

1. Claim a visual improvement only with a picture from the running game. If the picture looks mediocre, the work is not finished.
2. Compare it with the pictures in `qa/production/gallery/`.
3. Delete nothing and push nothing without the owner's yes.
4. Make a checkpoint before any destructive change.
5. Never write to the live database while testing.
6. Commit one feature at a time.

## Branches

| Branch | Holds |
|---|---|
| `project-ink` | Everything described here |
| `genesis-heights` | The hill district. Joined into `project-ink` |
| `master` | The game before Project Ink |

`project-ink` and `genesis-heights` exist only on this computer. `master` is also on GitHub.
