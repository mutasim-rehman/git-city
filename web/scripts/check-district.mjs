import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { design } from "../src/lib/district/architecture.ts";

const profiles = JSON.parse(
  readFileSync(new URL("../src/lib/district/profiles.json", import.meta.url)),
);
assert.equal(new Set(profiles.map((p) => p.username.toLowerCase())).size, 30);
const designs = profiles.map(design);
assert.equal(
  new Set(
    designs.map((d) =>
      JSON.stringify(d.parts.map((p) => [p.shape, p.size, p.position, p.turn])),
    ),
  ).size,
  30,
);
for (let family = 0; family < 10; family++) {
  assert.equal(designs.filter((d) => d.family === family).length, 3);
}
for (const [i, building] of designs.entries()) {
  assert.deepEqual(
    design({ ...profiles[i], username: profiles[i].username.toUpperCase() }),
    building,
  );
  for (const p of building.parts) {
    assert(p.size.every((s) => Number.isFinite(s) && s > 0));
    assert(p.position.every(Number.isFinite));
    const [x, y, z] = p.position,
      [w, h, d] = p.size;
    const cos = Math.abs(Math.cos(p.turn)),
      sin = Math.abs(Math.sin(p.turn));
    assert(Math.abs(x) + (w * cos + d * sin) / 2 <= 6.9);
    assert(Math.abs(z) + (d * cos + w * sin) / 2 <= 6.9);
    assert(y - h / 2 >= -1e-8);
  }
  const sparse = design({
    username: profiles[i].username,
    language: null,
    commits: null,
    repositories: null,
    stars: null,
    cohort: null,
  });
  assert.equal(sparse.family, building.family);
  assert(sparse.parts.every((p) => p.size.every(Number.isFinite)));
}
console.log(
  `30 distinct buildings, 10 families, ${designs.flatMap((d) => d.parts).length} bounded parts. Replay, username casing and sparse metadata passed.`,
);
