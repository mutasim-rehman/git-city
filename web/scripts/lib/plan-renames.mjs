/**
 * Works out which live rows must be renamed before a city CSV is upserted.
 *
 * The live table is keyed by (city, username). A developer who changed their
 * GitHub username would be inserted as a second row. Their GitHub ID never
 * changes, so match on that and rename the existing row instead.
 *
 * Pure function: it reads nothing and writes nothing.
 *
 * @param {{ id: number|string, username: string, github_id: number }[]} liveRows rows the table holds for one city
 * @param {{ username: string, github_id: number }[]} records rows about to be upserted for that city
 * @returns {{ steps: { id: number|string, from: string, to: string }[], blocked: { id: number|string, from: string, to: string, heldBy: number|string, swap: boolean }[] }}
 *   `steps` are safe to run in order.
 *   `blocked` cannot be renamed, because the row `heldBy` has the new name.
 *   `swap` is true when that row is waiting too: developers exchanged names, and
 *   the upsert that follows puts each developer's data under the right name.
 *   A blocked rename that is not a swap means the upsert would overwrite another row.
 */
export function planRenames(liveRows, records) {
  const freshNameById = new Map();
  for (const record of records) {
    if (record.github_id > 0) freshNameById.set(record.github_id, record.username);
  }

  const holder = new Map(liveRows.map((row) => [row.username, row.id]));
  let waiting = [];
  const claimed = new Map();
  for (const row of liveRows) {
    const to = row.github_id > 0 ? freshNameById.get(row.github_id) : undefined;
    if (to === undefined || to === row.username) continue;
    // Two live rows with one GitHub ID cannot both take the new name.
    if (claimed.has(to)) {
      waiting.push({ id: row.id, from: row.username, to, claimedBy: claimed.get(to) });
      continue;
    }
    claimed.set(to, row.id);
    waiting.push({ id: row.id, from: row.username, to });
  }

  const steps = [];
  // A new name may still be held by a row that is itself waiting, so go round until nothing moves.
  for (let moved = true; moved && waiting.length; ) {
    moved = false;
    const still = [];
    for (const item of waiting) {
      if (item.claimedBy !== undefined || holder.has(item.to)) {
        still.push(item);
        continue;
      }
      holder.delete(item.from);
      holder.set(item.to, item.id);
      steps.push({ id: item.id, from: item.from, to: item.to });
      moved = true;
    }
    waiting = still;
  }

  const waitingIds = new Set(waiting.filter((item) => item.claimedBy === undefined).map((item) => item.id));
  const blocked = waiting.map(({ id, from, to, claimedBy }) => {
    const heldBy = holder.get(to) ?? claimedBy;
    return { id, from, to, heldBy, swap: claimedBy === undefined && waitingIds.has(heldBy) };
  });
  return { steps, blocked };
}
