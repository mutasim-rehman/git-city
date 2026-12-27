import { seen } from "../../../palette";
import { M, type Press } from "../../press";
import { ball, tube } from "../../fittings";
import type { Room } from "@/lib/city/genesis/inside/plan";

const { PI, sin, cos } = Math,
  gold = seen("#d49a42"),
  ivory = seen("#f3dbac"),
  dark = seen("#462522"),
  jade = seen("#18493e");
export function atrium(p: Press, r: Room, royal: boolean) {
  const [a, b, c, d] = r.box,
    x = (a + b) / 2,
    z = (c + d) / 2,
    w = (b - a) / 2,
    l = (d - c) / 2,
    h = r.high;
  const metal = royal ? gold : jade,
    stone = royal ? ivory : seen("#91b59a");
  p.at(x, r.y, z, 0, () => {
    const rib = (span: number, base: number, rise: number, depth: number, radius: number, paint: string) => {
      const count = span < 2 ? 12 : 20;
      for (let j = 0; j < count; j++) {
        const pt = (k: number): [number, number, number] => [
          span * cos((k * PI) / count),
          base + rise * sin((k * PI) / count),
          depth,
        ];
        p.ink(paint, M.iron);
        tube(p, pt(j), pt(j + 1), radius, radius, 5);
      }
    };
    if (r.gallery) {
      // A lantern roof with a central ridge and fan trusses.
      for (let j = -4; j <= 4; j++) {
        const t = (j * l) / 4;
        rib(w, 2.85, h - 2.8, t, royal ? 0.13 : 0.07, metal);
        if (j % 2 === 0) rib(w, 2.72, h - 2.85, t, 0.045, gold);
      }
      for (let j = 0; j < 24; j++) {
        const u = (j * PI) / 24,
          v = ((j + 1) * PI) / 24;
        const X = w * cos(u),
          Y = 2.85 + (h - 2.8) * sin(u);
        p.ink(royal ? dark : jade).rod(X, Y, -l, X, Y, l, 0.055);
        if (royal || j % 4 === 0) {
          p.ink(royal ? (j % 2 ? dark : seen("#65322a")) : seen("#9fbfb1"), M.paint);
          p.quad(
            X,
            Y,
            -l,
            X,
            Y,
            l,
            w * cos(v),
            2.85 + (h - 2.8) * sin(v),
            l,
            w * cos(v),
            2.85 + (h - 2.8) * sin(v),
            -l,
          );
        }
      }
      for (const e of [-1, 1])
        for (let j = -2; j <= 2; j++) {
          const u = j * 1.5;
          p.ink(metal).rod(u, 0.1, e * (l - 0.1), u, 4.7, e * (l - 0.1), 0.048);
          if (j < 2) p.at(u + 0.75, 0, 0, 0, () => rib(0.75, 2.9, 1.45, e * (l - 0.11), 0.04, gold));
        }
      return;
    }
    const [left, right, near, far] = r.atrium!,
      W = (right - left) / 2,
      D = (far - near) / 2;
    for (const e of [-1, 1])
      for (const f of [-1, 1]) {
        const u = e * W,
          v = f * D;
        p.ink(stone).lathe(
          [
            [0.53, 0],
            [0.53, 0.2],
            [0.39, 0.32],
            [0.31, 0.62],
            [0.25, h - 1.35],
            [0.4, h - 1.1],
            [0.56, h - 0.89],
            [0.56, h],
          ],
          u,
          0,
          v,
          12,
        );
        for (const y of [0.24, 0.58, h - 1.36, h - 1.05, h - 0.8])
          p.ink(gold, M.iron).lathe(
            [
              [0.38, 0],
              [0.44, 0.06],
              [0.38, 0.13],
            ],
            u,
            y,
            v,
            12,
          );
        for (let j = 0; j < 12; j++) {
          const t = (j * PI) / 6;
          p.ink(metal).rod(
            u + 0.3 * cos(t),
            0.62,
            v + 0.3 * sin(t),
            u + 0.26 * cos(t),
            h - 1.35,
            v + 0.26 * sin(t),
            0.027,
          );
        }
      }
    for (let j = 0; j < 4; j++)
      p.at(0, 0, 0, (j * PI) / 2, () => {
        const span = j % 2 ? D : W,
          depth = j % 2 ? W : D;
        for (const [i, paint] of [metal, stone, gold].entries())
          rib(span, h - 1.95, 1.8 - i * 0.14, depth, 0.115 - i * 0.027, paint);
        for (let k = 0; k < 3; k++)
          p.ink(k === 1 ? metal : gold).box(
            -span - 0.2,
            span + 0.2,
            h - 0.13 + k * 0.16,
            h + 0.04 + k * 0.16,
            depth - 0.14,
            depth + 0.14,
            "",
          );
        for (let k = -10; k <= 10; k++) ball(p, (k * span) / 11, h + 0.11, depth - 0.15, 0.058, 0.073, 6);
      });
    if (royal) {
      for (let n = 0; n < 4; n++) {
        const s = 3.55 - n * 0.22;
        p.ink(ivory).box(-s, s, n * 0.24, n * 0.24 + 0.24, -l, -l + 4.2 - n * 0.38, "d");
        p.ink(gold).box(-s, s, n * 0.24 + 0.18, n * 0.24 + 0.24, -l + 4.2 - n * 0.38, -l + 4.24 - n * 0.38, "");
      }
      for (let j = 0; j < 4; j++)
        rib(2.65 - j * 0.17, 3.6, 2.18 - j * 0.18, -l + 0.19 + j * 0.08, 0.11, j % 2 ? ivory : gold);
      for (const e of [-1, 1])
        for (let j = 0; j < 9; j++) {
          const u = e * (2.25 + j * 0.18);
          p.ink(j % 2 ? seen("#651534") : seen("#952445"), M.cloth).lathe(
            [
              [0.18, 0],
              [0.116, 2],
              [0.16, 5.7],
            ],
            u,
            0,
            -l + 0.38,
            0.0 + 8,
          );
        }
    }
    // Blind arcades frame the axial opening on both sides.
    for (const e of [-1, 1])
      for (const j of [0, 1]) {
        const u = e * (w - 1.25 - j * 2.12);
        p.at(u, 0, -l + 0.055, 0, () => {
          p.ink(royal ? dark : jade).box(-0.99, 0.99, 0.14, h - 0.22, 0, 0.06, "");
          for (const k of [0, 1]) {
            const span = 0.9 - 0.13 * k;
            rib(span, h - 2, 1.4 - 0.2 * k, 0.12, 0.048, k ? stone : gold);
            for (const s of [-1, 1]) p.ink(k ? stone : gold).rod(s * span, 0.24, 0.12, s * span, h - 2, 0.12, 0.05);
          }
          for (let n = 0; n < 12; n++) {
            const t = (n * PI) / 6;
            p.ink(n % 2 ? gold : stone).rod(0, h - 2, 0.14, 0.62 * cos(t), h - 2 + 0.85 * sin(t), 0.15, 0.034);
          }
          for (const y of [0.35, 0.52, h - 3]) p.ink(gold).rod(-0.9, y, 0.13, 0.9, y, 0.13, 0.045);
        });
      }
    // A hanging crown articulated into three tiers of glass drops.
    p.ink(metal).rod(0, h - 1, 0, 0, h * 2 + 0.6, 0, 0.055);
    for (let j = 0; j < 3; j++) {
      const radius = 1.4 - j * 0.38,
        y = h + 0.52 - j * 0.63;
      for (let k = 0; k < 24; k++) {
        const t = (k * PI) / 12,
          u = radius * cos(t),
          v = radius * sin(t);
        p.ink(gold, M.iron).rod(u, y, v, radius * cos(t + PI / 12), y, radius * sin(t + PI / 12), 0.045);
        if (k % 4 === 0) p.rod(u, y, v, 0, y + 1.25, 0, 0.028);
        p.ink(k % 3 ? ivory : seen("#ffd275"), k % 3 ? M.paint : M.lamp, { phase: 8 });
        p.lathe(
          [
            [0.01, 0],
            [0.085, -0.22],
            [0.015, -0.43],
          ],
          u,
          y,
          v,
          6,
        );
      }
    }
  });
}

export function lodge(p: Press) {
  p.at(-7, 1, 0, 0, () => {
    for (const v of [0.3, 3.55, 6.8]) {
      const H = 14.6 + v * 0.41;
      for (const sign of [-1, 1]) {
        p.ink(dark, M.plank);
        tube(p, [sign * 7.7, 0, v], [0, H, v], 0.26, 0.19, 8);
        tube(p, [sign * 4.5, 6, v], [sign * 1.65, 9, v], 0.14, 0.14, 8);
        for (let j = 0; j < 5; j++)
          p.ink(gold, M.iron).rod(
            sign * (3.6 - j * 0.08),
            8.9,
            v - 0.18,
            sign * (3.6 - j * 0.08),
            9.22,
            v - 0.18,
            0.035,
          );
      }
      p.ink(dark, M.plank).box(-3.55, 3.55, 8.86, 9.2, v - 0.18, v + 0.18, "");
    }
    for (let j = 0; j < 21; j++) {
      const y = 3.4 + j * 0.43,
        half = 1.35 - j * 0.02;
      for (let k = 0; k < 3; k++) {
        const u = -half + (k * 2 * half) / 3;
        p.ink(seen(["#695850", "#887564", "#544944", "#ac9074"][(j * 7 + k) % 4]!), M.block).box(
          u + 0.012,
          u + (2 * half) / 3 - 0.012,
          y,
          y + 0.41,
          -2.38,
          -1.15 - 0.045 * ((k + j) % 3),
          "b",
        );
      }
    }
    p.ink(dark, M.plank).box(-2.15, 2.15, 3.16, 3.45, -2.34, -0.93, "b");
    for (const sign of [-1, 1]) {
      const u = sign * 4.47;
      p.ink(dark, M.iron).rod(u, 4.6, -0.17, u, 10, -0.17, 0.042);
      for (let j = 0; j < 5; j++) {
        const y = 4.75 + j * 0.46;
        p.ink(dark, M.plank).box(u - 0.28, u + 0.28, y, y + 0.08, -2.15, -0.38, "");
        for (let k = 0; k < 11; k++) {
          const v = -2.08 + k * 0.15;
          p.ink(seen(["#b46935", "#2b5055", "#7b3131", "#c4a263"][(k + j) % 4]!)).box(
            u - 0.2,
            u + 0.2,
            y + 0.08,
            y + 0.32 + 0.03 * ((k + j) % 4),
            v,
            v + 0.13,
            "",
          );
        }
      }
    }
  });
}

export function tufted(p: Press, w: number, d: number, paint: string, accent: string) {
  const power = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.43);
  function pad(x: number, y: number, z: number, A: number, B: number, C: number, colour: string) {
    p.ink(colour, M.cloth);
    const point = (i: number, j: number): [number, number, number] => {
      const u = (i * PI) / 8,
        v = (j * PI) / 8 - PI / 2,
        k = power(cos(v));
      return [x + A * k * power(cos(u)), y + B * power(sin(v)), z + C * k * power(sin(u))];
    };
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 8; j++)
        p.quad(...point(i, j), ...point(i, j + 1), ...point(i + 1, j + 1), ...point(i + 1, j));
  }
  for (const e of [-1, 1])
    for (const f of [-1, 1])
      p.ink(dark).lathe(
        [
          [0.07, 0],
          [0.11, 0.08],
          [0.08, 0.18],
          [0.15, 0.28],
        ],
        e * (w - 0.23),
        0,
        f * (d - 0.2),
        8,
      );
  pad(0, 0.38, 0, w, 0.19, d, paint);
  pad(0, 1.02, -d + 0.18, w, 0.56, 0.23, paint);
  for (const e of [-1, 1]) {
    pad(e * (w - 0.22), 0.9, 0, 0.235, 0.36, d, paint);
    pad(e * (w - 0.68), 0.95, -0.16, 0.34, 0.32, 0.18, accent);
    for (let j = 0; j < 9; j++) {
      const t = (j * PI) / 4;
      p.ink(gold, M.iron);
      ball(p, e * (w - 0.22) + 0.17 * cos(t), 0.91 + 0.25 * sin(t), d + 0.013, 0.028, 0.028, 5);
    }
  }
  for (let j = 0; j < 3; j++)
    pad(((j - 1) * (2 * w - 0.88)) / 3, 0.605, 0.18, (2 * w - 0.94) / 6, 0.155, d - 0.2, paint);
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 2; j++) {
      const x = ((i - 5 + j * 0.5) * (w - 0.32)) / 5.5;
      p.ink(gold, M.iron);
      ball(p, x, 1.05 + j * 0.27, -d + 0.42, 0.035, 0.035, 6);
    }
}
