/**
 * Checks the people on the pavements: they must not walk through each other, through walls or through
 * those who stand. It lets the busiest stretches run for a while and counts who touches whom.
 *   cd web && node --no-warnings --import ./scripts/map/hook.mjs scripts/check-crowd.mjs
 * It needs about 20 seconds and ends with code 1 if too many people touch.
 */
const { airspace, ground } = await import("@/game/airspace");
const { box } = await import("@/game/physics/Footprints");
const { placeSolids } = await import("@/game/placeSolids");
const { dressing, SOLID } = await import("@/lib/city/dressing");
const { onGaragePlot } = await import("@/lib/city/garages");
const { onPlace, PARKED } = await import("@/lib/city/places");
const { parcels, soundLayout } = await import("@/lib/city/sound");
const { beats, gather, prepare, stroll } = await import("@/lib/city/streetlife");

const layout = soundLayout(parcels().map((_, i) => ({ id: i, height: 45 }))), space = airspace(layout.buildings);
placeSolids(space);
const plan = dressing((x, z, r) => space.block(x, z, r) > 0.6 || onGaragePlot(x, z, r) || onPlace(x, z, r), ground);
for (const [i, p] of plan.props.entries()) { const s = SOLID[p.kind]; if (s) space.physical.add(box(s.kind, "street " + i, p.x, p.z, s.w, s.d, s.h, p.y, p.yaw)); }
for (const [i, c] of plan.cars.entries()) { const small = c.model === PARKED.motorbike || c.model === PARKED.motorbike2; space.physical.add(box("npc", "parked " + i, c.x, c.z, small ? 0.62 : 1.05, small ? 1.7 : 2.5, 3, c.y ?? 0, c.yaw)); }

const step = (x, z) => Math.floor(x) * 8192 + Math.floor(z), stood = new Set(), still = new Map();
for (const p of plan.props) for (const s of gather(p)) {
  for (const a of [-0.55, 0.55]) for (const b of [-0.55, 0.55]) stood.add(step(s.x + a, s.z + b));
  const k = step(s.x / 8, s.z / 8);
  still.set(k, [...(still.get(k) ?? []), s]);
}
const solid = (x, z, r) => space.block(x, z, r, 2.2) > 0.45, SECONDS = 60, DT = 1 / 30;
let people = 0, looks = 0, touching = 0, inWalls = 0, waiting = 0, slow = 0;
const worst = [], busiest = beats().filter((b) => b.crowd > 20).filter((_, i) => i % 5 === 0);
const cut = performance.now();
for (const b of busiest) prepare(b, (x, z, r) => stood.has(step(x, z)) || solid(x, z, r));
const ready = (performance.now() - cut) / busiest.length;
let spent = 0;
for (const b of busiest) {
  const near = (w) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(still.get(step(w.x / 8 + i, w.z / 8 + j)) ?? [])); return out; };
  let mine = 0;
  for (let t = 0; t < SECONDS; t += DT) {
    const a = performance.now();
    stroll(b, DT, 1, () => true, (x, z) => !stood.has(step(x, z)) && !solid(x, z, 0.3));
    spent += performance.now() - a;
    if (Math.round(t / DT) % 30) continue;
    const all = b.ready.walkers.flatMap((w) => (w.friend ? [w, w.friend] : [w])).filter((w) => w.going || w.pause || !Number.isNaN(w.o));
    looks++;
    people += all.length;
    waiting += b.ready.walkers.filter((w) => !w.going).length;
    slow += b.ready.walkers.filter((w) => w.going && w.v < 0.5).length;
    for (const [i, w] of all.entries()) {
      let hit = false;
      for (let j = 0; j < i && !hit; j++) hit = Math.hypot(w.x - all[j].x, w.z - all[j].z) < 0.55;
      hit ||= [...b.ready.souls, ...near(w)].some((s) => Math.hypot(w.x - s.x, w.z - s.z) < 0.5);
      if (hit) { touching++; mine++; }
      if (solid(w.x, w.z, 0.1)) inWalls++;
    }
  }
  worst.push([b.street.id + " " + (b.side > 0 ? "right" : "left") + " " + Math.round(b.from), mine / SECONDS, b.ready.walkers.length]);
}
worst.sort((a, b) => b[1] - a[1]);
const share = (100 * touching) / people;
console.log(busiest.length, "busy stretches,", Math.round(people / looks), "walkers on each. Laying one out takes", ready.toFixed(1), "ms, one moment of walking", ((1000 * spent) / (looks * 30)).toFixed(0), "microseconds.");
console.log("touching somebody:", share.toFixed(2) + "%   inside something solid:", ((100 * inWalls) / people).toFixed(2) + "%   standing still:", (waiting / looks).toFixed(1), "  held up:", (slow / looks).toFixed(1));
console.log("worst:", worst.slice(0, 5).map(([id, n]) => id + " (" + n.toFixed(1) + ")").join(", "));
if (share > 3) { console.log("Too many people walk through each other."); process.exit(1); }
console.log("All good.");
