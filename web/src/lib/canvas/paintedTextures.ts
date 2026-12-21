import * as T from "three";

/**
 * NORTHSTAR — Project Canvas
 * Hand-Painted Procedural Texture Atlases (HTML5 2D Canvas, baked once)
 *
 * Designed for genuine Studio Ghibli / Arcane brushwork fidelity:
 *  - Weathered lime-wash plaster with subtle exposed brick/stone patina
 *  - Irregular coursed fieldstone & river-cobble masonry (no boxy grid stamps)
 *  - Hand-hewn deodar cedar timber planks with warm sepia joinery
 *  - Staggered weathered slate & terracotta roof shingles with moss dabs
 *  - Stamp-free seamless gouache earth/meadow wash (zero repetitive /// markings!)
 *  - 4-species botanical foliage spray atlas (Chinar, Willow, Deodar Cedar, Blossom)
 *    with soft painted leaf silhouettes and ZERO black outline rings
 *  - 4-panel detailed architectural window atlas (mullions, curtains, jharokha lattice)
 *  - 16-panel Pakistani heritage village & bazaar signboard atlas (Urdu + English)
 */

function rng(seedInit: number) {
  let s = seedInit >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function makeCanvasTex(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts?: { repeatX?: number; repeatY?: number; srgb?: boolean; clamp?: boolean },
): T.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  paint(ctx, w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = opts?.srgb === false ? T.NoColorSpace : T.SRGBColorSpace;
  tex.wrapS = opts?.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  tex.wrapT = opts?.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  if (opts?.repeatX || opts?.repeatY) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Wraps drawing across tile edges so repeated textures have zero visible seams */
function drawWrapped(
  w: number,
  h: number,
  x: number,
  y: number,
  pad: number,
  fn: (ox: number, oy: number) => void,
) {
  const xs = [x];
  const ys = [y];
  if (x < pad) xs.push(x + w);
  if (x > w - pad) xs.push(x - w);
  if (y < pad) ys.push(y + h);
  if (y > h - pad) ys.push(y - h);
  for (const ox of xs) for (const oy of ys) fn(ox, oy);
}

export interface PaintedAtlasSet {
  plaster: T.CanvasTexture;
  timber: T.CanvasTexture;
  shingles: T.CanvasTexture;
  stone: T.CanvasTexture;
  cobble: T.CanvasTexture;
  bark: T.CanvasTexture;
  meadow: T.CanvasTexture;
  foliageAtlas: T.CanvasTexture;
  windowAtlas: T.CanvasTexture;
  shopSigns: T.CanvasTexture;
  dispose: () => void;
}

let cachedSet: PaintedAtlasSet | null = null;

export function getPaintedAtlases(): PaintedAtlasSet {
  if (cachedSet) return cachedSet;

  // 1. Arcane-inspired weathered lime-wash plaster with subtle gouache brush strokes & faint warm under-masonry
  const plaster = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(1101);
    ctx.fillStyle = "#e3ddd2";
    ctx.fillRect(0, 0, w, h);

    // Broad layered gouache palette-knife strokes
    for (let i = 0; i < 620; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const bw = 28 + rand() * 88;
      const bh = 10 + rand() * 32;
      const v = 204 + Math.floor(rand() * 40);
      const warm = Math.floor((rand() - 0.45) * 16);
      const rot = (rand() - 0.5) * 0.28;
      drawWrapped(w, h, x, y, 95, (ox, oy) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(${v + warm}, ${v}, ${v - warm}, 0.22)`;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      });
    }

    // Subtle faint worn brick/stone patches showing through aged plaster
    for (let p = 0; p < 14; p++) {
      const px = rand() * w;
      const py = rand() * h;
      for (let b = 0; b < 5; b++) {
        const bx = px + (b % 2) * 20 + (rand() - 0.5) * 14;
        const by = py + Math.floor(b / 2) * 11;
        drawWrapped(w, h, bx, by, 40, (ox, oy) => {
          ctx.fillStyle = `rgba(176, 146, 124, ${0.14 + rand() * 0.14})`;
          ctx.beginPath();
          ctx.roundRect(ox, oy, 18 + rand() * 8, 8 + rand() * 3, 2);
          ctx.fill();
        });
      }
    }

    // Vertical rain-wash streaks & delicate hairline plaster cracks
    for (let i = 0; i < 90; i++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const len = 30 + rand() * 95;
      ctx.fillStyle = `rgba(128, 120, 112, ${0.04 + rand() * 0.05})`;
      ctx.fillRect(sx, sy, 2 + rand() * 5, len);
    }
  });

  // 2. Hand-hewn Deodar Cedar & Walnut Timber Planks (warm umber seams, subtle pegs & woodgrain)
  const timber = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(2202);
    ctx.fillStyle = "#d8cbb8";
    ctx.fillRect(0, 0, w, h);
    const boards = 7;
    const bw = w / boards;
    for (let b = 0; b < boards; b++) {
      const x0 = b * bw;
      const shade = 196 + Math.floor((rand() - 0.5) * 34);
      ctx.fillStyle = `rgb(${shade + 9}, ${shade}, ${shade - 11})`;
      ctx.fillRect(x0, 0, bw + 1, h);

      // Soft painterly woodgrain washes
      for (let g = 0; g < 26; g++) {
        const gx = x0 + 3 + rand() * (bw - 6);
        ctx.strokeStyle = `rgba(88, 62, 46, ${0.06 + rand() * 0.11})`;
        ctx.lineWidth = 1.2 + rand() * 2.2;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(
          gx + (rand() - 0.5) * 9,
          h * 0.33,
          gx + (rand() - 0.5) * 9,
          h * 0.66,
          gx,
          h,
        );
        ctx.stroke();
      }
      // Sunlit bevel & soft sepia groove between boards (never harsh cartoon black!)
      ctx.fillStyle = "rgba(255, 248, 236, 0.18)";
      ctx.fillRect(x0 + 2, 0, 2.5, h);
      ctx.fillStyle = "rgba(62, 44, 34, 0.42)";
      ctx.fillRect(x0, 0, 2.2, h);

      const jointY = Math.floor(40 + rand() * (h - 80));
      ctx.fillStyle = "rgba(62, 44, 34, 0.38)";
      ctx.fillRect(x0, jointY, bw, 2);
      ctx.fillStyle = "rgba(58, 40, 32, 0.45)";
      for (const dy of [-9, 9]) {
        ctx.beginPath();
        ctx.arc(x0 + 11, jointY + dy, 2.0, 0, Math.PI * 2);
        ctx.arc(x0 + bw - 11, jointY + dy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // 3. Hand-split Weathered Slate & Terracotta Roof Shingles with staggered organic lips & moss dabs
  const shingles = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(3303);
    ctx.fillStyle = "#beb6ab";
    ctx.fillRect(0, 0, w, h);
    const rows = 11;
    const cols = 9;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      const y = r * rh;
      // Soft drop shadow cast onto row below
      ctx.fillStyle = "rgba(32, 28, 36, 0.24)";
      ctx.fillRect(0, y + rh - 3, w, 5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const sw = cw * (0.94 + rand() * 0.12);
        const drop = (rand() - 0.45) * 4.5;
        const v = 186 + Math.floor((rand() - 0.48) * 46);
        const warm = Math.floor((rand() - 0.45) * 14);
        ctx.fillStyle = `rgb(${v + warm}, ${v}, ${v - warm * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(x + 1, y);
        ctx.lineTo(x + sw - 1, y);
        ctx.lineTo(x + sw - 2.5, y + rh - 1 + drop);
        ctx.quadraticCurveTo(x + sw * 0.5, y + rh + 2.5 + drop, x + 2.5, y + rh - 1 + drop);
        ctx.closePath();
        ctx.fill();

        // Gouache vertical brush variations on tile face
        ctx.fillStyle = `rgba(255, 250, 238, ${0.08 + rand() * 0.12})`;
        ctx.fillRect(x + 4, y + rh * 0.45, sw - 8, rh * 0.35);

        // Delicate weathered edge line
        ctx.strokeStyle = "rgba(44, 38, 46, 0.44)";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (rand() > 0.84) {
          ctx.fillStyle = "rgba(116, 146, 84, 0.32)";
          ctx.beginPath();
          ctx.ellipse(x + sw * 0.5, y + 6, 8 + rand() * 7, 4 + rand() * 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });

  // 4. Irregular Hand-Fitted Coursed Rubble & Dry-Stone Masonry (Potohar / Himalayan stonework)
  const stone = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(4404);
    ctx.fillStyle = "#7a746c"; // warm lime-earth mortar bed
    ctx.fillRect(0, 0, w, h);
    const rows = 9;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 53) % 72);
      const y = r * rh;
      const rowH = rh * (0.88 + (r % 3) * 0.08);
      while (x < w + 40) {
        const bw = 42 + Math.floor(rand() * 64);
        const v = 188 + Math.floor((rand() - 0.48) * 52);
        const warm = Math.floor((rand() - 0.42) * 22);
        const pad = 2.8 + rand() * 1.6;
        const jiggleY = (rand() - 0.5) * 3.5;
        // Organic 6-point irregular fieldstone polygon
        const sx = x + pad;
        const sy = y + pad + jiggleY;
        const sw = bw - pad * 2;
        const sh = rowH - pad * 2;
        ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.25)}, ${v - Math.floor(warm * 0.6)})`;
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.14, sy);
        ctx.lineTo(sx + sw * 0.86, sy + (rand() - 0.5) * 2.5);
        ctx.lineTo(sx + sw, sy + sh * 0.35);
        ctx.lineTo(sx + sw * 0.9, sy + sh);
        ctx.lineTo(sx + sw * 0.12, sy + sh + (rand() - 0.5) * 2.5);
        ctx.lineTo(sx, sy + sh * 0.55);
        ctx.closePath();
        ctx.fill();

        // Upper sunlit stone plane + lower shadow bevel
        ctx.fillStyle = "rgba(255, 249, 236, 0.22)";
        ctx.fillRect(sx + 5, sy + 2, Math.max(4, sw - 12), 5);
        ctx.strokeStyle = "rgba(52, 46, 48, 0.46)";
        ctx.lineWidth = 1.7;
        ctx.stroke();

        if (rand() > 0.76) {
          ctx.fillStyle = "rgba(98, 132, 74, 0.32)";
          ctx.beginPath();
          ctx.arc(sx + 8 + rand() * 10, sy + sh - 3, 5 + rand() * 7, 0, Math.PI * 2);
          ctx.fill();
        }
        x += bw;
      }
    }
  });

  // 5. Irregular Flagstone & River-Cobble Village Road Surface (warm ochre/sandstone joints)
  const cobble = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(5505);
    ctx.fillStyle = "#a39480"; // compacted sandy mortar between stones
    ctx.fillRect(0, 0, w, h);
    const rows = 13;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 37) % 52);
      const y = r * rh;
      while (x < w + 30) {
        const bw = 30 + Math.floor(rand() * 38);
        const v = 198 + Math.floor((rand() - 0.48) * 34);
        const warm = Math.floor((rand() - 0.4) * 18);
        ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.3)}, ${v - Math.floor(warm * 0.5)})`;
        ctx.beginPath();
        ctx.roundRect(x + 2.4, y + 2.2 + (rand() - 0.5) * 2, bw - 4.8, rh - 4.4, 7);
        ctx.fill();
        ctx.strokeStyle = "rgba(74, 64, 58, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        x += bw;
      }
    }
    // Soft dusty wheel-track & sunlight gouache washes across pavers
    for (let i = 0; i < 110; i++) {
      const wx = rand() * w;
      const wy = rand() * h;
      drawWrapped(w, h, wx, wy, 70, (ox, oy) => {
        ctx.fillStyle = `rgba(226, 212, 188, ${0.06 + rand() * 0.08})`;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 26 + rand() * 42, 10 + rand() * 16, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });

  // 6. Natural Gnarled Chinar & Deodar Tree Bark (soft painterly ridges & lichen dabs)
  const bark = makeCanvasTex(256, 512, (ctx, w, h) => {
    const rand = rng(6606);
    ctx.fillStyle = "#b8a594";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const x = rand() * w;
      const shade = 146 + Math.floor(rand() * 68);
      drawWrapped(w, h, x, h * 0.5, 22, (ox) => {
        ctx.fillStyle = `rgba(${shade + 10}, ${shade}, ${shade - 12}, 0.38)`;
        ctx.fillRect(ox, 0, 5 + rand() * 14, h);
      });
    }
    for (let i = 0; i < 54; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = `rgba(48, 36, 34, ${0.26 + rand() * 0.22})`;
      ctx.lineWidth = 1.4 + rand() * 2.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rand() - 0.5) * 16, y + 55, x + (rand() - 0.5) * 12, y + 120);
      ctx.stroke();
    }
    // Subtle pale chinar bark exfoliation / moss patches
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(218, 210, 194, 0.22)" : "rgba(110, 134, 88, 0.20)";
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 10 + rand() * 14, 18 + rand() * 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 7. Seamless Gouache Earth & Meadow Wash (ZERO repetitive /// grass stamp marks!)
  const meadow = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(7707);
    ctx.fillStyle = "#d6d4c4"; // neutral warm paper wash so vertexColors control exact biome hue!
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const rx = 16 + rand() * 54;
      const ry = 10 + rand() * 34;
      const rot = rand() * Math.PI;
      const v = 194 + Math.floor((rand() - 0.48) * 44);
      const warm = Math.floor((rand() - 0.45) * 16);
      drawWrapped(w, h, x, y, 64, (ox, oy) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(${v + warm}, ${v + 4}, ${v - warm}, 0.18)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  });

  // 8. 4-Quadrant Botanical Painted Foliage Spray Atlas (512x512, ZERO black rings!)
  // Q0 (0,0): Chinar/Oak broadleaf gouache spray
  // Q1 (1,0): Willow/Alder trailing stream foliage spray
  // Q2 (0,1): Himalayan Deodar Cedar sweeping horizontal needle bough
  // Q3 (1,1): Flowering garden/wild shrub spray
  const foliageAtlas = makeCanvasTex(
    512,
    512,
    (ctx) => {
      ctx.clearRect(0, 0, 512, 512);
      const paintLeafDab = (
        x: number,
        y: number,
        rx: number,
        ry: number,
        ang: number,
        lum: number,
        warm = 0,
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const r = Math.min(255, Math.max(0, Math.round(lum + warm)));
        const g = Math.min(255, Math.max(0, Math.round(lum + 5)));
        const b = Math.min(255, Math.max(0, Math.round(lum - 8 - warm * 0.5)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.moveTo(-rx, 0);
        ctx.quadraticCurveTo(-rx * 0.2, -ry, rx, 0);
        ctx.quadraticCurveTo(-rx * 0.2, ry, -rx, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      // Q0 (top-left 0..256, 0..256): Chinar / Broadleaf Gouache Cloud Spray
      {
        const rand = rng(8801);
        for (let layer = 0; layer < 3; layer++) {
          const count = layer === 0 ? 52 : layer === 1 ? 64 : 44;
          for (let i = 0; i < count; i++) {
            const a = rand() * Math.PI * 2;
            const rad = (0.12 + Math.pow(rand(), 0.68) * 0.86) * 96;
            const lx = 128 + Math.cos(a) * rad;
            const ly = 132 + Math.sin(a) * rad * 0.88 - layer * 6;
            if (lx < 18 || lx > 238 || ly < 18 || ly > 238) continue;
            const baseLum = layer === 0 ? 156 : layer === 1 ? 204 : 242;
            const topLift = Math.max(0, (135 - ly) * 0.22);
            paintLeafDab(
              lx,
              ly,
              15 + rand() * 14,
              9 + rand() * 8,
              a + (rand() - 0.5) * 1.1,
              baseLum + topLift,
              layer === 2 ? 8 : -4,
            );
          }
        }
      }

      // Q1 (top-right 256..512, 0..256): Streamside Willow / Alder Graceful Leaf Spray
      {
        const rand = rng(8802);
        for (let s = 0; s < 15; s++) {
          const sx = 384 + (s - 7) * 11 + (rand() - 0.5) * 8;
          const sy = 44 + Math.abs(s - 7) * 5;
          const len = 115 + rand() * 55;
          for (let k = 0; k < 11; k++) {
            const t = k / 10;
            const lx = sx + Math.sin(t * 2.4 + s) * 10 + (s - 7) * t * 3.5;
            const ly = sy + t * len;
            if (lx < 272 || lx > 496 || ly < 18 || ly > 242) continue;
            const lum = 172 + (1 - t) * 62 + (rand() - 0.5) * 18;
            paintLeafDab(lx - 6, ly, 14, 5.5, 1.15 + (rand() - 0.5) * 0.3, lum, 4);
            paintLeafDab(lx + 6, ly + 3, 14, 5.5, 1.95 + (rand() - 0.5) * 0.3, lum, 4);
          }
        }
      }

      // Q2 (bottom-left 0..256, 256..512): Himalayan Deodar Cedar Sweeping Bough Shelf
      {
        const rand = rng(8803);
        // Subtle woody cedar branchlet spine inside bough
        ctx.strokeStyle = "rgba(116, 92, 74, 0.72)";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(28, 396);
        ctx.quadraticCurveTo(128, 376, 224, 392);
        ctx.stroke();

        for (let layer = 0; layer < 3; layer++) {
          const n = layer === 0 ? 75 : layer === 1 ? 85 : 55;
          for (let i = 0; i < n; i++) {
            const u = (rand() - 0.5) * 186;
            const arch = (u * u) / (110 * 110) * 24;
            const lx = 128 + u;
            const ly = 378 + arch + (rand() - 0.5) * (68 - Math.abs(u) * 0.24) - layer * 7;
            if (lx < 16 || lx > 240 || ly < 274 || ly > 494) continue;
            const lum = (layer === 0 ? 148 : layer === 1 ? 196 : 236) + (rand() - 0.5) * 16;
            paintLeafDab(
              lx,
              ly,
              16 + rand() * 13,
              5.5 + rand() * 4.5,
              (u > 0 ? 0.28 : -0.28) + (rand() - 0.5) * 0.55,
              lum,
              layer === 2 ? 6 : -6,
            );
          }
        }
      }

      // Q3 (bottom-right 256..512, 256..512): Lush Shrub & Garden Foliage Tufts
      {
        const rand = rng(8804);
        for (let layer = 0; layer < 3; layer++) {
          for (let i = 0; i < 58; i++) {
            const a = rand() * Math.PI * 2;
            const rad = Math.pow(rand(), 0.65) * 92;
            const lx = 384 + Math.cos(a) * rad;
            const ly = 392 + Math.sin(a) * rad * 0.78 - layer * 5;
            if (lx < 272 || lx > 496 || ly < 274 || ly > 496) continue;
            const lum = (layer === 0 ? 158 : layer === 1 ? 206 : 244) + (rand() - 0.5) * 14;
            paintLeafDab(lx, ly, 13 + rand() * 10, 8 + rand() * 6, rand() * Math.PI, lum, 5);
          }
        }
      }
    },
    { clamp: true },
  );

  // 9. 4-Quadrant Detailed Architectural Window Atlas (512x512)
  // Eliminates flat unframed glowing yellow blocks! Shows softly lit hand-painted
  // interiors (curtains, shelves, hanging brass lamp, timber muntins, jharokha arch).
  const windowAtlas = makeCanvasTex(
    512,
    512,
    (ctx) => {
      const panels = [
        { ox: 0, oy: 0, kind: "casement" },
        { ox: 256, oy: 0, kind: "jharokha" },
        { ox: 0, oy: 256, kind: "shopfront" },
        { ox: 256, oy: 256, kind: "cottage" },
      ] as const;

      for (const p of panels) {
        ctx.save();
        ctx.translate(p.ox, p.oy);

        // Warm atmospheric painted room depth gradient (not flat neon yellow!)
        const g = ctx.createLinearGradient(0, 16, 0, 240);
        if (p.kind === "shopfront") {
          g.addColorStop(0, "#705344");
          g.addColorStop(0.45, "#c99559");
          g.addColorStop(1, "#e8be7b");
        } else {
          g.addColorStop(0, "#594847");
          g.addColorStop(0.5, "#a67c58");
          g.addColorStop(1, "#deb071");
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);

        // Soft warm interior lamp pool
        const rg = ctx.createRadialGradient(128, 124, 8, 128, 132, 118);
        rg.addColorStop(0, "rgba(255, 234, 178, 0.85)");
        rg.addColorStop(0.55, "rgba(235, 178, 104, 0.35)");
        rg.addColorStop(1, "rgba(52, 46, 58, 0.35)");
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, 256, 256);

        // Subtle painted interior silhouettes (draped linen curtains / pottery shelves)
        ctx.fillStyle = "rgba(68, 52, 48, 0.42)";
        if (p.kind === "shopfront") {
          // Shelves with spice jars & brass vessels
          ctx.fillRect(18, 92, 220, 7);
          ctx.fillRect(18, 158, 220, 7);
          for (let j = 0; j < 6; j++) {
            ctx.beginPath();
            ctx.roundRect(28 + j * 35, 62 + (j % 2) * 6, 20, 30 - (j % 2) * 6, 5);
            ctx.roundRect(32 + j * 34, 126, 22, 32, 6);
            ctx.fill();
          }
        } else {
          // Soft draped side curtains
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(58, 0);
          ctx.quadraticCurveTo(42, 128, 26, 256);
          ctx.lineTo(0, 256);
          ctx.moveTo(256, 0);
          ctx.lineTo(198, 0);
          ctx.quadraticCurveTo(214, 128, 230, 256);
          ctx.lineTo(256, 256);
          ctx.fill();
        }

        // Subtle diagonal sky glass sheen across upper pane
        ctx.fillStyle = "rgba(188, 218, 232, 0.22)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(165, 0);
        ctx.lineTo(65, 256);
        ctx.lineTo(0, 256);
        ctx.closePath();
        ctx.fill();

        // Dark deodar wood muntins / mullions / Pakistani jharokha cusped arch!
        ctx.fillStyle = "#3c2b23";
        ctx.fillRect(0, 0, 256, 14);
        ctx.fillRect(0, 242, 256, 14);
        ctx.fillRect(0, 0, 14, 256);
        ctx.fillRect(242, 0, 14, 256);

        if (p.kind === "jharokha") {
          // Cusped Mughal/Potohar wooden arch spandrel + lattice transom
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(256, 0);
          ctx.lineTo(256, 96);
          ctx.quadraticCurveTo(205, 42, 128, 22);
          ctx.quadraticCurveTo(51, 42, 0, 96);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(122, 22, 12, 234);
          ctx.fillRect(14, 136, 228, 10);
        } else if (p.kind === "shopfront") {
          ctx.fillRect(82, 14, 9, 228);
          ctx.fillRect(165, 14, 9, 228);
          ctx.fillRect(14, 68, 228, 9);
        } else {
          ctx.fillRect(123, 14, 10, 228);
          ctx.fillRect(14, 102, 228, 9);
          if (p.kind === "cottage") ctx.fillRect(14, 174, 228, 8);
        }

        ctx.restore();
      }
    },
    { clamp: true },
  );

  // 10. Hand-Painted Pakistani Village & Bazaar Heritage Signboards (1024x1024, 4x4 = 16 signs)
  const shopSigns = makeCanvasTex(
    1024,
    1024,
    (ctx) => {
      const signs: Array<[string, string, string, string, string, string]> = [
        ["چنار چائے خانہ", "CHINAR CHAI KHANA", "Kashmiri Tea & Paratha", "#7a3329", "#f5e8ce", "#d9a24e"],
        ["کوہسار تندور", "KOHSAR TANDOOR", "Clay Oven Naan & Karahi", "#8c462b", "#f7ebd2", "#e0b35a"],
        ["مرگلہ کتب خانہ", "MARGALLA BOOKS", "Prints, Maps & Folios", "#265259", "#f4e8cf", "#d69c4b"],
        ["پوٹھوہار مصالحہ", "POTOHAR SPICES", "Saffron, Tea & Dry Fruit", "#6e3b28", "#f6ead0", "#68a89e"],
        ["شالیمار پتنگ ساز", "SHALIMAR KITES", "Basant Silk & Bamboo", "#782b3e", "#f7ebd4", "#e3a857"],
        ["ہنزہ دستکاری", "HUNZA WOODCRAFT", "Carved Walnut & Rubab", "#3b4f3f", "#f5ead2", "#d9a354"],
        ["نارتھ سٹار ڈاک خانہ", "NORTHSTAR POST", "Valley Telegraph & Mail", "#27435c", "#f5e9d0", "#de9b4e"],
        ["نالہ پن چکی", "NULLAH WATERMILL", "Stone-Ground Flour & Grain", "#4d433a", "#f4e7cd", "#c9964c"],
        ["انارکلی ریشم", "ANARKALI TEXTILES", "Handloom Shawls & Ajrak", "#6b2d3c", "#f7ebd2", "#dfa65b"],
        ["سدا خطاطی", "SADA CALLIGRAPHY", "Reed Pens, Ink & Paper", "#334c54", "#f5ead0", "#d49c4e"],
        ["راوی کریانہ", "RAVI PROVISIONERS", "Mountain Goods & Oil", "#355748", "#f5ebd4", "#d9a652"],
        ["نور فانوس ساز", "NOOR LANTERNS", "Brass & Stained Glass", "#7a3b2e", "#f7ecd4", "#66aba3"],
        ["خیبر ساز گھر", "KHYBER LUTHIER", "Sitar, Tabla & Folk Reeds", "#463857", "#f5e8cf", "#de9854"],
        ["مارگلہ بیکری", "MARGALLA BAKERY", "Rusk, Bakarkhani & Halwa", "#2e5446", "#f7ecd4", "#e0ab55"],
        ["سوات شہد و میوہ", "SWAT ORCHARD", "Wild Honey, Walnuts & Figs", "#5e422c", "#f6ebd2", "#88b368"],
        ["مہمان سرائے", "CHINAR SERAI", "Travellers' Courtyard Inn", "#2b3f54", "#f5e8ce", "#d99b52"],
      ];
      signs.forEach(([urdu, title, sub, bg, fg, accent], idx) => {
        const cx = (idx % 4) * 256;
        const cy = Math.floor(idx / 4) * 256;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 256, 256);

        // Weathered painted wood plank grain on signboard
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = b % 2 === 0 ? "rgba(255,245,222,0.05)" : "rgba(20,16,18,0.07)";
          ctx.fillRect(0, b * 51, 256, 51);
        }

        // Hand-painted heritage border & subtle corner lotus motifs
        ctx.strokeStyle = "#241d22";
        ctx.lineWidth = 7;
        ctx.strokeRect(5, 5, 246, 246);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.5;
        ctx.strokeRect(14, 14, 228, 228);

        ctx.fillStyle = accent;
        for (const [dx, dy] of [
          [25, 25],
          [231, 25],
          [25, 231],
          [231, 231],
        ]) {
          ctx.beginPath();
          ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Urdu script header
        ctx.fillStyle = accent;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "700 30px 'Noto Nastaliq Urdu', 'Segoe UI', Tahoma, serif";
        ctx.fillText(urdu, 128, 66, 206);

        // Subtle divider rule with diamond
        ctx.strokeStyle = "rgba(245,232,206,0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(42, 102);
        ctx.lineTo(214, 102);
        ctx.stroke();

        // English painted serif title & subtitle
        ctx.fillStyle = fg;
        ctx.font = "800 26px Georgia, serif";
        ctx.fillText(title, 128, 142, 212);
        ctx.fillStyle = accent;
        ctx.font = "600 15px Georgia, serif";
        ctx.fillText(sub, 128, 192, 212);
        ctx.restore();
      });
    },
    { clamp: true },
  );

  cachedSet = {
    plaster,
    timber,
    shingles,
    stone,
    cobble,
    bark,
    meadow,
    foliageAtlas,
    windowAtlas,
    shopSigns,
    dispose() {
      plaster.dispose();
      timber.dispose();
      shingles.dispose();
      stone.dispose();
      cobble.dispose();
      bark.dispose();
      meadow.dispose();
      foliageAtlas.dispose();
      windowAtlas.dispose();
      shopSigns.dispose();
      cachedSet = null;
    },
  };
  return cachedSet;
}
