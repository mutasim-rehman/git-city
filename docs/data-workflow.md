# Data Workflow

## Purpose

This document explains how raw GitHub user datasets are produced and how they become app-consumable files.

## Source of Truth

- Notebook: `fetch_user_data.ipynb`
- Source datasets:
  - `docs/github_users_islamabad_full.csv`
  - `docs/github_users_karachi_full.csv`
  - `docs/github_users_lahore_full.csv`
  - `docs/github_users_pakistan_full.csv`

## Runtime Datasets

The app should consume curated files from:

- `web/public/data/islamabad.csv`
- `web/public/data/karachi.csv`
- `web/public/data/lahore.csv`

## Recommended Update Process

1. Run notebook cells to refresh source datasets in `docs/`.
2. Validate schema and row counts.
3. Generate/refresh city-level runtime CSVs under `web/public/data/`.
4. Smoke test the web app locally to confirm parsing and rendering.
5. Commit source and runtime data updates together when they are logically related.

## Refreshing a City

Use this to bring one city up to date or to add a developer. The notebook finds new people by location. This tool updates the people already listed.

1. Refresh the source file from GitHub. It needs a working token in `.env`.
   `py refresh_github_users.py <city> --all` (add `--add <login>` for a new developer)
2. Rebuild the game files for that city.
   `py web/scripts/build-world.py --city <city>` then `node web/scripts/build-homes.mjs --city <city>`
3. With the owner's approval, copy the city to the live database.
   `node web/scripts/migrate-to-supabase.mjs --city <city>` (add `--dry-run` to preview)

The tool follows renamed accounts by GitHub ID, saves a backup before it writes, and resumes if stopped. Progress, backups and the last report are in `docs/refresh/<city>/`.

The database script saves the city's live rows to the same backup folder before it writes, never deletes a row, and reads the table back to confirm the result.

Deploy the rebuilt `web/public/world/<city>/` files close to the database update. The game joins the two by username, so a renamed developer shows twice until both are live.

The `github-data-refresher` agent in `.claude/agents/` runs these steps.

## Path Migration Note

If the notebook still reads/writes root-level CSV paths, switch those to `docs/...` so future runs stay consistent with this layout.
