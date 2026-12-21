import * as T from "three";

/**
 * NORTHSTAR — Project Canvas
 * Hand-Painted Procedural Texture Atlases (HTML5 2D Canvas, baked once)
 *
 * Replaces photographic noise and flat untextured boxes with authentic
 * illustrated gouache, ink-lined masonry, wooden planks, overlapping roof
 * shingles, warm cobblestones, gnarled tree bark, leaf clusters, and
 * hand-lettered Pakistani storefront signs.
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
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export interface PaintedAtlasSet {
  plaster: T.CanvasTexture;
  timber: T.CanvasTexture;
  shingles: T.CanvasTexture;
  stone: T.CanvasTexture;
  cobble: T.CanvasTexture;
  bark: T.CanvasTexture;
  meadow: T.CanvasTexture;
  leafCluster: T.CanvasTexture;
  pineFrond: T.CanvasTexture;
  shopSigns: T.CanvasTexture;
  dispose: () => void;
}

let cachedSet: PaintedAtlasSet | null = null;

export function getPaintedAtlases(): PaintedAtlasSet {
  if (cachedSet) return cachedSet;

  // 1. Hand-painted gouache plaster (neutral warm base modulated by vertexColors!)
  const plaster = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(101);
    ctx.fillStyle = "#e8e3d9";
    ctx.fillRect(0, 0, w, h);
    // Broad overlapping painterly gouache brush planes
    for (let i = 0; i < 420; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const bw = 24 + rand() * 72;
      const bh = 8 + rand() * 24;
      const v = 212 + Math.floor(rand() * 38);
      const warm = Math.floor((rand() - 0.45) * 14);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 0.35);
      ctx.fillStyle = `rgba(${v + warm}, ${v}, ${v - warm}, 0.24)`;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    }
    // Subtle hand-drawn watercolor speckles & subtle ink stucco hairline cracks
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = "rgba(42, 36, 48, 0.14)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const sx = rand() * w;
      const sy = rand() * h;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rand() - 0.5) * 32, sy + (rand() - 0.5) * 28);
      ctx.stroke();
    }
  });

  // 2. Hand-drawn timber planks (board-and-batten / dock decking with crisp ink seams)
  const timber = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(202);
    ctx.fillStyle = "#ddd3c3";
    ctx.fillRect(0, 0, w, h);
    const boards = 8;
    const bw = w / boards;
    for (let b = 0; b < boards; b++) {
      const x0 = b * bw;
      const shade = 205 + Math.floor((rand() - 0.5) * 42);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade - 10})`;
      ctx.fillRect(x0, 0, bw, h);
      // Hand-painted woodgrain streaks
      for (let g = 0; g < 18; g++) {
        const gx = x0 + 4 + rand() * (bw - 8);
        ctx.strokeStyle = `rgba(60, 40, 32, ${0.09 + rand() * 0.14})`;
        ctx.lineWidth = 1.2 + rand() * 1.6;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(
          gx + (rand() - 0.5) * 8,
          h * 0.33,
          gx + (rand() - 0.5) * 8,
          h * 0.66,
          gx,
          h,
        );
        ctx.stroke();
      }
      // Subtle board plank horizontal joint & hand-inked nail heads
      const jointY = Math.floor(rand() * h);
      ctx.strokeStyle = "rgba(32, 26, 36, 0.52)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x0, jointY);
      ctx.lineTo(x0 + bw, jointY);
      ctx.stroke();
      ctx.fillStyle = "rgba(32, 26, 36, 0.55)";
      for (const dy of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(x0 + 12, (jointY + dy + h) % h, 2.3, 0, Math.PI * 2);
        ctx.arc(x0 + bw - 12, (jointY + dy + h) % h, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp vertical ink board groove
      ctx.strokeStyle = "rgba(28, 22, 34, 0.58)";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, h);
      ctx.stroke();
    }
  });

  // 3. Hand-illustrated overlapping roof shingles / tiles (Image 2 & 5!)
  const shingles = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(303);
    ctx.fillStyle = "#cfc8be";
    ctx.fillRect(0, 0, w, h);
    const rows = 10;
    const cols = 8;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        const v = 192 + Math.floor((rand() - 0.45) * 52);
        const tilt = (rand() - 0.5) * 2.5;
        ctx.fillStyle = `rgb(${v + 6}, ${v}, ${v - 4})`;
        ctx.beginPath();
        ctx.moveTo(x + 1, y);
        ctx.lineTo(x + cw - 1, y);
        ctx.lineTo(x + cw - 2, y + rh - 2 + tilt);
        ctx.quadraticCurveTo(x + cw * 0.5, y + rh + 4, x + 2, y + rh - 2 - tilt);
        ctx.closePath();
        ctx.fill();
        // Highlight top lip & dark ink bottom lip
        ctx.strokeStyle = "rgba(255, 250, 238, 0.28)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 4);
        ctx.lineTo(x + cw - 4, y + 4);
        ctx.stroke();

        ctx.strokeStyle = "rgba(26, 22, 34, 0.62)";
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
  });

  // 4. Chunky illustrated ashlar & dry-stone masonry with ink seams & subtle moss (Image 2, 4, 5!)
  const stone = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(404);
    ctx.fillStyle = "#5c5a62"; // mortar crevices
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 47) % 64);
      const y = r * rh;
      while (x < w) {
        const bw = 58 + Math.floor(rand() * 58);
        const v = 196 + Math.floor((rand() - 0.45) * 48);
        const warm = Math.floor((rand() - 0.5) * 16);
        const pad = 3.2;
        ctx.fillStyle = `rgb(${v + warm}, ${v}, ${v - warm * 0.5})`;
        ctx.beginPath();
        ctx.roundRect(x + pad, y + pad, bw - pad * 2, rh - pad * 2, 6);
        ctx.fill();
        // Painterly top sunlit bevel on each carved stone
        ctx.fillStyle = "rgba(255, 248, 232, 0.24)";
        ctx.fillRect(x + pad + 4, y + pad + 2, bw - pad * 2 - 8, 7);
        // Subtle hand-drawn stone ink outline
        ctx.strokeStyle = "rgba(28, 26, 38, 0.64)";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Occasional soft moss smudge tucked in stone corner
        if (rand() > 0.78) {
          ctx.fillStyle = "rgba(92, 146, 78, 0.36)";
          ctx.beginPath();
          ctx.arc(x + pad + 8, y + rh - pad - 4, 7 + rand() * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        x += bw;
      }
    }
  });

  // 5. Warm illustrated cobblestone & flagstone street (Image 5 & 6 — zero sterile grey asphalt!)
  const cobble = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(505);
    ctx.fillStyle = "#988d82";
    ctx.fillRect(0, 0, w, h);
    const rows = 12;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 31) % 44);
      const y = r * rh;
      while (x < w) {
        const bw = 38 + Math.floor(rand() * 34);
        const v = 212 + Math.floor((rand() - 0.48) * 36);
        const warm = Math.floor((rand() - 0.35) * 16);
        ctx.fillStyle = `rgb(${v + warm}, ${v + warm * 0.3}, ${v - warm * 0.6})`;
        ctx.beginPath();
        ctx.roundRect(x + 2.2, y + 2.2, bw - 4.4, rh - 4.4, 5);
        ctx.fill();
        ctx.strokeStyle = "rgba(52, 46, 58, 0.34)";
        ctx.lineWidth = 1.7;
        ctx.stroke();
        x += bw;
      }
    }
    // Broad painterly sunlight/dust brush sweeps across stones
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(248, 232, 205, ${0.06 + rand() * 0.08})`;
      ctx.fillRect(rand() * w, rand() * h, 40 + rand() * 80, 10 + rand() * 20);
    }
  });

  // 6. Hand-drawn gnarled tree bark with bold vertical ink furrows (Image 2 & 4!)
  const bark = makeCanvasTex(256, 512, (ctx, w, h) => {
    const rand = rng(606);
    ctx.fillStyle = "#c9b3a0";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      const x = rand() * w;
      const shade = 148 + Math.floor(rand() * 68);
      ctx.fillStyle = `rgba(${shade + 12}, ${shade - 4}, ${shade - 18}, 0.45)`;
      ctx.fillRect(x, 0, 6 + rand() * 14, h);
    }
    for (let i = 0; i < 42; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = "rgba(26, 20, 28, 0.56)";
      ctx.lineWidth = 1.6 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rand() - 0.5) * 18, y + 60, x + (rand() - 0.5) * 14, y + 135);
      ctx.stroke();
    }
  });

  // 7. Painterly lush Ghibli meadow / grass ground wash (Image 2!)
  const meadow = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(707);
    ctx.fillStyle = "#d9e3cc";
    ctx.fillRect(0, 0, w, h);
    // Soft gouache meadow color patches
    for (let i = 0; i < 260; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 18 + rand() * 54;
      const g = 205 + Math.floor((rand() - 0.45) * 44);
      ctx.fillStyle = `rgba(${g - 18}, ${g + 8}, ${g - 24}, 0.24)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate hand-drawn grass tuft V-strokes (exact Image 2 texture motif!)
    for (let i = 0; i < 240; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = "rgba(38, 72, 46, 0.28)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x - 2, y - 5);
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x + 1, y - 7);
      ctx.moveTo(x + 5, y + 5);
      ctx.lineTo(x + 7, y - 4);
      ctx.stroke();
    }
  });

  // 8. Illustrated ink-rimmed billowing leaf cluster decal (Image 2!)
  const leafCluster = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const rand = rng(808);
      ctx.clearRect(0, 0, w, h);
      const blobs: Array<[number, number, number]> = [
        [128, 128, 56],
        [82, 118, 44],
        [174, 122, 44],
        [98, 170, 42],
        [158, 168, 42],
        [128, 78, 46],
        [88, 82, 34],
        [168, 84, 34],
        [128, 184, 38],
      ];
      // Outer dark hand-drawn ink silhouette rim
      ctx.fillStyle = "#1c2e2c";
      for (const [cx, cy, r] of blobs) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lush multi-tone painted leaf body (white/light so instanceColor tints cleanly!)
      for (let i = 0; i < blobs.length; i++) {
        const [cx, cy, r] = blobs[i];
        const lift = cy < 120 ? 248 : cy < 155 ? 218 : 178;
        ctx.fillStyle = `rgb(${lift}, ${Math.min(255, lift + 6)}, ${lift - 10})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Individual hand-painted scalloped leaf dabs & tiny ink shadow crescents
      for (let i = 0; i < 48; i++) {
        const a = rand() * Math.PI * 2;
        const dist = rand() * 76;
        const lx = 128 + Math.cos(a) * dist;
        const ly = 126 + Math.sin(a) * dist;
        const lr = 8 + rand() * 11;
        ctx.fillStyle = ly < 115 ? "rgba(255, 255, 232, 0.55)" : "rgba(44, 72, 66, 0.25)";
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { clamp: true },
  );

  // 9. Sweeping illustrated pine/conifer frond cluster (Image 1 & 3!)
  const pineFrond = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const drawSweep = (fill: string, pad: number) => {
        ctx.fillStyle = fill;
        for (let row = 0; row < 5; row++) {
          const y = 34 + row * 42;
          const span = 34 + row * 21;
          ctx.beginPath();
          ctx.moveTo(128, y - 24 - pad);
          ctx.quadraticCurveTo(128 + span * 0.65, y - 4, 128 + span + pad, y + 26 + pad);
          ctx.quadraticCurveTo(128 + span * 0.45, y + 12, 128, y + 20 + pad);
          ctx.quadraticCurveTo(128 - span * 0.45, y + 12, 128 - span - pad, y + 26 + pad);
          ctx.quadraticCurveTo(128 - span * 0.65, y - 4, 128, y - 24 - pad);
          ctx.closePath();
          ctx.fill();
        }
      };
      drawSweep("#182530", 5);
      drawSweep("#d8e4dc", 0);
    },
    { clamp: true },
  );

  // 10. Hand-painted Pakistani animated-film shop signs & vertical banners (4x4 grid = 16 signs)
  const shopSigns = makeCanvasTex(
    1024,
    1024,
    (ctx) => {
      const signs: Array<[string, string, string, string, string]> = [
        ["CHINAR CHAI", "KASHMIRI TEA & PARATHA", "#c84b34", "#fff0cc", "#f2bd58"],
        ["SHALIMAR", "BOOKS & PRINTS", "#226b73", "#f7ecd2", "#e8a849"],
        ["ANARKALI", "SILKS & TAILORS", "#8e3452", "#fff1d0", "#f4b477"],
        ["ZAIQA", "TANDOOR & KARAHI", "#ba5c2c", "#fff2cf", "#f2d16b"],
        ["KOHSAR", "GRAND CINEMA", "#6e2239", "#ffdf8c", "#f4b477"],
        ["MARGALLA", "BAKERY & SWEETS", "#2f6b56", "#fff2d4", "#f0b857"],
        ["POTOHAR", "SPICES & TEA", "#9e442c", "#f8ebd0", "#6cc4b8"],
        ["SAFFRON", "HARBOR CAFE", "#2a5778", "#fff0cf", "#e9ad65"],
        ["KHYBER", "MUSIC & SITAR", "#4e396b", "#f8e8c8", "#f09c5a"],
        ["NOOR", "LANTERN CRAFT", "#b5493a", "#fff3d6", "#72c2bd"],
        ["RAVI", "GENERAL STORE", "#356e5c", "#f7edd4", "#e8b44c"],
        ["MEHFIL", "ROOFTOP LOUNGE", "#2a3e5c", "#ffdfa0", "#e3755b"],
        ["CRESCENT", "APOTHECARY", "#1f6860", "#f2f8ee", "#9be2c8"],
        ["SADA", "ART & CALLIGRAPHY", "#7a4435", "#fff0cf", "#f0b554"],
        ["NORTHSTAR", "POST & COURIER", "#274d6e", "#fff2d1", "#e89c4a"],
        ["BASANT", "KITES & THREAD", "#c95342", "#fff3d4", "#45a69c"],
      ];
      signs.forEach(([title, sub, bg, fg, accent], idx) => {
        const cx = (idx % 4) * 256;
        const cy = Math.floor(idx / 4) * 256;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 256, 256);
        // Subtle painted brushstroke texture on signboard
        ctx.fillStyle = "rgba(255,244,218,0.08)";
        ctx.fillRect(10, 10, 236, 118);
        // Double hand-inked Pakistani decorative frame
        ctx.strokeStyle = "#1f1d28";
        ctx.lineWidth = 6;
        ctx.strokeRect(5, 5, 246, 246);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 5;
        ctx.strokeRect(13, 13, 230, 230);
        // Corner truck-art floral diamonds
        ctx.fillStyle = accent;
        for (const [dx, dy] of [
          [26, 26],
          [230, 26],
          [26, 230],
          [230, 230],
        ]) {
          ctx.beginPath();
          ctx.moveTo(dx, dy - 9);
          ctx.lineTo(dx + 9, dy);
          ctx.lineTo(dx, dy + 9);
          ctx.lineTo(dx - 9, dy);
          ctx.closePath();
          ctx.fill();
        }
        // Decorative crescent/lantern emblem
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(128, 66, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(135, 62, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = fg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 36px Georgia, serif";
        ctx.fillText(title, 128, 146, 212);
        ctx.fillStyle = accent;
        ctx.font = "700 18px system-ui, sans-serif";
        ctx.fillText(sub, 128, 198, 214);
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
    leafCluster,
    pineFrond,
    shopSigns,
    dispose() {
      plaster.dispose();
      timber.dispose();
      shingles.dispose();
      stone.dispose();
      cobble.dispose();
      bark.dispose();
      meadow.dispose();
      leafCluster.dispose();
      pineFrond.dispose();
      shopSigns.dispose();
      cachedSet = null;
    },
  };
  return cachedSet;
}
