// The second half of the film: beyond the city, and the last light. In the order of the cut.
const { crew, WOMAN, BOY } = await import("../cast.js" + new URL(import.meta.url).search);

export default (k) => {
  const { move, ease, mix, mix3, drive, T } = k;
  const road = (side, a, b) => k.lane(k.pass, side, a, b);
  /** A point of a road beside its middle line: `side` to the right of someone who drives from a to b, `up` over the ground. */
  const beside = (d, s, side, up) => { const a = d.at(s - 1), b = d.at(s + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * side, z = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * side; return [x, k.ground(x, z) + up, z]; };

  /** A crane beside a road: `side` to the right of its middle line, `up` over the road itself. It takes the bumps and the bends out of the picture. */
  const crane = (line, s, side, up) => {
    let x = 0, y = 0, z = 0, a = 0, b = 0; const n = 13;
    for (let i = 0; i < n; i++) { const p = line.at(s + (i - 6) * 3), q = line.at(s + (i - 6) * 3 + 1); x += p[0] / n; z += p[1] / n; y += k.ground(p[0], p[1]) / n; a += q[0] - p[0]; b += q[1] - p[1]; }
    const l = Math.hypot(a, b);
    return [x - (b / l) * side, y + up, z + (a / l) * side];
  };
  /** A spot far away in this direction: degrees east of north, degrees up. */
  const far = (eye, east, up) => { const a = (east * Math.PI) / 180, b = (up * Math.PI) / 180; return [eye[0] + 1000 * Math.sin(a) * Math.cos(b), eye[1] + 1000 * Math.sin(b), eye[2] - 1000 * Math.cos(a) * Math.cos(b)]; };

  /**
   * The great paper bird of the kite festival. `place` says where it is, the way it flies, how it leans and where its wings are in their beat.
   * It lies flat in the air and flies along (-sin yaw, -cos yaw). Its painted side looks up, so it is best seen from above.
   */
  const paperBird = (place) => ({ kind: "object", make: (T) => {
    const b = k.birds(), hold = new T.Group(), [big, ...small] = b.group.children;
    small.forEach((o) => (o.visible = false));
    hold.add(b.group); hold.userData = { b, big };
    return hold;
  }, every: (o, t) => {
    const { b, big } = o.userData, p = place(t);
    b.update({ ticks: 60 * p.beat, d: 0, x: 0, y: 0, combo: 0 }, 1 / 60);
    big.position.set(0, 0, 0); big.rotation.set(p.pitch ?? 0, 0, p.roll ?? 0);
    o.position.set(...p.at); o.rotation.set(0, p.yaw, 0);
  } });

  /** Dry leaves on the road. They lie still until the car has passed. Then they whirl up in its wake. `when(s)` is the moment the car passes `s`. */
  const leaves = (way, when, from, to, count = 340) => {
    const r = (i, n) => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5453; return v - Math.floor(v); }, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), size = new T.Vector3();
    const hues = ["#c4502a", "#d8842c", "#e0ab3c", "#a83a26", "#c96a2a"].map((c) => new T.Color(c));
    const list = Array.from({ length: count }, (_, i) => { const s = from + (to - from) * r(i, 1), a = way.at(s - 1), b = way.at(s + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, o = (r(i, 2) - 0.5) * 11, x = (a[0] + b[0]) / 2 - fz * o, z = (a[1] + b[1]) / 2 + fx * o; return { s, o, fx, fz, x, z, y: k.ground(x, z) + 0.3, i }; });
    return { kind: "object",
      make: () => {
        const g = new T.BufferGeometry(); const rim = [[0, -1], [0.3, -0.62], [0.46, -0.12], [0.34, 0.38], [0, 0.86]], side = (k) => rim.flatMap(([x, z]) => [k * x, 0.32 * x, z]);
        g.setAttribute("position", new T.Float32BufferAttribute([...side(1), ...side(-1), 0, 0, 0.8, 0.045, 0.05, 1.45, -0.045, 0.05, 1.45], 3));
        g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 5, 7, 6, 5, 8, 7, 5, 9, 8, 10, 11, 12]);
        const o = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying vec3 c,p;void main(){c=instanceColor;vec4 w=modelViewMatrix*instanceMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*w;}", fragmentShader: "varying vec3 c,p;void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float f=smoothstep(.15,.75,abs(n.y))*.55+.5;gl_FragColor=vec4(mix(c*f,vec3(.72,.66,.44),clamp((-p.z-6.)/90.,0.,.55)),.5);}" }), count);
        list.forEach((l, i) => o.setColorAt(i, hues[Math.floor(r(i, 3) * hues.length)])); o.frustumCulled = false; return o;
      },
      every: (o, t) => {
        for (const l of list) {
          const i = l.i, a = Math.max(0, t - when(l.s) - 0.03 - 0.10 * r(i, 4)), near = 1 - Math.min(1, Math.abs(l.o + 3.2) / 7), on = (0.35 + 0.65 * near) * (0.5 + r(i, 5)), c = 2.3, go = (1 - Math.exp(-c * a)) / c;
          const ahead = 25 * on * go, out = Math.sign(l.o + 3.2) * (2 + 7 * r(i, 6)) * on * go, up = (15 * on + 9 / c) * go - (9 / c) * a, turn = 6 + 8 * r(i, 7), swirl = 0.9 * on * (1 - Math.exp(-4 * a));
          at.set(l.x + l.fx * ahead - l.fz * (out + swirl * Math.sin(turn * a + i)), l.y + Math.max(0, up + swirl * Math.cos(turn * a * 0.8 + i) * 0.6 - 0.6 * swirl * Math.cos(i)), l.z + l.fz * ahead + l.fx * (out + swirl * Math.sin(turn * a + i)));
          q.setFromEuler(e.set(a * turn * 1.1, r(i, 8) * 6.28 + a * turn * 0.7, a * turn * 0.9)); size.setScalar(0.2 + 0.16 * r(i, 9)); o.setMatrixAt(i, m.compose(at, q, size));
        }
        o.instanceMatrix.needsUpdate = true;
      } };
  };

  return [
    // 10. First light. The night train comes home over the viaduct, straight through the rising sun.
    (() => {
      const hour = 18.3, q = k.sunAt(hour), mm = 30, wide = 18 / mm, tall = wide / 2.39;
      // The camera is told where in the picture the sun has to stand.
      const look = (sx, sy) => { const yaw = Math.atan2(q.x, -q.z) - Math.atan((2 * sx - 1) * wide), pitch = Math.asin(q.y / Math.hypot(q.x, q.y, q.z)) - Math.atan((1 - 2 * sy) * tall); return [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]; };
      return { id: "s10", length: 2, hour, clock: 382.75, near: 0.2, weather: { mist: 0.14 }, without: ["motes", "loose"], grade: { contrast: 1.12, exposure: 0.95 },
        camera: (t) => { const e = ease(t, -0.4, 2.3), eye = [mix(621.5, 619, e), k.ground(620, -1719) + mix(1.0, 2.2, e), mix(-1720.5, -1718, e)], d = look(0.6, mix(0.23, 0.2, e)); return { eye, at: [eye[0] + 100 * d[0], eye[1] + 100 * d[1], eye[2] + 100 * d[2]], mm }; } };
    })(),
    // 11. The road over the lake. The camera starts beside the car, lets it run ahead and rises until the whole valley lies open. The star will stand in the gap between those two peaks.
    (() => {
      const ride = drive(road(3.2, 62, 96), (t) => 150 + 32 * t), line = drive(road(0, 62, 96), (t) => t);
      return { id: "s11", length: 2.2, hour: 7.6, clock: 640, bend: 0, near: 0.2, weather: { mist: 0.06 }, without: ["motes", "loose"], shadow: { reach: 200, at: (t) => { const r = ride(t); return [r.x, 60, r.z]; } },
        cast: [{ kind: "car", ride, lights: 0, crew }],
        camera: (t) => { const q = ease(t, -0.35, 2.3), eye = crane(line, 150 + 32 * t - mix(8, 52, q), mix(-11, -15, q), mix(2.6, 10.5, q)); return { eye, at: far(eye, mix(-13, -22, q), mix(4.5, 7.4, q)), mm: mix(25, 21, q) }; } };
    })(),
    // 12. Cedars. The road runs between them.
    (() => {
      const line = drive(road(3.2, 292, 250), (t) => t), mid = drive(road(0, 292, 250), (t) => t), ride = drive(road(3.2, 292, 250), (t) => 238 + 66 * t), s = 312;
      return { id: "s12", length: 1.4, hour: 7.6, weather: { mist: 0.35 }, near: 0.1,
        cast: [{ kind: "car", ride, lights: 1, crew }, leaves(mid, (q) => (q - 238) / 66, s - 66, s + 14)],
        camera: move([{ t: 0, eye: beside(mid, s, 7.4, 1.0), at: beside(mid, s - 60, 1.5, 6), mm: 28 }, { t: 1.4, eye: beside(mid, s + 1.5, 7.5, 1.1), at: beside(mid, s - 50, 2.5, 5.6), mm: 28 }]) };
    })(),
    // 13. A six. First the blow, from close by. Then we fly with the ball, over the park and towards the skyline.
    ...(() => {
      // In play the ball draws a pen line behind it. Here the shutter does that.
      const quiet = (t, { scene }) => { let root = scene.userData.tail; while (root?.parent) root = root.parent; if (root !== scene) scene.traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count === 8 && o.parent?.children.some((c) => c.isInstancedMesh && c.instanceMatrix.count === 4)) scene.userData.tail = o; }); if (scene.userData.tail) scene.userData.tail.visible = false; };
      const six = (id, keys) => ({ id, length: 1.6, hour: 17.4, clock: 324.1, near: 0.1, without: ["motes", "loose", "ports"], every: quiet, camera: move(keys) });
      return [
        six("s13", [{ t: 0, eye: [55.7, 0.7, 212.7], at: [62.2, 2.5, 219.5], mm: 26, iris: 0.02, focus: 9 }, { t: 0.3, at: [62.15, 2.7, 219.5] }, { t: 1.1, eye: [55.3, 0.65, 212.2], at: [61.7, 4.0, 219.5], mm: 26, focus: 9 }]),
        { ...six("s13b", [{ t: 0, eye: [0, 0, 0], at: [0, 0, 1], mm: 26 }, { t: 1, eye: [0, 0, 0], at: [0, 0, 1], mm: 26 }]), bend: 0, camera: (t) => {
          // The match reads a clock that counts whole thousandths, so the camera reads the same one, or the ball would tremble.
          const n = 1797000000 / 20 + 16, u = Math.floor((1797000000 + 324.1 + t) * 1000) / 1000 - n * 20, legs = k.sceneAt(n).ball, l = legs.find((q) => u >= q.from && u < q.to) ?? legs[0], w = Math.min(1, Math.max(0, (u - l.from) / (l.to - l.from)));
          const b = [mix(l.a[0], l.b[0], w), mix(l.a[1], l.b[1], w) + l.peak * 4 * w * (1 - w) + 0.09, mix(l.a[2], l.b[2], w)], far = Math.hypot(l.b[0] - l.a[0], l.b[2] - l.a[2]), dx = (l.b[0] - l.a[0]) / far, dz = (l.b[2] - l.a[2]) / far;
          // It lets the ball run ahead a little.
          const back = mix(1.15, 2.7, ease(t, 0.7, 1.7)), eye = [b[0] - (dx + dz * 0.1) * back, b[1] - 0.09 * back, b[2] - (dz - dx * 0.1) * back];
          return { eye, at: [eye[0] + dx * 10, eye[1] + 0.2, eye[2] + dz * 10], mm: 26, iris: 0.012, focus: back };
        } },
      ];
    })(),
    // 14. The ball goes up, and now we are up there. The paper bird of the spring festival glides over the park and the cricket ground.
    { id: "s14", length: 1.6, hour: 18.2, near: 0.3, clock: 100, without: ["motes", "loose"], shadow: { reach: 300, at: [0, 0, 320] }, weather: { mist: 0.22 },
      cast: [paperBird((t) => { const yaw = 1.1, on = 60 * (t - 0.65); return { at: [4 - Math.sin(yaw) * on, 160 + 3 * t, 334 - Math.cos(yaw) * on], yaw: yaw - 0.1 * (t - 0.65), roll: 0.5 - 0.14 * t, pitch: 0.04, beat: 41.2 + 1.7 * t }; })],
      camera: move([{ t: 0, eye: [52, 240, 410], at: [8, 154, 330], mm: 24, iris: 0.3, focus: 104 }, { t: 1.6, eye: [20, 235.4, 389.4], at: [-30.9, 151.7, 309.4], mm: 24, iris: 0.3, focus: 113 }]) },
    // 15. The sun stands behind the clock tower. A helicopter crosses it.
    (() => {
      const h = 18.35, q = k.sunAt(h), flat = Math.hypot(q.x, q.z), east = [q.x / flat, q.z / flat], eye = [65 - east[0] * 740, 60, -895 - east[1] * 740], right = [-east[1], east[0]];
      const fly = (t) => { const a = 160, over = -12 + 23 * t; return { x: eye[0] + q.x * a + right[0] * over, y: eye[1] + q.y * a - 0.6 + 1.2 * t, z: eye[2] + q.z * a + right[1] * over, yaw: Math.atan2(-right[0], -right[1]), pitch: -0.13, roll: 0.03 }; };
      const at = (over, up) => [eye[0] + q.x * 100 + right[0] * over, eye[1] + q.y * 100 + up, eye[2] + q.z * 100 + right[1] * over];
      return { id: "s15", length: 1.8, hour: h, cast: [{ kind: "helicopter", fly }],
        camera: move([{ t: 0, eye, at: at(-6, -4), mm: 70 }, { t: 1.8, eye: [eye[0] + 0.5 * right[0], 61.5, eye[2] + 0.5 * right[1]], at: at(-4, -3.6), mm: 72 }]) };
    })(),
    // 16. From the back seat. She drives up the hill at dusk. He jumps up and points: there it is.
    (() => {
      const ride = drive(k.lane(k.roads.founders, 2.4, 6, 48), (t) => 90 + 30 * t), up = (14.6 * Math.PI) / 180, east = (5.5 * Math.PI) / 180;
      const pair = [{ at: [0.7, -0.22, -0.4], ...WOMAN, pose: 5 }, { at: [-0.66, 0.12, -0.42], ...BOY, pose: (t) => 8.05 + 0.4 * ease(t, 0.45, 0.85), lift: (t) => -0.42 * (1 - ease(t, 0.1, 0.55)) }];
      return { id: "s16", length: 1.6, hour: 19.1, near: 0.05, clock: 212, bend: 0, grade: { exposure: 0.86, contrast: 1.12 },
        cast: [{ kind: "car", ride, lights: 1, seat: true, soft: 16, crew: pair }],
        // From in here the star stands lower than it should and a little to the east, or the roof and the boy would hide it.
        every: (t, { uniforms }) => uniforms.inkGuide.value.set(Math.sin(east) * Math.cos(up), Math.sin(up), -Math.cos(east) * Math.cos(up), 1.3 + 0.8 * Math.exp(-(((t - 0.95) / 0.16) ** 2))),
        camera: (t) => { const b = k.body(ride(t), 0, 16), q = ease(t, -0.3, 1.8); return { eye: b([-0.06, 2.12, mix(1.0, 0.86, q)]), at: b([-0.06, mix(2.02, 2.07, q), -4]), mm: 24, iris: mix(0.008, 0.005, q), focus: mix(1.5, 40, ease(t, 0.35, 0.95)) }; } };
    })(),
    // 18. Where the road ends. The boy and the woman from the first shot stand under the star. The headlamps go out.
    (() => {
      const mm = 24, half = Math.atan(18 / mm / 2.39), up = Math.atan(0.3584 / 0.9336) - Math.atan(0.6 * Math.tan(half)), X = -967, z = -1808.5, y = k.ground(X - 0.7, z), off = 1.25;
      const lamps = (t) => (t < off ? 1 : Math.max(0, 1 - (t - off) / 0.1));
      return { id: "s18", length: 3, hour: 19.8, near: 0.1, without: ["motes", "loose"], heart: [X, -1815], clock: 212, weather: {}, shadow: { reach: 60 }, grade: (t) => ({ exposure: mix(0.88, 0.97, lamps(t)), contrast: 1.12 }),
        cast: [
          { kind: "car", ride: () => ({ x: X + 7.1, z: -1807, yaw: 1.2, speed: 0, steer: 0, pitch: 0, roll: 0 }), lights: lamps },
          // The headlamps warm the two. Then only the moon is left.
          { kind: "people", list: (t) => { const tone = mix3([0.4, 0.45, 0.6], [1, 0.9, 0.72], lamps(t)); return [{ x: X - 0.72, z, yaw: Math.PI + 0.1, ...BOY, pose: 8, tone }, { x: X - 1.9, z: z + 0.2, yaw: Math.PI - 0.12, ...WOMAN, pose: 5, tone }]; } },
        ],
        // The star glints once. It also grows a little, because the title uses a longer lens and the star must not jump at the cut.
        every: (t, { uniforms }) => { const big = mix(1, 32 / mm, ease(t, 0, 1.6)); uniforms.inkGuide.value.set(0, 0.3584 * big, -0.9336 * big, 1 + 0.9 * Math.exp(-(((t - 2.3) / 0.13) ** 2))); },
        // The camera has come to rest before the headlamps go out. It does not move again.
        camera: (t) => { const q = ease(t, -0.15, 1.15), eye = mix3([X + 1.3, y + 0.5, z + 12], [X, y + 0.8, z + 10.2], q), p = mix(up - 0.075, up, q), a = mix(0.05, 0, q); return { eye, at: [eye[0] + 100 * Math.sin(a) * Math.cos(p), eye[1] + 100 * Math.sin(p), eye[2] - 100 * Math.cos(a) * Math.cos(p)], mm, iris: 0.012, focus: mix(11, 40, ease(t, 0.2, 1.1)) }; } };
    })(),
  ];
};
