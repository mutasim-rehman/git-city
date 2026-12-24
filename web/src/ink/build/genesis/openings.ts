import { C, M, hole, hood, max, min, reveal, round, tube, wall, type Arch, type Level, type Matter, type Press, type Pt } from "../places/kit";

/** Thick walls with deep openings: windows with panes, shutters and iron bars, carved doors, open arches. */
export type Opening = {
  /** Middle, width, and the height of its foot. */ x: number; w: number; foot: number;
  /** Height of the straight part, and of the arch on top of it. */ h: number; rise?: number; kind?: Arch;
  /** Panes, a pair of wooden doors with lit glass above, or a clear way through. */ fill?: "glass" | "door" | "open";
  /** 31, 66, 101, 136, 171, 206 and 241 are lit every night. */ phase?: number;
  /** Paint of frames and doors. */ wood?: string; cols?: number; rows?: number;
  /** Paint of shutters folded back against the wall. */ shut?: string; /** Iron bars in front of the panes. */ bars?: boolean;
  /** No raised band round this one. */ plain?: boolean;
  /** Laid on the wall instead of cut into it: 14 triangles. For walls that few people see. */ flat?: boolean;
};
export type WallLook = {
  paint?: string; stuff?: Matter; phase?: number;
  /** Paint, material and width of the raised band round each opening. 0 leaves it out. */ trim?: string; trimStuff?: Matter; band?: number;
  /** Thickness of the wall that shows in the openings, and its paint. */ deep?: number; inner?: string; iron?: string;
};
/** A wall at z that faces +z, from x0 to x1 and y0 to y1, with openings cut through it. They may be listed in any order, but not one above another: use one call for each floor. About 90 triangles a window close by, 30 across the street. */
export function cutWall(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, list: Opening[], o: WallLook = {}) {
  const { paint = C.white, stuff = M.plaster, phase = 122, trim = C.cream, trimStuff = M.block, band = 0.24, deep = 0.5, inner = paint, iron = C.ink } = o, fine = d > 1;
  const gaps = [...list].sort((a, b) => a.x - b.x);
  p.ink(paint, stuff, { phase });
  if (!d) {
    p.face(x0, x1, y0, y1, z);
    for (const g of gaps) { const top = g.foot + g.h + (g.rise ?? 0) * 0.8; if (g.fill === "door") p.ink(g.wood ?? C.wood).face(g.x - g.w / 2, g.x + g.w / 2, g.foot, top, z + 0.03); else if (g.fill === "open") p.ink(C.ink, M.paint, { hollow: 0.5 }).face(g.x - g.w / 2, g.x + g.w / 2, g.foot, top, z + 0.03); else p.ink(g.wood ?? C.deep, M.glass, { phase: g.phase ?? 7 }).quad(g.x - g.w / 2, g.foot, z + 0.03, g.x + g.w / 2, g.foot, z + 0.03, g.x + g.w / 2, top, z + 0.03, g.x - g.w / 2, top, z + 0.03, [0, 0, 2, 0, 2, 3, 0, 3]); }
    return;
  }
  for (const g of gaps) if (g.flat) {
    const l = g.x - g.w / 2, r = g.x + g.w / 2, top = g.foot + g.h + (g.rise ?? 0), n = max(1, round(g.w / 0.85)), m = max(2, round((top - g.foot) / 0.95));
    p.ink(g.wood ?? C.deep, M.glass, { phase: g.phase ?? 7 }).quad(l, g.foot, z + 0.04, r, g.foot, z + 0.04, r, top, z + 0.04, l, top, z + 0.04, [0, 0, n, 0, n, m, 0, m]);
    p.ink(trim).box(l - 0.2, r + 0.2, g.foot - 0.2, g.foot, z, z + 0.2, "bd").box(l - 0.2, r + 0.2, top, top + 0.2, z, z + 0.24, "b");
  }
  gaps.splice(0, gaps.length, ...gaps.filter((g) => !g.flat));
  p.ink(paint, stuff, { phase });
  const cut = gaps.map((g) => hole(g.kind ?? (g.rise ? "round" : "flat"), g.x, g.w, g.foot, g.foot + g.h, g.rise ?? 0, fine ? 5 : g.w > 2.6 ? 4 : 2));
  wall(p, x0, x1, y0, y1, cut, z);
  gaps.forEach((g, i) => {
    const q = cut[i]!, l = g.x - g.w / 2, r = g.x + g.w / 2, spring = g.foot + g.h, top = spring + (g.rise ?? 0), back = z - deep, wood = g.wood ?? C.deep, low = g.foot <= y0 + 0.4;
    reveal(p.ink(inner, M.paint, { hollow: 0.06 }), q, back, z, !low);
    if (band && !g.plain) hood(p.ink(trim, trimStuff), q, band, z, z + 0.1, fine || low ? g.h : 0, fine && band > 0.3);
    if (g.fill === "open") return;
    if (g.fill === "door") {
      // Two leaves with panels and studs, and a fan of lit glass in the arch.
      p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).face(l, r, spring - 0.06, top, back - 0.04);
      p.ink(wood, M.plank).face(l, r, g.foot, spring, back);
      if (!fine) return;
      p.ink(wood).box(l, r, spring - 0.12, spring + 0.1, back, back + 0.14, "blr").box(g.x - 0.07, g.x + 0.07, g.foot, spring - 0.12, back, back + 0.1, "bud").box(l, l + 0.16, g.foot, spring - 0.12, back, back + 0.1, "bud").box(r - 0.16, r, g.foot, spring - 0.12, back, back + 0.1, "bud");
      const n = max(1, round((g.w / 2 - 0.3) / 0.7)), m = max(2, round(g.h / 0.95)), W = (g.w / 2 - 0.26) / n, H = (g.h - 0.16) / m;
      for (const e of [0, 1]) for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const X = (e ? g.x + 0.08 : l + 0.17) + a * W, Y = g.foot + 0.04 + b * H; p.box(X + 0.07, X + W - 0.07, Y + 0.07, Y + H - 0.07, back, back + 0.07, "bd"); }
      if (g.rise) for (const e of [-1, 0, 1]) p.rod(g.x, spring, back + 0.04, g.x + e * g.w * 0.36, spring + (e ? g.rise * 0.66 : g.rise), back + 0.04, 0.05);
      p.ink(C.brass, M.iron); for (const e of [-1, 1]) p.lathe([[0.02, -0.16], [0.14, -0.06], [0.14, 0.06], [0.02, 0.16]], g.x + e * 0.3, g.foot + g.h * 0.44, back + 0.12, 5, false);
      return;
    }
    const cols = g.cols ?? max(1, round(g.w / 0.85)), rows = g.rows ?? max(2, round((top - g.foot) / 0.95));
    p.ink(wood, M.glass, { phase: g.phase ?? 7 }).quad(l, g.foot, back, r, g.foot, back, r, top, back, l, top, back, [0, 0, cols, 0, cols, rows, 0, rows]);
    if (!low) p.ink(trim, trimStuff).box(l - 0.24, r + 0.24, g.foot - 0.2, g.foot, z - 0.02, z + 0.26, "b");
    if (g.shut) {
      const s = min(g.w * 0.5, 1.3), H = g.h + (g.rise ?? 0) * 0.55, off = band && !g.plain ? band + 0.02 : 0.04;
      for (const e of [-1, 1]) { const a = e < 0 ? l - off - s : r + off; p.ink(g.shut, M.slat).box(a, a + s, g.foot, g.foot + H, z + 0.02, z + 0.12, "bd"); if (fine) p.ink(g.shut).face(a, a + s, g.foot + H * 0.47, g.foot + H * 0.55, z + 0.14).face(a, a + 0.12, g.foot, g.foot + H, z + 0.14).face(a + s - 0.12, a + s, g.foot, g.foot + H, z + 0.14).face(a, a + s, g.foot, g.foot + 0.14, z + 0.14).face(a, a + s, g.foot + H - 0.14, g.foot + H, z + 0.14); }
    }
    if (!fine) return;
    p.ink(wood).box(g.x - 0.06, g.x + 0.06, g.foot, top, back, back + 0.12, "bud").box(l, r, spring - 0.06, spring + 0.06, back, back + 0.12, "blr").face(l, l + 0.12, g.foot, spring, back + 0.04).face(r - 0.12, r, g.foot, spring, back + 0.04);
    if (g.bars) {
      p.ink(iron, M.iron, { line: 1 });
      const n = max(3, round(g.w / 0.42)), Z = z + 0.16;
      for (let k = 0; k <= n; k++) { const x = l + 0.05 + ((g.w - 0.1) * k) / n; p.box(x - 0.035, x + 0.035, g.foot - 0.1, spring + (g.rise ?? 0) * 0.5, Z - 0.035, Z + 0.035, "bud"); }
      for (const t of [0.02, 0.5, 0.98]) { const y = g.foot + (g.h + (g.rise ?? 0) * 0.5) * t; p.box(l - 0.12, r + 0.12, y - 0.045, y + 0.045, Z - 0.05, Z + 0.05, "b"); }
    }
  });
}
/** An iron balcony on scrolled brackets in front of a wall at z. Its floor is at y. */
export function ironBalcony(p: Press, x: number, y: number, z: number, w: number, out: number, d: Level, floor: string = C.stone, iron: string = C.ink) {
  const l = x - w / 2, r = x + w / 2;
  p.ink(floor, M.block).box(l, r, y - 0.24, y, z, z + out, "b");
  if (!d) return;
  p.ink(iron, M.iron);
  const h = 1.15, Z = z + out - 0.08;
  p.box(l, r, y + h - 0.08, y + h, Z - 0.05, Z + 0.05, "").box(l, l + 0.1, y + h - 0.08, y + h, z, Z, "fb").box(r - 0.1, r, y + h - 0.08, y + h, z, Z, "fb");
  if (d < 2) { p.ink(iron, M.jali, { phase: 30 }).face(l, r, y, y + h, Z); return; }
  p.ink(iron, M.iron, { line: 1 });
  const n = max(4, round(w / 0.42));
  // Bars with a belly, as in Seville.
  const bar = (ax: number, az: number, ox: number, oz: number) => { const line: Pt[] = [[0, 0], [0.17, h * 0.34], [0, h]]; for (let k = 0; k < 2; k++) { const [a, b] = line[k]!, [c, e] = line[k + 1]!; p.rod(ax + ox * a, y + b, az + oz * a, ax + ox * c, y + e, az + oz * c, 0.034); } };
  for (let k = 0; k <= n; k++) bar(l + 0.05 + ((w - 0.1) * k) / n, Z, 0, 1);
  const m = max(1, round(out / 0.5)); for (let k = 0; k < m; k++) for (const e of [-1, 1]) bar(e < 0 ? l + 0.05 : r - 0.05, z + 0.1 + ((out - 0.2) * k) / m, e, 0);
  for (const e of [-1, 1]) { const X = x + e * (w / 2 - 0.35); tube(p, [X, y - 1.1, z + 0.05], [X, y - 0.5, z + out * 0.45], 0.05, 0.05, 4, false); tube(p, [X, y - 0.5, z + out * 0.45], [X, y - 0.24, z + out * 0.86], 0.05, 0.05, 4, false); }
}
