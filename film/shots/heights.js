// The last act: out of the city, up to Genesis Heights, and home to the palace. In the order of the cut.
const { crew, WOMAN, BOY } = await import("../cast.js" + new URL(import.meta.url).search);

export default (k) => {
  const { move, ease, easeOut, mix, mix3, drive } = k, rad = Math.PI / 180;
  /** A slide: the nose points into the bend, the wheels steer against it, the body leans out. */
  const sliding = (ride, slip) => (t) => { const r = ride(t), s = slip(t); return { ...r, yaw: r.yaw + s, steer: Math.max(-0.6, Math.min(0.6, r.steer - 1.1 * s)), roll: r.roll - 0.05 * s }; };
  /** Clears the set: parked cars within `r` of these spots are left out. The game's list of parked cars has room for 26 of each kind. */
  const clear = (...spots) => (t, { scene }) => scene.traverse((o) => {
    if (!o.isInstancedMesh || o.instanceMatrix.count !== 26 || !o.count) return;
    const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) if (spots.some(([x, z, r]) => Math.hypot(a[i * 16 + 12] - x, a[i * 16 + 14] - z) < r)) { a.fill(0, i * 16, i * 16 + 12); o.instanceMatrix.needsUpdate = true; }
  });
  /** In this act the star stands in the east, over the lotus of the palace. Degrees up, size for a lens, brightness. */
  const star = (uniforms, up, mm, bright = 1) => { const big = 32 / mm, a = up * rad; uniforms.inkGuide.value.set(big * Math.cos(a), big * Math.sin(a), 0, bright); };

  return [
    // 15. The road out of the city runs through the Anarkali gate, straight at the palace on its hill.
    (() => {
      const mm = 38, ride = drive([[880, -5], [1000, -5], [1100, -4.6], [1160, -5], [1200, -8]], (t) => 150 + 38 * t + 5 * t * t);
      return { id: "h1", length: 1.7, hour: 18.9, near: 0.1, bend: 0, heart: [1130, 0], shadow: { reach: 90, at: [1090, 0, 0] },
        cast: [{ kind: "car", ride, lights: 1, crew }],
        every: (t, { uniforms }) => star(uniforms, 16.2, mm),
        camera: (t) => { const q = ease(t, -0.4, 1.9), x = 1012 + 35 * t; return { eye: [x, mix(1.6, 2.3, q), 1.8], at: [x + 1000, mix(140, 146, q), mix(8, 0, q)], mm }; } };
    })(),
    // 16. Up the hill with the rescue helicopter. Fifteen homes, one road, and the palace over all of them.
    (() => {
      const way = move([{ t: 0, eye: [1796, 110, -346], at: [2110, 143, -118], mm: 24 }, { t: 0.9, eye: [1892, 130, -291], at: [2150, 165, -80], mm: 24 }, { t: 1.8, eye: [1992, 163, -222], at: [2215, 206, -12], mm: 24 }]);
      const fly = (t) => { const { eye: e, at: a } = way(t), l = Math.hypot(a[0] - e[0], a[2] - e[2]), f = [(a[0] - e[0]) / l, (a[2] - e[2]) / l], on = 40 + 10 * t, out = 19 - 3 * t; return { x: e[0] + f[0] * on - f[1] * out, y: e[1] + 9 + 2 * t, z: e[2] + f[1] * on + f[0] * out, yaw: Math.atan2(-f[0], -f[1]) + 0.1, pitch: -0.14, roll: 0.1 - 0.08 * t }; };
      return { id: "h2", length: 2.0, hour: (t) => 19.0 + 0.06 * t, near: 0.3, bend: 0, heart: [2010, -200], shadow: { reach: 300, at: [2000, 100, -200] },
        cast: [{ kind: "helicopter", fly }, { kind: "car", ride: drive(k.lane(k.roads.founders, 2.4, 126, 162), (t) => 112 + 46 * t), lights: 1, crew }],
        // Seen from here the star stands over the palace too.
        every: (t, { uniforms }) => { const e = way(t).eye, dx = 2230 - e[0], dz = -e[2], l = Math.hypot(dx, dz), up = 21.5 * rad, big = 32 / 24; uniforms.inkGuide.value.set((big * dx * Math.cos(up)) / l, big * Math.sin(up), (big * dz * Math.cos(up)) / l, 1); },
        camera: way };
    })(),
    // 17. The last hairpin. The car slides through it, under the palace.
    (() => {
      const ride = sliding(drive(k.lane(k.roads.founders, 0.4, 146, 190), (t) => 95 + 38 * t), (t) => -1.0 * ease(t, -0.25, 0.3) * (1 - ease(t, 1.0, 1.7)));
      return { id: "h3", length: 1.8, hour: 19.1, near: 0.1, bend: 0, shadow: { reach: 120, at: [2040, 111, -350] },
        cast: [{ kind: "car", ride, lights: 1, crew, trail: (t) => ease(t, -0.1, 0.2) * (1 - ease(t, 1.3, 1.7)) }],
        every: clear([2035, -392, 16]),
        // The camera runs after it, through the dust.
        camera: move([{ t: 0, eye: [2020, 111.6, -381.5], at: [2076, 121, -321], mm: 24 }, { t: 0.6, eye: [2021.5, 111.8, -381.5], at: [2080, 121.5, -323], mm: 24 }, { t: 1.8, eye: [2039, 113, -379], at: [2100, 123.5, -324], mm: 24 }]) };
    })(),
    // 18. Home. The two stand in the garden between the golden falcons. The camera falls back along the axis, over the lily pool and the great falls,
    // until the whole palace stands in the picture, and the star climbs out of its lotus. It stops where the title has its star.
    (() => {
      const MM = 24, tall = 18 / MM / 2.39, last = 7.9, up = last + Math.atan(0.6 * tall) / rad, wall = 2207;
      return { id: "h4", length: 2.7, hour: (t) => 19.2 + 0.18 * t, near: 0.1, bend: 0, grade: (t) => ({ exposure: mix(0.6, 1, ease(t, 0, 1.2)), contrast: mix(1.16, 1.06, ease(t, 0, 1.2)), colour: mix(1.12, 1.02, ease(t, 0, 1.2)) }), heart: [2180, 0], shadow: { reach: 140, at: [2180, 194, 0] },
        cast: [{ kind: "people", list: () => [{ x: 2200.9, z: -0.85, yaw: Math.PI / 2, ...BOY, pose: 8 }, { x: 2200.6, z: 0.75, yaw: Math.PI / 2, ...WOMAN, pose: 5 }] }],
        // So near the stairs a dozen lamps shine on the same steps. They burn lower until the camera is away, or the stone turns white.
        every: (t, { uniforms }) => { star(uniforms, up, MM, 1 + 0.9 * Math.exp(-(((t - 2.3) / 0.13) ** 2))); uniforms.inkLamp.value.multiplyScalar(mix(0.45, 1, ease(t, 0.1, 1.3))); },
        camera: (t) => { const q = 0.985 * ease(t, -0.25, 1.95) + 0.015 * ease(t, 1.2, 3), far = 15.5 * (230 / 15.5) ** q, mm = mix(18, MM, q), p = mix(6, last, ease(q, 0.2, 0.9)) * rad, eye = [wall - far, mix(196, 208, ease(q, 0, 1)), 0]; return { eye, at: [eye[0] + 100 * Math.cos(p), eye[1] + 100 * Math.sin(p), 0], mm }; } };
    })(),
  ];
};
