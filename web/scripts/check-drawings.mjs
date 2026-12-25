/**
 * Draws every special place, every home on Genesis Heights, every garage and its square without a browser,
 * at all three distances, and prints what each one costs.
 *   cd web && node --no-warnings --import ./scripts/map/hook.mjs scripts/check-drawings.mjs [names]
 * It ends with code 1 if a drawing crashes, writes a broken number or draws nothing.
 * "over" marks a drawing with more triangles than its budget allows. That is a warning, not an error.
 */
const { Press, PIECE } = await import("@/ink/build/press"), { extras } = await import("@/ink/build/facade");
const { DRAW } = await import("@/ink/build/places"), { PLACES } = await import("@/lib/city/places");
const { HOMES } = await import("@/ink/build/genesis"), { GROUNDS, RESIDENCES } = await import("@/lib/city/genesis");
const { STREET } = await import("@/ink/build/garages/street"), { YARD } = await import("@/ink/build/garages/yards"), { YARDS } = await import("@/lib/city/yards");

/** Triangles near, across the street and on the skyline. Raise a limit only after a speed test. */
const BUDGET = { place: [60000, 15000, 2500], palace: [82000, 31000, 5400], mansion: [26000, 9000, 1200], villa: [16000, 6500, 850], garage: [14000, 5000, 700], square: [14000, 5000, 900] };
const tier = Object.fromEntries(RESIDENCES.map((r) => [r.key, r.tier]));
const all = [
  ...Object.entries(DRAW).map(([name, draw]) => ({ name, draw, kind: "place", plan: PLACES[name] })),
  ...Object.entries(HOMES).map(([name, draw]) => ({ name, draw, kind: tier[name] ?? "villa", plan: GROUNDS[name] })),
  ...Object.entries(STREET).map(([name, draw]) => ({ name, draw, kind: "garage" })),
  ...Object.entries(YARD).map(([name, draw]) => ({ name: "square-" + name, draw, kind: "square", plan: YARDS[name] })),
];
const wanted = process.argv.slice(2), chosen = wanted.length ? all.filter((a) => wanted.includes(a.name)) : all;
if (!chosen.length) { console.log("no drawing with that name. There are: " + all.map((a) => a.name).join(", ")); process.exit(2); }

let wrong = 0, over = 0;
for (const { name, draw, kind, plan } of chosen) {
  const cost = [], notes = [];
  for (const d of [2, 1, 0]) {
    const p = new Press(), high = new Press(), out = extras();
    p.piece = high.piece = PIECE[d];
    try {
      draw(p, high, d, out);
      const g = p.done(), n = p.f + high.f;
      cost.push(n);
      if (!n) { wrong++; notes.push("draws nothing at level " + d); }
      if ([...g.position, ...g.centre].some((v) => !Number.isFinite(v))) { wrong++; notes.push("broken numbers at level " + d); }
      if (n > BUDGET[kind][2 - d]) { over++; notes.push("over at level " + d); }
      if (d === 2) notes.unshift(`${out.people.length} people, ${out.signs.length} boards`);
    } catch (e) { wrong++; cost.push("crash"); notes.push(String(e.stack).split("\n").slice(0, 3).join(" ")); }
  }
  console.log(`${kind.padEnd(8)}${name.padEnd(16)}${cost.map((c) => c.toLocaleString("en").padStart(8)).join("")}   ${notes.join(", ")}${plan ? `, ${plan.solids.length} solids` : ""}`);
}
console.log(`\n${chosen.length} drawings, ${wrong} faults, ${over} over budget`);
process.exitCode = wrong ? 1 : 0;
