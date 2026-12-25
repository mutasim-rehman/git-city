import * as T from "three";
import { gateRadius, type Course, type RecordRun, type Run } from "@/game/skyline";
import { BEARERS, CELL, heart, hoop, lantern, MAKES, patang, petal, simurgh } from "./build/kites";
import { air, cut, Flock, kitePaper, Strings } from "./kitePaper";
import { seen } from "./palette";

/**
 * What you see on a kite flight. It reads the run and never changes it, so the rules in
 * `game/skyline.ts` stay the only judge. Positions are along the course: x across, y up, -z ahead.
 */
const SIZE = 3.6, AHEAD = 4, SCRAPS = 96, LINKS = 24;
const CALM = [0, 0.16, 0.3, 0.42];
const clamp = T.MathUtils.clamp;
const PETALS = ["#ee8a1c", "#f5b62e", "#c4552b"], PAPER = ["#f4e4c1", "#b5262e", "#17686b"];

export function basant(course: Course) {
  const group = new T.Group(), spare: { dispose(): void }[] = [], point = new T.Vector3(), dummy = new T.Object3D(), tint = new T.Color();
  const keep = <D extends { dispose(): void }>(d: D) => { spare.push(d); return d; };
  const cloths = CALM.map((calm) => keep(kitePaper("cloth", { calm })));
  const own = keep(new Flock(patang(10, 7, true), 2, keep(kitePaper("kite"))));
  const near = keep(new Flock(patang(6, 3, false), 6, keep(kitePaper("kite"))));
  const later = keep(new Flock(patang(6, 3, false), 9, keep(kitePaper("kite", { calm: 0.3 }))));
  const twine = keep(new T.LineBasicMaterial({ color: "#1a1c1f", fog: false }));
  const strings = keep(new Strings(140, twine));
  const gates = course.gates.map((g, i) => {
    const mesh = new T.Mesh(keep(cut(hoop(i, gateRadius))), cloths[0]);
    mesh.position.set(g.x, g.y, -g.d);
    mesh.frustumCulled = false;
    return mesh;
  });
  const middle = new T.Mesh(keep(cut(heart(gateRadius, 5))), cloths[0]);
  middle.frustumCulled = false;
  const glow = keep(kitePaper("cloth")), lamp = new T.Mesh(keep(cut(lantern())), glow);
  lamp.frustumCulled = false;

  // Two ribbons on your own kite. They follow the path you really flew, so they show each turn.
  const ribbon = keep(new T.BufferGeometry()), path = new T.BufferAttribute(new Float32Array(LINKS * 12), 3);
  {
    const uv: number[] = [], order: number[] = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < LINKS; i++) {
      const v = 1 - Math.abs(((i / 5) % 2) - 1), a = (j * LINKS + i) * 2, c = CELL.ribbon;
      for (const u of [0.03, 0.97]) uv.push(((c % 4) + u) / 4, (Math.floor(c / 4) + 0.03 + 0.94 * v) / 4);
      if (i + 1 < LINKS) order.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const n = LINKS * 4, flat = (v: number) => new T.Float32BufferAttribute(new Float32Array(n * 3).fill(v), 3);
    ribbon.setIndex(order);
    ribbon.setAttribute("position", path);
    ribbon.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    ribbon.setAttribute("color", flat(1));
    ribbon.setAttribute("normal", flat(0.577));
    ribbon.setAttribute("wind", flat(0));
  }
  const streamers = new T.Mesh(ribbon, cloths[0]);
  streamers.frustumCulled = false;

  // Petals and scraps, thrown when a gate is behind you.
  const shower = keep(new T.InstancedMesh(keep(cut(petal())), cloths[0], SCRAPS)), bits = Array.from({ length: SCRAPS }, () => ({ x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, age: 9, spin: 0 }));
  shower.frustumCulled = false;
  for (let i = 0; i < SCRAPS; i++) shower.setColorAt(i, tint.set("#ffffff"));
  let before = 0, turn = 0;
  const throwPetals = (i: number, hit: boolean, speed: number) => {
    const g = course.gates[i]!;
    for (let k = 0; k < (hit ? 48 : 14); k++) {
      const a = Math.random() * 2 * Math.PI, r = gateRadius + Math.random() * 2, n = turn++ % SCRAPS, set = hit ? PETALS : PAPER;
      Object.assign(bits[n]!, { x: g.x + r * Math.sin(a), y: g.y + r * Math.cos(a), z: -g.d, u: Math.sin(a) * 3 - Math.random() * 5, v: Math.cos(a) * 3 + 2, w: -speed * (0.75 + Math.random() * 0.75), age: -Math.random() * 0.12, spin: Math.random() * 6 });
      shower.setColorAt(n, tint.set(seen(set[k % 3]!)));
    }
    shower.instanceColor!.needsUpdate = true;
  };

  group.add(own.mesh, near.mesh, later.mesh, strings.lines, streamers, middle, lamp, shower, ...gates);

  return {
    group,
    update(r: Run, best: RecordRun | null, delta: number) {
      const t = r.ticks / 60;
      strings.clear();

      // Your kite, and the sketch of the one that flew best.
      own.put(0, r.x, r.y, -r.d, SIZE, [-0.37 + r.vy * 0.008, -r.vx * 0.008, -r.vx * 0.015], CELL.suraj, r.vx / 39, r.vy / 32);
      const s = best?.samples[Math.floor(r.ticks / 4)], lead = s ? s[0] - r.d : 0, aside = s ? Math.hypot(s[1] - r.x, s[2] - r.y) : 0;
      // It never covers your own kite, nor the view between it and the eye.
      const shown = !!s && (lead > 9 || aside > 8);
      own.put(1, s?.[1] ?? 0, s?.[2] ?? 0, -(s?.[0] ?? 0), shown ? SIZE : 0, [-0.37, 0, -(s?.[3] ?? 0) * 0.015], CELL.sketch, (s?.[3] ?? 0) / 39);
      own.tie(0, 0, 0.28, point);
      strings.run(point, r.x * 0.4 - 60, 6 - course.altitude, -r.d - 150, 9, 20);

      const now = (r.ticks - 1) / 4, last = r.samples.length - 1;
      for (let j = 0; j < 2; j++) for (let i = 0; i < LINKS; i++) {
        const want = Math.max(0, now - i / 6), k = Math.min(last, Math.floor(want)), a = r.samples[k], b = r.samples[k + 1], f = b ? want - k : clamp((want - k) / Math.max(0.01, now - k), 0, 1);
        const px = a ? a[1] + ((b ? b[1] : r.x) - a[1]) * f : r.x, py = a ? a[2] + ((b ? b[2] : r.y) - a[2]) * f : r.y, side = j ? 1 : -1;
        const x = px + side * (0.3 + i * 0.062) + 0.03 * i * Math.sin(i * 0.5 - r.ticks * 0.16 + j);
        const y = py - 3.7 - i * 0.1 + 0.025 * i * Math.sin(i * 0.54 - r.ticks * 0.17 + j * 2), z = 1.5 - r.d + i * 0.62, w = 0.36 * (1 - i / (LINKS * 1.5)), n = (j * LINKS + i) * 2;
        path.setXYZ(n, x - w, y - w * 0.5 * side, z);
        path.setXYZ(n + 1, x + w, y + w * 0.5 * side, z);
      }
      path.needsUpdate = true;

      // Gates. The next one is bright; each one behind it lies deeper in the air.
      let a = 0, b = 0;
      gates.forEach((mesh, i) => {
        const g = course.gates[i]!, rank = i - r.next, passed = rank === -1 && r.d < g.d + 30;
        mesh.visible = passed || (rank >= 0 && rank < AHEAD);
        if (!mesh.visible) return;
        mesh.material = cloths[Math.max(0, rank)]!;
        mesh.rotation.set(0, 0.07 * Math.sin(t * 0.9 + i), 0.045 * Math.sin(t * 1.3 + i * 2));
        mesh.updateMatrix();
        BEARERS.forEach(([x, y, z, size], k) => {
          const phase = t * 1.4 + i * 2.1 + k * 2.6, X = g.x + x + 1.3 * Math.sin(phase * 0.7), Y = g.y + y + 1.1 * Math.sin(phase), Z = z - g.d;
          const flock = rank <= 0 ? near : later, n = rank <= 0 ? a++ : b++;
          flock.put(n, X, Y, Z, size, [-0.24, 0, 0.16 * Math.sin(phase * 1.3) - x * 0.009], MAKES[(i * 3 + k * (k + 3)) % MAKES.length]!, 0.3 * Math.sin(phase));
          flock.tie(n, 0, -0.2, point);
          const angle = x * 0.052, R = gateRadius + 2;
          for (const o of [-0.13, 0.13]) strings.run(point, g.x + R * Math.sin(angle + o), g.y + R * Math.cos(angle + o), -g.d, 0.3, 2);
        });
      });
      for (; a < 6; a++) near.put(a, 0, 0, 0, 0, [0, 0, 0], 0);
      for (; b < 9; b++) later.put(b, 0, 0, 0, 0, [0, 0, 0], 0);
      const next = gates[r.next];
      middle.visible = !!next;
      if (next) { middle.position.copy(next.position); middle.rotation.copy(next.rotation); middle.scale.set(1, 1, 1); }

      // The lantern stands over the address. From far off it is drawn larger, so you can find it.
      const far = course.distance + 45 - r.d, big = clamp(far / 380, 1, 3);
      lamp.position.set(2.2 * Math.sin(t * 0.4), -13 + 1.2 * Math.sin(t * 0.7), -course.distance - 45);
      lamp.rotation.set(0.04 * Math.sin(t * 0.5), t * 0.05, 0.05 * Math.sin(t * 0.4 + 1));
      lamp.scale.setScalar(big);
      air(glow, 0, clamp((far - 260) / 4200, 0, 0.38));
      strings.run(point.copy(lamp.position).setY(lamp.position.y - 5 * big), 0, course.target.height - course.altitude, -course.distance, 9, 18);
      strings.done();

      if (r.next > before) throwPetals(r.next - 1, r.combo > 0, 54 + r.boost);
      before = r.next;
      bits.forEach((p, i) => {
        p.age += delta;
        const live = p.age > 0 && p.age < 2.6;
        if (live) {
          const drag = Math.exp(-delta * 0.75);
          p.w *= drag; p.v += (-5 - p.v) * delta * 0.7;
          p.x += (p.u + 2.4 * Math.sin(p.age * 5 + p.spin)) * delta; p.y += p.v * delta; p.z += p.w * delta;
        }
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.spin + p.age * 4.2, p.spin * 2 + p.age * 2.7, p.age * 1.7);
        dummy.scale.setScalar(live ? 1.15 * Math.min(1, (2.6 - p.age) * 2) : 0);
        dummy.updateMatrix();
        shower.setMatrixAt(i, dummy.matrix);
      });
      shower.instanceMatrix.needsUpdate = true;
    },
    dispose() { for (const d of spare) d.dispose(); },
  };
}

/** The simurgh and its two young. The great one crosses ahead of you; the small ones come for a run of gates. */
export function birds() {
  const shape = cut(simurgh()), papers = [kitePaper("bird", { calm: 0.12 }), kitePaper("bird")], group = new T.Group();
  const flock = [46, 9, 9].map((size, i) => {
    const m = new T.Mesh(shape, papers[i ? 1 : 0]);
    m.scale.setScalar(size);
    m.frustumCulled = false;
    group.add(m);
    return m;
  });
  return {
    group,
    update(run: Run, delta: number) {
      const t = run.ticks / 60;
      air(papers[0]!, t * 1.72);
      air(papers[1]!, t * 3.1);
      flock[0]!.position.set(-122 + Math.sin(t * 0.35) * 34, 44 + Math.sin(t * 0.62) * 9, -run.d - 225 + Math.cos(t * 0.48) * 45);
      flock[0]!.rotation.set(0.95 + 0.1 * Math.sin(t * 0.5), Math.sin(t * 0.54) * 0.3, -0.42 + Math.sin(t * 0.37) * 0.2);
      for (let i = 1; i <= 2; i++) {
        const bird = flock[i]!, side = i === 1 ? -1 : 1, blend = run.ticks < 7 ? 1 : 1 - Math.exp(-delta * 2);
        // A run of three gates calls them to your side. A miss sends them away.
        const target = run.combo >= 3 ? 33 : 165;
        bird.position.x += (run.x + side * target - bird.position.x) * blend;
        bird.position.y = run.y + Math.sin(t * 2 + i) * 2.5 + 3;
        bird.position.z = -run.d - 26 + Math.sin(t + i) * 5;
        bird.rotation.set(0.95, 0.16 * side, -0.2 * side);
      }
    },
    dispose() { shape.dispose(); papers.forEach((p) => p.dispose()); },
  };
}

const HOME = [150, 74, -60] as const;
/** The sky over the park: kites of every make, some on their strings, and two that fight. */
export function flock(count: number) {
  const paper = kitePaper("kite", { clear: false }), kites = new Flock(patang(6, 3, false), count, paper), group = new T.Group();
  const twine = new T.LineBasicMaterial({ color: "#1a1c1f" }), strings = new Strings(120, twine), point = new T.Vector3();
  group.add(kites.mesh, strings.lines);
  return {
    group,
    /** `sees` tells whether a spot is in the picture. While no kite is, none is moved. */
    update(t: number, eye: T.Vector3, sees: (x: number, z: number) => boolean) {
      const cx = group.matrixWorld.elements[12]!, cz = group.matrixWorld.elements[14]!, ex = eye.x - cx, ez = eye.z - cz;
      group.visible = sees(cx + HOME[0], cz + HOME[2]);
      for (let i = 2; i < count && !group.visible; i++) { const a = i * 2.4, range = 85 + ((i * 127) % 620); group.visible = sees(cx + Math.cos(a) * range, cz + Math.sin(a) * range); }
      if (!group.visible) return;
      strings.clear();
      for (let i = 2; i < count; i++) {
        const a = i * 2.4, range = 85 + ((i * 127) % 620), gust = Math.sin(t * 0.55 + i);
        const x = Math.cos(a) * range + gust * 6, y = 46 + (i % 9) * 13 + 4 * Math.sin(t * 0.8 + i), z = Math.sin(a) * range;
        // Small ones fly far and high, a few big ones low.
        // They lean towards you a little and grow with distance, so none turns into a line or a dot.
        const far = Math.hypot(ex - x, ez - z), size = (1.9 + ((i * 7) % 5) * 0.55 + (i % 11 === 3 ? 2.4 : 0)) * clamp(far / 190, 1, 2.6);
        kites.put(i, x, y, z, size, [-0.28, Math.atan2(ex - x, ez - z) + Math.sin(i) * 0.55, 0.34 * Math.sin(t * 0.9 + i * 3) + 0.1 * Math.sin(t * 3.7 + i)], MAKES[i % MAKES.length]!, 0.5 * gust);
        if (i % 5 === 3) { kites.tie(i, 0, 0.1, point); strings.run(point, x * 0.82 + 14, 11, z * 0.82 + 22, y * 0.12, 9); }
      }
      // A duel every 46 seconds: they circle, one string is cut, and the loser drifts off over the roofs.
      const s = t % 46, close = T.MathUtils.smoothstep(s, 3, 9), lost = Math.max(0, s - 24), back = T.MathUtils.smoothstep(s, 38, 46);
      for (let i = 0; i < 2; i++) {
        // They circle now faster, now slower: between 0.54 and 1.44 radians a second, however long you play.
        const turn = 0.99 * t - 1.45 * Math.cos(0.31 * t) + i * Math.PI, wide = 34 - 25 * close * (1 - T.MathUtils.smoothstep(s, 24, 30));
        let x: number = HOME[0] + Math.cos(turn) * wide, y: number = HOME[1] + Math.sin(turn * 1.3) * wide * 0.55, z: number = HOME[2] + Math.sin(turn) * wide * 0.4, roll = 0.5 * Math.cos(turn), size = 3.6;
        if (i && lost > 0) {
          const f = Math.min(14, lost);
          if (back > 0) { x = HOME[0] - 30; y = 14 + (HOME[1] - 14) * back; z = HOME[2] + 20; size *= back; }
          else { x += f * 9; y -= f * 3.4 + Math.sin(f * 2) * 3; z += f * 3; roll = f * 1.7 + Math.sin(f * 3); size *= 1 - T.MathUtils.smoothstep(f, 12.5, 14); }
        }
        kites.put(i, x, y, z, size * clamp(Math.hypot(ex - x, ez - z) / 160, 1, 2.4), [-0.26, Math.atan2(ex - x, ez - z) + 0.3, roll], i ? CELL.eyes : CELL.star, Math.sin(turn * 2));
        if (!i || lost === 0) { kites.tie(i, 0, 0.1, point); strings.run(point, HOME[0] - 46 + i * 70, 10, HOME[2] + 60, 5, 10); }
      }
      strings.done();
    },
    dispose() { kites.dispose(); strings.dispose(); paper.dispose(); twine.dispose(); },
  };
}
