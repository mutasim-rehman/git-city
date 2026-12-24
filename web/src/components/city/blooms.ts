/** Leafy clumps and open flowers for beds, pots, vines and window boxes. Each fills a unit ball. */
import * as T from "three";

class Leaves {
  private pos: number[] = [];
  private nor: number[] = [];
  private rgb: number[] = [];
  private put(p: T.Vector3, n: T.Vector3, light: number) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.rgb.push(light, light, light);
  }
  /** One pointed blade from root to tip, folded a little along its middle. */
  blade(root: T.Vector3, tip: T.Vector3, side: T.Vector3, face: T.Vector3, wide: number, dark: number, light: number) {
    const belly = root.clone().lerp(tip, 0.45).addScaledVector(face, wide * 0.34),
      a = belly.clone().addScaledVector(side, wide),
      b = belly.clone().addScaledVector(side, -wide);
    for (const [p, l] of [[root, dark], [a, (dark + light) / 2], [tip, light], [root, dark], [tip, light], [b, (dark + light) / 2]] as const) this.put(p, face, l);
    return this;
  }
  core(radius: number, light: number) {
    const g = new T.IcosahedronGeometry(radius, 0),
      p = g.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      this.put(v, v.clone().normalize(), light);
    }
    g.dispose();
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    return g;
  }
}

/** A round tuft of broad leaves: dark inside, bright at the tips. */
export function leafClump() {
  const out = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    kit = new Leaves().core(0.34, 0.42);
  const n = 34;
  for (let i = 0; i < n; i++) {
    const h = 1 - ((i + 0.5) / n) * 1.55,
      a = i * 2.39996,
      d = Math.sqrt(1 - h * h),
      wild = Math.sin(i * 7.3);
    out.set(Math.cos(a) * d, h, Math.sin(a) * d);
    side.crossVectors(up, out).normalize().applyAxisAngle(out, 0.5 * wild);
    const tip = out.clone().multiplyScalar(0.52 + 0.05 * wild);
    // Tips droop outside and stand up on top.
    tip.y += h > 0.5 ? 0.05 : -0.09;
    kit.blade(out.clone().multiplyScalar(0.2), tip, side, out.clone(), 0.145 + 0.02 * wild, 0.5 + 0.12 * h, 1.08 + 0.3 * h);
  }
  return kit.geometry();
}

/** An open flower seen from above: two rings of petals round a dark eye. */
export function bloom() {
  const kit = new Leaves();
  for (const [count, reach, lift, wide, light] of [[6, 0.52, 0.02, 0.19, 1], [5, 0.34, 0.2, 0.15, 1.28]] as const)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + lift * 4,
        way = new T.Vector3(Math.cos(a), 0, Math.sin(a)),
        side = new T.Vector3(-way.z, 0, way.x);
      kit.blade(new T.Vector3(0, -0.06, 0), way.clone().multiplyScalar(reach).setY(lift), side, way.clone().multiplyScalar(0.45).setY(1).normalize(), wide, 0.62, light);
    }
  return kit.core(0.13, 0.5).geometry();
}

/** Leaves have no back: light both sides like the outside of the tuft. */
export function keepNormals(shader: T.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal=normalize(vNormal);");
}
