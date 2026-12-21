import assert from "node:assert/strict";
import { atmosphere } from "../src/lib/city/atmosphere.ts";

const clear = { cloud: 0, rain: 0, mist: 0, snow: 0 };
const fronts = {
  clear,
  cloud: { ...clear, cloud: .58 },
  fog: { ...clear, cloud: .83, mist: 1 },
  rain: { ...clear, cloud: 1, rain: 1 },
  snow: { ...clear, cloud: .94, snow: 1 },
};

for (const [name, front] of Object.entries(fronts)) {
  const noon = atmosphere(12, front);
  const midnight = atmosphere(0, front);
  assert.ok(noon.key.distanceTo(noon.sun) < 1e-6);
  assert.ok(midnight.key.distanceTo(midnight.moon) < 1e-6);
  assert.ok(midnight.key.distanceTo(atmosphere(24, front).key) < 1e-6);
  assert.ok(midnight.exposure > noon.exposure);
  assert.ok(midnight.direct < noon.direct);
  let previous = midnight;
  for (let seconds = 10; seconds <= 86400; seconds += 10) {
    const a = atmosphere(seconds / 3600, front);
    assert.ok(a.key.y > 0 && Math.abs(a.key.length() - 1) < 1e-6);
    assert.ok(a.visibility > 105 && a.visibility < 6500);
    assert.ok(a.direct > 0 && a.diffuse > 0 && a.reflection > 0);
    assert.ok(previous.key.angleTo(a.key) < .025, "Sunset shadow discontinuity");
    assert.ok(Math.abs(previous.exposure - a.exposure) < .01);
    assert.ok(Math.abs(previous.direct - a.direct) < .02);
    previous = a;
  }
  console.log(name, Math.round(noon.visibility), "m visibility at sea level");
}
const sunny = atmosphere(12, clear);
const rain = atmosphere(12, fronts.rain);
assert.ok(rain.direct < sunny.direct && rain.diffuse > sunny.diffuse);
assert.ok(rain.visibility < sunny.visibility);
assert.ok(atmosphere(12, fronts.fog).visibility < rain.visibility);
