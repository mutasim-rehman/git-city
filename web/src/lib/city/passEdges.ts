import { lake, land, pass } from "./relief";
import { box } from "../../game/physics/Footprints";
const { min, max, hypot } = Math;
export const passPoint = (i: number, u: number, h: number) => {
  const a = pass[max(0, i - 1)],
    b = pass[min(i + 1, pass.length - 1)],
    l = hypot(b.x - a.x, b.z - a.z),
    m = pass[i];
  return [
    m.x + (u * (a.z - b.z)) / l,
    m.y + h,
    m.z + (u * (b.x - a.x)) / l,
  ] as const;
};

export function passEdges() {
  const point = passPoint;
  const barriers: ReturnType<typeof box>[] = [];
  const pieces: [
    number,
    number,
    number,
    number,
    number,
    number,
    string,
    number,
  ][] = [];
  for (let i = 0; i < pass.length - 1; i++) {
    const bridge = lake(pass[i].x, pass[i].z) < 464;
    for (const sign of [-1, 1]) {
      if (!bridge && pass[i].y > 55) {
        // Continuous fascia over the bank on the exposed side of the pass.
        const [ax, , az] = point(i, sign * 38, 0);
        const cut = land(ax, az) - pass[i].y;
        if (cut < -2 || cut > 6) {
          const offset = sign * 11.13;
          const A = point(i, offset, 0),
            B = point(i + 1, offset, 0);
          const length = hypot(B[0] - A[0], B[2] - A[2]);
          const angle = Math.atan2(B[0] - A[0], B[2] - A[2]);
          for (let j = 0; j < 6; j++) {
            const t = (j + 0.5) / 6,
              x = A[0] + t * (B[0] - A[0]),
              z = A[2] + t * (B[2] - A[2]),
              y = A[1] + t * (B[1] - A[1]);
            const fill = cut > 6;
            barriers.push(
              box(
                "rail",
                "pass:" + i + ":" + sign + ":" + j,
                x,
                z,
                fill ? 0.43 : 0.11,
                length / 12 + 0.02,
                1.7,
                y - 0.58,
                angle,
              ),
            );
            pieces.push([
              x,
              y + (fill ? -0.45 : 0.83),
              z,
              fill ? 0.86 : 0.22,
              fill ? 2.8 : 0.38,
              length / 6 + 0.04,
              fill ? (j % 2 ? "#91877b" : "#a0937a") : "#abb3ac",
              angle,
            ]);
            if (fill)
              pieces.push([
                x,
                y + 1,
                z,
                0.97,
                0.165,
                length / 6 + 0.035,
                "#c5b296",
                angle,
              ]);
            else if (j % 2 === 0)
              pieces.push([x, y + 0.23, z, 0.23, 1.72, 0.25, "#49515a", angle]);
          }
        }
      }
    }
  }
  return { barriers, pieces };
}
