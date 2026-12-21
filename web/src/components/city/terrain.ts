import type { Plant } from "./Planting";
import * as T from "three";
import { developedLot } from "../../lib/city/housing";
import { passEdges, passPoint } from "@/lib/city/passEdges";
import { box } from "@/game/physics/Footprints";
import { ground as surfaceHeight, ridgeSites } from "@/game/airspace";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  lake,
  hash,
  land,
  nearestPass,
  pass,
  surface,
  urban,
} from "@/lib/city/relief";
import {
  CURVED_CORRIDORS,
  corridorPoint,
  nearestNetworkRoad,
  settlementPadAt,
} from "@/lib/city/roadNetwork";
const { abs, sin, cos, min, max, hypot } = Math;
export type Grove = Record<
  "trunk" | "grass" | "pine" | "crown" | "stone" | "wood" | "roof",
  Plant[]
>;
function grove(): Grove {
  return {
    trunk: [],
    grass: [],
    pine: [],
    crown: [],
    stone: [],
    wood: [],
    roof: [],
  };
}
// Each patch has a fixed topology. Edge coordinates coincide across all resolutions.
function patch(X: number, Z: number) {
  const step = (a: number) =>
    a >= -4 && a < 4 ? 12 : a >= -6 && a < 6 ? 36 : 96;
  const dx = step(X),
    dz = step(Z + 1),
    width = 576 / dx + 1,
    height = 576 / dz + 1;
  const n = width * height,
    p = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    depth = new Float32Array(n),
    water = new Float32Array(n * 3),
    tri: number[] = [],
    wet: number[] = [];
  const g = grove(),
    color = new T.Color();
  const quad = (a: number, b: number, c: number) => {
    tri.push(a, b, c);
    if (max(depth[a], depth[b], depth[c]) > -0.4) wet.push(a, b, c);
  };
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = X * 576 + i * dx,
        z = Z * 576 + j * dz,
        k = j * width + i,
        y = land(x, z),
        level = surface(x, z);
      p.set([x, y, z], 3 * k);
      water.set([x, level, z], 3 * k);
      depth[k] = level - y;
      if (i && j) {
        quad(k - width - 1, k - 1, k);
        quad(k - width - 1, k, k - width);
      }
    }
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const k = j * width + i;
      let x = p[k * 3],
        y = p[k * 3 + 1],
        z = p[k * 3 + 2];
      const r = hash(x, z),
        s = hash(z + 41, x),
        u = -depth[k];
      const sx = (p[3 * (i ? k - 1 : k + 1) + 1] - y) / dx,
        sz = (p[3 * (j ? k - width : k + width) + 1] - y) / dz,
        slope = hypot(sx, sz);
      const moisture =
        sin(x * 0.019 + sin(z * 0.025)) +
        cos(z * 0.013 - x * 0.007) +
        sin((x + z) * 0.044) * 0.52;
      const exposure =
        slope + 0.14 * Math.max(0, -sx) + 0.06 * Math.sin(0.03 * x + 0.016 * z);
      const rock = exposure > 0.68 || y > 312 + moisture * 44;
      color.set(
        y > 515 + moisture * 51 && slope < 1.9
          ? "#dde2e6"
          : rock
            ? slope > 1
              ? "#5e5c61"
              : "#7c7774"
            : u < 5 + r * 2
              ? "#c7b28e"
              : y > 235
                ? "#6c764e"
                : moisture > 0.35
                  ? "#3f5f40"
                  : moisture < -0.6
                    ? "#78854e"
                    : "#567044",
      );
      // Horizon occlusion from the two adjacent slopes.
      color.multiplyScalar(
        (0.78 + 0.24 * r) *
          max(0.44, 0.86 - 0.16 * max(0, sx) - 0.14 * max(0, sz)),
      );
      color.toArray(colors, 3 * k);
      if (
        !i ||
        !j ||
        dx > 36 ||
        dz > 36 ||
        u < 0.6 ||
        urban(x, z) < 15 ||
        y > 430
      )
        continue;
      const jx = (hash(x + 84, z) - 0.5) * dx * 0.88,
        jz = (hash(x, z + 17) - 0.5) * dz * 0.88;
      x += jx;
      z += jz;
      // Use the same two triangles as vehicle ground contact. Linear
      // extrapolation left tufts and rocks suspended on steep slopes.
      y = surfaceHeight(x, z);
      if (abs(x + 898) < 39 && z < -2470 && z > -2720) continue;
      if (
        y < surface(x, z) + 0.4 ||
        ridgeSites.some(([a, b]) => Math.hypot(a - x, b - z) < 24)
      )
        continue;
      const road = nearestPass(x, z);
      const netRoad = nearestNetworkRoad(x, z);
      if (netRoad.distance < netRoad.width*.5 + 7 || developedLot(x,z,6)) continue;
      if (
        road.distance < 16 ||
        (abs(z) < 19 && abs(x) < 800) ||
        (abs(abs(z) - 840) < 19 && abs(x) < 800)
      )
        continue;
      if (rock || u < 4) {
        if (u < 4 && slope < 0.58 && r > 0.36) {
          for (let n = 0; n < 7; n++) {
            const a = x + Math.cos(n * 2.4) * n * 0.47,
              b = z + Math.sin(n * 2.4) * n * 0.47;
            const h = surfaceHeight(a, b);
            if (h > surface(a, b) - 0.12)
              g.grass.push([
                a,
                h - 0.08,
                b,
                1.85,
                1.5 + s * 2,
                1.88,
                n % 2 ? "#84834c" : "#637847",
              ]);
          }
        }
        // Concentrate grounded talus below exposed beds. Sample ALL 4 footprint corners
        // so ZERO rocks ever float or overhang steep cliff edges!
        const bed = Math.sin(
          x * 0.035 + z * 0.016 + moisture * 0.72 + y * 0.047,
        );
        const outcrop =
          u < 4
            ? s > 0.56 && slope < 0.55
            : bed > 0.54 && s > 0.56 && slope > 0.25 && slope < 0.68;
        const scale = min(
          u < 4 ? 0.68 : 0.92 + 0.38 * r,
          (road.distance - 14) / 12,
        );
        if (outcrop && scale > 0.25) {
          const rw = (4.5 + 9 * r) * scale;
          const rh = (3.2 + 4.8 * s) * scale;
          const rd = (5.5 + 4.5 * r) * scale;
          const hx = rw * 0.42,
            hz = rd * 0.42;
          const h1 = surfaceHeight(x - hx, z - hz),
            h2 = surfaceHeight(x + hx, z - hz),
            h3 = surfaceHeight(x - hx, z + hz),
            h4 = surfaceHeight(x + hx, z + hz);
          const minH = min(y, h1, h2, h3, h4);
          const maxH = max(y, h1, h2, h3, h4);
          if (maxH - minH < rh * 0.85) {
            g.stone.push([
              x,
              minH + rh * 0.14,
              z,
              rw,
              rh,
              rd,
              u < 4 ? "#85786c" : "#64615e",
              0.7 + 0.64 * moisture,
            ]);
          }
        }
        if (outcrop && (road.distance < 105 || u < 4))
          for (let n = 1; n < 4; n++) {
            const a = x + Math.sin(n * 9) * n * 2.1,
              b = z + Math.cos(n * 9) * n * 2.1;
            if (nearestPass(a, b).distance < 15) continue;
            const sw = 5.2 / n,
              sh = 3.6 / n,
              sd = 6.0 / n;
            const h0 = surfaceHeight(a, b),
              ha = surfaceHeight(a - sw * 0.38, b - sd * 0.38),
              hb = surfaceHeight(a + sw * 0.38, b + sd * 0.38);
            const minSub = min(h0, ha, hb);
            if (max(h0, ha, hb) - minSub < sh * 0.8) {
              g.stone.push([
                a,
                minSub + sh * 0.12,
                b,
                sw,
                sh,
                sd,
                n % 2 ? "#7a6f63" : "#59544e",
                0.7 + r,
              ]);
            }
          }
        continue;
      }
      const near = road.distance < 90;
      if (netRoad.distance < netRoad.width * 0.72 + 8) continue;
      if (settlementPadAt(x, z).blend > 0.15) continue;
      if (lake(x, z) < 570 && z < -1600 && road.distance < 110 && x > -800)
        continue;
      if (near && y < 45 && abs(road.distance - 39) < 15) continue;
      if (
        road.distance > 36 &&
        urban(x, z) < 174 &&
        hash(Math.round(x), Math.round(z)) < 0.064 &&
        slope < 0.19 &&
        u > 9
      ) {
        g.wood.push([
          x,
          y + 1,
          z,
          15,
          11,
          12,
          r > 0.45 ? "#dcad74" : "#edddbc",
        ]);
        g.roof.push([
          x,
          y + 10,
          z,
          25,
          8,
          22,
          s > 0.45 ? "#534955" : "#a44d39",
          Math.PI / 4,
        ]);
        continue;
      }

      if (
        r >
        0.42 -
          0.36 * exposure +
          0.16 * Math.cos(x * 0.015 + sin(z * 0.013) * 3) +
          moisture * 0.23 +
          0.21 * sin(x * 0.007 + z * 0.006) +
          (u < 12 ? 0.12 : 0)
      ) {
        if (near) {
          for (let j = 0; j < 5; j++) {
            const a = j * 2.4 + r * 13;
            const gx = x + j * 0.48 * cos(a),
              gz = z + j * 0.45 * sin(a);
            g.grass.push([
              gx,
              surfaceHeight(gx, gz) - 0.18,
              gz,
              1.8,
              1.12 + s,
              1.67,
              j % 2 ? "#b9b65e" : "#6e9641",
            ]);
          }
          for (let b = 0; b < 5; b++)
            g.crown.push([
              x + b * 0.35,
              surfaceHeight(x + b * 0.35, z + 0.7 * sin(b)) + 0.26,
              z + 0.7 * sin(b),
              0.64,
              0.9 + s,
              0.7,
              b === 3 ? "#ffb853" : b === 2 ? "#fff3d3" : "#73953d",
            ]);
        }
        continue;
      }
      const H = (10 + s * 17 + (near ? 0 : 4)) * (1 - 0.34 * min(1, slope)),
        pine = y > 107 + 29 * moisture || s < 0.44 + exposure * 0.41;
      if (near || lake(x, z) < 500) {
        for (let n = 1; n < 6; n++) {
          const a = x + n * 1.18 * cos(n * 2.4 + s * 5),
            b = z + n * 1.18 * sin(n * 2.4 + s * 5);
          const h = surfaceHeight(a, b);
          if (h < surface(a, b) || nearestPass(a, b).distance < 14) continue;
          if (n % 2) g.grass.push([a, h - 0.12, b, 2.6, 1.34, 2.4, "#7c962f"]);
          else
            g.crown.push([
              a,
              h + 0.44,
              b,
              2.1,
              1.31,
              1.84,
              n === 2 ? "#496d38" : "#829a43",
            ]);
        }
      }
      g.trunk.push([
        x,
        y + H * 0.218 - 1,
        z,
        1.38,
        H * 0.54 + 3,
        1.38,
        "#563e36",
      ]);
      if (pine) {
        g.pine.push([
          x,
          y + H * 0.46,
          z,
          H * 0.51,
          H * 0.69,
          H * 0.5,
          s > 0.62 ? "#213f36" : "#2b4d3e",
          s * 6,
        ]);
        if (near)
          g.pine.push([
            x,
            y + H * 0.62,
            z,
            H * 0.43,
            H * 0.59,
            H * 0.43,
            s > 0.62 ? "#284c3e" : "#365c45",
            s * 5,
          ]);
        if (dx === 12 && dz === 12)
          g.pine.push([
            x,
            y + H * 0.79,
            z,
            H * 0.31,
            H * 0.54,
            H * 0.31,
            s > 0.62 ? "#315b45" : "#426a4b",
            s * 4,
          ]);
      } else {
        g.crown.push(
          [
            x,
            y + H * 0.54,
            z,
            H * 0.69,
            H * 0.73,
            H * 0.69,
            s > 0.91 ? "#b36b38" : "#3e643e",
            s * 6,
          ],
          [
            x + 3,
            y + H * 0.65,
            z - 2,
            H * 0.46,
            H * 0.55,
            H * 0.56,
            s > 0.91 ? "#cf9549" : "#5d7a42",
          ],
        );
      }
    }
  const mesh = (verts: Float32Array, index: number[]) => {
    const b = new T.BufferGeometry();
    b.setAttribute("position", new T.BufferAttribute(verts, 3));
    b.setIndex(index);
    b.computeBoundingSphere();
    return b;
  };
  const soil = mesh(p, tri);
  soil.setAttribute("color", new T.BufferAttribute(colors, 3));
  soil.computeVertexNormals();
  const sea = wet.length ? mesh(water, wet) : null;
  sea?.setAttribute("depthM", new T.BufferAttribute(depth, 1));
  return { soil, sea, g };
}
function highway() {
  const { barriers, pieces } = passEdges();
  const p: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = [],
    g = grove();
  const point = passPoint;
  g.wood.push(...pieces);
  function strip(i: number, l: number, r: number, h: number, color: string) {
    const n = p.length / 3,
      c = new T.Color(color);
    for (const j of [i, i + 1])
      for (const u of [l, r]) {
        p.push(...point(j, u, h));
        uv.push(u, j);
        rgb.push(c.r, c.g, c.b);
      }
    idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  for (let i = 0; i < pass.length - 1; i++) {
    const bridge = lake(pass[i].x, pass[i].z) < 464;
    // Split shoulders outside [-10, 10] so they NEVER overlap or Z-fight through the curved bridge asphalt!
    strip(i, -12, -10, bridge ? 0.14 : 0.04, bridge ? "#8f8578" : "#9c856b");
    strip(i, 10, 12, bridge ? 0.14 : 0.04, bridge ? "#8f8578" : "#9c856b");
    strip(i, -10, 10, 0.08, "#333842");
    if (bridge) {
      strip(i, -11.6, 11.6, -1.2, "#59483e");
      if (i % 2 === 0) g.wood.push([...point(i, 0, -20.5), 13.5, 39, 3.8, "#7e766d"]);
    }
    for (const sign of [-1, 1]) {
      if (bridge) {
        strip(i, sign * 10.3, sign * 10.72, 1.62, "#bf5c37");
        for (let j = 0; j < 4; j++) {
          const a = point(i, sign * 10.5, 0.28),
            b = point(i + 1, sign * 10.5, 0.28);
          g.wood.push([
            a[0] + ((b[0] - a[0]) * j) / 4,
            a[1] + ((b[1] - a[1]) * j) / 4,
            a[2] + ((b[2] - a[2]) * j) / 4,
            0.41,
            2.8,
            0.41,
            "#9b4534",
          ]);
        }
      }
      strip(i, sign * 9.1, sign * 9.36, 0.12, "#fff2c8");
      strip(i, sign * 0.12, sign * 0.29, 0.13, "#ffbe53");
      g.wood.push(
        [...point(i, sign * 10.4, 0.61), 0.35, 1.64, 0.35, "#eee0c6"],
        [...point(i, sign * 10.4, 1.24), 0.41, 0.37, 0.41, "#e2582d"],
      );
      if (!bridge && pass[i].y > 10 && pass[i].y < 54) {
        const [u, , v] = point(i, sign * (20 + hash(i, sign) * 6), 0);
        const ground = land(u, v);
        if (ground > 0 && sign > 0 && i % 2 === 0) {
          g.wood.push([u, ground + 3, v, 1.25, 10, 1.21, "#583333"]);
          for (let b = 0; b < 7; b++) {
            const a = b * 2.4;
            g.crown.push([
              u + Math.cos(a) * 3.6,
              ground + 7 + hash(i, b) * 4,
              v + Math.sin(a) * 3,
              6.8,
              5,
              6.3,
              ["#ae4960", "#fcad96", "#e37784", "#ffd0ad"][(b + i) % 4],
            ]);
          }
        }
      }
      if (!bridge && pass[i].y < 210) {
        const [x, , z] = point(i, sign * 15, 0),
          [X, , Z] = point(i + 1, sign * 15, 0);
        const angle = Math.atan2(X - x, Z - z);
        if (hash(i, sign) > 0.49 && pass[i].y < 65) {
          const len = Math.hypot(X - x, Z - z);
          for (const u of [0.15, 0.85]) {
            const a = x + (X - x) * u,
              b = z + (Z - z) * u;
            g.wood.push([a, land(a, b) + 0.92, b, 0.35, 2.7, 0.35, "#634238"]);
          }
          for (const h of [0.76, 1.62])
            g.wood.push([
              (x + X) / 2,
              (land(x, z) + land(X, Z)) / 2 + h,
              (z + Z) / 2,
              0.24,
              0.28,
              len * 0.97,
              "#956741",
              angle,
            ]);
        }
        // Mixed banks of wild grass, low juniper and flowering patches.
        const lush = hash(i + 121, sign),
          centre = hash(i, sign + 8);
        const alpine = pass[i].y > 122;
        for (let j = 0; j < 5 + lush * 13; j++) {
          const u = centre + (hash(i, j) - 0.5) * 0.82,
            f = hash(j + 9, i);
          const drift = sign * (f * 7 - 1.9);
          const a = x + u * (X - x) + cos(angle) * drift,
            b = z + u * (Z - z) - sin(angle) * drift;
          const y = surfaceHeight(a, b);
          if (y < surface(a, b) || nearestPass(a, b).distance < 12.8) continue;
          g.grass.push([
            a,
            y - 0.1,
            b,
            1.8 + f,
            0.92 + lush,
            2.1,
            alpine ? "#a19b54" : j % 2 ? "#b5ad55" : "#658038",
          ]);
          if (lush < 0.31 || j % 3 === 1) continue;
          g.crown.push([
            a,
            y + 0.15,
            b,
            1 + f * 2,
            0.58 + f,
            1.8,
            alpine ? "#596339" : j % 2 ? "#83a344" : "#597932",
          ]);
          if (lush > 0.6 && j % 3 === 0 && !alpine)
            g.crown.push([
              a,
              y + 0.51 + f * 0.5,
              b,
              0.54,
              0.46,
              0.53,
              j % 2 ? "#ffc257" : "#fff3dc",
            ]);
        }
      }
      if ((i + (sign > 0 ? 2 : 0)) % 4 === 0 && pass[i].y < 40) {
        const [x, , z] = point(i, sign * (36 + hash(i, sign) * 15), 0),
          y = surfaceHeight(x, z);
        const paved=nearestNetworkRoad(x,z);
        if (y < 0 || urban(x,z)<24 || abs(y - pass[i].y) > 7 || paved.distance < paved.width/2+18 || developedLot(x,z,17)) continue;
        g.wood.push(
          [x, y + 2, z, 22, 14, 16, i % 3 ? "#ac6243" : "#ffdda3"],
          [x + 6, y + 12, z, 2, 9, 2, "#75443c"],
        );
        for (const side of [-1, 1]) {
          g.wood.push(
            [x + side * 10.6, y + 4, z, 1, 10, 16.45, "#593e39"],
            [x + side * 11.4, y + 1.25, z, 0.9, 3.4, 16.1, "#825137"],
            [x + side * 11.6, y + 2.96, z, 0.8, 0.36, 16.8, "#efce91"],
            [x, y + 1, z + side * 8.12, 22.4, 2.4, 0.45, "#67544d"],
          );
          for (const j of [-1, 1]) {
            g.wood.push(
              [x + j * 6, y + 1.98, z + side * 8.64, 5, 0.5, 1.12, "#633f30"],
              [x + j * 6, y + 6.1, z + side * 8.54, 5.4, 0.38, 1, "#f9d69c"],
              [x + j * 11.57, y + 5, z + side * 4, 0.22, 0.25, 4.7, "#563632"],
              [x + j * 11.57, y + 5, z + side * 4, 0.22, 3.8, 0.24, "#563632"],
              [
                x + j * 11.45,
                y + 6.95,
                z + side * 4,
                0.83,
                0.27,
                5.3,
                "#f0d59e",
              ],
            );
            for (const k of [-1, 1])
              g.wood.push([
                x + j * 6 + k * 2.33,
                y + 4,
                z + side * 8.58,
                0.68,
                3.9,
                0.4,
                "#29534b",
              ]);
          }
          for (let j = -3; j <= 3; j++)
            g.crown.push([
              x + j * 3.5,
              y + 0.78,
              z + side * 12,
              3,
              2 + hash(i, j) * 2,
              3,
              j % 2 ? "#597d39" : "#42633e",
            ]);
        }
        g.wood.push([x + 6, y + 16.6, z, 2.6, 0.77, 2.6, "#423b3c"]);
        const height = 7 + 5 * hash(i + 51, sign);
        const tile = i % 3 ? "#374758" : "#8b4937";
        g.wood.push([x, y + 9.23, z, 25, 0.54, 19.5, tile]);
        g.roof.push([
          x,
          y + 9.4 + height * 0.5,
          z,
          35,
          height,
          27,
          tile,
          Math.PI / 4,
        ]);
        // Bracketed gallery and shuttered windows on the road side.
        const face = Math.sign(x - pass[i].x) || 1;
        const front = x - face * 11.85;
        g.wood.push(
          [front, y + 7.64, z, 3, 0.36, 17.5, tile],
          [front, y + 7.29, z, 0.42, 0.44, 17.5, "#633f30"],
        );
        for (const j of [-1, 1]) {
          for (const k of [-1, 1])
            g.wood.push([
              front,
              y + 4.9,
              z + 4 * j + 2.42 * k,
              0.44,
              3.72,
              0.96,
              "#33655b",
            ]);
          for (const u of [1.52, 6.6]) {
            g.wood.push(
              [front - face, y + 3.59, z + j * u, 0.38, 7.5, 0.38, "#62423a"],
              [front - face, y + 6.73, z + j * u, 0.68, 0.59, 0.68, "#e5b874"],
            );
          }
        }
        for (const side of [-1, 1]) {
          g.wood.push(
            [x, y + 8.9, z + side * 8.4, 24, 0.65, 0.65, "#ffe6bf"],
            [x + side * 11.4, y + 8.9, z, 0.65, 0.65, 17, "#ffe6bf"],
            [x, y + 3, z + side * 8.1, 3.4, 6.6, 0.48, "#254a49"],
            [x, y + 0.38, z + side * 9, 6, 0.75, 2.8, "#817567"],
            [x, y + 6.5, z + side * 9.1, 7, 0.55, 3.3, "#405357"],
          );
          for (const k of [-1, 1]) {
            g.wood.push(
              [x + k * 6, y + 4, z + side * 8.14, 4, 3.8, 0.33, "#ffcf80"],
              [x + k * 6, y + 4, z + side * 8.4, 0.25, 4, 0.23, "#72462f"],
              [x + k * 6, y + 4, z + side * 8.4, 4, 0.23, 0.23, "#72462f"],
              [x + k * 2.75, y + 3, z + side * 10, 0.34, 6.1, 0.34, "#efd2a9"],
            );
          }
        }
        for (const j of [-1, 1])
          for (const k of [-1, 1])
            g.wood.push([
              x + j * 11.34,
              y + 5,
              z + k * 4,
              0.38,
              3.5,
              4,
              "#ffd47b",
            ]);
      }
    }
  }
  // Build swept ribbon meshes for all hierarchical curved highways, coastal corniche,
  // rural valley roads, viaducts, and dirt farm tracks!
  for (const corridor of CURVED_CORRIDORS) {
    const hw = corridor.width * 0.5;
    const isDirt = corridor.roadClass === "dirt";
    const isRural = corridor.roadClass === "rural";
    const residential = corridor.roadClass === "residential";
    const last = corridor.points.length-1;
    const isHighway = corridor.roadClass === "highway" || corridor.roadClass === "arterial";
    const cStrip = (i: number, l: number, r: number, h: number, color: string) => {
      const n = p.length / 3;
      const col = new T.Color(color);
      for (const j of [i, i + 1]) {
        for (const u of [max(l,r), min(l,r)]) {
          p.push(...corridorPoint(corridor, j, u, h));
          // Preserve interpolated lateral distance through the centre of dirt roads.
          uv.push((u / hw) * 9.6 + (isDirt ? 32 : 0), j);
          rgb.push(col.r, col.g, col.b);
        }
      }
      idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    };
    for (let i = 0; i < corridor.points.length - 1; i++) {
      const pt = corridor.points[i]!;
      const groundH = land(pt.x, pt.z);
      // Leave the junction throat open on both the main line and its feeder.
      const junction = i === 0 || i === last-1 || CURVED_CORRIDORS.some(c =>
        c!==corridor && [c.points[0], c.points[c.points.length-1]].some(
          q => hypot(q.x-pt.x,q.z-pt.z)<21 ||
            hypot(q.x-corridor.points[i+1].x,q.z-corridor.points[i+1].z)<21));
      const bridge = !!corridor.allowViaduct && groundH < pt.y - 2.5;
      const shoulderCol = isDirt ? "#8c7253" : bridge ? "#8f8578" : isRural ? "#9a866a" : "#7e7971";
      const deckCol = isDirt ? "#917452" : isRural ? "#3a4049" : "#333842";
      // Split shoulders outside carriageway (zero Z-fighting!); arterial sits +0.03m over joining rural spurs
      const deckY = isHighway ? 0.12 : isRural ? 0.08 : 0.09;
      if (!junction) for (const sign of [-1,1]) {
        cStrip(i,sign*hw,sign*(hw+(residential?2.6:1.8)),residential?.19:deckY-.03,
          residential?"#c5b190":shoulderCol);
        if (residential) cStrip(i,sign*hw,sign*(hw+.28),.216,"#e6d9bc");
      }
      cStrip(i, -hw, hw, deckY, deckCol);
      // Close the outer edge to the graded bench, including the exposed
      // face under the shoulder. A bridge ends at its fascia, above water.
      for(const sign of [-1,1]){
        const offset=sign*(hw+(junction?0:residential?2.6:1.8));
        const first=p.length/3;
        for(const j of [i,i+1]){
          const [x,y,z]=corridorPoint(corridor,j,offset);
          const top=junction?deckY:residential?.19:deckY-.03;
          p.push(x,y+top,z,x,y-(bridge?1.25:2.6),z);
          uv.push(33,j,33,j);
          rgb.push(.25,.21,.15,.095,.078,.063);
        }
        idx.push(first,first+1,first+2,first+2,first+1,first+3);
      }
      if (junction) continue;
      if (corridor.lanes===4) {
        for (const sign of [-1,1]) {
          const lane=sign*(hw-.9)*.5;
          // A short dash in each half of the sampled span, independent of bend angle.
          const a=corridorPoint(corridor,i,lane,0), b=corridorPoint(corridor,i+1,lane,0);
          const angle=Math.atan2(b[0]-a[0],b[2]-a[2]);
          const length=hypot(b[0]-a[0],b[2]-a[2]);
          for(const t of [.25,.75]) {
            const start=p.length/3;
            for(const f of [t-.12,t+.12]) for(const side of [-.105,.105]) {
              p.push(a[0]+f*(b[0]-a[0])-side*cos(angle),a[1]+f*(b[1]-a[1])+deckY+.04,
                a[2]+f*(b[2]-a[2])+side*sin(angle));
              uv.push(lane/hw*9.6, i+f);
              rgb.push(.89,.84,.71);
            }
            idx.push(start,start+1,start+2,start+2,start+1,start+3);
          }
          // On a cut, lay a retaining wall parallel to the road, matched by
          // a narrow oriented collider. A low parapet guards elevated decks.
          const u=sign*(hw+1.32);
          const A=corridorPoint(corridor,i,u), B=corridorPoint(corridor,i+1,u);
          const outside=corridorPoint(corridor,i,sign*(hw+26));
          const cut=land(outside[0],outside[2])-pt.y;
          const behind=nearestNetworkRoad((A[0]+B[0])/2,(A[2]+B[2])/2);
          if ((bridge || cut>3) && length>1 && behind.corridorId===corridor.id) {
            const h=bridge?1.12:min(3.7,cut*.36);
            for (let k=0;k<3;k++){
              const t=(k+.5)/3, x=A[0]+t*(B[0]-A[0]), z=A[2]+t*(B[2]-A[2]),
                y=A[1]+t*(B[1]-A[1]), span=hypot(B[0]-A[0],B[2]-A[2])/3+.035,
                yaw=Math.atan2(B[0]-A[0],B[2]-A[2]);
              if(nearestNetworkRoad(x,z).corridorId!==corridor.id)continue;
              g.wood.push([x,y+h/2-.38,z,.61,h+.76,span,k%2?"#8f8172":"#938775",yaw],
                [x,y+h,z,.75,.18,span,"#cac0a5",yaw]);
              barriers.push(box("rail",corridor.id+":"+i+":"+sign+":"+k,x,z,.31,span/2,h+.8,y-.76,yaw));
            }
          }
        }
      }
      if (bridge) {
        cStrip(i, -hw - 1.4, hw + 1.4, -1.25, "#59483e");
        if (i % 2 === 0) {
          g.wood.push([...corridorPoint(corridor, i, 0, -14), hw * 1.35, 27, 3.6, "#7e766d"]);
        }
        for (const sign of [-1, 1]) {
          cStrip(i, sign * (hw + 0.35), sign * (hw + 0.8), 1.45, "#b35839");
          if (i % 2 === 0) {
            g.wood.push([...corridorPoint(corridor, i, sign * (hw + 0.55), 0.72), 0.45, 1.55, 0.45, "#873e2d"]);
          }
        }
      }
      if (isHighway) {
        for (const sign of [-1, 1]) {
          cStrip(i, sign * (hw - 0.9), sign * (hw - 0.62), deckY + 0.035, "#fff2c8");
          cStrip(i, sign * 0.14, sign * 0.32, deckY + 0.04, "#ffbe53");
          if (!bridge && i >= 2 && i < corridor.points.length - 3 && i % 3 === 0) {
            g.wood.push(
              [...corridorPoint(corridor, i, sign * (hw + 0.95), 0.58), 0.32, 1.45, 0.32, "#e8dcc4"],
              [...corridorPoint(corridor, i, sign * (hw + 0.95), 1.15), 0.38, 0.32, 0.38, "#e2582d"],
            );
          }
        }
      } else if (isRural) {
        if (i % 2 === 0) cStrip(i, -0.14, 0.14, deckY + 0.03, "#efe1bd");
        for (const sign of [-1, 1]) {
          cStrip(i, sign * (hw - 0.7), sign * (hw - 0.45), deckY + 0.025, "#dcd1b8");
          if (i >= 2 && i < corridor.points.length - 3 && i % 4 === 0) {
            g.wood.push([...corridorPoint(corridor, i, sign * (hw + 1.1), 0.48), 0.38, 1.15, 0.38, "#d4cab8"]);
          }
        }
      } else if (isDirt) {
        // Rustic wooden fence posts along dirt farm tracks (keep clear of road junctions!)
        if (i >= 2 && i < corridor.points.length - 3 && i % 3 === 0) {
          for (const sign of [-1, 1]) {
            g.wood.push([...corridorPoint(corridor, i, sign * (hw + 1.3), 0.55), 0.24, 1.35, 0.24, "#684b36"]);
          }
        }
      } else if (!residential) {
        // Collector road white markings
        if (i % 2 === 0) cStrip(i, -0.14, 0.14, deckY + 0.03, "#fff0bf");
        for (const sign of [-1, 1]) {
          cStrip(i, sign * (hw - 0.8), sign * (hw - 0.55), deckY + 0.03, "#e9d9b9");
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Sheds and cottages share their actual walls with vehicle collisions.
  // Roof overhangs, flower boxes and distant tree crowns stay non-solid.
  // Grounded wet river/talus boulders strictly around the waterfall plunge pool rim & gentle slopes
  // (Cliff ledges are now integrated inside Cascade.tsx; 5-point corner check guarantees ZERO floating rocks!)
  for (let i = 0; i < 64; i++) {
    const s = i % 2 ? 1 : -1;
    const dx = s * (34 + hash(i, 8) * 105),
      x = -898 + dx,
      z = -2468 + hash(i, 9) * 58;
    const size = 6.5 + hash(i, 17) * 11;
    const sh = size * (0.72 + hash(i, 19) * 0.45);
    const h0 = surfaceHeight(x, z),
      h1 = surfaceHeight(x - size * 0.4, z - size * 0.4),
      h2 = surfaceHeight(x + size * 0.4, z - size * 0.4),
      h3 = surfaceHeight(x - size * 0.4, z + size * 0.4),
      h4 = surfaceHeight(x + size * 0.4, z + size * 0.4);
    const minH = min(h0, h1, h2, h3, h4);
    const maxH = max(h0, h1, h2, h3, h4);
    if (minH < 52 || minH > 96 || maxH - minH > sh * 0.85) continue;
    g.stone.push([
      x,
      minH + sh * 0.14,
      z,
      size,
      sh,
      size * 0.88,
      Math.abs(dx) < 62 ? "#363f47" : i % 3 ? "#5a585c" : "#716b66",
      i * 0.41,
    ]);
  }
  // Lookout bell tower on Juniper Rise, visible from the first bend.
  const hill = pass.findIndex((m) => m.y >= 32);
  if (hill > 0) {
    const [x, , z] = point(hill, -78, 0),
      y = land(x, z);
    g.wood.push([x, y + 2, z, 32, 10, 32, "#827362"]);
    for (let j = 0; j < 4; j++) {
      const h = y + 7 + j * 8,
        w = 23 - j * 3;
      g.wood.push(
        [x, h + 3, z, w, 6, w, "#9d3829"],
        [x, h + 5, z, w + 0.6, 1, w + 0.6, "#ffd795"],
      );
      for (const side of [-1, 1])
        for (let k = -2; k <= 2; k++) {
          g.wood.push(
            [
              x + (side * w) / 2,
              h + 3,
              z + (k * w) / 5,
              0.7,
              6,
              0.68,
              "#412c36",
            ],
            [
              x + (k * w) / 5,
              h + 3,
              z + (side * w) / 2,
              0.68,
              6,
              0.7,
              "#412c36",
            ],
          );
        }
      g.roof.push([x, h + 8, z, w * 1.96, 6, w * 1.96, "#264454", Math.PI / 4]);
    }
    g.wood.push([x, y + 43, z, 0.85, 10, 0.85, "#d89739"]);
  }
  const summit = pass.reduce((a, b) => (a.y > b.y ? a : b));
  const x = summit.x,
    z = summit.z - 33,
    y = land(x, z);
  for (const dx of [-6, 6])
    for (const dz of [-6, 6])
      g.wood.push([x + dx, y + 11, z + dz, 1.8, 37, 1.8, "#653933"]);
  g.wood.push(
    [x, y + 28, z, 24, 2, 24, "#804738"],
    [x, y + 34, z, 18, 10, 18, "#d16a35"],
    [x, y + 35, z, 18.3, 5, 18.3, "#ffe290"],
  );
  // Mullions in the lantern, gallery railing and underfloor cross-beams.
  for (const side of [-1, 1]) {
    for (const h of [9, 19, 26])
      g.wood.push(
        [x + 6 * side, y + h, z, 1, 1.4, 13, "#543831"],
        [x, y + h, z + 6 * side, 13, 1.4, 1, "#543831"],
      );
    g.wood.push(
      [x + 11.6 * side, y + 31, z, 0.46, 0.5, 23.4, "#653933"],
      [x, y + 31, z + 11.6 * side, 23.4, 0.5, 0.46, "#653933"],
    );
    for (let k = -3; k <= 3; k++) {
      g.wood.push(
        [x + 9.2 * side, y + 35, z + k * 3, 0.43, 5.4, 0.54, "#543831"],
        [x + k * 3, y + 35, z + 9.2 * side, 0.54, 5.4, 0.43, "#543831"],
        [x + 11.6 * side, y + 30, z + k * 3.8, 0.34, 2, 0.34, "#804738"],
        [x + k * 3.8, y + 30, z + 11.6 * side, 0.34, 2, 0.34, "#804738"],
      );
    }
  }
  g.roof.push([x, y + 44, z, 34, 11, 34, "#30475b", Math.PI / 4]);
  return { geo, g, barriers };
}

// Terrain instances are already generated in the worker. Emit physical
// silhouettes from that same list, preserving base elevation and yaw.
export function terrainSolids(items:Grove) {
  const solids:ReturnType<typeof box>[]=[];
  for (const [x,y,z,w,h,d,,yaw] of items.wood) {
    if(w<14||h<8||d<10)continue;
    solids.push(box("building","cottage:"+x+","+z,x,z,w/2,d/2,h,y-h/2,yaw));
  }
  for(const [x,y,z,w,h,d] of items.trunk){
    if (x < -2350 || x > 2300 || z < -3350 || z > 1680) continue;
    solids.push(box("trunk",`cedar:${Math.round(x*100)},${Math.round(z*100)}`,x,z,w*.38,d*.38,h,y-h/2));
  }
  for(const b of solids)b.overhead=true;
  return solids;
}
export function generateTerrain(progress?: (n: number) => void) {
  const tiles = Array.from({ length: 36 }, (_, i) => {
    progress?.(i);
    const tiles = Array.from({ length: 16 }, (_, j) =>
      patch(
        (i % 6) * 4 + (j % 4) - 12,
        Math.floor(i / 6) * 4 + Math.floor(j / 4) - 12,
      ),
    );
    const g = grove();
    for (const tile of tiles)
      for (const kind of Object.keys(g) as (keyof Grove)[])
        g[kind].push(...tile.g[kind]);
    const wet = tiles.flatMap((t) => (t.sea ? [t.sea] : []));
    return {
      soil: mergeGeometries(tiles.map((t) => t.soil))!,
      sea: wet.length ? mergeGeometries(wet) : null,
      g,
    };
  });
  const a = new Uint8Array(512 * 512);
  for (let i = 0; i < a.length; i++)
    a[i] = min(
      255,
      (128 + land(((i % 512) - 256) * 16, (Math.floor(i / 512) - 256) * 16)) /
        4,
    );
  return { tiles, route: highway(), heights: a };
}
