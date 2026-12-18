import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(id, ctx, next) {
    return next(
      id.startsWith(".") && !/\.[jt]s$/.test(id) ? id + ".ts" : id,
      ctx,
    );
  },
});
const { cell, shops, prepare, buffers } =
  await import("../src/components/city/blocks.ts");
const { parcels, soundLayout } = await import("../src/lib/city/sound.ts");
const lots = soundLayout(
  parcels().map((_, i) => ({ id: String(i), height: 45 })),
).buildings;
const keys = new Set([...lots, ...shops()].map((p) => cell(p.x, p.z)));
assert.equal(new Set(shops().map((p) => p.x + "," + p.z)).size, shops().length);
for (const city of ["islamabad", "lahore", "karachi"]) {
  let peak = 0,
    total = 0;
  const kinds = new Set();
  for (const key of keys) {
    const items = lots.filter((p) => cell(p.x, p.z) === key);
    for (const night of [false, true]) {
      const b = prepare(items, key, night, city);
      const bytes = buffers(b).reduce((n, a) => n + a.byteLength, 0);
      peak = Math.max(peak, bytes);
      total += bytes;
      for (const a of b.batches) {
        kinds.add(a.kind);
        assert.equal(a.matrix.length * 3, a.color.length * 16);
        assert.ok(a.matrix.every(Number.isFinite));
      }
      assert.ok(b.index.every((i) => i < b.position.length / 3));
      const copy = structuredClone(b, { transfer: buffers(b) });
      assert.ok(buffers(b).every((a) => a.byteLength === 0));
      const replay = prepare(items, key, night, city);
      assert.deepEqual({ ...copy, ms: 0 }, { ...replay, ms: 0 });
    }
  }
  assert.equal(kinds.has("arch"), city === "lahore");
  assert.equal(kinds.has("screen"), city !== "islamabad");
  console.log({ city, tiles: keys.size, shops: shops().length, peak, total });
}
