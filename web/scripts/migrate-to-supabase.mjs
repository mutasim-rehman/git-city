/**
 * Copies the city CSV files into the live Supabase table `github_users`.
 *
 *   node scripts/migrate-to-supabase.mjs                              all three cities
 *   node scripts/migrate-to-supabase.mjs --city islamabad             one city
 *   node scripts/migrate-to-supabase.mjs --city islamabad --dry-run   show what would change, write nothing
 *
 * A developer who changed their GitHub username keeps their row: rows are
 * matched by GitHub ID first, so no one appears twice.
 *
 * Before the first change to a city, every live row of that city is saved to
 * docs/refresh/<city>/backup/. After the last change, the table is read back
 * and compared with the CSV. Rows are never deleted.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { csvParse } from "d3-dsv";
import { createClient } from "@supabase/supabase-js";
import { assignSectorFromRepoMetadata } from "./lib/assign-sectors.mjs";
import { planRenames } from "./lib/plan-renames.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(WEB_ROOT, "..");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const eq = trimmed.indexOf("=");
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

// Load env from web/.env.local, web/.env, then repo-root .env
loadEnvFile(path.join(WEB_ROOT, ".env.local"));
loadEnvFile(path.join(WEB_ROOT, ".env"));
loadEnvFile(path.join(REPO_ROOT, ".env"));

const ALL_CITIES = ["islamabad", "karachi", "lahore"];
const argv = process.argv.slice(2);
const DRY_RUN = argv.includes("--dry-run");
const cityArgs = argv.flatMap((arg, i) => (arg === "--city" ? [String(argv[i + 1] ?? "").toLowerCase()] : []));
// A mistyped --dry-run must not turn into a real write.
const strayArgs = argv.filter((arg, i) => arg !== "--dry-run" && arg !== "--city" && argv[i - 1] !== "--city");
if (strayArgs.length) {
  console.error(`Error: unknown option ${strayArgs.join(" ")}. Use --city <name> and --dry-run.`);
  process.exit(1);
}
const unknownCities = cityArgs.filter((city) => !ALL_CITIES.includes(city));
if (unknownCities.length) {
  console.error(`Error: --city must be one of ${ALL_CITIES.join(", ")}. Got: ${unknownCities.join(", ") || "(nothing)"}`);
  process.exit(1);
}
const CITIES = cityArgs.length ? cityArgs : ALL_CITIES;

// Retrieve Supabase credentials from the environment
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env");
  console.error("Get the service_role key from Supabase → Project Settings → API.");
  console.error("Use SUPABASE_SERVICE_ROLE_KEY (no NEXT_PUBLIC_ prefix) — it must stay server-side only.");
  process.exit(1);
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "[WARN] Using NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY. Rename it to SUPABASE_SERVICE_ROLE_KEY so Next.js does not expose it in the browser."
  );
}

if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY === process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.error("Error: SUPABASE_SERVICE_ROLE_KEY must be the service_role key, not the anon key.");
  process.exit(1);
}

// Create Supabase client (service role key is preferred for bulk migrations to bypass RLS policies)
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

const PAGE_SIZE = 1000;
const BACKUP_PAGE_SIZE = 500; // full rows are large
const BATCH_SIZE = 1000;
const MAX_FAILED_ROWS = 20;
const NUMBER_COLUMNS = ["public_repositories", "lifetime_commits", "followers", "total_stars"];
const MATCH_COLUMNS = `id, username, github_id, ${NUMBER_COLUMNS.join(", ")}`;

// PostgreSQL text and jsonb cannot hold a NUL character.
const withoutNul = (value) => String(value ?? "").replace(/\u0000/g, "");

function parseIntField(value, fallback = 0) {
  const n = parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(n) ? n : fallback;
}

function parseRepoMetadata(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw, (_key, item) => (typeof item === "string" ? withoutNul(item) : item));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function resolveCsvPath(city) {
  const candidates = [
    path.join(REPO_ROOT, "docs", `github_users_${city}_full.csv`),
    path.join(WEB_ROOT, "public", "data", `${city}.csv`),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
}

/** How many rows the live table holds for one city. */
async function countLiveRows(city) {
  const { count, error } = await supabase
    .from("github_users")
    .select("id", { count: "exact", head: true })
    .eq("city_id", city);
  if (error) throw error;
  return count ?? 0;
}

/**
 * Reads every live row of one city, a page at a time, and hands each page to `onPage`.
 * Stops with an error if the pages do not add up to the table's own count,
 * so a short read is never mistaken for the whole city.
 */
async function readLiveRows(city, columns, pageSize, onPage) {
  const expected = await countLiveRows(city);
  let read = 0;
  for (;;) {
    const { data, error } = await supabase
      .from("github_users")
      .select(columns)
      .eq("city_id", city)
      .order("id")
      .range(read, read + pageSize - 1);
    if (error) throw error;
    if (!data.length) break;
    onPage(data);
    read += data.length;
  }
  if (read !== expected) {
    throw new Error(`Read ${read} rows for ${city} but the table counts ${expected}. Something else may be writing to it. Nothing further was done.`);
  }
  return read;
}

/** Every row the live table holds for one city: just the columns needed to match and compare people. */
async function fetchLiveRows(city) {
  const rows = [];
  await readLiveRows(city, MATCH_COLUMNS, PAGE_SIZE, (page) => rows.push(...page));
  return rows;
}

/** Saves every live row of one city, all columns, to a file. This is the way back if the update goes wrong. */
async function backupLiveRows(city) {
  const folder = path.join(REPO_ROOT, "docs", "refresh", city, "backup");
  fs.mkdirSync(folder, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const file = path.join(folder, `supabase-github_users-${city}-${stamp}.jsonl`);
  const out = fs.openSync(file, "w");
  let saved = 0;
  try {
    saved = await readLiveRows(city, "*", BACKUP_PAGE_SIZE, (page) => {
      fs.writeSync(out, page.map((row) => JSON.stringify(row) + "\n").join(""));
    });
  } finally {
    fs.closeSync(out);
  }
  console.log(`[BACKUP] Saved ${saved} live rows to ${path.relative(REPO_ROOT, file)}`);
}

/** CSV rows that the live table does not hold, or holds with a different GitHub ID or headline number. */
function compareWithLive(liveRows, records) {
  const liveByName = new Map(liveRows.map((row) => [row.username, row]));
  const missing = [];
  const different = [];
  for (const record of records) {
    const live = liveByName.get(record.username);
    if (!live) missing.push(record.username);
    else if (Number(live.github_id) !== record.github_id || NUMBER_COLUMNS.some((column) => live[column] !== record[column])) {
      different.push(record.username);
    }
  }
  return { missing, different };
}

const firstFew = (names) => names.slice(0, 10).join(", ") + (names.length > 10 ? ", ..." : "");

/**
 * A changed GitHub username would otherwise be inserted as a new row beside the
 * old one. Work out which existing rows to rename instead, matched by GitHub ID.
 * Throws if a rename would make the upsert overwrite another developer's row.
 */
function planCityRenames(city, records, liveRows) {
  const plan = planRenames(liveRows, records);
  console.log(`[RENAME] ${plan.steps.length + plan.blocked.length} developers in ${city} changed their GitHub username.`);
  const unsafe = plan.blocked.filter((item) => !item.swap);
  if (unsafe.length) {
    const nameOf = new Map(liveRows.map((row) => [row.id, row.username]));
    for (const item of unsafe) {
      console.error(`[STOP] ${item.from} -> ${item.to}: the live row "${nameOf.get(item.heldBy) ?? item.to}" already has that name.`);
    }
    throw new Error(`${unsafe.length} username change(s) in ${city} would overwrite another developer's row. Nothing was written. Fix the CSV or the table, then run again.`);
  }
  return plan;
}

/** Renames the planned rows one at a time, by row id. `liveRows` is kept in step. */
async function renameChangedUsernames({ steps, blocked }, liveRows) {
  const rowById = new Map(liveRows.map((row) => [row.id, row]));
  let renamed = 0;
  for (const step of steps) {
    if (!DRY_RUN) {
      const { error } = await supabase
        .from("github_users")
        .update({ username: step.to, profile_url: `https://github.com/${step.to}` })
        .eq("id", step.id);
      if (error) {
        // Later steps may need the name this one was meant to free, so stop here.
        throw new Error(`Could not rename ${step.from} -> ${step.to}: ${error.message}. ${renamed} rows were renamed before this. Nothing was upserted. Run again to continue.`);
      }
    }
    rowById.get(step.id).username = step.to;
    renamed += 1;
  }
  console.log(`[RENAME] ${renamed} rows ${DRY_RUN ? "would be" : "were"} renamed.`);
  for (const item of blocked) {
    console.log(`[RENAME] ${item.from} -> ${item.to}: developers exchanged names. The upsert puts each one's data under the right name.`);
  }
}

/** Upserts one batch. A batch that fails is split in two and tried again, so one bad row cannot sink 999 good ones. */
async function upsertBatch(batch, failedRows) {
  const { error } = await supabase
    .from("github_users")
    .upsert(batch, { onConflict: "city_id,username" });
  if (!error) return;
  if (batch.length === 1) {
    failedRows.push({ username: batch[0].username, message: error.message });
    console.error(`[ERROR] ${batch[0].username}: ${error.message}`);
    if (failedRows.length > MAX_FAILED_ROWS) {
      throw new Error(`More than ${MAX_FAILED_ROWS} rows failed. Stopped. Rows written so far stay written. Run again after fixing the cause.`);
    }
    return;
  }
  console.warn(`   Batch of ${batch.length} failed (${error.message}). Trying it in two halves...`);
  const middle = Math.ceil(batch.length / 2);
  await upsertBatch(batch.slice(0, middle), failedRows);
  await upsertBatch(batch.slice(middle), failedRows);
}

async function runMigration() {
  console.log("----------------------------------------------------------------");
  console.log(`Starting Git City CSV to Supabase Migration${DRY_RUN ? " (DRY RUN: nothing is written)" : ""}...`);
  console.log(`Supabase URL: ${supabaseUrl}`);
  console.log(`Cities: ${CITIES.join(", ")}`);
  console.log("Auth: service_role (RLS bypass for bulk upsert)");
  console.log("----------------------------------------------------------------");

  let problems = 0;

  for (const city of CITIES) {
    const csvPath = resolveCsvPath(city);
    if (!fs.existsSync(csvPath)) {
      console.warn(`[SKIP] CSV file for '${city}' not found at: ${csvPath}`);
      continue;
    }

    console.log(`[READ] Reading ${csvPath}...`);
    const csvContent = fs.readFileSync(csvPath, "utf8");
    const parsed = csvParse(csvContent);

    console.log(`[PARSE] Found ${parsed.length} rows. Mapping and cleaning data...`);

    const records = parsed.map((row) => {
      const repo_metadata = parseRepoMetadata(row.Repo_Metadata);
      const sector = assignSectorFromRepoMetadata(repo_metadata);

      return {
        username: withoutNul(row.Username),
        profile_url: withoutNul(row["Profile URL"]),
        github_id: parseIntField(row["GitHub ID"], 0),
        year_group: row.Year_Group || null,
        public_repositories: parseIntField(row.Public_Repositories, 0),
        lifetime_commits: parseIntField(row.Lifetime_Commits, 0),
        followers: parseIntField(row.Followers, 0),
        total_stars: parseIntField(row.Total_Stars, 0),
        repo_names: withoutNul(row.Repo_Names),
        repo_metadata,
        field: row.Field?.trim() || null,
        sector_id: row.sector_id?.trim() || sector.sector_id,
        sector_label: row.sector_label?.trim() || sector.sector_label,
        city_id: city,
      };
    });

    // The table holds one row per (city, username). Two CSV rows with one name cannot both be stored.
    const timesListed = new Map();
    for (const record of records) timesListed.set(record.username, (timesListed.get(record.username) ?? 0) + 1);
    const listedTwice = [...timesListed].filter(([, times]) => times > 1).map(([name]) => name);
    const blank = records.filter((record) => !record.username.trim()).length;
    if (listedTwice.length || blank) {
      if (listedTwice.length) console.error(`[STOP] ${listedTwice.length} username(s) are listed twice in the CSV for ${city}: ${firstFew(listedTwice)}`);
      if (blank) console.error(`[STOP] ${blank} CSV row(s) for ${city} have no username.`);
      console.error(`[STOP] Nothing was written for ${city}. Fix the CSV, then run again.\n`);
      problems += 1;
      continue;
    }

    console.log(`[COMPARE] Reading the rows the live table holds for ${city}...`);
    const liveRows = await fetchLiveRows(city);
    const liveCountBefore = liveRows.length;
    const plan = planCityRenames(city, records, liveRows);
    if (!DRY_RUN) await backupLiveRows(city);

    await renameChangedUsernames(plan, liveRows);

    const csvNames = new Set(records.map((record) => record.username));
    const leftover = liveRows.filter((row) => !csvNames.has(row.username)).map((row) => row.username);
    const before = compareWithLive(liveRows, records);
    console.log(
      `[COMPARE] Live rows: ${liveCountBefore}. CSV rows: ${records.length}. ` +
        `New: ${before.missing.length}. Already in the table: ${records.length - before.missing.length}, ` +
        `of which ${before.different.length} have new numbers. ` +
        `In the live table but not in the CSV (left alone): ${leftover.length}.`,
    );
    if (before.missing.length) console.log(`[COMPARE] New: ${firstFew(before.missing)}`);
    if (leftover.length) console.log(`[COMPARE] Not in the CSV: ${firstFew(leftover)}`);

    if (DRY_RUN) {
      console.log(`[DRY RUN] Nothing written for ${city}.\n`);
      continue;
    }

    // Chunk records to avoid HTTP payload limits (batches of 1000 are efficient)
    console.log(`[UPLOAD] Upserting ${records.length} records for ${city} (Batch size: ${BATCH_SIZE})...`);
    const failedRows = [];
    const totalBatches = Math.ceil(records.length / BATCH_SIZE);
    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      console.log(` -> Uploading batch ${batchNum}/${totalBatches}...`);
      await upsertBatch(records.slice(i, i + BATCH_SIZE), failedRows);
    }
    if (failedRows.length) {
      problems += 1;
      console.error(`[ERROR] ${failedRows.length} row(s) could not be written for ${city}: ${firstFew(failedRows.map((row) => row.username))}`);
    }

    console.log(`[VERIFY] Reading ${city} back from the live table...`);
    const liveAfter = await fetchLiveRows(city);
    const after = compareWithLive(liveAfter, records);
    const expectedRows = liveCountBefore + before.missing.length;
    const matching = records.length - after.missing.length - after.different.length;
    console.log(`[VERIFY] ${matching} of ${records.length} CSV rows match the live table. Live rows: ${liveCountBefore} -> ${liveAfter.length} (expected ${expectedRows}).`);
    if (after.missing.length) console.error(`[VERIFY] Not in the table: ${firstFew(after.missing)}`);
    if (after.different.length) console.error(`[VERIFY] Different in the table: ${firstFew(after.different)}`);
    if (matching !== records.length || liveAfter.length !== expectedRows) problems += 1;

    console.log(`[DONE] Finished migration for city: ${city}.\n`);
  }

  console.log("----------------------------------------------------------------");
  console.log(
    problems
      ? `Git City CSV to Supabase Migration finished with problems in ${problems} place(s). Read the lines marked STOP, ERROR or VERIFY above.`
      : `Git City CSV to Supabase Migration Complete${DRY_RUN ? " (dry run)" : ""}!`,
  );
  console.log("----------------------------------------------------------------");
  if (problems) process.exitCode = 1;
}

// Set the exit code and let Node finish on its own. Calling process.exit() while a
// connection is still closing crashes Node on Windows and loses the exit code.
runMigration().catch((err) => {
  console.error("Migration fatal error:", err?.message ?? err);
  process.exitCode = 1;
});
