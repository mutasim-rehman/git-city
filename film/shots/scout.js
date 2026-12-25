// Location scouting. Fixed cameras, quick to draw. Not part of the film.
const { crew: seated } = await import("../cast.js" + new URL(import.meta.url).search);
export default (k) => {
  const { move, ease, easeOut, mix, mix3, drive, T } = k;
  const list = [];
  const crew = [
    { at: [0.70, -0.22, -0.40], seed: 233, look: "dupatta", pose: 5 },
    { at: [-0.66, 0.12, -0.42], seed: 255, look: "child", size: 0.8, pose: (t) => 8.05 + 0.4 * ease(t, 0.45, 0.85), lift: (t) => -0.42 * (1 - ease(t, 0.1, 0.55)) }];
  const star = (deg) => (t, { uniforms }) => { const a = (deg * Math.PI) / 180; uniforms.inkGuide.value.set(0, Math.sin(a), -Math.cos(a), 1.3); };
  const hill = k.lane(k.roads.founders, 2.4, 6, 48), ride = drive(hill, (t) => 90 + 30 * t);
  list.push({ id: "x-a", length: 1.6, hour: 19.1, near: 0.05, clock: 212, bend: 0, every: star(13), grade: { exposure: 0.86, contrast: 1.12 },
    cast: [{ kind: "car", ride, lights: 1, seat: true, soft: 16, crew }],
    camera: (t) => { const b = k.body(ride(t), 0, 16), q = ease(t, -0.3, 1.8), x = 0.0; return { eye: b([x, 2.12, mix(1.0, 0.86, q)]), at: b([x, mix(2.02, 2.07, q), -4]), mm: 24, iris: 0.008, focus: mix(1.5, 40, ease(t, 0.35, 0.95)) }; } });
  // The last picture in a few kinds of night.
  const last = (id, hour, grade, weather = {}) => { const X = -967, z = -1808.5, y = k.ground(X - 0.7, z), mm = 24, up = Math.atan(0.3584 / 0.9336) - Math.atan((0.6 * 18) / mm / 2.39), eye = [X, y + 0.8, z + 10.2];
    list.push({ id, length: 1, hour, weather, near: 0.1, without: ["motes", "loose", "ports"], heart: [X, -1815], clock: 214, shadow: { reach: 60 }, grade,
      cast: [{ kind: "car", ride: () => ({ x: X + 7.1, z: -1807, yaw: 1.2, speed: 0, steer: 0, pitch: 0, roll: 0 }), lights: 0 }, { kind: "people", list: () => [{ x: X - 0.72, z, yaw: Math.PI + 0.1, seed: 255, look: "child", pose: 8, size: 0.8 }, { x: X - 1.9, z: z + 0.2, yaw: Math.PI - 0.12, seed: 233, look: "dupatta", pose: 5 }] }],
      every: (t, { uniforms }) => { const big = 32 / mm; uniforms.inkGuide.value.set(0, 0.3584 * big, -0.9336 * big, 1.3); },
      camera: () => ({ eye, at: [eye[0], eye[1] + 100 * Math.sin(up), eye[2] - 100 * Math.cos(up)], mm, iris: 0.012, focus: 40 }) }); };
  last("x-n1", 19.8, { exposure: 0.88, contrast: 1.12 });
  last("x-n2", 20.6, { exposure: 0.88, contrast: 1.12 });
  last("x-n3", 19.4, { exposure: 0.88, contrast: 1.12 });
  last("x-n4", 19.8, { exposure: 0.74, contrast: 1.2, halo: 0.3 });
  return list;
};
