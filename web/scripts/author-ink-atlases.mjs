// INK-04 & INK-06 · Original Kite Press hand-authored atlas generator.
// Outputs editable vector masters to docs/project-ink/sources/ (outside runtime bundle)
// and runtime PNGs with 8 px dilated gutters to web/public/ink/{trim,masks,signs,leaves}.png.
// Usage: node scripts/author-ink-atlases.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const webDir = path.resolve(import.meta.dirname, "..");
const repoDir = path.resolve(webDir, "..");
const outDir = path.join(webDir, "public", "ink");
const srcDir = path.join(repoDir, "docs", "project-ink", "sources");

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(srcDir, { recursive: true });

// Deterministic PRNG for repeatable organic hand-drawn jitter
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function jitterPath(pts, rng, amp = 1.6, close = false) {
  return (
    pts
      .map(([x, y], i) => {
        const jx = (x + (rng() - 0.5) * amp).toFixed(1);
        const jy = (y + (rng() - 0.5) * amp).toFixed(1);
        return `${i === 0 ? "M" : "L"}${jx},${jy}`;
      })
      .join(" ") + (close ? " Z" : "")
  );
}

/**
 * Dilate each grid cell's inner content outward by `gutter` pixels so mipmaps
 * (levels 0..3) never bleed across adjacent atlas regions.
 */
function dilateGridGutters(raw, width, height, cols, rows, gutter) {
  const cellW = width / cols;
  const cellH = height / rows;
  const stride = width * 4;
  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    const innerY0 = y0 + gutter;
    const innerY1 = y0 + cellH - gutter - 1;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW;
      const innerX0 = x0 + gutter;
      const innerX1 = x0 + cellW - gutter - 1;
      for (let y = y0; y < y0 + cellH; y++) {
        const sy = Math.max(innerY0, Math.min(innerY1, y));
        for (let x = x0; x < x0 + cellW; x++) {
          if (x >= innerX0 && x <= innerX1 && y >= innerY0 && y <= innerY1) continue;
          const sx = Math.max(innerX0, Math.min(innerX1, x));
          const dst = y * stride + x * 4;
          const src = sy * stride + sx * 4;
          raw[dst] = raw[src];
          raw[dst + 1] = raw[src + 1];
          raw[dst + 2] = raw[src + 2];
          raw[dst + 3] = raw[src + 3];
        }
      }
    }
  }
  return raw;
}

// ─── Region builders for trim.png (albedo) and masks.png (R=AO, G=Ink, B=Accent, A=Emission) ─
// Each cell renders in local 496x496 coordinates (placed inside 512x512 with 8 px gutter).

function buildBrickTile(seed, withRepair) {
  const rng = makeRng(seed);
  const cols = 8;
  const rows = 16;
  const w = 496 / cols;
  const h = 496 / rows;
  const albedo = [`<rect width="496" height="496" fill="#6F3733"/>`];
  const maskR = [`<rect width="496" height="496" fill="#707070"/>`]; // Mortar AO recessed
  const maskG = [`<rect width="496" height="496" fill="#D8D8D8"/>`]; // Ink mortar bed lines
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  const maskA = [`<rect width="496" height="496" fill="#000000"/>`];

  const reds = withRepair
    ? ["#A84639", "#C45B44", "#B64F3C", "#D67052", "#9A3F36"]
    : ["#983E35", "#B84E3D", "#CF6449", "#A84438", "#D97556"];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * w + offset;
      const by = r * h;
      const gapX = 2.4; // sparser head joints
      const gapY = 3.6; // stronger horizontal bed joints
      const bw = w - gapX;
      const bh = h - gapY;
      const col = reds[Math.floor(rng() * reds.length)];
      const chip = rng() < 0.16 ? 3.5 : 0;
      const pts = [
        [bx + gapX * 0.5 + chip, by + gapY * 0.5],
        [bx + gapX * 0.5 + bw, by + gapY * 0.5],
        [bx + gapX * 0.5 + bw, by + gapY * 0.5 + bh],
        [bx + gapX * 0.5, by + gapY * 0.5 + bh],
      ];
      const d = jitterPath(pts, rng, 1.2, true);
      albedo.push(`<path d="${d}" fill="${col}"/>`);
      // Warm hand-painted highlight edge along top of selected bricks
      if (rng() < 0.55) {
        albedo.push(
          `<line x1="${(bx + 4).toFixed(1)}" y1="${(by + 4.2).toFixed(1)}" x2="${(bx + bw - 3).toFixed(1)}" y2="${(by + 4.2).toFixed(1)}" stroke="#EE9970" stroke-width="2" opacity="0.48"/>`,
        );
        maskB.push(
          `<line x1="${(bx + 4).toFixed(1)}" y1="${(by + 4.2).toFixed(1)}" x2="${(bx + bw - 3).toFixed(1)}" y2="${(by + 4.2).toFixed(1)}" stroke="#909090" stroke-width="2"/>`,
        );
      }
      // Subtle lower dark wash per brick
      if (rng() < 0.35) {
        albedo.push(
          `<rect x="${(bx + 2).toFixed(1)}" y="${(by + bh * 0.55).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${(bh * 0.42).toFixed(1)}" fill="#7A2E2B" opacity="0.28"/>`,
        );
      }
      const aoVal = 220 + Math.floor(rng() * 32);
      const aoHex = `#${aoVal.toString(16).repeat(3)}`;
      maskR.push(`<path d="${d}" fill="${aoHex}"/>`);
      // Interior of brick has zero ink; mortar bed joints retain dark ink line
      maskG.push(`<path d="${d}" fill="#000000"/>`);
    }
    // Emphasize horizontal bed-joint ink line (sparser head joints per 05-ASSET-GRAMMAR)
    maskG.push(
      `<line x1="0" y1="${(r * h + 1.5).toFixed(1)}" x2="496" y2="${(r * h + 1.5).toFixed(1)}" stroke="#FFFFFF" stroke-width="2.2"/>`,
    );
  }

  if (withRepair) {
    // Stepped jagged lime-plaster repair patch following brick courses + localized hatch
    const patch =
      "M 110,148 L 174,142 L 182,118 L 278,120 L 292,152 L 352,158 L 346,222 L 324,234 L 330,296 L 256,304 L 240,334 L 146,328 L 136,274 L 98,266 L 106,204 Z";
    albedo.push(`<path d="${patch}" fill="#EE9970" stroke="#343751" stroke-width="2.5"/>`);
    albedo.push(
      `<path d="M 134,166 L 266,158 L 326,184 L 314,274 L 236,294 L 138,278 L 122,208 Z" fill="#FFD3AB" opacity="0.54"/>`,
    );
    maskR.push(`<path d="${patch}" fill="#ECECEC"/>`);
    maskG.push(`<path d="${patch}" fill="#000000" stroke="#DCDCDC" stroke-width="2.5"/>`);
    // Localized crisp pen hatch in shadow notch
    for (let k = 0; k < 7; k++) {
      const hx = 278 + k * 8;
      maskG.push(
        `<line x1="${hx}" y1="252" x2="${hx - 14}" y2="294" stroke="#C8C8C8" stroke-width="1.6"/>`,
      );
    }
  }

  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: maskA.join("") };
}

function buildPlasterTile() {
  const rng = makeRng(203);
  const albedo = [
    `<rect width="496" height="496" fill="#EE9970"/>`,
    // Broad organic hand-painted lime washes (irregular polygons, not geometric ovals)
    `<path d="M 0,24 Q 140,8 286,58 Q 348,136 244,218 Q 112,244 0,188 Z" fill="#FFD3AB" opacity="0.52"/>`,
    `<path d="M 228,118 Q 378,96 496,154 L 496,348 Q 362,374 248,312 Q 194,220 228,118 Z" fill="#F2AE82" opacity="0.46"/>`,
    `<path d="M 48,288 Q 214,254 388,312 Q 442,376 296,412 Q 124,404 48,288 Z" fill="#DA825F" opacity="0.28"/>`,
    // Lower damp tide along ground line
    `<path d="M 0,418 Q 110,398 220,420 T 496,408 L 496,496 L 0,496 Z" fill="#B56552" opacity="0.52"/>`,
    `<path d="M 0,455 Q 150,444 310,460 T 496,450 L 496,496 L 0,496 Z" fill="#8B4845" opacity="0.42"/>`,
    // Fastener bolt + radiating hairline plaster crack
    `<circle cx="322" cy="154" r="6" fill="#343751"/>`,
    `<path d="M 322,154 L 306,184 L 292,202 L 288,236 M 322,154 L 348,176 L 368,186" fill="none" stroke="#5C2D2B" stroke-width="2.2" stroke-linecap="round"/>`,
  ];
  // Stipple along moisture transition
  for (let i = 0; i < 65; i++) {
    const sx = (rng() * 496).toFixed(1);
    const sy = (402 + rng() * 58).toFixed(1);
    albedo.push(`<circle cx="${sx}" cy="${sy}" r="${(1.2 + rng() * 2.2).toFixed(1)}" fill="#6E393B" opacity="0.32"/>`);
  }
  const maskR = [
    `<rect width="496" height="496" fill="#F2F2F2"/>`,
    `<rect y="420" width="496" height="76" fill="#C4C4C4"/>`,
  ];
  const maskG = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<circle cx="322" cy="154" r="6" fill="#FFFFFF"/>`,
    `<path d="M 322,154 L 306,184 L 292,202 L 288,236 M 322,154 L 348,176 L 368,186" fill="none" stroke="#B8B8B8" stroke-width="2"/>`,
  ];
  const maskB = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<ellipse cx="140" cy="135" rx="150" ry="85" fill="#303030"/>`,
  ];
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildStoneCopingTile() {
  const rng = makeRng(309);
  const albedo = [`<rect width="496" height="496" fill="#8D6E64"/>`];
  const maskR = [`<rect width="496" height="496" fill="#8A8A8A"/>`];
  const maskG = [`<rect width="496" height="496" fill="#E0E0E0"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  const rowHeights = [104, 88, 112, 96, 96];
  const tones = ["#FFD3AB", "#F2BD94", "#E6AC84", "#F8C99E", "#D99C79"];
  let y = 0;
  for (let r = 0; r < rowHeights.length; r++) {
    const rh = rowHeights[r];
    let x = r % 2 === 0 ? 0 : -64;
    while (x < 496) {
      const bw = 110 + Math.floor(rng() * 88);
      const col = tones[Math.floor(rng() * tones.length)];
      const pts = [
        [x + 3, y + 3],
        [x + bw - 3, y + 3],
        [x + bw - 3, y + rh - 3],
        [x + 3, y + rh - 3],
      ];
      const d = jitterPath(pts, rng, 2.0, true);
      albedo.push(`<path d="${d}" fill="${col}"/>`);
      // Cool shaded underside lip & warm sunlit top chamfer
      albedo.push(`<rect x="${x + 5}" y="${y + 4}" width="${bw - 10}" height="8" fill="#FFF0D6" opacity="0.52"/>`);
      albedo.push(`<rect x="${x + 5}" y="${y + rh - 11}" width="${bw - 10}" height="7" fill="#525276" opacity="0.28"/>`);
      maskR.push(`<path d="${d}" fill="#EBEBEB"/>`);
      maskG.push(`<path d="${d}" fill="#000000"/>`);
      maskB.push(`<rect x="${x + 5}" y="${y + 4}" width="${bw - 10}" height="6" fill="#A0A0A0"/>`);
      x += bw;
    }
    y += rh;
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildTealShutterTile() {
  const albedo = [
    `<rect width="496" height="496" fill="#103F4D"/>`,
    // Outer painted teak stiles
    `<rect x="12" y="12" width="472" height="472" fill="#14777A" stroke="#171C30" stroke-width="5"/>`,
    `<rect x="52" y="48" width="176" height="400" fill="#103F4D" stroke="#171C30" stroke-width="4"/>`,
    `<rect x="268" y="48" width="176" height="400" fill="#103F4D" stroke="#171C30" stroke-width="4"/>`,
    // Center mullion highlight
    `<rect x="234" y="16" width="28" height="464" fill="#14777A" stroke="#171C30" stroke-width="3"/>`,
    `<line x1="240" y1="20" x2="240" y2="476" stroke="#44ACAF" stroke-width="4"/>`,
    `<line x1="20" y1="20" x2="476" y2="20" stroke="#44ACAF" stroke-width="4"/>`,
  ];
  const maskR = [`<rect width="496" height="496" fill="#DCDCDC"/>`];
  const maskG = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<rect x="12" y="12" width="472" height="472" fill="none" stroke="#FFFFFF" stroke-width="5"/>`,
    `<rect x="52" y="48" width="176" height="400" fill="none" stroke="#FFFFFF" stroke-width="4"/>`,
    `<rect x="268" y="48" width="176" height="400" fill="none" stroke="#FFFFFF" stroke-width="4"/>`,
    `<rect x="234" y="16" width="28" height="464" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>`,
  ];
  const maskB = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<line x1="20" y1="20" x2="476" y2="20" stroke="#D0D0D0" stroke-width="4"/>`,
    `<line x1="240" y1="20" x2="240" y2="476" stroke="#C0C0C0" stroke-width="4"/>`,
  ];
  // Louver slats with alternating highlight & shadow
  for (let s = 0; s < 14; s++) {
    const sy = 64 + s * 27;
    for (const sx of [60, 276]) {
      albedo.push(`<rect x="${sx}" y="${sy}" width="160" height="15" fill="#1A8A8D"/>`);
      albedo.push(`<line x1="${sx}" y1="${sy + 2}" x2="${sx + 160}" y2="${sy + 2}" stroke="#44ACAF" stroke-width="2.5"/>`);
      albedo.push(`<rect x="${sx}" y="${sy + 15}" width="160" height="9" fill="#0C2D38"/>`);
      maskR.push(`<rect x="${sx}" y="${sy + 14}" width="160" height="10" fill="#585858"/>`);
      maskG.push(`<line x1="${sx}" y1="${sy + 15}" x2="${sx + 160}" y2="${sy + 15}" stroke="#E0E0E0" stroke-width="2.6"/>`);
      maskB.push(`<line x1="${sx}" y1="${sy + 2}" x2="${sx + 160}" y2="${sy + 2}" stroke="#909090" stroke-width="2"/>`);
    }
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildJharokhaScreenTile() {
  const albedo = [
    `<rect width="496" height="496" fill="#14777A"/>`,
    `<rect x="14" y="14" width="468" height="468" fill="none" stroke="#44ACAF" stroke-width="4"/>`,
  ];
  const maskR = [`<rect width="496" height="496" fill="#E6E6E6"/>`];
  const maskG = [`<rect width="496" height="496" fill="#000000"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  const maskA = [`<rect width="496" height="496" fill="#000000"/>`];

  // Three Mughal cusped arched lights across the jharokha face
  for (let i = 0; i < 3; i++) {
    const cx = 92 + i * 156;
    const archPath = `M ${cx - 54},436 L ${cx - 54},170 Q ${cx - 54},102 ${cx},68 Q ${cx + 54},102 ${cx + 54},170 L ${cx + 54},436 Z`;
    albedo.push(`<path d="${archPath}" fill="#17283D" stroke="#171C30" stroke-width="5"/>`);
    // Subtle sky-blue diagonal reflection slash inside glass
    albedo.push(`<path d="M ${cx - 42},220 L ${cx + 28},140 L ${cx + 42},156 L ${cx - 42},254 Z" fill="#44ACAF" opacity="0.34"/>`);
    // Timber crossbars
    albedo.push(`<line x1="${cx - 54}" y1="265" x2="${cx + 54}" y2="265" stroke="#14777A" stroke-width="12"/>`);
    albedo.push(`<line x1="${cx}" y1="95" x2="${cx}" y2="436" stroke="#14777A" stroke-width="10"/>`);
    maskR.push(`<path d="${archPath}" fill="#909090"/>`);
    maskG.push(`<path d="${archPath}" fill="none" stroke="#FFFFFF" stroke-width="5"/>`);
    maskG.push(`<line x1="${cx - 54}" y1="265" x2="${cx + 54}" y2="265" stroke="#FFFFFF" stroke-width="3"/>`);
    // Nighttime warm glow inside the panes!
    maskA.push(`<path d="${archPath}" fill="#F0F0F0"/>`);
    maskA.push(`<line x1="${cx - 54}" y1="265" x2="${cx + 54}" y2="265" stroke="#000000" stroke-width="14"/>`);
    maskA.push(`<line x1="${cx}" y1="95" x2="${cx}" y2="436" stroke="#000000" stroke-width="12"/>`);
  }
  // Carved parapet molding band at bottom
  albedo.push(`<rect x="0" y="446" width="496" height="50" fill="#103F4D"/>`);
  maskG.push(`<line x1="0" y1="446" x2="496" y2="446" stroke="#FFFFFF" stroke-width="4"/>`);
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: maskA.join("") };
}

function buildAwningTile(colA, colB) {
  const stripes = 8;
  const sw = 496 / stripes;
  const albedo = [];
  const maskR = [`<rect width="496" height="496" fill="#EAEAEA"/>`];
  const maskG = [`<rect width="496" height="496" fill="#000000"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  for (let i = 0; i < stripes; i++) {
    const x = i * sw;
    const fill = i % 2 === 0 ? colA : colB;
    albedo.push(`<rect x="${x}" y="0" width="${sw + 1}" height="496" fill="${fill}"/>`);
    // Soft vertical cloth fold shadow anchored at supports
    albedo.push(`<rect x="${x + sw * 0.72}" y="0" width="${sw * 0.28}" height="496" fill="#171C30" opacity="0.16"/>`);
    maskR.push(`<rect x="${x + sw * 0.72}" y="0" width="${sw * 0.28}" height="496" fill="#B8B8B8"/>`);
    maskG.push(`<line x1="${x}" y1="0" x2="${x}" y2="496" stroke="#D0D0D0" stroke-width="2.5"/>`);
  }
  // Scalloped stitched valance band along bottom edge
  albedo.push(`<rect x="0" y="420" width="496" height="76" fill="#171C30" opacity="0.18"/>`);
  albedo.push(`<line x1="0" y1="422" x2="496" y2="422" stroke="#FFF0D6" stroke-width="4" stroke-dasharray="10 6"/>`);
  maskG.push(`<line x1="0" y1="420" x2="496" y2="420" stroke="#FFFFFF" stroke-width="3.5"/>`);
  maskB.push(`<line x1="0" y1="426" x2="496" y2="426" stroke="#C8C8C8" stroke-width="3"/>`);
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildSalmonPavingTile() {
  const rng = makeRng(407);
  const cols = 6;
  const rows = 8;
  const w = 496 / cols;
  const h = 496 / rows;
  const tones = ["#CA8D79", "#DF9E84", "#F4BC96", "#D4937D", "#E8AD8C"];
  const albedo = [`<rect width="496" height="496" fill="#6B4D54"/>`];
  const maskR = [`<rect width="496" height="496" fill="#8C8C8C"/>`];
  const maskG = [`<rect width="496" height="496" fill="#D8D8D8"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * w + ox;
      const y = r * h;
      const col = tones[Math.floor(rng() * tones.length)];
      const d = jitterPath(
        [
          [x + 2.5, y + 2.5],
          [x + w - 2.5, y + 2.5],
          [x + w - 2.5, y + h - 2.5],
          [x + 2.5, y + h - 2.5],
        ],
        rng,
        1.1,
        true,
      );
      albedo.push(`<path d="${d}" fill="${col}"/>`);
      albedo.push(`<line x1="${x + 5}" y1="${y + 5}" x2="${x + w - 5}" y2="${y + 5}" stroke="#FFD3AB" stroke-width="2" opacity="0.5"/>`);
      maskR.push(`<path d="${d}" fill="#EDEDED"/>`);
      maskG.push(`<path d="${d}" fill="#000000"/>`);
      if (rng() < 0.35) maskB.push(`<line x1="${x + 5}" y1="${y + 5}" x2="${x + w - 5}" y2="${y + 5}" stroke="#787878" stroke-width="2"/>`);
    }
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildAsphaltTile() {
  const rng = makeRng(512);
  const albedo = [
    `<rect width="496" height="496" fill="#555361"/>`,
    // Wheel tracks (subtle darker cool bands aligned along Y)
    `<rect x="82" y="0" width="92" height="496" fill="#464554" opacity="0.52"/>`,
    `<rect x="322" y="0" width="92" height="496" fill="#464554" opacity="0.52"/>`,
    // Irregular patched asphalt island
    `<path d="M 192,88 L 312,96 L 326,220 L 204,234 L 182,162 Z" fill="#4B4A58" stroke="#2D2E3F" stroke-width="3"/>`,
    // Aged ivory dashed center line
    `<rect x="240" y="34" width="16" height="156" rx="2" fill="#E8DEC8" opacity="0.86"/>`,
    `<rect x="240" y="284" width="16" height="156" rx="2" fill="#E8DEC8" opacity="0.86"/>`,
    // Flush curbside drain grate at left gutter
    `<rect x="18" y="320" width="44" height="84" fill="#2A2C3B" stroke="#171C30" stroke-width="3"/>`,
  ];
  for (let s = 0; s < 6; s++) {
    albedo.push(`<rect x="24" y="${328 + s * 12}" width="32" height="6" fill="#171C30"/>`);
  }
  for (let i = 0; i < 90; i++) {
    const x = (rng() * 496).toFixed(1);
    const y = (rng() * 496).toFixed(1);
    const c = rng() > 0.5 ? "#726C78" : "#3E3D4B";
    albedo.push(`<circle cx="${x}" cy="${y}" r="${(1.1 + rng() * 2.1).toFixed(1)}" fill="${c}" opacity="0.35"/>`);
  }
  const maskR = [
    `<rect width="496" height="496" fill="#DCDCDC"/>`,
    `<rect x="18" y="320" width="44" height="84" fill="#505050"/>`,
  ];
  const maskG = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<path d="M 192,88 L 312,96 L 326,220 L 204,234 L 182,162 Z" fill="none" stroke="#A0A0A0" stroke-width="2.5"/>`,
    `<rect x="18" y="320" width="44" height="84" fill="none" stroke="#E0E0E0" stroke-width="3"/>`,
  ];
  const maskB = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<rect x="240" y="34" width="16" height="156" fill="#707070"/>`,
    `<rect x="240" y="284" width="16" height="156" fill="#707070"/>`,
  ];
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildRoofTile() {
  const rng = makeRng(618);
  const rows = 10;
  const cols = 8;
  const w = 496 / cols;
  const h = 496 / rows;
  const tones = ["#B8503D", "#CF6449", "#9F4336", "#C85B43", "#AA483A"];
  const albedo = [`<rect width="496" height="496" fill="#5A2828"/>`];
  const maskR = [`<rect width="496" height="496" fill="#A0A0A0"/>`];
  const maskG = [`<rect width="496" height="496" fill="#C8C8C8"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  let broken = 0;
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * w + ox;
      const y = r * h;
      const col = tones[Math.floor(rng() * tones.length)];
      const breakCorner = broken < 3 && rng() < 0.06;
      if (breakCorner) broken++;
      const pts = breakCorner
        ? [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 14], [x + w - 16, y + h - 2], [x + 2, y + h - 2]]
        : [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 2], [x + 2, y + h - 2]];
      const d = jitterPath(pts, rng, 1.0, true);
      albedo.push(`<path d="${d}" fill="${col}"/>`);
      albedo.push(`<line x1="${x + 3}" y1="${y + h - 4}" x2="${x + w - 3}" y2="${y + h - 4}" stroke="#4E2326" stroke-width="4"/>`);
      maskR.push(`<path d="${d}" fill="#E6E6E6"/>`);
      maskG.push(`<path d="${d}" fill="#000000"/>`);
    }
    maskG.push(`<line x1="0" y1="${(r + 1) * h}" x2="496" y2="${(r + 1) * h}" stroke="#FFFFFF" stroke-width="2.5"/>`);
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildSoffitHatchTile() {
  const albedo = [`<rect width="496" height="496" fill="#343751"/>`];
  const maskR = [`<rect width="496" height="496" fill="#787878"/>`];
  const maskG = [`<rect width="496" height="496" fill="#000000"/>`];
  for (let i = -496; i < 992; i += 22) {
    albedo.push(`<line x1="${i}" y1="0" x2="${i + 240}" y2="496" stroke="#171C30" stroke-width="4.5" opacity="0.65"/>`);
    maskG.push(`<line x1="${i}" y1="0" x2="${i + 240}" y2="496" stroke="#C8C8C8" stroke-width="4"/>`);
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: `<rect width="496" height="496" fill="#000000"/>`, maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildLitShopTile() {
  const albedo = [
    `<rect width="496" height="496" fill="#3B2524"/>`,
    `<rect x="20" y="20" width="456" height="456" fill="#2A1D29" stroke="#14777A" stroke-width="14"/>`,
    // Interior warm shelf silhouettes (jars, books, hanging lamps)
    `<rect x="44" y="180" width="408" height="12" fill="#4A2E25"/>`,
    `<rect x="44" y="310" width="408" height="12" fill="#4A2E25"/>`,
    `<circle cx="140" cy="112" r="24" fill="#FFBF56"/>`,
    `<circle cx="356" cy="112" r="24" fill="#FFBF56"/>`,
    `<rect x="76" y="132" width="24" height="48" fill="#8A4A35"/>`,
    `<rect x="110" y="144" width="18" height="36" fill="#C47442"/>`,
    `<rect x="210" y="254" width="76" height="56" fill="#6E3B2B"/>`,
    `<rect x="330" y="264" width="60" height="46" fill="#8F5538"/>`,
  ];
  const maskR = [`<rect width="496" height="496" fill="#A0A0A0"/>`];
  const maskG = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<rect x="20" y="20" width="456" height="456" fill="none" stroke="#FFFFFF" stroke-width="5"/>`,
    `<line x1="248" y1="20" x2="248" y2="476" stroke="#FFFFFF" stroke-width="6"/>`,
  ];
  // Strong interior glow in emission channel A, masked by timber mullions
  const maskA = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<rect x="34" y="34" width="428" height="428" fill="#E8E8E8"/>`,
    `<rect x="44" y="180" width="408" height="14" fill="#303030"/>`,
    `<rect x="44" y="310" width="408" height="14" fill="#303030"/>`,
    `<rect x="240" y="20" width="16" height="456" fill="#000000"/>`,
  ];
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: `<rect width="496" height="496" fill="#000000"/>`, maskA: maskA.join("") };
}

function buildJaliRailTile() {
  const albedo = [
    `<rect width="496" height="496" fill="#CF6449"/>`,
    `<rect x="0" y="0" width="496" height="56" fill="#EE9970"/>`,
    `<rect x="0" y="440" width="496" height="56" fill="#B64E3D"/>`,
    `<rect x="28" y="76" width="440" height="344" fill="#292B50" stroke="#171C30" stroke-width="6"/>`,
  ];
  const maskR = [
    `<rect width="496" height="496" fill="#EAEAEA"/>`,
    `<rect x="28" y="76" width="440" height="344" fill="#646464"/>`,
  ];
  const maskG = [
    `<rect width="496" height="496" fill="#000000"/>`,
    `<line x1="0" y1="56" x2="496" y2="56" stroke="#FFFFFF" stroke-width="5"/>`,
    `<line x1="0" y1="440" x2="496" y2="440" stroke="#FFFFFF" stroke-width="5"/>`,
  ];
  // Diamond pierced trellis ribs matching P2 garden wall
  for (let i = -2; i <= 8; i++) {
    const x = 28 + i * 64;
    albedo.push(`<line x1="${x}" y1="76" x2="${x + 170}" y2="420" stroke="#CF6449" stroke-width="14"/>`);
    albedo.push(`<line x1="${x + 170}" y1="76" x2="${x}" y2="420" stroke="#CF6449" stroke-width="14"/>`);
    maskR.push(`<line x1="${x}" y1="76" x2="${x + 170}" y2="420" stroke="#E0E0E0" stroke-width="14"/>`);
    maskR.push(`<line x1="${x + 170}" y1="76" x2="${x}" y2="420" stroke="#E0E0E0" stroke-width="14"/>`);
    maskG.push(`<line x1="${x}" y1="76" x2="${x + 170}" y2="420" stroke="#FFFFFF" stroke-width="2.5"/>`);
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: `<rect width="496" height="496" fill="#000000"/>`, maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildTimberTile() {
  const rng = makeRng(721);
  const albedo = [`<rect width="496" height="496" fill="#5E3727"/>`];
  const maskR = [`<rect width="496" height="496" fill="#DCDCDC"/>`];
  const maskG = [`<rect width="496" height="496" fill="#000000"/>`];
  const maskB = [`<rect width="496" height="496" fill="#000000"/>`];
  for (let p = 0; p < 6; p++) {
    const py = p * 82.6;
    albedo.push(`<rect x="0" y="${py}" width="496" height="80" fill="${p % 2 ? "#6B402D" : "#563223"}"/>`);
    maskG.push(`<line x1="0" y1="${py}" x2="496" y2="${py}" stroke="#E8E8E8" stroke-width="3"/>`);
    for (let g = 0; g < 6; g++) {
      const gy = py + 12 + g * 11 + (rng() - 0.5) * 4;
      albedo.push(`<path d="M 0,${gy.toFixed(1)} Q 248,${(gy + (rng() - 0.5) * 14).toFixed(1)} 496,${gy.toFixed(1)}" fill="none" stroke="#3D2018" stroke-width="2" opacity="0.55"/>`);
      if (g === 1) maskB.push(`<line x1="0" y1="${(gy - 3).toFixed(1)}" x2="496" y2="${(gy - 3).toFixed(1)}" stroke="#606060" stroke-width="2"/>`);
    }
  }
  return { albedo: albedo.join(""), maskR: maskR.join(""), maskG: maskG.join(""), maskB: maskB.join(""), maskA: `<rect width="496" height="496" fill="#000000"/>` };
}

function buildQuayStoneTile() {
  const base = buildStoneCopingTile();
  const damp = `<rect y="330" width="496" height="166" fill="#103F4D" opacity="0.46"/><rect y="410" width="496" height="86" fill="#171C30" opacity="0.38"/>`;
  return {
    albedo: base.albedo + damp,
    maskR: base.maskR + `<rect y="340" width="496" height="156" fill="#8C8C8C" opacity="0.55"/>`,
    maskG: base.maskG,
    maskB: base.maskB,
    maskA: base.maskA,
  };
}

function composeAtlasSvg(cells, channel) {
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">`];
  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = col * 512 + 8;
    const y = row * 512 + 8;
    parts.push(`<g transform="translate(${x},${y})" clip-path="url(#cellClip)">${cells[i][channel]}</g>`);
  }
  parts.push(
    `<defs><clipPath id="cellClip"><rect x="0" y="0" width="496" height="496"/></clipPath></defs></svg>`,
  );
  return parts.join("\n");
}

// ─── INK-04 Legible Shop Fascia Lettering Sheet (signs.png, 1024x1024) ────────
// Short reviewed trade signs (English + painted trade icons).
// Urdu lettering explicitly held pending fluent native typography review per 05 & 10.
function buildSignsSvg() {
  const boards = [
    { name: "MARGALLA CHAI", sub: "TEA &amp; PARATHA", bg: "#14777A", border: "#FFD3AB", fg: "#FFF0D6", accent: "#FFCD32", icon: "tea" },
    { name: "KITAAB GHAR", sub: "BOOKS &amp; PRESS", bg: "#983E35", border: "#FFD3AB", fg: "#FFF0D6", accent: "#EDAA29", icon: "book" },
    { name: "ANARKALI SILK", sub: "CLOTH &amp; TAILOR", bg: "#18427C", border: "#EDAA29", fg: "#FFF0D6", accent: "#44ACAF", icon: "cloth" },
    { name: "KOHSAR BAKERY", sub: "FRESH NAAN &amp; RUSK", bg: "#CF6449", border: "#171C30", fg: "#FFF0D6", accent: "#FFCD32", icon: "bread" },
    { name: "RAVI MOTORS", sub: "CYCLE &amp; AUTO REPAIR", bg: "#343751", border: "#FFCD32", fg: "#FFF0D6", accent: "#CF6449", icon: "repair" },
    { name: "SHALIMAR CAFE", sub: "QAHWA &amp; SWEETS", bg: "#103F4D", border: "#44ACAF", fg: "#FFD3AB", accent: "#FFCD32", icon: "cafe" },
    { name: "SADDAR OPTICS", sub: "FRAMES &amp; WATCHES", bg: "#525276", border: "#FFD3AB", fg: "#FFF0D6", accent: "#44ACAF", icon: "optics" },
    { name: "QUAY FISHERY", sub: "NETS &amp; FRESH CATCH", bg: "#14658A", border: "#FFD3AB", fg: "#FFF0D6", accent: "#EE9970", icon: "fish" },
  ];

  function drawIcon(kind, accent) {
    switch (kind) {
      case "tea":
        return `<path d="M 38,118 L 88,118 L 82,158 L 44,158 Z" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <path d="M 88,125 C 102,125 102,148 85,148" fill="none" stroke="${accent}" stroke-width="5"/>
                <path d="M 54,108 Q 50,94 58,86 M 70,108 Q 66,94 74,86" fill="none" stroke="#FFF0D6" stroke-width="4" stroke-linecap="round"/>`;
      case "book":
        return `<path d="M 36,102 L 66,112 L 96,102 L 96,154 L 66,164 L 36,154 Z" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <line x1="66" y1="112" x2="66" y2="164" stroke="#171C30" stroke-width="4"/>`;
      case "cloth":
        return `<rect x="40" y="102" width="52" height="54" rx="6" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <line x1="40" y1="118" x2="92" y2="118" stroke="#FFF0D6" stroke-width="4"/>
                <line x1="40" y1="138" x2="92" y2="138" stroke="#171C30" stroke-width="4"/>`;
      case "bread":
        return `<ellipse cx="66" cy="134" rx="30" ry="22" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <line x1="52" y1="120" x2="58" y2="146" stroke="#983E35" stroke-width="3.5"/>
                <line x1="68" y1="118" x2="74" y2="148" stroke="#983E35" stroke-width="3.5"/>`;
      case "repair":
        return `<circle cx="66" cy="130" r="24" fill="none" stroke="${accent}" stroke-width="9"/>
                <circle cx="66" cy="130" r="8" fill="#FFF0D6"/>`;
      case "cafe":
        return `<path d="M 46,154 L 86,154 L 78,108 L 54,108 Z" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <path d="M 56,108 Q 66,94 76,108" fill="none" stroke="#FFF0D6" stroke-width="4"/>`;
      case "optics":
        return `<circle cx="50" cy="132" r="14" fill="none" stroke="${accent}" stroke-width="5"/>
                <circle cx="84" cy="132" r="14" fill="none" stroke="${accent}" stroke-width="5"/>
                <line x1="64" y1="132" x2="70" y2="132" stroke="${accent}" stroke-width="5"/>`;
      case "fish":
      default:
        return `<path d="M 38,132 Q 66,104 94,132 Q 66,160 38,132 Z" fill="${accent}" stroke="#171C30" stroke-width="4"/>
                <path d="M 92,132 L 106,118 L 106,146 Z" fill="${accent}" stroke="#171C30" stroke-width="3"/>`;
    }
  }

  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">`];
  boards.forEach((b, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col * 512 + 8;
    const y = row * 256 + 8;
    parts.push(`
      <g transform="translate(${x},${y})">
        <rect width="496" height="240" fill="${b.bg}"/>
        <rect x="8" y="8" width="480" height="224" fill="none" stroke="${b.border}" stroke-width="6"/>
        <rect x="18" y="18" width="460" height="204" fill="none" stroke="#171C30" stroke-width="3"/>
        <circle cx="24" cy="24" r="5" fill="${b.accent}"/>
        <circle cx="472" cy="24" r="5" fill="${b.accent}"/>
        <circle cx="24" cy="216" r="5" fill="${b.accent}"/>
        <circle cx="472" cy="216" r="5" fill="${b.accent}"/>
        ${drawIcon(b.icon, b.accent)}
        <text x="118" y="112" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="29" letter-spacing="0.8" fill="${b.fg}">${b.name}</text>
        <line x1="118" y1="130" x2="452" y2="130" stroke="${b.accent}" stroke-width="4"/>
        <text x="118" y="172" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="20" letter-spacing="1.8" fill="${b.accent}">${b.sub}</text>
      </g>
    `);
  });
  parts.push(`</svg>`);
  return parts.join("\n");
}

// ─── INK-06 Botanical Foliage & Blossom Atlas (leaves.png, 1024x1024 RGBA) ───
function buildLeavesSvg() {
  const rng = makeRng(808);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">`,
    `<defs><clipPath id="leafCell"><rect x="0" y="0" width="496" height="496"/></clipPath></defs>`,
  ];

  // Quadrant (0,0): Broadleaf silhouetted edge leaf spray (clipped strictly inside 496x496 inner cell)
  const q0 = [`<g transform="translate(8,8)" clip-path="url(#leafCell)">`];
  q0.push(`<path d="M 248,472 Q 246,320 236,190 Q 230,120 248,54" fill="none" stroke="#2C2329" stroke-width="11" stroke-linecap="round"/>`);
  const leafColors = ["#163D37", "#2E5B32", "#51792E", "#7C9B34", "#A9B63A"];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const rad = 60 + rng() * 145;
    const lx = 248 + Math.cos(a) * rad * 0.92;
    const ly = 235 + Math.sin(a) * rad * 0.88;
    const rot = (a * 180) / Math.PI + (rng() - 0.5) * 35;
    const sc = 0.72 + rng() * 0.65;
    // Upper leaves catch sunlight, lower leaves stay deep blue-green
    const ci = ly < 190 ? 3 + Math.floor(rng() * 2) : ly < 290 ? 1 + Math.floor(rng() * 3) : Math.floor(rng() * 2);
    q0.push(
      `<g transform="translate(${lx.toFixed(1)},${ly.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(2)})">` +
        `<path d="M -42,0 C -22,-26 16,-24 44,0 C 16,24 -22,26 -42,0 Z" fill="${leafColors[ci]}" stroke="#171C30" stroke-width="4.5"/>` +
        `<line x1="-30" y1="0" x2="28" y2="0" stroke="#171C30" stroke-width="2" opacity="0.65"/></g>`,
    );
  }
  q0.push(`</g>`);
  parts.push(q0.join("\n"));

  // Quadrant (1,0): Himalayan Deodar Pine staggered drooping needle bough fan (organic, non-symmetrical)
  const q1 = [`<g transform="translate(520,8)" clip-path="url(#leafCell)">`];
  q1.push(`<path d="M 248,476 Q 238,310 256,165 Q 260,104 244,44" fill="none" stroke="#362522" stroke-width="11" stroke-linecap="round"/>`);
  for (let row = 0; row < 10; row++) {
    const t = row / 9;
    const baseY = 68 + t * 356;
    const spanBase = 48 + Math.sin(t * Math.PI * 0.88) * 168;
    for (const side of [-1, 1]) {
      const y = baseY + (side > 0 ? 14 : -6) + (rng() - 0.5) * 18;
      const span = spanBase * (0.78 + rng() * 0.42);
      const ex = 248 + side * span;
      const ey = y + 32 + t * 24 + (rng() - 0.5) * 16;
      q1.push(`<path d="M 248,${y.toFixed(1)} Q ${(248 + side * span * 0.55).toFixed(1)},${(y - 12).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="#171C30" stroke-width="8" stroke-linecap="round"/>`);
      q1.push(`<path d="M 248,${y.toFixed(1)} Q ${(248 + side * span * 0.55).toFixed(1)},${(y - 12).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="#163D37" stroke-width="5.5" stroke-linecap="round"/>`);
      const tufts = 4 + Math.floor(rng() * 3);
      for (let n = 1; n <= tufts; n++) {
        const f = n / tufts;
        const nx = 248 + side * span * f;
        const ny = y + f * (ey - y) - Math.sin(f * Math.PI) * 8;
        const col = f > 0.74 ? "#A9B63A" : f > 0.36 ? "#51792E" : "#163D37";
        const len = 24 + rng() * 18;
        const ang = (side > 0 ? 18 : 162) + (rng() - 0.5) * 44;
        q1.push(
          `<g transform="translate(${nx.toFixed(1)},${ny.toFixed(1)}) rotate(${ang.toFixed(1)})">` +
            `<path d="M 0,0 L ${len.toFixed(1)},-12 L ${(len * 0.72).toFixed(1)},0 L ${(len * 0.92).toFixed(1)},11 L 0,4 Z" fill="${col}" stroke="#171C30" stroke-width="2.8" stroke-linejoin="round"/></g>`,
        );
      }
    }
  }
  q1.push(`</g>`);
  parts.push(q1.join("\n"));

  // Quadrant (0,1): Bougainvillea flowering vine spray (P2 café awning corner — shaped 3-bract blossoms)
  const q2 = [`<g transform="translate(8,520)" clip-path="url(#leafCell)">`];
  q2.push(`<path d="M 48,48 Q 160,150 245,260 T 448,448" fill="none" stroke="#36242A" stroke-width="10" stroke-linecap="round"/>`);
  q2.push(`<path d="M 172,162 Q 290,140 398,178" fill="none" stroke="#36242A" stroke-width="7" stroke-linecap="round"/>`);
  for (let i = 0; i < 24; i++) {
    const lx = 75 + rng() * 345;
    const ly = 75 + rng() * 345;
    const rot = rng() * 360;
    q2.push(`<g transform="translate(${lx.toFixed(1)},${ly.toFixed(1)}) rotate(${rot.toFixed(1)})"><path d="M -36,0 C -18,-22 14,-20 38,0 C 14,20 -18,22 -36,0 Z" fill="${rng() > 0.4 ? "#163D37" : "#355E30"}" stroke="#171C30" stroke-width="4"/></g>`);
  }
  const clusters = [
    [168, 178, 92],
    [324, 308, 98],
  ];
  for (const [cx, cy, r] of clusters) {
    for (let f = 0; f < 22; f++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * r;
      const fx = cx + Math.cos(a) * d;
      const fy = cy + Math.sin(a) * d;
      const col = d > r * 0.62 ? "#F062A8" : f % 3 === 0 ? "#A82468" : "#D43B87";
      const sc = 0.72 + rng() * 0.52;
      const rot = rng() * 360;
      q2.push(
        `<g transform="translate(${fx.toFixed(1)},${fy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(2)})">` +
          `<path d="M 0,-22 C 14,-18 18,-4 8,4 C 20,10 14,24 0,18 C -14,24 -20,10 -8,4 C -18,-4 -14,-18 0,-22 Z" fill="${col}" stroke="#171C30" stroke-width="3.2" stroke-linejoin="round"/>` +
          `${d > r * 0.56 && f % 3 === 0 ? `<circle cx="0" cy="0" r="4.8" fill="#FFCD32"/>` : ""}</g>`,
      );
    }
  }
  q2.push(`</g>`);
  parts.push(q2.join("\n"));

  // Quadrant (1,1): Hand-inked scalloped broadleaf cluster silhouette (zero geometric circles)
  const q3 = [`<g transform="translate(520,520)" clip-path="url(#leafCell)">`];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const rad = 28 + Math.sqrt(rng()) * 168;
    const cx = 248 + Math.cos(a) * rad;
    const cy = 248 + Math.sin(a) * rad;
    const sc = 0.75 + rng() * 0.65;
    const rot = (a * 180) / Math.PI + (rng() - 0.5) * 40;
    const col = cy < 195 ? "#A9B63A" : cy < 305 ? "#51792E" : "#163D37";
    q3.push(
      `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(2)})">` +
        `<path d="M -38,6 C -42,-16 -18,-34 0,-24 C 16,-36 42,-20 38,4 C 44,24 22,36 0,26 C -22,36 -42,24 -38,6 Z" fill="${col}" stroke="#171C30" stroke-width="4.2" stroke-linejoin="round"/></g>`,
    );
  }
  q3.push(`</g>`);
  parts.push(q3.join("\n"));

  parts.push(`</svg>`);
  return parts.join("\n");
}

async function renderSvgToRaw(svg, width, height) {
  const { data } = await sharp(Buffer.from(svg))
    .resize(width, height)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data;
}

async function main() {
  const cells = [
    buildBrickTile(101, false),
    buildBrickTile(102, true),
    buildPlasterTile(),
    buildStoneCopingTile(),
    buildTealShutterTile(),
    buildJharokhaScreenTile(),
    buildAwningTile("#BF3034", "#F6BE3B"),
    buildAwningTile("#14777A", "#FFD3AB"),
    buildSalmonPavingTile(),
    buildAsphaltTile(),
    buildRoofTile(),
    buildSoffitHatchTile(),
    buildLitShopTile(),
    buildJaliRailTile(),
    buildTimberTile(),
    buildQuayStoneTile(),
  ];

  // 1. Albedo trim.png (2048x2048 sRGB, 8 px dilated gutters)
  const trimSvg = composeAtlasSvg(cells, "albedo");
  fs.writeFileSync(path.join(srcDir, "trim.svg"), trimSvg);
  const trimRaw = await renderSvgToRaw(trimSvg, 2048, 2048);
  dilateGridGutters(trimRaw, 2048, 2048, 4, 4, 8);
  await sharp(trimRaw, { raw: { width: 2048, height: 2048, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, "trim.png"));

  // 2. Linear RGBA masks.png (R=AO, G=Ink, B=Accent, A=Emission, 8 px dilated gutters)
  const rSvg = composeAtlasSvg(cells, "maskR");
  const gSvg = composeAtlasSvg(cells, "maskG");
  const bSvg = composeAtlasSvg(cells, "maskB");
  const aSvg = composeAtlasSvg(cells, "maskA");
  fs.writeFileSync(path.join(srcDir, "masks-ao.svg"), rSvg);
  fs.writeFileSync(path.join(srcDir, "masks-ink.svg"), gSvg);
  fs.writeFileSync(path.join(srcDir, "masks-accent.svg"), bSvg);
  fs.writeFileSync(path.join(srcDir, "masks-emission.svg"), aSvg);

  const [rBuf, gBuf, bBuf, aBuf] = await Promise.all([
    renderSvgToRaw(rSvg, 2048, 2048),
    renderSvgToRaw(gSvg, 2048, 2048),
    renderSvgToRaw(bSvg, 2048, 2048),
    renderSvgToRaw(aSvg, 2048, 2048),
  ]);
  const maskCombined = Buffer.alloc(2048 * 2048 * 4);
  for (let i = 0; i < 2048 * 2048; i++) {
    const o = i * 4;
    maskCombined[o] = rBuf[o];
    maskCombined[o + 1] = gBuf[o];
    maskCombined[o + 2] = bBuf[o];
    maskCombined[o + 3] = aBuf[o];
  }
  dilateGridGutters(maskCombined, 2048, 2048, 4, 4, 8);
  await sharp(maskCombined, { raw: { width: 2048, height: 2048, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, "masks.png"));

  // 3. Shop fascia lettering sheet signs.png (1024x1024 sRGB, 2x4 grid, 8 px dilated gutters)
  const signsSvg = buildSignsSvg();
  fs.writeFileSync(path.join(srcDir, "signs.svg"), signsSvg);
  const signsRaw = await renderSvgToRaw(signsSvg, 1024, 1024);
  dilateGridGutters(signsRaw, 1024, 1024, 2, 4, 8);
  await sharp(signsRaw, { raw: { width: 1024, height: 1024, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, "signs.png"));

  // 4. Foliage & blossom cutout atlas leaves.png (1024x1024 sRGB+Alpha, 2x2 grid, 8 px dilated gutters)
  const leavesSvg = buildLeavesSvg();
  fs.writeFileSync(path.join(srcDir, "leaves.svg"), leavesSvg);
  const leavesRaw = await renderSvgToRaw(leavesSvg, 1024, 1024);
  dilateGridGutters(leavesRaw, 1024, 1024, 2, 2, 8);
  await sharp(leavesRaw, { raw: { width: 1024, height: 1024, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, "leaves.png"));

  // 5. Pixel-level gutter & mip-isolation verification across ALL FOUR sheets
  const sheets = [
    { name: "trim.png", width: 2048, height: 2048, cols: 4, rows: 4, gutter: 8 },
    { name: "masks.png", width: 2048, height: 2048, cols: 4, rows: 4, gutter: 8 },
    { name: "signs.png", width: 1024, height: 1024, cols: 2, rows: 4, gutter: 8 },
    { name: "leaves.png", width: 1024, height: 1024, cols: 2, rows: 2, gutter: 8 },
  ];

  const verification = {};
  for (const s of sheets) {
    const filePath = path.join(outDir, s.name);
    const stat = fs.statSync(filePath);
    const { data } = await sharp(filePath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const cellW = s.width / s.cols;
    const cellH = s.height / s.rows;
    const stride = s.width * 4;
    let totalGutterPx = 0;
    let rgbDiffPx = 0;
    let alphaDiffPx = 0;

    for (let r = 0; r < s.rows; r++) {
      const y0 = r * cellH;
      const iy0 = y0 + s.gutter;
      const iy1 = y0 + cellH - s.gutter - 1;
      for (let c = 0; c < s.cols; c++) {
        const x0 = c * cellW;
        const ix0 = x0 + s.gutter;
        const ix1 = x0 + cellW - s.gutter - 1;
        for (let y = y0; y < y0 + cellH; y++) {
          const sy = Math.max(iy0, Math.min(iy1, y));
          for (let x = x0; x < x0 + cellW; x++) {
            if (x >= ix0 && x <= ix1 && y >= iy0 && y <= iy1) continue;
            totalGutterPx++;
            const sx = Math.max(ix0, Math.min(ix1, x));
            const dst = y * stride + x * 4;
            const src = sy * stride + sx * 4;
            if (
              data[dst] !== data[src] ||
              data[dst + 1] !== data[src + 1] ||
              data[dst + 2] !== data[src + 2]
            ) {
              rgbDiffPx++;
            }
            if (data[dst + 3] !== data[src + 3]) {
              alphaDiffPx++;
            }
          }
        }
      }
    }

    // Mip-bleed proof: downsample the full atlas AND each cell in complete isolation
    // through mip levels 1, 2, 3 (box 2x2 matching GPU mip generation).
    // If every inner pixel matches the isolated single-cell mip identically,
    // cross-cell bleed is mathematically zero across mips 1..3!
    const boxDown = (buf, w, h) => {
      const nw = w >> 1,
        nh = h >> 1;
      const out = Buffer.alloc(nw * nh * 4);
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          const o = (y * nw + x) * 4;
          const p00 = (y * 2 * w + x * 2) * 4;
          const p10 = (y * 2 * w + x * 2 + 1) * 4;
          const p01 = ((y * 2 + 1) * w + x * 2) * 4;
          const p11 = ((y * 2 + 1) * w + x * 2 + 1) * 4;
          for (let ch = 0; ch < 4; ch++) {
            out[o + ch] = Math.round(
              (buf[p00 + ch] + buf[p10 + ch] + buf[p01 + ch] + buf[p11 + ch]) * 0.25,
            );
          }
        }
      }
      return out;
    };

    const atlasMips = [{ w: s.width, h: s.height, data }];
    for (let mip = 1; mip <= 3; mip++) {
      const prev = atlasMips[mip - 1];
      atlasMips.push({ w: prev.w >> 1, h: prev.h >> 1, data: boxDown(prev.data, prev.w, prev.h) });
    }

    const mipChecks = {
      mip1: { width: s.width >> 1, height: s.height >> 1, gutterTexels: s.gutter >> 1, bleedPx: 0 },
      mip2: { width: s.width >> 2, height: s.height >> 2, gutterTexels: s.gutter >> 2, bleedPx: 0 },
      mip3: { width: s.width >> 3, height: s.height >> 3, gutterTexels: s.gutter >> 3, bleedPx: 0 },
    };

    for (let r = 0; r < s.rows; r++) {
      for (let c = 0; c < s.cols; c++) {
        // Extract cell alone (no neighboring cells exist!)
        let isoW = cellW;
        let isoH = cellH;
        let isoData = Buffer.alloc(cellW * cellH * 4);
        for (let y = 0; y < cellH; y++) {
          const srcOff = ((r * cellH + y) * s.width + c * cellW) * 4;
          data.copy(isoData, y * cellW * 4, srcOff, srcOff + cellW * 4);
        }
        for (let mip = 1; mip <= 3; mip++) {
          isoData = boxDown(isoData, isoW, isoH);
          isoW >>= 1;
          isoH >>= 1;
          const full = atlasMips[mip];
          const gMip = s.gutter >> mip;
          for (let y = gMip; y < isoH - gMip; y++) {
            for (let x = gMip; x < isoW - gMip; x++) {
              const io = (y * isoW + x) * 4;
              const fo = ((r * isoH + y) * full.w + (c * isoW + x)) * 4;
              if (
                isoData[io] !== full.data[fo] ||
                isoData[io + 1] !== full.data[fo + 1] ||
                isoData[io + 2] !== full.data[fo + 2] ||
                isoData[io + 3] !== full.data[fo + 3]
              ) {
                mipChecks[`mip${mip}`].bleedPx++;
              }
            }
          }
        }
      }
    }

    verification[s.name] = {
      bytes: stat.size,
      width: s.width,
      height: s.height,
      totalGutterPx,
      rgbDiffPx,
      alphaDiffPx,
      mipChecks,
      ok:
        rgbDiffPx === 0 &&
        alphaDiffPx === 0 &&
        mipChecks.mip1.bleedPx === 0 &&
        mipChecks.mip2.bleedPx === 0 &&
        mipChecks.mip3.bleedPx === 0,
    };
    console.log(
      `[INK-04/06] ${s.name} (${(stat.size / 1024).toFixed(1)} KiB): gutterDiff=${rgbDiffPx}rgb/${alphaDiffPx}a mips=${mipChecks.mip1.bleedPx}/${mipChecks.mip2.bleedPx}/${mipChecks.mip3.bleedPx} ok=${verification[s.name].ok}`,
    );
    if (!verification[s.name].ok) {
      throw new Error(`Atlas gutter/mip verification failed for ${s.name}`);
    }
  }

  fs.writeFileSync(
    path.join(srcDir, "atlas-verification.json"),
    JSON.stringify(verification, null, 2),
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
