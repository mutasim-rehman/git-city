# Git City production plan: start here

Updated 2026-12-24.

## The goal

Release Git City as a public game: a playable comic book of a Pakistani city, where the buildings hold real GitHub developers.

## Where we stand

- **Works:** driving, walking, helicopter, kite, map, eight garages, developers' flats, driving with other players, real developer data.
- **Does not work:** most streets are empty. Legal, privacy and security gaps block a public release.
- **New:** the look now sits halfway between anime and comic: painted skies, layered trees, silky waterfalls, curving streets and paper menus. Add `?look=plain` to the game address to compare.

## The plan in one line

Fix the look, then the shapes, then the life. Prove one district before building the rest.

## Read next

| You need | Read |
|---|---|
| What is wrong | [01-AUDIT.md](01-AUDIT.md) |
| How it should look and sound | [02-VISUAL-BIBLE.md](02-VISUAL-BIBLE.md) |
| How to build it | [03-ARCHITECTURE.md](03-ARCHITECTURE.md) |
| What to do in what order | [04-ROADMAP.md](04-ROADMAP.md) |
| Why we chose this, and open questions | [05-DECISION-LOG.md](05-DECISION-LOG.md) |
| What is done | [06-PROGRESS.md](06-PROGRESS.md) |

## Rules for anyone working on this

1. Claim a visual improvement only with a screenshot from the running game.
2. Compare it with the gallery in `qa/production/gallery/`.
3. Build no second district until the owner approves the first.
4. Delete nothing and push nothing without the owner's yes.
5. Make a checkpoint before any destructive change.
6. Never write to the live database while testing. The test server script points it at a dead address.

## Older plan

This plan replaces Project Ink in `docs/project-ink/`. Its approved art sheet and ink materials are reused.
