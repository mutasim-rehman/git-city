"use client";
import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Climate } from "@/components/city/Climate";
import { seconds } from "@/components/city/Surfaces";
import { ground, openLand } from "@/game/airspace";
import { onGaragePlot } from "@/lib/city/garages";
import { deckAt } from "@/lib/city/decks";
import { clearOf } from "@/lib/city/genesis/hill";
import { hash, nearestPass, surface, urban } from "@/lib/city/relief";
import { nearestNetworkRoad, settlementPadAt } from "@/lib/city/roadNetwork";
import type { Block } from "../build/rails";
import { inked } from "../language";
import { BANK, cedars, LANE, plotAt, room, ROW } from "../land/zones";
import { ink3 } from "../land/rock";
import { turf } from "./foliage";
import { plantShape } from "./trees";

/**
 * Tufts of grass that follow the reader over open country, and dry leaves on the
 * wind. The tufts gather in drifts, thicken along the roads and take the colour
 * the ground is painted with, so the carpet has no edge. On ploughed land they are
 * the crop of that plot and stand in its rows.
 */
const { abs, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math;
const CELL = 12, REACH = 5, SPAN = REACH * 2 + 1, CLUMPS = 6, EACH = 4, TUFTS = CLUMPS * EACH, SPOT = 3;
const wrap = (n: number) => ((n % SPAN) + SPAN) % SPAN, spotKey = (x: number, z: number) => floor(x / SPOT) * 8192 + floor(z / SPOT);

/** Height and width of a tuft of each crop, in the order of CROPS. Nothing stands on ploughed earth. */
const STAND = [[1.35, 1.35], [1.3, 1.6], [0.7, 2.2], [0, 0], [2.7, 1], [0.5, 1.9], [0.42, 1.7]] as const;

/** Every small square a house, wall or terrace stands on. */
function taken(blocks: Block[]) {
  const set = new Set<number>();
  for (const [x, z, w, d, , , yaw = 0] of blocks) {
    const c = cos(yaw), s = sin(yaw), nx = ceil((w * 2) / SPOT), nz = ceil((d * 2) / SPOT);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const u = -w + (2 * w * i) / max(1, nx), v = -d + (2 * d * j) / max(1, nz);
      set.add(spotKey(x + u * c + v * s, z - u * s + v * c));
    }
  }
  return set;
}

export function Turf({ blocks }: { blocks: Block[] }) {
  const mesh = useMemo(() => {
    const m = new T.InstancedMesh(plantShape("grass")[0]!, turf(), SPAN * SPAN * TUFTS);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.count * 3), 3);
    (m.instanceMatrix.array as Float32Array).fill(0);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.raycast = () => {};
    return m;
  }, []);
  useEffect(() => () => void mesh.dispose(), [mesh]);
  const built = useMemo(() => taken(blocks), [blocks]);
  // Which patch of land each part of the mesh shows now, and the patches still to do.
  const state = useMemo(() => ({ slot: new Int32Array(SPAN * SPAN * 2).fill(1e9), queue: [] as number[], x: 1e9, z: 1e9, o: new T.Object3D() }), []);
  useFrame(({ camera }) => {
    const { x: ex, y: ey, z: ez } = camera.position, s = state, cx = floor(ex / CELL), cz = floor(ez / CELL);
    mesh.visible = ey - openLand(ex, ez) < 60;
    if (!mesh.visible) return;
    if (cx !== s.x || cz !== s.z) {
      s.x = cx; s.z = cz; s.queue.length = 0;
      for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) {
        const k = wrap(cx + i) * SPAN + wrap(cz + j);
        if (s.slot[k * 2] !== cx + i || s.slot[k * 2 + 1] !== cz + j) s.queue.push(i * i + j * j, cx + i, cz + j);
      }
    }
    // A few patches a frame, the nearest first.
    for (let done = 0; done < 3 && s.queue.length; done++) {
      let best = 0;
      for (let i = 3; i < s.queue.length; i += 3) if (s.queue[i]! < s.queue[best]!) best = i;
      const [, gx, gz] = s.queue.splice(best, 3) as [number, number, number], k = wrap(gx) * SPAN + wrap(gz);
      s.slot[k * 2] = gx; s.slot[k * 2 + 1] = gz;
      sowPatch(mesh, k * TUFTS, gx, gz, built, s.o);
    }
  });
  return <primitive object={mesh} />;
}

function sowPatch(mesh: T.InstancedMesh, first: number, gx: number, gz: number, built: Set<number>, o: T.Object3D) {
  const M = mesh.instanceMatrix.array as Float32Array, C = mesh.instanceColor!.array as Float32Array;
  M.fill(0, first * 16, (first + TUFTS) * 16);
  const mx = (gx + 0.5) * CELL, mz = (gz + 0.5) * CELL;
  if (urban(mx, mz) > 3) {
    const mid = openLand(mx, mz), space = room(mx, mz, mid, 1 - 1 / hypot((openLand(mx + 5, mz) - mid) / 5, 1, (openLand(mx, mz + 5) - mid) / 5)), farmed = space > -8;
    // A tuft that may stand here at all. How steep the ground is, or -1.
    const free = (u: number, v: number, y: number) => {
      const sx = openLand(u + 1.5, v) - y, sz = openLand(u, v + 1.5) - y, steep = 1 - 1 / hypot(sx / 1.5, 1, sz / 1.5);
      return steep > 0.29 || y < surface(u, v) + 1.4 || y > 330 || built.has(spotKey(u, v)) || onGaragePlot(u, v, 1) || settlementPadAt(u, v).blend > 0.5 || clearOf(u, v) < 0.6 || abs(ground(u, v) - y) > 0.6 || deckAt(u, v) !== null ? -1 : steep;
    };
    // The colour is worked out while drawing. It needs to know how steep the ground is and what grows there.
    const put = (n: number, u: number, v: number, y: number, tall: number, wide: number, a: number, steep: number, kind: number) => {
      o.position.set(u, y - 0.06, v);
      o.scale.set(wide, tall, wide);
      o.rotation.y = a;
      o.updateMatrix();
      o.matrix.toArray(M, n * 16);
      C[n * 3] = steep; C[n * 3 + 1] = kind;
    };
    const taken = new Uint8Array(TUFTS);
    if (farmed) for (let i = 0; i < TUFTS; i++) {
      let u = (gx + ((i % 6) + hash(gx * 7 + i, gz)) / 6) * CELL, v = (gz + (floor(i / 6) + hash(gx, gz * 11 + i)) / 4) * CELL;
      let p = plotAt(u, v);
      if (!p.tilled) continue;
      const y0 = openLand(u, v), steep = free(u, v, y0);
      if (steep < 0) { taken[i] = 1; continue; }
      const space2 = space > 14 ? 24 : room(u, v, y0, steep);
      if (space2 < 2) continue;
      taken[i] = 1;
      const [tall, wide] = STAND[p.crop]!, k = 0.82 + 0.36 * hash(u, v);
      if (min(p.bank, space2 - 5.5) > BANK + 0.2) {
        if (!tall) continue;
        const step = (floor(p.row) + 0.5 - p.row) * ROW;
        u += p.nx * step; v += p.nz * step;
        p = plotAt(u, v);
        if (min(p.bank, space2 - 5.5) < BANK) continue;
        put(first + i, u, v, openLand(u, v), tall * k, tall * wide * k, p.seed * 6, steep, p.crop + 1);
      } else if (p.lane > LANE - 0.4 && p.bank > 0.6 && p.bank < BANK) put(first + i, u, v, y0, 0.8 * k, 1.1 * k, p.seed * 40 + i, steep, 0);
    }
    const roads = min(nearestPass(mx, mz).distance - 10, (({ distance, width }) => distance - width / 2)(nearestNetworkRoad(mx, mz)));
    for (let c = 0; c < CLUMPS; c++) {
      const x = (gx + hash(gx * 7 + c, gz * 3)) * CELL, z = (gz + hash(gx * 5, gz * 11 + c)) * CELL;
      // Grass gathers in drifts, and along the verge of a road.
      const drift = sin(x * 0.047 + 1.3 * sin(z * 0.021)) * cos(z * 0.039), want = (0.56 + 0.40 * drift + (roads < 16 ? 0.3 : 0)) * (1 - 0.86 * cedars(x, z));
      if (hash(gx + c * 31, gz - c * 17) > want) continue;
      const pass = roads < 30 ? nearestPass(x, z).distance : 99, net = roads < 30 ? nearestNetworkRoad(x, z) : { distance: 99, width: 0 };
      for (let i = 0; i < EACH; i++) {
        if (taken[c * EACH + i]) continue;
        const a = hash(gx * 3 + i, gz + c * 5) * 6.283, r = (0.25 + 2.3 * sqrt(hash(gz + i * 7, gx + c))) * (i ? 1 : 0.2), u = x + cos(a) * r, v = z + sin(a) * r;
        if (pass - r < 12.9 || net.distance - r < net.width / 2 + 1.3 || urban(u, v) < 3) continue;
        const y = openLand(u, v), steep = free(u, v, y);
        if (steep < 0) continue;
        if (farmed && plotAt(u, v).tilled && (space > 14 || room(u, v, y, steep) > 2)) continue;
        const tall = (i ? 0.7 : 1.05) * (0.75 + 0.75 * hash(u, v));
        put(first + c * EACH + i, u, v, y, tall, tall * (1.05 + 0.5 * hash(v, u)), a, steep, 0);
      }
    }
  }
  mesh.instanceMatrix.addUpdateRange(first * 16, TUFTS * 16);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor!.addUpdateRange(first * 3, TUFTS * 3);
  mesh.instanceColor!.needsUpdate = true;
}

const LEAVES = 64, BOX = [68, 22, 68] as const;
/** Dry leaves tumbling past: gold, rust and olive. */
export function Loose({ a }: { a: Climate }) {
  const kit = useMemo(() => {
    // One leaf: a pointed oval on a stalk, curled along its length and folded along the middle.
    const g = new T.BufferGeometry(), seed = Float32Array.from({ length: LEAVES * 4 }, (_, i) => hash(i, 611)), at: number[] = [];
    const rib = [[-1.45, 0.03], [-0.85, 0.05], [-0.45, 0.34], [0, 0.42], [0.5, 0.27], [1.1, 0]] as const;
    for (let i = 0; i < rib.length - 1; i++) for (const e of [-1, 1]) {
      const [a, w] = rib[i]!, [b, v] = rib[i + 1]!, A = 0.34 * a * a, B = 0.34 * b * b;
      const quad = [[0, a, A], [e * w, a, A + w * 0.5], [e * v, b, B + v * 0.5], [0, b, B]] as const;
      for (const k of [0, 1, 2, 0, 2, 3]) at.push(...quad[k]!);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute("seed", new T.InstancedBufferAttribute(seed, 4));
    const strength = { value: 1 }, paint = inked(new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true }), { true: true, moves: true, line: 0 });
    paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { seconds, strength });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 seed;uniform float seconds,strength;varying vec3 vDry;")
        .replace("#include <begin_vertex>", /* glsl */ `
          vec3 box_=vec3(${BOX.map((n) => n.toFixed(1)).join(",")});
          float t_=seconds*(.7+.6*seed.y);
          vec3 at_=seed.xyz*box_*7.3+vec3(t_*2.3+1.8*sin(t_*.9+seed.w*40.),-t_*(.55+.5*seed.z),t_*1.2+1.5*cos(t_*.7+seed.x*30.));
          at_=mod(at_-cameraPosition,box_)-box_*.5;
          float size_=(.105+.06*seed.z)*strength*smoothstep(7.,13.,length(at_))*(1.-smoothstep(.40,.5,max(abs(at_.x),abs(at_.z))/box_.x));
          float a_=t_*(1.3+seed.x*1.8)+seed.y*9.,b_=t_*(1.+seed.z)+seed.w*7.;
          vec3 u_=vec3(cos(a_),sin(a_)*.5,sin(a_)*.86),v_=normalize(vec3(-sin(b_)*.6,cos(b_),sin(b_)*.8)),w_=normalize(cross(u_,v_));
          vec3 transformed=cameraPosition+at_+(u_*position.x+v_*position.y+w_*position.z)*size_;
          vDry=seed.w<.30?${ink3("#c98f2e")}:seed.w<.65?${ink3("#a54e2b")}:${ink3("#7f7a34")};`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vDry;")
        .replace("#include <color_fragment>", "diffuseColor.rgb=vDry;\n#include <color_fragment>");
    };
    paint.customProgramCacheKey = () => "ink-loose-leaf";
    const mesh = new T.InstancedMesh(g, paint, LEAVES), I = new T.Matrix4();
    for (let i = 0; i < LEAVES; i++) mesh.setMatrixAt(i, I);
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    return { mesh, strength };
  }, []);
  useEffect(() => () => { kit.mesh.geometry.dispose(); (kit.mesh.material as T.Material).dispose(); kit.mesh.dispose(); }, [kit]);
  useFrame(({ camera: { position: p } }) => {
    const s = max(0, 1 - a.rain * 1.4) * (1 - a.snow) * (1 - min(1, max(0, (p.y - ground(p.x, p.z) - 24) / 16)));
    kit.strength.value = s;
    kit.mesh.visible = s > 0.01;
  });
  return <primitive object={kit.mesh} />;
}
