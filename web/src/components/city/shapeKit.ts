/** Builds one coloured mesh out of simple solids. Used for garages, rooms and their furniture. */
import * as T from "three";

type V3 = [number, number, number];
const frame = new T.Object3D(),
  normal = new T.Matrix3(),
  p = new T.Vector3(),
  n = new T.Vector3(),
  tint = new T.Color();

export class Kit {
  private pos: number[] = [];
  private nor: number[] = [];
  private rgb: number[] = [];
  private base = new T.Matrix4();
  /** A second mesh, usually the lit parts, that is moved along with this one. */
  constructor(private twin?: Kit) {}
  /** Everything added inside `build` is moved and turned as one. */
  at(x: number, y: number, z: number, yaw: number, build: () => void) {
    const old = this.base.clone(),
      also = this.twin?.base.clone();
    frame.position.set(x, y, z);
    frame.rotation.set(0, yaw, 0);
    frame.scale.setScalar(1);
    frame.updateMatrix();
    this.base.multiply(frame.matrix);
    this.twin?.base.multiply(frame.matrix);
    build();
    this.base.copy(old);
    if (also) this.twin!.base.copy(also);
    return this;
  }
  add(g: T.BufferGeometry, at: V3, size: V3, color: string, turn: V3 = [0, 0, 0]) {
    frame.position.set(...at);
    frame.rotation.set(...turn, "YXZ");
    frame.scale.set(...size);
    frame.updateMatrix();
    const m = frame.matrix.clone().premultiply(this.base);
    normal.getNormalMatrix(m);
    const src = g.index ? g.toNonIndexed() : g;
    const a = src.getAttribute("position"),
      b = src.getAttribute("normal");
    tint.set(color);
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(m);
      n.fromBufferAttribute(b, i).applyMatrix3(normal).normalize();
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.rgb.push(tint.r, tint.g, tint.b);
    }
    if (src !== g) src.dispose();
    return this;
  }
  box(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(cube(), at, size, color, turn);
  }
  /** Upright cylinder: size is width, height, depth. */
  tube(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(cylinder(), at, size, color, turn);
  }
  cone(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(point(), at, size, color, turn);
  }
  ball(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(round(), at, size, color, turn);
  }
  leaf(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(clump(), at, size, color, turn);
  }
  /** A tyre lying flat unless turned. */
  ring(at: V3, size: V3, color: string, turn?: V3) {
    return this.add(tyre(), at, size, color, turn);
  }
  /** A flat outline in x and y, pushed out along z. */
  slab(outline: [number, number][], from: number, to: number, color: string) {
    const area = outline.reduce((s, [x, y], i) => {
      const [u, v] = outline[(i + 1) % outline.length];
      return s + x * v - u * y;
    }, 0);
    const o = area < 0 ? [...outline].reverse() : outline;
    const g = new T.ExtrudeGeometry(new T.Shape(o.map(([x, y]) => new T.Vector2(x, y))), { depth: to - from, bevelEnabled: false });
    this.add(g, [0, 0, from], [1, 1, 1], color);
    g.dispose();
    return this;
  }
  /** A pot plant, about `s` metres tall. */
  plant(at: V3, s: number, pot: string, leaf = "#6fb14a", flower?: string) {
    const [x, y, z] = at;
    this.tube([x, y + 0.18 * s, z], [0.42 * s, 0.36 * s, 0.42 * s], pot);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        r = 0.17 * s;
      this.leaf([x + r * Math.cos(a), y + (0.5 + 0.09 * i) * s, z + r * Math.sin(a)], [0.42 * s, 0.4 * s, 0.42 * s], i % 2 ? leaf : "#8cc152", [0, a, 0.3]);
    }
    if (flower) for (let i = 0; i < 5; i++) this.ball([x + 0.26 * s * Math.cos(i * 1.9), y + (0.7 + 0.08 * i) * s, z + 0.26 * s * Math.sin(i * 1.9)], [0.12 * s, 0.12 * s, 0.12 * s], flower);
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.computeBoundingSphere();
    return g;
  }
  get empty() {
    return !this.pos.length;
  }
}

const once = <G,>(make: () => G) => {
  let g: G | null = null;
  return () => (g ??= make());
};
const cube = once(() => new T.BoxGeometry()),
  cylinder = once(() => new T.CylinderGeometry(0.5, 0.5, 1, 14)),
  point = once(() => new T.ConeGeometry(0.5, 1, 14)),
  round = once(() => new T.SphereGeometry(0.5, 14, 10)),
  clump = once(() => new T.IcosahedronGeometry(0.5, 1)),
  tyre = once(() => new T.TorusGeometry(0.36, 0.14, 8, 18).rotateX(Math.PI / 2));
