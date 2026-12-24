# Architecture overview

Git City turns GitHub data into a city you can drive through.

| Part | Where |
|---|---|
| The game | `web/`. Next.js, React Three Fiber, three.js |
| Data the game reads | `web/public/data/` and `web/public/world/` |
| Source data and data tools | `docs/*.csv`, `refresh_github_users.py`, `fetch_user_data.ipynb`. See [data-workflow.md](data-workflow.md) |
| Pictures and test tools | `qa/production/gallery/` |

## From GitHub to the screen

1. A script collects developers and their projects from GitHub into `docs/*.csv`.
2. `web/scripts/build-world.py` and `build-homes.mjs` give every developer a fixed address and write the small files the game reads.
3. The browser loads those files, builds the city in background workers and draws it.

The full description is in [production/03-ARCHITECTURE.md](production/03-ARCHITECTURE.md).
