/**
 * Walks through every home that can be entered, without a browser: from the gate, through the door,
 * into each room and up each stair, with the same rules as the player. It also draws the rooms and
 * prints what they cost.
 *   cd web && node --no-warnings --import ./scripts/map/hook.mjs scripts/check-interiors.mjs [homes] [map=room]
 * It ends with code 1 if a room cannot be reached, a drawing fails, or a piece of furniture stands in a wall.
 * map=<room> prints that room from above: # solid, . floor you can reach, ? floor you cannot.
 */
const { LEVEL, ARRIVAL } = await import("@/lib/city/genesis/inside/suites");
const { INSIDES } = await import("@/lib/city/genesis/inside"), { framework, footprint, passable, SIDES, wallLine } = await import("@/lib/city/genesis/inside/plan");
const { GROUNDS, PAD, RESIDENCES } = await import("@/lib/city/genesis");
const { Press } = await import("@/ink/build/press"), { extras } = await import("@/ink/build/facade"), { draw, KINDS } = await import("@/ink/build/genesis/inside");
/** Most triangles for the whole inside of a home. */
const BUDGET = { palace: 260000, mansion: 130000, villa: 90000 };
const args = process.argv.slice(2), show = args.find((a) => a.startsWith("map="))?.slice(4), wanted = args.filter((a) => !a.includes("="));
const names = Object.keys(INSIDES).filter((k) => !wanted.length || wanted.includes(k));
const { abs, cos, sin, floor, max, min, round } = Math, CELL = 0.2, BODY = 0.4, STEP = 1.25;
let wrong = 0;
const blockOf = ([x, z, w, d, h, turn = 0, foot = 0]) => ({ x, z, w, d, y0: foot, y: foot + h, c: cos(turn), s: sin(turn) });
const inside = (b, x, z, r) => { const u = x - b.x, v = z - b.z; return abs(u * b.c - v * b.s) < b.w + r && abs(u * b.s + v * b.c) < b.d + r; };
for (const key of names) {
  const i = INSIDES[key], home = RESIDENCES.find((r) => r.key === key), made = framework(i), notes = [], [PW, PD] = PAD[home.tier], place = GROUNDS[key];
  const bad = (t) => { wrong++; notes.push(t); };
  // Everything solid, sorted into squares of 4.
  const solids = [...place.solids.map((s) => { const b = blockOf(s); if ((s[6] ?? 0) <= 2.2) b.y0 = 0; return b; }), ...made.walls.map(blockOf), ...made.things.map(blockOf)], bins = new Map();
  for (const b of solids) { const r = Math.hypot(b.w, b.d) + 1; for (let a = floor((b.x - r) / 4); a <= floor((b.x + r) / 4); a++) for (let c = floor((b.z - r) / 4); c <= floor((b.z + r) / 4); c++) { const k = a + "," + c; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(b); } }
  const hit = (x, z, r, lo, hi) => (bins.get(floor(x / 4) + "," + floor(z / 4)) ?? []).some((b) => b.y > lo && b.y0 < hi && inside(b, x, z, r));
  const decks = (place.floors ?? []).map(([x, z, w, d, turn, y, rise = 0]) => ({ ...blockOf([x, z, w, d, 0, turn]), h: y, rise })), floors = made.floors.map(([x, z, w, d, turn, y, rise = 0]) => ({ ...blockOf([x, z, w, d, 0, turn]), h: y, rise }));
  const top = (f, x, z) => { const v = (x - f.x) * f.s + (z - f.z) * f.c; return f.h + (f.rise * v) / (2 * f.d); };
  const ground = (x, z) => max(0, ...decks.filter((f) => inside(f, x, z, 0)).map((f) => top(f, x, z)));
  const stand = (x, z, feet) => { const g = ground(x, z); let best = g <= feet + STEP ? g : -Infinity; for (const f of floors) if (inside(f, x, z, 0)) { const h = top(f, x, z); if (h <= feet + STEP && h > best) best = h; } return best === -Infinity ? g : best; };
  const seen = new Map(), at = (a, h) => a + "," + round(h * 2), queue = [], put = (a, c, h) => { const k = at(a + "," + c, h); if (!seen.has(k)) { seen.set(k, h); queue.push([a, c, h]); } };
  put(round(home.gate / CELL), round((PD - 3) / CELL), 0);
  for (let n = 0; n < queue.length; n++) {
    const [a, c, h] = queue[n];
    if (i.rooms[0].y === LEVEL && Math.hypot(a*CELL-home.gate,c*CELL-PD) < 8 && !hit(0,ARRIVAL,BODY,LEVEL+.2,LEVEL+1.85)) put(0,round(ARRIVAL/CELL),LEVEL);
    for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (a + da) * CELL, z = (c + dc) * CELL;
      if (abs(x) > PW + 1 || abs(z) > PD + 1) continue;
      const y = stand(x, z, h);
      if (abs(y - h) >= STEP || hit(x, z, BODY, y + 0.2, y + 1.85)) continue;
      put(a + da, c + dc, y);
    }
  }
  const reached = (x, z, y) => [y - 0.5, y, y + 0.5].some((h) => { const k = seen.get(at(round(x / CELL) + "," + round(z / CELL), h)); return k !== undefined && abs(k - y) < 0.3; });
  const lines = [];
  for (const r of i.rooms) {
    const [x0, x1, z0, z1] = r.box; let free = 0, got = 0; const plan = [];
    for (let z = z0 + 0.5; z <= z1 - 0.5 + 1e-6; z += 0.25) { let row = ""; for (let x = x0 + 0.5; x <= x1 - 0.5 + 1e-6; x += 0.25) { const X = round(x / CELL) * CELL, Z = round(z / CELL) * CELL, y = stand(X, Z, r.y), solid = abs(y - r.y) > 0.3 || hit(X, Z, BODY, r.y + 0.2, r.y + 1.85), ok = !solid && reached(X, Z, r.y); if (!solid) { free++; if (ok) got++; } row += solid ? "#" : ok ? "." : "?"; } plan.push(row); }
    if (show === r.key) console.log(plan.join("\n"));
    if (!got) bad(`cannot get into "${r.key}"`); else if (got < free * 0.75) bad(`only ${round((got / free) * 100)}% of the floor of "${r.key}" can be reached`);
    if (free < 8) bad(`"${r.key}" is too full to walk in`);
    lines.push(`${r.key} ${round((free / plan.join("").length) * 100)}%`);
    for (const t of r.things ?? []) {
      const [kind, x, z, turn = 0] = t, f = footprint(t);
      if (!Object.values(KINDS).some((k) => kind in k)) { bad(`no piece called "${kind}"`); continue; }
      if (kind in KINDS.stand && !f && !t[4]?.free && !t[4]?.y) bad(`"${kind}" has no size in SIZE`);
      const W = f ? abs(cos(turn)) * f[0] + abs(sin(turn)) * f[1] : 0, D = f ? abs(sin(turn)) * f[0] + abs(cos(turn)) * f[1] : 0;
      if (x - W < x0 - 0.12 || x + W > x1 + 0.12 || z - D < z0 - 0.12 || z + D > z1 + 0.12) bad(`${kind} at ${x.toFixed(1)}, ${z.toFixed(1)} stands in a wall of "${r.key}"`);
    }
    for (const side of SIDES) for (const o of r[side] ?? []) { const l = wallLine(r.box, side); if (o.at - o.w / 2 < l.a - 0.02 || o.at + o.w / 2 > l.b + 0.02) bad(`an opening in the ${side} wall of "${r.key}" is wider than the wall`); if (passable(o) && o.w < 1.2) bad(`a door in "${r.key}" is too narrow`); if ((o.high ?? 3.7) > r.high) bad(`an opening in "${r.key}" is higher than the ceiling`); }
  }
  let faces = 0; const p = new Press(), out = extras(), was = console.error; p.piece = 6;
  console.error = (a, e) => bad(a + ": " + String(e?.message ?? e));
  try { draw(p, out, key, 0); faces = p.f; const g = p.done(); if ([...g.position, ...g.centre].some((v) => !Number.isFinite(v))) bad("broken numbers in the drawing"); } catch (e) { bad("drawing crashed: " + String(e.stack).split("\n").slice(0, 3).join(" ")); }
  console.error = was;
  if (faces > BUDGET[home.tier]) notes.push("over budget");
  console.log(`${home.tier.padEnd(8)}${key.padEnd(15)}${String(i.rooms.length).padStart(2)} rooms ${faces.toLocaleString("en").padStart(8)} triangles, ${made.walls.length} walls, ${made.things.length} pieces, ${out.people.length} at home\n   free floor: ${lines.join(", ")}${notes.length ? "\n   ! " + notes.join("\n   ! ") : ""}`);
}
console.log(`\n${names.length} of ${RESIDENCES.length} homes can be entered, ${wrong} faults`);
process.exitCode = wrong ? 1 : 0;

