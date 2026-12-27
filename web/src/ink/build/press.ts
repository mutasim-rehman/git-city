/**
 * The press: writes solid shapes into one compact mesh. It knows nothing about
 * the browser, so it runs in a worker. Local axes on a wall: x runs along it,
 * y is up and z points out towards the street.
 */

/** What a surface is made of. The masonry shader draws each one its own way. */
export const M = {
  paint: 0, brick: 1, block: 2, plaster: 3, slat: 4, jali: 5, glass: 6, room: 7, cloth: 8,
  roof: 9, tin: 10, panes: 11, plank: 12, ring: 13, goods: 14, leaf: 15, paving: 16, iron: 17, lamp: 18, panesPlaster: 19, panesBlock: 20,
  // Ground. The masonry shader treats 21 and up as things to walk or drive on.
  road: 21, mark: 22, kerb: 23, lawn: 24, yard: 25, earth: 26, rail: 27,
  // Tower walls seen from a distance: arches, windows and shadows are drawn on one flat sheet.
  stack: 28, stackPlaster: 29, stackBlock: 30,
  water: 31, bloom: 32,
  // Living rock. The paint is what grows on its ledges, the phase how much of it (0 to 255).
  rock: 33,
  // A slab of a cliff. The paint is its own, the pattern runs across and up its face, the phase tells slabs apart.
  crag: 34,
  // Things found indoors. Only the paint for rooms knows them, see indoors.ts.
  tile: 40, books: 41, rug: 42, screen: 43, rack: 44, chalk: 45, paper: 46,
} as const;
export type Matter = (typeof M)[keyof typeof M];
export type Pt = [number, number];
type Pen = { hollow?: number; glow?: number; phase?: number; line?: number };

/** Cuts any simple outline into triangles by snipping off its corners one at a time. */
function snip(o: Pt[]): [number, number, number][] {
  const turn = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let area = 0;
  o.forEach(([x, y], i) => { const [u, v] = o[(i + 1) % o.length]!; area += x * v - u * y; });
  const left = o.map((_, i) => i), out: [number, number, number][] = [];
  if (area < 0) left.reverse();
  while (left.length > 3) {
    const n = left.length;
    let cut = -1;
    for (let i = 0; i < n && cut < 0; i++) {
      const a = o[left[(i + n - 1) % n]!]!, b = o[left[i]!]!, c = o[left[(i + 1) % n]!]!;
      if (turn(a, b, c) <= 1e-9) continue;
      if (left.every((j) => { const q = o[j]!; return q === a || q === b || q === c || !(turn(a, b, q) >= 0 && turn(b, c, q) >= 0 && turn(c, a, q) >= 0); })) cut = i;
    }
    // Three points in a line leave nothing to cut: drop one of them.
    const i = cut < 0 ? 0 : cut;
    if (cut >= 0) out.push([left[(i + n - 1) % n]!, left[i]!, left[(i + 1) % n]!]);
    left.splice(i, 1);
  }
  out.push([left[0]!, left[1]!, left[2]!]);
  return out;
}

const hex = new Map<string, number>();
const rgbOf = (c: string) => {
  let v = hex.get(c);
  if (v === undefined) hex.set(c, (v = parseInt(c.slice(1), 16)));
  return v;
};

/** A lamp: x, the height of the floor under it, z, how far its light reaches, how strong it is, and which colour (listed in lamplight.ts). */
export type Lamp = [number, number, number, number, number, number];

/** Positions are whole centimetres from `centre`; pattern positions are 1/256ths. 24 bytes a point. */
export type Printed = {
  position: Int16Array; normal: Int8Array; tint: Uint8Array; pen: Uint8Array; uv: Int16Array; index: Uint32Array | Uint16Array;
  centre: [number, number, number];
  lamps: Lamp[];
  /** For the inside of a home: the room each point belongs to, counted from 1 over all homes. */
  cell?: boolean;
  /** Exact local bounds in centimetres after packing, ready for the render thread. */
  bounds?: [number, number, number, number, number, number];
};
/**
 * The game bends the city a little, point by point, so a long flat piece cuts the corner while a finely
 * divided one follows the curve. A wall 17 long strays by up to 14 centimetres and swallows the paint on it.
 * Six keeps that under 2, which matters only close up.
 */
export const PIECE = [17, 11, 6] as const;

export class Press {
  n = 0;
  f = 0;
  /** Longest piece before it is cut in two. */
  piece: number = PIECE[0];
  /** Room of whatever is drawn next (see Printed.cell). It is only kept if it was ever set. */
  cell = 0;
  private cells: Uint16Array | null = null;
  /** Lamps that belong to this piece. They light the ground after dark. */
  readonly lamps: Lamp[] = [];
  private position = new Float32Array(3 << 13);
  private normal = new Int8Array(4 << 13);
  private tint = new Uint8Array(4 << 13);
  private pen = new Uint8Array(4 << 13);
  private uv = new Float32Array(2 << 13);
  private index = new Uint32Array(3 << 13);
  private ox = 0; private oy = 0; private oz = 0; private c = 1; private s = 0;
  private rgb = 0xffffff; private mat = 0; private hollow = 0; private glow = 0; private phase = 0; private line = 2;

  /** Choose the paint, the material and how it takes light. */
  ink(color: string, mat: Matter = M.paint, o: Pen = {}) {
    this.rgb = rgbOf(color);
    this.mat = mat;
    this.hollow = Math.round((o.hollow ?? 0) * 255);
    this.glow = Math.round((o.glow ?? 0) * 255);
    this.phase = (o.phase ?? 0) & 255;
    this.line = o.line ?? 2;
    return this;
  }
  /** Everything drawn inside `make` is moved and turned as one. */
  at(x: number, y: number, z: number, yaw: number, make: () => void) {
    const { ox, oy, oz, c, s } = this;
    this.ox = ox + c * x + s * z;
    this.oy = oy + y;
    this.oz = oz - s * x + c * z;
    const C = Math.cos(yaw), S = Math.sin(yaw);
    this.c = c * C - s * S;
    this.s = s * C + c * S;
    // Even if a drawing fails halfway, the next one starts from the right place.
    try { make(); }
    finally { this.ox = ox; this.oy = oy; this.oz = oz; this.c = c; this.s = s; }
    return this;
  }
  /** Where a local point ends up, for things kept outside this mesh. */
  spot(x: number, y: number, z: number): [number, number, number] {
    return [this.ox + this.c * x + this.s * z, this.oy + y, this.oz - this.s * x + this.c * z];
  }
  get yaw() {
    return Math.atan2(this.s, this.c);
  }
  /** A pool of lamplight on the floor at this point. */
  shine(x: number, y: number, z: number, reach = 9, power = 1, hue = 0) {
    const [X, Y, Z] = this.spot(x, y, z);
    this.lamps.push([X, Y, Z, reach, power, hue]);
    return this;
  }
  private room(points: number, tris: number) {
    if ((this.n + points) * 3 > this.position.length) {
      const wide = <A extends Float32Array | Int8Array | Uint8Array>(a: A) => {
        const b = new (a.constructor as new (n: number) => A)(a.length * 2);
        b.set(a);
        return b;
      };
      this.position = wide(this.position); this.normal = wide(this.normal); this.tint = wide(this.tint);
      this.pen = wide(this.pen); this.uv = wide(this.uv);
    }
    if ((this.f + tris) * 3 > this.index.length) {
      const b = new Uint32Array(this.index.length * 2);
      b.set(this.index);
      this.index = b;
    }
  }
  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0, hollow = this.hollow) {
    const i = this.n++, a = i * 3, b = i * 4, { c, s, rgb } = this;
    this.position[a] = this.ox + c * x + s * z;
    this.position[a + 1] = this.oy + y;
    this.position[a + 2] = this.oz - s * x + c * z;
    this.normal[b] = (c * nx + s * nz) * 127;
    this.normal[b + 1] = ny * 127;
    this.normal[b + 2] = (c * nz - s * nx) * 127;
    this.tint[b] = rgb >> 16; this.tint[b + 1] = (rgb >> 8) & 255; this.tint[b + 2] = rgb & 255; this.tint[b + 3] = this.glow;
    this.pen[b] = this.mat; this.pen[b + 1] = hollow; this.pen[b + 2] = this.phase; this.pen[b + 3] = this.line;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    if (this.cell) {
      if (!this.cells || i >= this.cells.length) { const b = new Uint16Array(this.position.length / 3); if (this.cells) b.set(this.cells); this.cells = b; }
      this.cells[i] = this.cell;
    }
    return i;
  }
  private tri(a: number, b: number, c: number) {
    const i = this.f++ * 3;
    this.index[i] = a; this.index[i + 1] = b; this.index[i + 2] = c;
  }
  /** Four corners, anticlockwise when seen from the front. `h` sets hollow at the first and last pair. */
  quad(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, uv?: number[], h?: [number, number]) {
    let nx = (by - ay) * (dz - az) - (bz - az) * (dy - ay), ny = (bz - az) * (dx - ax) - (bx - ax) * (dz - az), nz = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) {
      nx = (cy - by) * (dz - bz) - (cz - bz) * (dy - by); ny = (cz - bz) * (dx - bx) - (cx - bx) * (dz - bz); nz = (cx - bx) * (dy - by) - (cy - by) * (dx - bx);
      l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) return this;
    }
    nx /= l; ny /= l; nz /= l;
    this.room(4, 2);
    const lo = h ? h[0] * 255 : this.hollow, hi = h ? h[1] * 255 : this.hollow;
    const k = this.point(ax, ay, az, nx, ny, nz, uv?.[0], uv?.[1], lo);
    this.point(bx, by, bz, nx, ny, nz, uv?.[2], uv?.[3], lo);
    this.point(cx, cy, cz, nx, ny, nz, uv?.[4], uv?.[5], hi);
    this.point(dx, dy, dz, nx, ny, nz, uv?.[6], uv?.[7], hi);
    this.tri(k, k + 1, k + 2);
    this.tri(k, k + 2, k + 3);
    return this;
  }
  /** Into how many pieces something this long is cut. */
  cuts(long: number) { return Math.max(1, Math.ceil(long / this.piece)); }
  /** Upright rectangle facing +z. */
  face(x0: number, x1: number, y0: number, y1: number, z: number, uv?: number[], h?: [number, number]) {
    const n = this.cuts(x1 - x0);
    if (n <= 1 || uv) return this.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, uv, h);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      this.quad(a, y0, z, b, y0, z, b, y1, z, a, y1, z, undefined, h);
    }
    return this;
  }
  /** Flat rectangle facing up, or down with `under`. */
  slab(x0: number, x1: number, z0: number, z1: number, y: number, under = false) {
    const n = this.cuts(x1 - x0), m = this.cuts(z1 - z0);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, p = z0 + ((z1 - z0) * j) / m, q = z0 + ((z1 - z0) * (j + 1)) / m;
        if (under) this.quad(a, y, p, b, y, p, b, y, q, a, y, q);
        else this.quad(a, y, q, b, y, q, b, y, p, a, y, p);
      }
    return this;
  }
  /** Solid box. `skip` names hidden sides: l r u d f b. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "b") {
    const n = this.cuts(x1 - x0), m = this.cuts(z1 - z0);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      if (!skip.includes("f")) this.quad(a, y0, z1, b, y0, z1, b, y1, z1, a, y1, z1);
      if (!skip.includes("b")) this.quad(b, y0, z0, a, y0, z0, a, y1, z0, b, y1, z0);
    }
    for (let j = 0; j < m; j++) {
      const p = z0 + ((z1 - z0) * j) / m, q = z0 + ((z1 - z0) * (j + 1)) / m;
      if (!skip.includes("l")) this.quad(x0, y0, p, x0, y0, q, x0, y1, q, x0, y1, p);
      if (!skip.includes("r")) this.quad(x1, y0, q, x1, y0, p, x1, y1, p, x1, y1, q);
      for (let i = 0; i < n; i++) {
        const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
        if (!skip.includes("u")) this.quad(a, y1, q, b, y1, q, b, y1, p, a, y1, p);
        if (!skip.includes("d")) this.quad(a, y0, p, b, y0, p, b, y0, q, a, y0, q);
      }
    }
    return this;
  }
  /** A ledge round a rectangle: x half-width, z half-depth, pushed out by `out`. */
  course(hx: number, hz: number, y0: number, y1: number, out: number, under = true) {
    const X = hx + out, Z = hz + out;
    for (const [w, d, yaw] of [[X, Z, 0], [Z, X, Math.PI / 2], [X, Z, Math.PI], [Z, X, -Math.PI / 2]] as const)
      this.at(0, 0, 0, yaw, () => {
        const n = this.cuts(2 * w);
        for (let i = 0; i < n; i++) {
          const a = -w + (2 * w * i) / n, b = -w + (2 * w * (i + 1)) / n, ka = i ? a : a + out, kb = i < n - 1 ? b : b - out;
          this.quad(a, y0, d, b, y0, d, b, y1, d, a, y1, d);
          this.quad(a, y1, d, b, y1, d, kb, y1, d - out, ka, y1, d - out);
          if (under) this.quad(ka, y0, d - out, kb, y0, d - out, b, y0, d, a, y0, d);
        }
      });
    return this;
  }
  /** A flat outline pushed out along z. Give points anticlockwise. Only shapes a fan can fill. */
  plate(o: Pt[], z0: number, z1: number, back = false, cx?: number, cy?: number) {
    const n = o.length, mx = cx ?? o.reduce((s, p) => s + p[0], 0) / n, my = cy ?? o.reduce((s, p) => s + p[1], 0) / n;
    this.room(n * 2 + 2, n * 2);
    const k = this.point(mx, my, z1, 0, 0, 1);
    for (const [x, y] of o) this.point(x, y, z1, 0, 0, 1);
    for (let i = 0; i < n; i++) this.tri(k, k + 1 + i, k + 1 + ((i + 1) % n));
    if (back) {
      const j = this.point(mx, my, z0, 0, 0, -1);
      for (const [x, y] of o) this.point(x, y, z0, 0, 0, -1);
      for (let i = 0; i < n; i++) this.tri(j, j + 1 + ((i + 1) % n), j + 1 + i);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = o[i]!, [c, d] = o[(i + 1) % n]!;
      this.quad(a, b, z0, c, d, z0, c, d, z1, a, b, z1);
    }
    return this;
  }
  /** A flat shape cut from paper. Its outline may turn inwards. */
  flat(o: Pt[], z: number) {
    const k = this.n, faces = snip(o);
    this.room(o.length, faces.length);
    for (const [x, y] of o) this.point(x, y, z, 0, 0, 1);
    for (const [a, b, c] of faces) this.tri(k + a, k + b, k + c);
    return this;
  }
  /** A flat strip between two outlines on the plane z, the first one lower. Pieces share points. */
  ribbon(a: Pt[], b: Pt[], z: number, run?: number[]) {
    const n = a.length, k = this.n;
    this.room(n * 2, n * 2);
    for (let i = 0; i < n; i++) {
      this.point(a[i]![0], a[i]![1], z, 0, 0, 1, run?.[i], 0);
      this.point(b[i]![0], b[i]![1], z, 0, 0, 1, run?.[i], 1);
    }
    for (let i = 0; i < n - 1; i++) {
      const j = k + i * 2;
      this.tri(j, j + 2, j + 3);
      this.tri(j, j + 3, j + 1);
    }
    return this;
  }
  /** The inside of an opening: an outline swept from z1 back to z0, facing inwards. */
  sleeve(line: Pt[], z0: number, z1: number) {
    const n = line.length, k = this.n;
    this.room(n * 2, n * 2);
    for (let i = 0; i < n; i++) {
      const [ax, ay] = line[Math.max(0, i - 1)]!, [bx, by] = line[Math.min(n - 1, i + 1)]!, l = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (by - ay) / l, ny = -(bx - ax) / l;
      this.point(line[i]![0], line[i]![1], z1, nx, ny, 0);
      this.point(line[i]![0], line[i]![1], z0, nx, ny, 0);
    }
    for (let i = 0; i < n - 1; i++) {
      const j = k + i * 2;
      this.tri(j, j + 1, j + 3);
      this.tri(j, j + 3, j + 2);
    }
    return this;
  }
  /** Turned work: columns, domes and finials. The profile runs upwards as [radius, height]. */
  lathe(profile: Pt[], x: number, y: number, z: number, sides = 10, smooth = true, from = 0, sweep = Math.PI * 2) {
    const m = profile.length, k = this.n;
    if (smooth) {
      this.room((sides + 1) * m, sides * m * 2);
      for (let i = 0; i <= sides; i++) {
        const a = from + (sweep * i) / sides, c = Math.sin(a), s = Math.cos(a);
        for (let j = 0; j < m; j++) {
          const [r0, h0] = profile[Math.max(0, j - 1)]!, [r1, h1] = profile[Math.min(m - 1, j + 1)]!, l = Math.hypot(r1 - r0, h1 - h0) || 1;
          const out = (h1 - h0) / l, up = (r0 - r1) / l;
          this.point(x + c * profile[j]![0], y + profile[j]![1], z + s * profile[j]![0], c * out, up, s * out, (i / sides) * 8, profile[j]![1]);
        }
      }
      for (let i = 0; i < sides; i++) for (let j = 0; j < m - 1; j++) {
        const a = k + i * m + j, b = a + m;
        this.tri(a, b, b + 1);
        this.tri(a, b + 1, a + 1);
      }
      return this;
    }
    for (let i = 0; i < sides; i++) {
      const a = from + (sweep * i) / sides, b = from + (sweep * (i + 1)) / sides, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
      for (let j = 0; j < m - 1; j++) {
        const [r, h] = profile[j]!, [R, H] = profile[j + 1]!;
        this.quad(x + sa * r, y + h, z + ca * r, x + sb * r, y + h, z + cb * r, x + sb * R, y + H, z + cb * R, x + sa * R, y + H, z + ca * R, [i, h, i + 1, h, i + 1, H, i, H]);
      }
    }
    return this;
  }
  /** A square-section rod between two points. */
  rod(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) {
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    let ux = dz, uz = -dx;
    const uy = 0;
    const ul = Math.hypot(ux, uz);
    if (ul < 0.05) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, b = a + Math.PI / 2, ca = Math.cos(a) * r, sa = Math.sin(a) * r, cb = Math.cos(b) * r, sb = Math.sin(b) * r;
      this.quad(ax + ux * ca + vx * sa, ay + uy * ca + vy * sa, az + uz * ca + vz * sa, ax + ux * cb + vx * sb, ay + uy * cb + vy * sb, az + uz * cb + vz * sb,
        bx + ux * cb + vx * sb, by + uy * cb + vy * sb, bz + uz * cb + vz * sb, bx + ux * ca + vx * sa, by + uy * ca + vy * sa, bz + uz * ca + vz * sa);
    }
    return this;
  }
  done(): Printed {
    const { n, position: a } = this, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n * 3; i++) { const v = a[i]!, k = i % 3; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v; }
    const centre = lo.map((v, k) => (n ? Math.round((v + hi[k]!) / 2) : 0)) as [number, number, number];
    const position = new Int16Array(n * 4), uv = new Int16Array(n * 2);
    // Use the fourth short in the aligned position stride for the room light index.
    // SEATS * residences fits in a signed short. No extra vertex stream or conversion callback.
    const cells = this.cells;
    let xmin = 32767, ymin = 32767, zmin = 32767, xmax = -32768, ymax = -32768, zmax = -32768;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      position[j] = Math.round((a[i * 3]! - centre[0]) * 100);
      position[j+1] = Math.round((a[i * 3+1]! - centre[1]) * 100);
      position[j+2] = Math.round((a[i * 3+2]! - centre[2]) * 100);
      if (cells) position[j+3] = cells[i] ?? 0;
      const x = position[j]!, y = position[j+1]!, z = position[j+2]!;
      xmin = Math.min(xmin,x); ymin = Math.min(ymin,y); zmin = Math.min(zmin,z);
      xmax = Math.max(xmax,x); ymax = Math.max(ymax,y); zmax = Math.max(zmax,z);
    }
    for (let i = 0; i < n * 2; i++) uv[i] = Math.max(-32767, Math.min(32767, Math.round(this.uv[i]! * 256)));
    const index = this.index.subarray(0, this.f * 3);
    return { position, uv, centre, lamps: this.lamps, normal: this.normal.slice(0, n * 4), tint: this.tint.slice(0, n * 4), pen: this.pen.slice(0, n * 4), index: n < 65536 ? Uint16Array.from(index) : index.slice(), cell: !!cells, bounds: n ? [xmin,ymin,zmin,xmax,ymax,zmax] : undefined };
  }
}

/* ---- openings ---- */
export type Arch = "flat" | "round" | "point" | "cusp" | "ogee" | "segment";
/** The head of an opening, from the left springing to the right one. */
export function archLine(kind: Arch, x: number, spring: number, w: number, rise: number, n = 6): Pt[] {
  const h = w / 2, out: Pt[] = [];
  if (kind === "flat" || rise < 0.02) return [[x - h, spring], [x + h, spring]];
  if (kind === "round" || kind === "segment") {
    const m = n + 2;
    for (let i = 0; i <= m; i++) {
      const a = Math.PI * (1 - i / m);
      out.push([x + h * Math.cos(a), spring + rise * Math.sin(a)]);
    }
    return out;
  }
  // Two arcs that meet at the tip. Their centres sit on the springing line.
  const c = (rise * rise - h * h) / (2 * h), R = h + c, end = Math.atan2(rise, c);
  const left: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (end * i) / n;
    left.push([c - R * Math.cos(a), R * Math.sin(a)]);
  }
  if (kind === "ogee") {
    // The last stretch swings back up into a leaf tip.
    for (let i = 0; i <= n; i++) {
      const t = i / n, k = Math.max(0, (t - 0.55) / 0.45);
      left[i]![1] = left[i]![1] * (1 - 0.1 * Math.sin(Math.PI * Math.min(1, k))) + rise * 0.16 * k ** 3;
    }
  }
  if (kind === "cusp") {
    // Scalloped edge: small arcs that push outwards between points of the arch.
    const foils = 4, lace: Pt[] = [];
    for (let j = 0; j < foils; j++) {
      const at = (t: number): Pt => { const a = end * t; return [c - R * Math.cos(a), R * Math.sin(a)]; };
      const [ax, ay] = at(j / foils), [bx, by] = at((j + 1) / foils), lx = by - ay, ly = ax - bx;
      for (let k = 0; k < 4; k++) {
        const t = k / 4, push = 0.42 * Math.sin(Math.PI * t);
        lace.push([ax + (bx - ax) * t - lx * push, ay + (by - ay) * t - ly * push]);
      }
    }
    lace.push([0, rise]);
    let far = -h;
    for (const p of lace) { p[0] = Math.min(0, Math.max(far, p[0])); far = p[0]; }
    left.splice(0, left.length, ...lace);
  }
  for (const [a, b] of left) out.push([x + a, spring + b]);
  for (let i = left.length - 2; i >= 0; i--) out.push([x - left[i]![0], spring + left[i]![1]]);
  return out;
}
export type Hole = { x: number; w: number; foot: number; head: Pt[] };
export const hole = (kind: Arch, x: number, w: number, foot: number, spring: number, rise: number, n?: number): Hole => ({ x, w, foot, head: archLine(kind, x, spring, w, rise, n) });

/** A strip of wall with openings cut through it. */
export function wall(p: Press, x0: number, x1: number, y0: number, y1: number, holes: Hole[], z = 0) {
  let at = x0;
  for (const h of holes) {
    const l = h.x - h.w / 2, r = h.x + h.w / 2;
    if (l > at + 1e-4) p.face(at, l, y0, y1, z);
    if (h.foot > y0 + 1e-3) p.face(l, r, y0, h.foot, z);
    p.ribbon(h.head, h.head.map(([x]) => [x, y1]), z);
    at = r;
  }
  if (x1 > at + 1e-4) p.face(at, x1, y0, y1, z);
}
/** The thickness of the wall seen inside an opening. */
export function reveal(p: Press, h: Hole, z0: number, z1: number, sill = true) {
  const l = h.x - h.w / 2, r = h.x + h.w / 2;
  p.sleeve([[l, h.foot], ...h.head, [r, h.foot]], z0, z1);
  if (sill) p.quad(l, h.foot, z1, r, h.foot, z1, r, h.foot, z0, l, h.foot, z0);
}
/** A raised band that follows the head of an opening. Joints are drawn by the shader. */
export function hood(p: Press, h: Hole, t: number, z0: number, z1: number, legs = 0, edge = true) {
  const n = h.head.length, line: Pt[] = legs ? [[h.head[0]![0], h.head[0]![1] - legs], ...h.head, [h.head[n - 1]![0], h.head[n - 1]![1] - legs]] : h.head;
  const m = line.length, over: Pt[] = line.map(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)]!, [bx, by] = line[Math.min(m - 1, i + 1)]!, l = Math.hypot(bx - ax, by - ay) || 1;
    // Points at the tip move further, so the band keeps its width.
    const nx = -(by - ay) / l, ny = (bx - ax) / l, k = i === (m - 1) / 2 ? 1.25 : 1;
    return [x + nx * t * k, y + ny * t * k];
  });
  const run = [0];
  for (let i = 1; i < m; i++) run.push(run[i - 1]! + Math.hypot(over[i]![0] - over[i - 1]![0], over[i]![1] - over[i - 1]![1]) / 0.42);
  p.ribbon(line, over, z1, run);
  // The outer edge of the band faces away from the opening.
  if (edge) p.sleeve([...over].reverse(), z0, z1);
}
