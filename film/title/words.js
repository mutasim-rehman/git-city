// Lines of type that belong to the world: words in the sky beside the star, and words painted on a road.
// The outlines come from film/title/letters.json (see letters.py). One unit is half a metre.
const { set, clamp } = await import("./build.js" + new URL(import.meta.url).search);

const CUT = "w650";
const KERN = { AS: -0.02, TY: -0.06, "RY": -0.04, "Y.": -0.12, AD: -0.02, LE: 0, "OA": -0.03, "RO": -0.01 };
const shapes = (T, l, high) => l.g.parts.map((p) => { const s = new T.Shape(p.line.map(([x, y]) => new T.Vector2(x * high, y * high))); s.holes = p.holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x * high, y * high)))); return s; });

/**
 * Words in the sky with the star between them. The star's light runs outwards over the letters, and they stay lit.
 * `lit(t)` is how far the light has come, 0 to 1. Towers in front of the letters hide them, as they hide the star.
 * Sizes are in pixels of a picture 1920 wide.
 */
export function starWords(k, { left, right, camera, lit, high = 46, gap = 190, track = 0.3, deep = 1500 }) {
  const { T } = k, S = new T.Vector3(0, 0.3584, -0.9336).normalize(), u = { reach: { value: 0 }, wide: { value: 1 } };
  return { kind: "object",
    make: () => {
      const o = new T.Group(), a = set(CUT, left, high, track, KERN, 0.72), b = set(CUT, right, high, track, KERN, 0.72);
      const m = new T.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
        vertexShader: "varying vec2 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=position.xy;gl_Position=projectionMatrix*viewMatrix*p;}",
        fragmentShader: `varying vec2 at;uniform float reach,wide;
          void main(){
            float d=abs(at.x)/wide,on=1.-smoothstep(reach-.16,reach,d),front=on*smoothstep(reach-.42,reach-.12,d)*(1.-smoothstep(1.05,1.25,reach));
            vec3 hue=mix(vec3(1.,.965,.86),vec3(.96,.95,.92),smoothstep(.4,1.,d));
            gl_FragColor=vec4(hue*(.92-.03*d+.45*front),on);
          }` });
      for (const [line, way] of [[a, -1], [b, 1]]) {
        const list = line.flatMap((l) => shapes(T, l, line.high).map((s) => { const g = new T.ShapeGeometry(s); g.translate(l.x + way * (gap / 2 + line.wide / 2), -line.high / 2, 0); return g; }));
        for (const g of list) { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 1150; o.add(q); }
      }
      u.wide.value = gap / 2 + Math.max(a.wide, b.wide);
      return o;
    },
    every: (o, t) => {
      const f = camera(t), eye = new T.Vector3(...f.eye), z = new T.Vector3(...f.at).sub(eye).normalize(), x = new T.Vector3().crossVectors(z, new T.Vector3(0, 1, 0)).normalize(), y = new T.Vector3().crossVectors(x, z), q = clamp(lit(t));
      // Square to the lens, with the star exactly in the gap.
      o.position.copy(S).multiplyScalar(deep / S.dot(z)).add(eye);
      o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z.clone().negate()));
      o.scale.setScalar((36 / f.mm) * (deep / 1920));
      o.visible = q > 0; u.reach.value = 0.1 + 1.3 * q;
    } };
}

/**
 * Words painted on the road, in the paint the game uses for its zebra crossings, so lamps, rain and wear treat them alike.
 * `line` is a row of points [x, z] the words follow from left to right. `high` is the height of the capitals in units.
 * `lamp(x, z, t)` is how much lamplight falls on a letter, 0 to 1: road paint shines back when headlamps reach it.
 */
export function roadWords(k, { text, line, high, lamp, track = 0.24, y = 0.12, hue = "#f4e8cc" }) {
  const spots = [];
  return { kind: "object",
    make: (T) => {
      const words = set(CUT, text, high, track, KERN, 0.72), way = k.drive(line, (t) => t), P = [], N = [], C = [], M = [], U = [], I = [], c = new T.Color(hue), rgb = [c.r, c.g, c.b].map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
      for (const l of words) {
        const s = way.long / 2 + l.mid, a = way.at(s - 1), b = way.at(s + 1), n = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const spot = { x: mx, z: mz, from: P.length / 3, to: 0 }; spots.push(spot);
        for (const s of shapes(T, l, words.high)) {
          const { shape, holes } = s.extractPoints(1), first = P.length / 3, faces = T.ShapeUtils.triangulateShape(shape, holes), list = [...shape, ...holes.flat()];
          for (const p of list) { const u = p.x + l.x - l.mid, v = p.y - words.high / 2; P.push(mx + dx * u + dz * v, y, mz + dz * u - dx * v); N.push(0, 127, 0, 0); C.push(...rgb, 0); M.push(k.M.mark, 0, 0, 1); U.push(0, 0); }
          // Every triangle looks up at the sky.
          for (const [i, j, m] of faces) { const p = list[i], q = list[j], r = list[m], up = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; I.push(first + i, first + (up ? j : m), first + (up ? m : j)); }
        }
        spot.to = P.length / 3;
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute("tint", new T.BufferAttribute(new Uint8Array(C), 4, true));
      g.setAttribute("pen", new T.BufferAttribute(new Uint8Array(M), 4)); g.setAttribute("uv", new T.BufferAttribute(new Int16Array(U), 2)); g.setIndex(I);
      const o = new T.Mesh(g, k.masonry()); o.receiveShadow = true; o.frustumCulled = false;
      return o;
    },
    every: (o, t) => {
      if (!lamp) return;
      const a = o.geometry.attributes.tint;
      for (const s of spots) { const v = Math.round(255 * clamp(lamp(s.x, s.z, t))); for (let i = s.from; i < s.to; i++) a.array[i * 4 + 3] = v; }
      a.needsUpdate = true;
    } };
}
