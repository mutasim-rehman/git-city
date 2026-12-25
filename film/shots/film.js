// The film. One shot after another, in the order of the cut.
// A shot whose name ends in "-clean" is the same shot without its line of text, for the version without words.
const { starWords, roadWords } = await import("../title/words.js" + new URL(import.meta.url).search);
const { crew } = await import("../cast.js" + new URL(import.meta.url).search);

export default (k) => {
  const { move, ease, easeOut, mix, mix3, drive } = k;
  const g = k.garages.find((q) => q.id === "northstar"), at = (across, out, y = 0) => { const p = k.garagePoint(g, across, out); return [p.x, y, p.z]; };

  /** The lamps of a hall are written down in one small table. This turns each of them up or down. */
  const plain = new WeakMap();
  const hall = (u, s) => {
    const t = u.inkRooms.value, o = t?.image?.data;
    if (!o || o.length !== 128 * 16 * 4) return;
    let d = plain.get(t);
    if (!d) plain.set(t, (d = Float32Array.from(o)));
    const row = (room, line, by) => { const i = ((10 + line) * 128 + room) * 4; for (let c = 0; c < 3; c++) o[i + c] = d[i + c] * by; };
    row(0, 1, s.lamp); row(0, 2, s.shade); row(0, 4, s.side);
    for (const r of [1, 2]) { row(r, 1, s.loft); row(r, 2, s.shade); row(r, 4, s.loft); }
    if (s.glow) { const i = 13 * 128 * 4; o.set(s.glow, i); o.set(s.glowHue, i + 512); }
    t.needsUpdate = true;
    u.inkInlet.value.setRGB(0, 0, 0);
  };
  const still = (x, z, yaw, speed = () => 0) => (t) => ({ x, z, yaw, speed: speed(t), steer: 0, pitch: 0, roll: 0 });
  /** Clears the set: parked cars within `r` of these spots are left out. The game's list of parked cars has room for 26 of each kind. */
  const clear = (...spots) => (t, { scene }) => scene.traverse((o) => {
    if (!o.isInstancedMesh || o.instanceMatrix.count !== 26 || !o.count) return;
    const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) if (spots.some(([x, z, r]) => Math.hypot(a[i * 16 + 12] - x, a[i * 16 + 14] - z) < r)) { a.fill(0, i * 16, i * 16 + 12); o.instanceMatrix.needsUpdate = true; }
  });
  const snap = (t, from, long = 0.07) => (t < from ? 0 : t < from + long ? 1.25 : 1);

  return [
    // 1. Dusk in the observatory. An old astronomer at the telescope, a child on the terrace points at a star.
    { id: "s01", length: 3, set: "observatory", hour: 20, near: 0.12,
      camera: move([
        { t: 0, eye: [2.9, 2.5, 21.6], at: [0.1, 4.2, 8], mm: 25, iris: 0.03, focus: [0.1, 2.2, 16.2] },
        { t: 1.1, focus: [0.1, 2.4, 14.5] },
        { t: 1.9, focus: [0.4, 1.5, 1.3] },
        { t: 3, eye: [2.0, 1.15, 11.2], at: [0.9, 2.9, 0], mm: 26, iris: 0.03, focus: [0.4, 1.5, 1.3] },
      ]) },
    // 2. Over the roofs the whole city lights up under the snow. The star sinks into the gap between the words, and its light runs over them.
    ...["s02", "s02-clean"].map((id) => {
      // The star ends where it stands in the last shot, the title and the credit: in the middle, a fifth below the upper edge.
      const last = Math.asin(0.3584) - Math.atan((0.6 * 18) / 22 / 2.39);
      const camera = (t) => { const eye = mix3([-34, 116, 640], [-31, 154, 606], easeOut(t, -0.5, 3.4)), p = mix(0.026, last, easeOut(t, -0.3, 2.1)); return { eye, at: [eye[0], eye[1] + 1000 * Math.tan(p), eye[2] - 1000], mm: 22 }; };
      return { id, length: 3, hour: (t) => 19.6 + 0.16 * t, clock: 900, heart: [0, -100], without: ["motes", "loose", "ports"], shadow: { reach: 420, at: [0, 0, 380] }, camera,
        cast: id === "s02" ? [starWords(k, { left: "EVERY CITY", right: "HAS A STORY.", camera, lit: (t) => ease(t, 0.6, 1.4) })] : [] };
    }),

    // 3. A dark garage. Where the star stood, a headlamp comes on.
    { id: "s03", length: 1.6, set: "garage", hour: 21, near: 0.1, garage: { id: "northstar", slot: 0, turn: () => Math.PI + 0.5, lights: true, alone: true, air: { hour: 21.4, cloud: 1 } },
      grade: (t) => ({ exposure: 1 + 0.7 * Math.exp(-t * 14), halo: 0.26 + 0.5 * Math.exp(-t * 12), punch: 0.88 }),
      cast: [{ kind: "people", list: () => crew.map(({ at: [x, y, z], ...who }) => { const a = Math.PI + 0.5, c = Math.cos(a), e = Math.sin(a); return { ...who, x: 1.5 + x * c + z * e, y: y + 0.1, z: 6.5 - x * e + z * c, yaw: a + Math.PI }; }) }],
      every: (t, { uniforms }) => hall(uniforms, { lamp: 0.85 * snap(t, 0.625), shade: 0.02 + 0.05 * snap(t, 0.3125) + 0.36 * snap(t, 0.625), side: 0.9 * snap(t, 0.3125), loft: 0.7 * snap(t, 0.3125) }),
      // The two lamps come on where the star stood.
      camera: move([{ t: 0, eye: [4.35, 1.05, 14.6], at: [2.732, 0.809, 11.195], mm: 44, iris: 0.05, focus: [2.9, 1.2, 11.1] }, { t: 1.1, eye: [5.5, 1.75, 16.6], at: [2.75, 1.62, 9.4], mm: 38, focus: [2.6, 1.9, 8.6] }]) },
    // 4. The engine wakes up. Nothing in the picture but the needle and its dial.
    { id: "s04", length: 1.4, set: "garage", hour: 21, near: 0.03, garage: { id: "northstar", slot: 0, empty: true, air: { hour: 21.4, cloud: 1 } },
      every: (t, { uniforms }) => hall(uniforms, { lamp: 0.5, shade: 0.5, side: 0.9, loft: 0.8 }),
      cast: [{ kind: "car", ride: still(1.5, 6.5, Math.PI), revs: (t) => (t < 0.12 ? 0 : 0.42 + 0.54 * Math.sin(Math.min(1, (t - 0.12) / 0.8) * Math.PI) ** 0.8), lights: 1, seat: true }],
      camera: (t) => { const b = k.body({ x: 1.5, z: 6.5, yaw: Math.PI, pitch: 0, roll: 0 }), q = ease(t, 0, 1.4); return { eye: b([0.77 - 0.08 * q, 2.01 - 0.05 * q, -1.2 - 0.11 * q]), at: b([0.615, 1.772, -1.75]), mm: 37, iris: 0.006, focus: b([0.55, 1.77, -1.74]) }; } },
    // 5. Out of the door, into the rain.
    (() => {
      const line = [at(0.2, -7), at(0.2, 0), at(0.2, 6), at(0.6, 12), at(2.4, 17), at(6.5, 21), at(13, 23)].map((p) => [p[0], p[2]]), ride = drive(line, (t) => 2.5 + 9 * t * t + 8 * t);
      return { id: "s05", length: 1.8, without: ["street"], hour: 21, weather: { rain: 1, cloud: 1 }, wet: 1, heart: [g.x - 6, g.z], pin: "at", shadow: { reach: 60 }, near: 0.1,
        cast: [{ kind: "car", ride, lights: 1, trail: true, crew }],
        camera: move([{ t: 0, eye: at(-4.6, 17.5, 0.8), at: at(0.6, 0, 2.3), mm: 24, iris: 0.03, focus: at(0.2, 6, 1.2) }, { t: 1.8, eye: at(-4.0, 18.6, 0.9), at: at(1.6, 6, 2.0), mm: 24 }]) };
    })(),

    // 6. A wheel on wet asphalt. The camera lets itself fall back, and there are the two behind the glass.
    (() => {
      const ride = drive([[4.6, -230], [4.4, -290], [4.6, -360], [4.6, -440]], (t) => 10 + 43 * t);
      const eye = move([{ t: 0.1, eye: [4.5, 0.5, -6.6], at: [1.75, 0.82, -2.7], mm: 44 }, { t: 1.2, eye: [2.6, 1.3, -10.6], at: [0.35, 1.5, -1.2], mm: 50 }]);
      return { id: "s06", length: 1.5, hour: 21, weather: { rain: 1, cloud: 1 }, wet: 1, pin: [5, -310, 0],
        shadow: { reach: 60 }, near: 0.05, heart: (t) => [5, -250 - 43 * t],
        cast: [{ kind: "car", ride, lights: 1, trail: true, crew }, { kind: "cars", list: [["truck", 1, -320, -5.4], ["taxi", 0, -390, -5.0], ["rickshaw", 1, -265, -9.4], ["truck", 0, -480, -5.2], ["taxi", 2, -445, -9.2]].map(([role, id, z, x]) => ({ role, id, ride: drive([[x, z], [x, z + 60], [x, z + 160]], (t) => 6 + 26 * t) })) }],
        camera: (t) => { const b = k.body(ride(t)), f = eye(t); return { eye: b(f.eye), at: b(f.at), mm: f.mm, iris: 0.03, focus: mix(4.9, 9.6, ease(t, 0.35, 0.95)) }; } };
    })(),
    // 7. Umbrellas. The focus leaves a girl in the rain and finds the car.
    (() => {
      const road = [[150, -1168], [117, -1164.5], [75, -1160.2], [40, -1158.8], [10, -1159.6], [-30, -1159]], ride = drive(road, (t) => 60 + 37 * t), eye = move([{ t: 0, eye: [15, 1.7, -1161.5], at: [60, 4.4, -1157.5], mm: 62 }, { t: 1.8, eye: [17, 1.75, -1161], at: [60, 4.0, -1160.6], mm: 62 }]);
      return { id: "s07", length: 1.8, hour: 21, weather: { rain: 1, cloud: 1 }, wet: 1, heart: [44, -1157], near: 0.1,
        cast: [{ kind: "car", ride, lights: 1, trail: true, crew }],
        camera: (t) => { const f = eye(t), r = ride(t), far = Math.hypot(r.x - f.eye[0], r.z - f.eye[2]) - 1.5; return { ...f, iris: 0.09, focus: mix(26.5, far, ease(t, 0.5, 0.95)) }; } };
    })(),
    // 8. Through the red gate, into the smoke of the food street.
    (() => {
      const ride = drive([[300, 1263.4], [340, 1264.6], [380, 1266.2], [440, 1268.6]], (t) => 56 + 34 * t);
      return { id: "s08", length: 1.4, every: clear([383, 1250, 6]), hour: 20.8, weather: { rain: 0.5, cloud: 1 }, wet: 1, heart: [360, 1240], pin: [360, 1240, 0], near: 0.1,
        cast: [{ kind: "car", ride, lights: 1, trail: true, crew }],
        camera: move([{ t: 0, eye: [374.4, 1.9, 1275.4], at: [361.3, 6.7, 1232], mm: 32, iris: 0.03, focus: 40 }, { t: 1.4, eye: [374.0, 1.9, 1274.8], at: [361.1, 6.8, 1231], mm: 32, focus: 40 }]) };
    })(),
    // 9. The bazaar from above. The next line is painted on the road, and the car drives along it.
    ...["s09", "s09-clean"].map((id) => {
      const lane = [[-60, -1151.5], [-20, -1152], [10, -1152.2], [40, -1151.4], [75, -1153], [117, -1157.4], [150, -1162]], ride = drive(lane, (t) => 74 + 47 * t);
      return { id, length: 2.2, grade: { exposure: 1.18 }, hour: 21, weather: { rain: 1, cloud: 1 }, wet: 1, heart: [60, -1156], pin: [60, -1156, 0], shadow: { reach: 90, at: [60, 0, -1156] },
        cast: [{ kind: "car", ride, lights: 1, crew }, ...(id === "s09" ? [roadWords(k, { text: "EVERY ROAD LEADS SOMEWHERE.", line: [[10, -1159.4], [40, -1158.6], [75, -1160], [110, -1163.4]], high: 2.15,
          // The headlamps reach a letter before the car does. After it has passed, the lamps of the street keep it bright.
          lamp: (x, z, t) => { const ahead = x - ride(t).x; return 0.42 + 0.58 * ease(-ahead, -34, -4) - 0.2 * ease(-ahead, 4, 40); } })] : [])],
        camera: (t) => { const q = ease(t, -0.6, 2.8), x = mix(59.2, 60.8, q); return { eye: [x, mix(77.5, 74, q), -1156.4], at: [x + 0.01, 0, -1156.9], mm: 36, roll: -3.2 }; } };
    }),
  ];
};
