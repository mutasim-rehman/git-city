// The big sign on the ridge and the name under the star. Everything is built here from
// film/title/letters.json (see letters.py). One unit is half a metre.
export const LETTERS = await fetch(new URL("./letters.json", import.meta.url)).then((r) => r.json());

/** The way to the star, and where it stands in the picture: in the middle, a fifth below the upper edge. */
export const STAR = Math.asin(0.3584), WIDE = 2.39;
const PLACE = 0.2;
/** How far the camera looks up so that the star stands at its place, for a lens of `mm`. */
export const pitchOf = (mm) => STAR - Math.atan(((0.5 - PLACE) * 2 * 18) / (mm * WIDE));
/** A camera that looks due north with the star nailed to its place. It may travel as it likes: the star is infinitely far away. */
export const framed = (eye, mm, more = {}) => { const p = pitchOf(mm); return { eye, at: [eye[0], eye[1] + Math.tan(p) * 100, eye[2] - 100], mm, ...more }; };

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Sets a line of type. Gives each letter its place, in units, centred on x = 0. `high` is the height of the capitals. */
export function set(cut, text, high, track, kern = {}, gap = 0.55) {
  const out = []; let x = 0, before = "";
  for (const ch of text) {
    if (ch === " ") { x += gap * high; before = ""; continue; }
    const g = LETTERS[cut][ch];
    if (out.length) x += (track + (kern[before + ch] ?? 0)) * high;
    out.push({ ch, g, x: x - g.from * high, a: x, b: x + (g.to - g.from) * high });
    x += (g.to - g.from) * high; before = ch;
  }
  for (const l of out) { l.x -= x / 2; l.a -= x / 2; l.b -= x / 2; l.mid = (l.a + l.b) / 2; }
  return Object.assign(out, { wide: x, high });
}
/** The same, but the width is given and the height follows. */
export const fit = (cut, text, wide, track, kern, gap) => set(cut, text, wide / set(cut, text, 1, track, kern, gap).wide, track, kern, gap);

export function maker(T) {
  const C = (h) => new T.Color(h);
  /** Puts many shapes into one, each with its own colour and number. */
  function pack() {
    const P = [], N = [], H = [], W = [], c = new T.Color(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    return {
      add(g, m, hue, who = 0) {
        const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, q = f.attributes.normal; c.set(hue); if (m) nm.getNormalMatrix(m);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i);
          if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
          P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); H.push(c.r, c.g, c.b); W.push(who);
        }
        if (f !== g) f.dispose(); g.dispose();
      },
      done() {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(H, 3)); g.setAttribute("who", new T.Float32BufferAttribute(W, 1));
        g.computeBoundingSphere(); return g;
      },
    };
  }
  /** A straight bar from a to b. */
  const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), A = new T.Vector3(), B = new T.Vector3();
  const bar = (into, a, b, w, hue, who = 0, d = w) => { A.set(...a); B.set(...b); const l = A.distanceTo(B); q.setFromUnitVectors(up, B.clone().sub(A).normalize()); into.add(new T.BoxGeometry(w, l, d), new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q.clone(), new T.Vector3(1, 1, 1)), hue, who); };
  /** Letters as solid bodies. `who` carries the number of the letter. The slanted rim round the face becomes the pen line. */
  function solid(line, { deep, rim, y = 0, z = 0 }) {
    const P = pack();
    line.forEach((l, i) => {
      const shapes = l.g.parts.map((p) => { const s = new T.Shape(p.line.map(([x, y]) => new T.Vector2(x * line.high, y * line.high))); s.holes = p.holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x * line.high, y * line.high)))); return s; });
      P.add(new T.ExtrudeGeometry(shapes, { depth: deep, bevelEnabled: rim > 0, bevelThickness: rim, bevelSize: rim, bevelSegments: 1 }), new T.Matrix4().makeTranslation(l.x, y, z - deep - rim), "#ffffff", i);
    });
    return P.done();
  }
  return { C, pack, bar, solid };
}

/** Soft noise for land. */
const rnd = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (rnd(i, k) * (1 - a) + rnd(i + 1, k) * a) * (1 - b) + (rnd(i, k + 1) * (1 - a) + rnd(i + 1, k + 1) * a) * b; };
export const rough = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 3) * 0.17;

/** The light of the lamps at the feet of the letters, for every material that stands near them. */
export const LAMPS = (n) => /* glsl */ `
uniform float lampX[${n}],lampOn[${n}],lampW[${n}];uniform float lineOn;uniform vec3 lampHue;
varying vec3 here;
float cutTone(float v){float w=clamp(fwidth(v)*.8,.012,.12);return .26*smoothstep(.10-w,.10+w,v)+.30*smoothstep(.30-w,.30+w,v)+.44*smoothstep(.62-w,.62+w,v);}
`;
