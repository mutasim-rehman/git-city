// The second half of the film: beyond the city, and the last light. In the order of the cut.
export default (k) => {
  const { move, ease, mix, mix3, drive, T } = k;
  const road = (side, a, b) => k.lane(k.pass, side, a, b);
  /** A point of a road beside its middle line: `side` to the right of someone who drives from a to b, `up` over the ground. */
  const beside = (d, s, side, up) => { const a = d.at(s - 1), b = d.at(s + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * side, z = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * side; return [x, k.ground(x, z) + up, z]; };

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
    const list = Array.from({ length: count }, (_, i) => { const s = from + (to - from) * r(i, 1), a = way.at(s - 1), b = way.at(s + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, o = (r(i, 2) - 0.5) * 11, x = (a[0] + b[0]) / 2 - fz * o, z = (a[1] + b[1]) / 2 + fx * o; return { s, o, fx, fz, x, z, y: k.ground(x, z) + 0.16, i }; });
    return { kind: "object",
      make: () => {
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, -1, 0.42, 0.14, -0.1, 0, 0, 1, -0.42, 0.14, -0.1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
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
    // 10. Dawn. The night train comes home over the viaduct.
    { id: "s10", length: 2, hour: 6.35, clock: 383, near: 0.2,
      camera: move([{ t: 0, eye: [626, 18.2, -1724.5], at: [581, 23.5, -1689], mm: 24 }, { t: 2, eye: [630, 20.5, -1727], at: [581, 26, -1690], mm: 24 }]) },
    // 11. The road over the lake.
    (() => {
      const ride = drive(road(3.2, 62, 96), (t) => 146 + 33 * t);
      return { id: "s11", length: 3.4, hour: 6.9, clock: 640, shadow: { reach: 260, at: [-500, 60, -2200] }, weather: { mist: 0.06 },
        cast: [{ kind: "car", ride, lights: 1 }],
        camera: move([{ t: 0, eye: [-401, 74, -2103], at: [-640, 101, -2262], mm: 19 }, { t: 3.4, eye: [-409, 86, -2109], at: [-648, 114, -2268], mm: 19 }]) };
    })(),
    // 12. Cedars. The road runs between them.
    (() => {
      const line = drive(road(3.2, 292, 250), (t) => t), mid = drive(road(0, 292, 250), (t) => t), ride = drive(road(3.2, 292, 250), (t) => 238 + 66 * t), s = 312;
      return { id: "s12", length: 1.4, hour: 7.6, weather: { mist: 0.35 }, near: 0.1,
        cast: [{ kind: "car", ride, lights: 1 }, leaves(mid, (q) => (q - 238) / 66, s - 66, s + 14)],
        camera: move([{ t: 0, eye: beside(mid, s, 7.4, 1.0), at: beside(mid, s - 60, 1.5, 6), mm: 28 }, { t: 1.4, eye: beside(mid, s + 1.5, 7.5, 1.1), at: beside(mid, s - 50, 2.5, 5.6), mm: 28 }]) };
    })(),
    // 13. A six.
    { id: "s13", length: 1.6, hour: 17.4, clock: 324.1, near: 0.1,
      // In play the ball draws a pen line behind it. Here the shutter does that.
      every: (t, { scene }) => { if (!scene.userData.tail) scene.traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count === 8 && o.parent?.children.some((c) => c.isInstancedMesh && c.instanceMatrix.count === 4)) scene.userData.tail = o; }); if (scene.userData.tail) scene.userData.tail.visible = false; },
      camera: move([{ t: 0, eye: [64.4, 1.5, 227], at: [61.8, 2.2, 214], mm: 30 }, { t: 0.5, at: [61.4, 3.2, 212] }, { t: 1.7, eye: [64.2, 1.6, 226.4], at: [52, 22, 180], mm: 30 }]) },
    // 14. The ball goes up, and now we are up there. The paper bird of the spring festival glides over the park and the cricket ground.
    { id: "s14", length: 1.4, hour: 18.2, near: 0.3, clock: 100, shadow: { reach: 300, at: [0, 0, 320] }, weather: { mist: 0.22 },
      cast: [paperBird((t) => { const yaw = 1.1, on = 60 * (t - 0.65); return { at: [4 - Math.sin(yaw) * on, 160 + 3 * t, 334 - Math.cos(yaw) * on], yaw: yaw - 0.1 * (t - 0.65), roll: 0.5 - 0.14 * t, pitch: 0.04, beat: 41.2 + 1.7 * t }; })],
      camera: move([{ t: 0, eye: [52, 240, 410], at: [8, 154, 330], mm: 24, iris: 0.3, focus: 104 }, { t: 1.4, eye: [24, 236, 392], at: [-26, 152, 312], mm: 24, iris: 0.3, focus: 112 }]) },
    // 15. The sun stands behind the clock tower. A helicopter crosses it.
    (() => {
      const h = 18.35, q = k.sunAt(h), flat = Math.hypot(q.x, q.z), east = [q.x / flat, q.z / flat], eye = [65 - east[0] * 740, 60, -895 - east[1] * 740], right = [-east[1], east[0]];
      const fly = (t) => { const a = 160, over = -14 + 23 * t; return { x: eye[0] + q.x * a + right[0] * over, y: eye[1] + q.y * a - 0.6 + 1.2 * t, z: eye[2] + q.z * a + right[1] * over, yaw: Math.atan2(-right[0], -right[1]), pitch: -0.13, roll: 0.03 }; };
      const at = (over, up) => [eye[0] + q.x * 100 + right[0] * over, eye[1] + q.y * 100 + up, eye[2] + q.z * 100 + right[1] * over];
      return { id: "s15", length: 1.8, hour: h, cast: [{ kind: "helicopter", fly }],
        camera: move([{ t: 0, eye, at: at(-6, -4), mm: 70 }, { t: 1.8, eye: [eye[0] + 0.5 * right[0], 61.5, eye[2] + 0.5 * right[1]], at: at(-4, -3.6), mm: 72 }]) };
    })(),
    // 16. From the driver's seat: the rocks step aside, and there lies the lake in the last light.
    (() => {
      const ride = drive(road(3.2, k.pass.length - 1, 0), (t) => 4694 + 72 * t), soft = 16;
      return { id: "s16", length: 1.4, hour: 18.35, near: 0.05,
        cast: [{ kind: "car", ride, lights: 1, seat: true, soft }],
        camera: (t) => { const r = ride(t), b = k.body(r, 0, soft), e = k.driver("cm1"); return { eye: b([e[0] - 0.06, e[1] + 0.02, e[2] + 0.12]), at: b([e[0] - 0.3, e[1] + 0.04, e[2] - 6]), mm: 24, iris: 0.004, focus: 60 }; } };
    })(),
    // 18. Where the road ends. The boy and the woman from the first shot stand under the star. The headlamps go out.
    (() => {
      const half = Math.atan(18 / 28 / 2.39), up = Math.atan(0.3584 / 0.9336) - Math.atan(0.6 * Math.tan(half)), X = -967, off = 1.25;
      const eye = move([{ t: 0, eye: [X + 0.6, 107.4, -1800.5], at: [0, 0, 0], mm: 28 }, { t: 2, eye: [X, 106.6, -1794.5], at: [0, 0, 0], mm: 28 }, { t: 3, eye: [X - 0.3, 106.4, -1793.4], at: [0, 0, 0], mm: 28 }]);
      return { id: "s18", length: 3, hour: 19.8, near: 0.1, heart: [X, -1815], clock: 212, weather: {}, shadow: { reach: 60 },
        cast: [
          { kind: "car", ride: () => ({ x: X + 9.4, z: -1807.8, yaw: 1.22, speed: 0, steer: 0, pitch: 0, roll: 0 }), lights: (t) => (t < off ? 1 : Math.max(0, 1 - (t - off) / 0.1)) },
          { kind: "people", list: () => [{ x: X - 3.3, z: -1809, yaw: Math.PI + 0.2, seed: 255, look: "child", pose: 8, size: 0.8 }, { x: X - 5.0, z: -1808.6, yaw: Math.PI - 0.05, seed: 233, look: "dupatta", pose: 5 }] },
        ],
        // The star glints once. It also grows a little, because the title uses a longer lens and the star must not jump at the cut.
        every: (t, { uniforms }) => { const big = mix(1, 32 / 28, ease(t, 0.2, 2)); uniforms.inkGuide.value.set(0, 0.3584 * big, -0.9336 * big, 1 + 0.9 * Math.exp(-(((t - 2.3) / 0.13) ** 2))); },
        camera: (t) => { const f = eye(t), p = mix(-0.03, up, ease(t, 0.1, 1.95)), y = mix(0.03, 0, ease(t, 0, 1.95)); return { ...f, at: [f.eye[0] + 100 * Math.sin(y) * Math.cos(p), f.eye[1] + 100 * Math.sin(p), f.eye[2] - 100 * Math.cos(y) * Math.cos(p)], iris: 0.02, focus: mix(14, 60, ease(t, 0.8, 2)) }; } };
    })(),
  ];
};
