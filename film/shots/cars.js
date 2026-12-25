// The second trailer: six cars. Each borrows a camera move that already works and puts another car in it.
// The last shot lines all six up under the star.
const q = new URL(import.meta.url).search;
const books = await Promise.all(["film", "heights", "beyond"].map((f) => import("./" + f + ".js" + q).then((m) => m.default)));

export default (k) => {
  const { ease, mix, mix3 } = k, old = books.flatMap((make) => make(k));
  /** The shot `from`, with car `car` as its hero. */
  const as = (id, from, car, more = {}) => { const s = old.find((o) => o.id === from); return { ...s, id, cast: s.cast.map((a) => (a.kind === "car" ? { ...a, id: car } : a)), ...more }; };
  const lineup = (() => {
    const mm = 26, half = Math.atan(18 / mm / 2.39), up = 0.045, high = up + Math.atan(0.6 * Math.tan(half)), X = -967, z = -1808;
    // Left to right. The Comet stands in the middle pair.
    const row = ["cm6", "cm4", "cm1", "cm3", "cm7", "cm5"];
    return { id: "c-line", length: 5.2, hour: 19.6, near: 0.1, without: ["motes", "loose"], heart: [X, -1815], clock: 212, weather: {}, shadow: { reach: 70 }, grade: { exposure: 0.95, contrast: 1.12 },
      cast: row.map((id, i) => ({ kind: "car", id, ride: () => ({ x: X + (i - 2.5) * 6.2, z: z - Math.abs(i - 2.5) * -0.9, yaw: Math.PI - (i - 2.5) * 0.09, speed: 0, steer: 0, pitch: 0, roll: 0 }), lights: (t) => ease(t, 0.3 + 0.3125 * i, 0.38 + 0.3125 * i) })),
      every: (t, { uniforms }) => { const big = 32 / mm; uniforms.inkGuide.value.set(0, Math.sin(high) * big, -Math.cos(high) * big, 1 + 0.9 * Math.exp(-(((t - 4.4) / 0.13) ** 2))); },
      camera: (t) => { const e = ease(t, -0.2, 4.6), y = k.ground(X, z), eye = mix3([X - 7, y + 2.6, z + 24], [X, y + 3.6, z + 37], e), p = mix(up - 0.03, up, e), a = mix(0.2, 0, e); return { eye, at: [eye[0] + 100 * Math.sin(a) * Math.cos(p), eye[1] + 100 * Math.sin(p), eye[2] - 100 * Math.cos(a) * Math.cos(p)], mm }; } };
  })();
  return [
    as("c-arrow", "h3", "cm3"),
    as("c-comet", "s06", "cm1", { length: 2.6 }),
    as("c-taxi", "s07", "cm4", { length: 2.7 }),
    // The hatchback drives slowly here, so it stays in the picture long enough to be seen.
    (() => { const s = as("c-pip", "s08", "cm5", { length: 2.7 }), ride = k.drive([[300, 1263.4], [340, 1264.6], [380, 1266.2], [440, 1268.6]], (t) => 60 + 14 * t); return { ...s, cast: s.cast.map((a) => (a.kind === "car" ? { ...a, ride } : a)) }; })(),
    // The 4x4 is wide and tall, so the camera steps further back from the road.
    (() => { const s = as("c-summit", "s12", "cm6", { length: 2.7 }); return { ...s, camera: (t) => { const f = s.camera(t), dx = f.at[0] - f.eye[0], dz = f.at[2] - f.eye[2], l = Math.hypot(dx, dz), out = 2.8; return { ...f, eye: [f.eye[0] + (dz / l) * out, f.eye[1] + 0.3, f.eye[2] - (dx / l) * out] }; } }; })(),
    as("c-regent", "s11", "cm7", { length: 4.0 }),
    lineup,
  ];
};
