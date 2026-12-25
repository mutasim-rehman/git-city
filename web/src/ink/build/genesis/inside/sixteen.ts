import { CX } from "@/lib/city/genesis/inside/sixteen";
import { seen } from "../../../palette";
import { M, hood, hole, reveal, type Press, type Pt } from "../../press";
import type { Extras } from "../../facade";
import type { Room } from "@/lib/city/genesis/inside/plan";
import { timber } from "../kit";
import { on, pair } from "../sixteen";
import { lay } from "./shell";

/** The sloping walls of the hall and of the loft: boards between the beams, slits of glass where the roof has them, and the pointed walls at their ends. */
const HONEY = seen("#cf965c"), DEEP = seen("#b87d48"), WALNUT = seen("#6d432b"), CEDAR = seen("#b06c3c"), CREAM = seen("#e9dcc0"), { max } = Math;
const FOOT = 1.4, tOf = (z: number) => (8.4 - z) / 22;
/** Half the width between the boards at a height, at t. */
const half = (y: number, t: number, s: number) => { const [x] = on(t, (y - FOOT) / (pair(t).h - FOOT), s, -0.18); return s * (x - CX); };

export function sixteen(p: Press, _out: Extras, enter: (room: string) => Room) {
  slopes(enter("hall"), 1, 0.05, tOf(-2.4)); hallEnd(); floorOf(enter("hall"), 9.2);
  const loft = enter("loft"); slopes(loft, 5.6, tOf(-2.7), 0.985); loftEnds(loft); lay2(loft);

  function slopes(_r: Room, y0: number, t0: number, t1: number) {
    const cuts = [t0, ...[1, 2, 3, 4, 5, 6].map((k) => k / 7).filter((t) => t > t0 + 0.01 && t < t1 - 0.01), t1];
    for (const s of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i]!, b = cuts[i + 1]!, bay = Math.floor(((a + b) / 2) * 7), glass = s > 0 ? bay === 1 || bay === 3 || bay === 5 : bay === 2 || bay === 4;
      const v0 = (t: number) => max(-0.03, (y0 - FOOT) / (pair(t).h - FOOT)), rows = [0, 0.2, 0.44, 0.72, 0.985];
      for (let k = 0; k < 4; k++) {
        const lo = (t: number) => max(rows[k]!, v0(t)), hi = rows[k + 1]!;
        if (hi <= v0(a) + 0.01 || hi <= v0(b) + 0.01) continue;
        const low = k ? lo : v0, A = on(a, low(a), s, -0.18), B = on(b, low(b), s, -0.18), C = on(b, hi, s, -0.18), D = on(a, hi, s, -0.18);
        if (k === 1 && glass) { p.ink(CEDAR); for (const v of [rows[1]!, 0.32, 0.44]) if (v > v0(a)) timber(p, on(a, v, s, -0.12), on(b, v, s, -0.12), [0, 0.1, 0], [0.1, 0, 0], false); continue; }
        p.ink(k % 2 ? HONEY : DEEP, M.plank, { line: 1 }); if (s > 0) p.quad(...B, ...A, ...D, ...C); else p.quad(...A, ...B, ...C, ...D);
      }
      // The beams come through into the room.
      if (i) { p.ink(WALNUT, M.plank); timber(p, on(a, v0(a), s, -0.34), on(a, 0.985, s, -0.34), [0, 0, 0.2], [0.18 * s, 0.08, 0], false); }
    }
  }
  /** A pointed wall at depth z, from height y0 up to the ridge, with doors cut from its foot. It looks along +z, or along -z with `turned`. */
  function gable(z: number, y0: number, doors: { x: number; w: number; h: number }[], turned: boolean, paint: string, round = false, y1 = 0) {
    const t = tOf(z), top = pair(t).h - 0.9, sgn = turned ? -1 : 1, H = (y: number, s: number) => half(y, t, s);
    p.at(CX, 0, z, turned ? Math.PI : 0, () => {
      p.ink(paint, M.plank, { line: 1 });
      const L = turned ? H(y0, 1) : H(y0, -1), R = turned ? H(y0, -1) : H(y0, 1);
      const cut = [...doors].map((d) => ({ ...d, x: d.x * sgn })).sort((a, b) => a.x - b.x), base: Pt[] = [];
      for (const d of cut) base.push([d.x - d.w / 2, y0], [d.x - d.w / 2, y0 + d.h], [d.x + d.w / 2, y0 + d.h], [d.x + d.w / 2, y0]);
      if (round) {
        const c = 7.5, q = 1.15, arc = (from: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const a = from + (i * Math.PI) / 8; return [q * Math.sin(a), c - q * Math.cos(a)]; });
        p.flat([[0, y0], ...arc(0), [0, top], [R, y0]], 0).flat([[0, y0], [-L, y0], [0, top], ...arc(Math.PI)], 0);
        p.ink(WALNUT); const ring = Array.from({ length: 17 }, (_, i): Pt => { const a = (i * Math.PI) / 8; return [q * Math.sin(a), c - q * Math.cos(a)]; }); p.ribbon(ring, ring.map(([x, y]): Pt => [x * 1.16, c + (y - c) * 1.16]), 0.06).ribbon(ring.map(([x, y]): Pt => [x, y]).reverse(), ring.map(([x, y]): Pt => [x * 1.16, c + (y - c) * 1.16]).reverse(), 0.05); p.box(-0.05, 0.05, c - q, c + q, -0.1, 0, "ud").box(-q, q, c - 0.05, c + 0.05, -0.1, 0, "lr");
      } else p.flat([[-L, y0], ...base, [R, y0], ...((y1 ? [[turned ? H(y1, -1) : H(y1, 1), y1], [-(turned ? H(y1, 1) : H(y1, -1)), y1]] : [[0, top]]) as Pt[])], 0);
      for (const d of cut) { const h = hole("flat", d.x, d.w, y0, y0 + d.h, 0); p.ink(WALNUT); hood(p, h, 0.18, 0, 0.1, d.h); reveal(p, h, -0.16, 0, false); }
    });
  }
  function hallEnd() { gable(-2.4, 1, [{ x: -4.2, w: 2, h: 3.7 }, { x: 5.3, w: 1.8, h: 3.7 }], false, HONEY, false, 5.6); gable(-2.4, 5.6, [{ x: -3, w: 1.7, h: 3.1 }, { x: 3, w: 1.7, h: 3.1 }], false, HONEY); }
  function floorOf(r: Room, w: number) { lay(p, [CX - w, CX + w, -2.4, 7.9], r.y, r.look); p.ink(r.look.floorPaint, M.plank, { line: 1 }); for (const [x, d] of [[CX - 4.2, 1], [CX + 5.3, 0.9]] as const) p.slab(x - d, x + d, -2.57, -2.4, r.y); }
  function loftEnds(r: Room) {
    gable(-13.2, r.y, [], false, HONEY, true);
    gable(-2.7, r.y, [{ x: -3, w: 1.7, h: 3.1 }, { x: 3, w: 1.7, h: 3.1 }], true, CREAM);
  }
  function lay2(r: Room) {
    // The boards run under the slope of the roof. The stair comes up through them.
    const W = 6.4, [a, b, c, e] = [-5.5, -3.8, -11.2, -4.4];
    for (const q of [[CX - W, a, -13.2, -2.7], [b, CX + W, -13.2, -2.7], [a, b, -13.2, c], [a, b, e, -2.7]] as const) lay(p, q, r.y, r.look);
    for (const x of [CX - 3, CX + 3]) p.ink(r.look.floorPaint, M.plank, { line: 1 }).slab(x - 0.85, x + 0.85, -2.7, -2.4, r.y);
  }
}
