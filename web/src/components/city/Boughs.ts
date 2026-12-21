import * as T from "three";

/**
 * NORTHSTAR — Project Canvas Stylized Botanical Foliage Clusters
 *
 * Paints lush Studio Ghibli / Zelda-style billowing leaf clumps rather than
 * spiky photorealistic twigs. The lower-left texel stays opaque for inner
 * heartwood and shadow depth.
 */
export function foliageMask(needle: boolean) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);

  function puff(x: number, y: number, rx: number, ry: number) {
    const x0 = Math.max(0, Math.floor(x - rx));
    const x1 = Math.min(255, Math.ceil(x + rx));
    const y0 = Math.max(0, Math.floor(y - ry));
    const y1 = Math.min(255, Math.ceil(y + ry));
    for (let i = x0; i <= x1; i++) {
      for (let j = y0; j <= y1; j++) {
        const dx = (i - x) / rx;
        const dy = (j - y) / ry;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          const idx = 4 * (j * size + i) + 1;
          const v = Math.round(255 * Math.min(1, (1 - d2) * 2.4));
          if (v > pixels[idx]) pixels[idx] = v;
        }
      }
    }
  }

  // Opaque heartwood reserve
  puff(0, 0, 9, 9);

  if (needle) {
    // Sweeping horizontal Himalayan cedar/pine needle pads (layered painterly fronds)
    for (let tier = 0; tier < 7; tier++) {
      const f = tier / 6;
      const y = 26 + f * 196;
      const span = 98 * (1 - f * 0.62);
      const count = 9 - Math.floor(f * 3);
      for (let k = 0; k < count; k++) {
        const u = (k / Math.max(1, count - 1)) * 2 - 1;
        const px = 128 + u * span + Math.sin(tier * 3.1 + k * 2.3) * 8;
        const py = y - Math.abs(u) * 14 + Math.cos(tier * 2.7 + k * 1.9) * 7;
        const rx = 20 + (1 - f * 0.4) * 11 + Math.sin(k * 4.1) * 4;
        const ry = 13 + (1 - f * 0.35) * 6;
        puff(px, py, rx, ry);
      }
    }
    puff(128, 228, 22, 16);
  } else {
    // Billowing Ghibli broadleaf foliage puffs arranged as an organic botanical cluster
    const centers = [
      [128, 128, 52, 46],
      [78, 114, 44, 38],
      [178, 118, 44, 39],
      [96, 174, 42, 37],
      [162, 172, 43, 38],
      [128, 196, 40, 35],
      [88, 72, 38, 34],
      [166, 74, 38, 34],
      [128, 62, 36, 32],
    ];
    for (const [cx, cy, rx, ry] of centers) {
      puff(cx, cy, rx, ry);
    }
    // Outer scallop leaf dabs for crisp illustrated canopy silhouette
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 68 + 18 * Math.sin(i * 3.7) + 12 * Math.cos(i * 5.3);
      const px = 128 + Math.cos(a) * r;
      const py = 126 + Math.sin(a) * r * 0.92;
      const rad = 18 + 9 * Math.abs(Math.sin(i * 2.9));
      puff(px, py, rad, rad * 0.86);
    }
  }

  const tex = new T.DataTexture(pixels, size, size);
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Layered volumetric leaf-cluster cards oriented outward from the crown center
// so smooth radial normals produce silky Zelda/Ghibli cel shading from every angle.
export function boughs(pine: boolean) {
  const p: number[] = [];
  const uv: number[] = [];
  const normals: number[] = [];
  const count = pine ? 26 : 28;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const a = i * 2.39996;
    const x = Math.cos(a);
    const z = Math.sin(a);
    const y = t * 1.76 - 0.82;
    const d = Math.sqrt(Math.max(0.05, 1 - y * y));
    const radius = pine
      ? (0.58 - 0.36 * Math.pow(t, 0.9)) * (0.88 + 0.2 * Math.cos(3.7 * i))
      : 0.52 + 0.08 * Math.cos(3.1 * i);
    const spread = pine ? radius * 0.62 : 0.23;
    const tilt = Math.sin(i * 7.3) * spread * 0.45;
    for (const [s, f] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const u = pine ? radius * (0.2 + 0.85 * f) : (0.2 + (radius - 0.16) * f) * d;
      const h = pine
        ? -0.36 + 0.84 * t + f * (0.04 * t - 0.14 * (1 - t))
        : (0.22 + (radius - 0.18) * f) * y + 0.06;
      p.push(x * u - s * spread * z, h + tilt * s, z * u + s * spread * x);
      uv.push(0.5 + s * 0.48, 0.02 + 0.96 * f);
      // Upward-biased radial normals create unified billowing Ghibli canopy volume
      normals.push(x * 0.68, pine ? 0.78 + 0.15 * t : y * 0.48 + 0.56, z * 0.68);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.normalizeNormals();
  return g;
}
