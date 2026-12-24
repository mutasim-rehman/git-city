"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { citySchedule } from "@/lib/city/schedule";
import { DRAW } from "@/ink/build/places";
import { masonry } from "./Surfaces";

type BoxPart = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
];

interface SignSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  ry: number;
  title: string;
  subtitle?: string;
  bg: string;
  fg: string;
  border: string;
}

interface ColliderSpec {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  y: number;
  yaw: number;
  kind: "building" | "counter" | "pole" | "bench" | "planter";
  label: string;
}

/** Local-to-world helper around an anchor (ax, ay, az, yaw) */
function makeBuilder(
  solid: BoxPart[],
  lit: BoxPart[],
  glass: BoxPart[],
  signs: SignSpec[],
  colliders: ColliderSpec[],
  ax: number,
  ay: number,
  az: number,
  yaw: number,
) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    ax + lx * c + lz * s,
    ay + ly,
    az - lx * s + lz * c,
  ];
  const box = (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    solid.push([wx, wy, wz, w, h, d, col, rx, rz, yaw + ry]);
  };
  const glow = (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    lit.push([wx, wy, wz, w, h, d, col, rx, rz, yaw + ry]);
  };
  const pane = (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    col: string,
    ry = 0,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    glass.push([wx, wy, wz, w, h, d, col, 0, 0, yaw + ry]);
  };
  const sign = (
    id: string,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    ry: number,
    title: string,
    subtitle: string | undefined,
    bg: string,
    fg: string,
    border: string,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    signs.push({ id, x: wx, y: wy, z: wz, w, h, ry: yaw + ry, title, subtitle, bg, fg, border });
  };
  const hit = (
    lx: number,
    lz: number,
    hw: number,
    hd: number,
    h: number,
    kind: ColliderSpec["kind"],
    label: string,
    ry = 0,
  ) => {
    const [wx, , wz] = toWorld(lx, 0, lz);
    colliders.push({ x: wx, z: wz, hw, hd, h, y: ay, yaw: yaw + ry, kind, label });
  };
  const bistroTable = (lx: number, lz: number, umbrellaCol?: string) => {
    box(lx, 0.78, lz, 1.35, 0.1, 1.35, "#7e4b31");
    box(lx, 0.38, lz, 0.16, 0.76, 0.16, "#2c343d");
    for (const [cx, cz] of [
      [-0.9, 0],
      [0.9, 0],
      [0, -0.9],
      [0, 0.9],
    ]) {
      box(lx + cx, 0.45, lz + cz, 0.44, 0.1, 0.44, "#9a5f3b");
      box(lx + cx, 0.22, lz + cz, 0.38, 0.44, 0.38, "#333d47");
    }
    if (umbrellaCol) {
      box(lx, 1.65, lz, 0.08, 2.2, 0.08, "#4b382e");
      box(lx, 2.75, lz, 2.5, 0.18, 2.5, umbrellaCol, 0, Math.PI / 4);
    }
  };
  const bike = (lx: number, lz: number, ry: number, col: string) => {
    box(lx, 0.52, lz, 0.12, 0.65, 1.45, col, 0, ry);
    box(lx, 0.96, lz + 0.35, 0.55, 0.09, 0.12, "#242c33", 0, ry);
  };
  const tree = (lx: number, lz: number, h = 7, foliage = "#3a6845") => {
    box(lx, h * 0.32, lz, 0.55, h * 0.64, 0.55, "#684433");
    box(lx, h * 0.78, lz, h * 0.58, h * 0.46, h * 0.58, foliage, 0, 0.4);
    box(lx + 0.6, h * 0.96, lz - 0.4, h * 0.42, h * 0.36, h * 0.42, "#517c4c", 0, 1.1);
  };
  return { box, glow, pane, sign, hit, bistroTable, bike, tree };
}

function buildAllDestinations() {
  const solid: BoxPart[] = [];
  const lit: BoxPart[] = [];
  const glass: BoxPart[] = [];
  const signs: SignSpec[] = [];
  const colliders: ColliderSpec[] = [];

  for (const d of WORLD_DESTINATIONS) {
    if (DRAW[d.archetype]) continue;
    const b = makeBuilder(solid, lit, glass, signs, colliders, d.x, d.y, d.z, d.yaw);

    if (d.archetype === "cinema") {
      // GRAND KOHSAR HISTORIC CINEMA (Art-Deco curved marquee, towering neon blade sign, poster bays!)
      b.box(0, 0.18, 0, 74, 0.36, 56, "#c6b9a2"); // Plaza paving
      b.box(0, 11.5, -4, 46, 23, 34, "#2d3544"); // Grand auditorium shell
      b.box(0, 13.5, 13, 38, 27, 8, "#3e3748"); // Art-deco stepped facade
      b.box(0, 28, 12, 22, 5.5, 9, "#4e394b"); // Crown parapet
      // Vertical fluted pilasters & warm art-deco trim
      for (let i = -4; i <= 4; i++) {
        b.box(i * 4.2, 13.5, 17.2, 0.9, 25, 0.9, "#d6be96");
      }
      // Iconic projecting curved Art-Deco marquee canopy!
      b.box(0, 5.8, 20.5, 28, 2.2, 7.5, "#7d1f35");
      b.box(0, 7.1, 20.5, 29, 0.45, 8.2, "#ffd166");
      b.glow(0, 5.8, 24.3, 27.2, 1.5, 0.22, "#fff0bd"); // Marquee fascia glow
      for (let i = -6; i <= 6; i++) {
        b.glow(i * 2.1, 4.6, 22.8, 0.35, 0.22, 0.35, "#ffe494"); // Under-marquee chase bulbs
      }
      // Towering illuminated vertical blade sign ("KOHSAR")
      b.box(0, 21.5, 19.8, 3.2, 22, 2.4, "#6e1b30");
      b.glow(0, 21.5, 21.1, 2.4, 20.5, 0.3, "#ffcf5c");
      b.glow(0, 33.2, 19.8, 2.1, 2.1, 2.1, "#ff6859"); // Rooftop art-deco beacon
      // Ticket booth & movie poster lightboxes
      b.box(0, 1.9, 19.2, 3.8, 3.4, 2.6, "#8c2c3c");
      b.pane(0, 2.2, 20.55, 2.8, 1.7, 0.14, "#85c7db");
      for (const sx of [-11, -6.8, 6.8, 11]) {
        b.box(sx, 2.5, 17.3, 2.4, 3.4, 0.35, "#232934");
        b.glow(sx, 2.5, 17.52, 2.0, 2.9, 0.12, sx < 0 ? "#ffb566" : "#7ad9ff");
      }
      // Velvet stanchions, outdoor planters & parked cinema bikes
      for (const sx of [-24, -18, 18, 24]) {
        b.box(sx, 0.7, 23, 2.4, 1.2, 2.4, "#8d7c68");
        b.box(sx, 1.6, 23, 2.1, 1.1, 2.1, "#3f6e49");
      }
      b.bike(-27, 16, 0.4, "#c74838");
      b.bike(-29, 16, 0.2, "#35688f");
      b.sign("sig-cinema-m", 0, 5.8, 24.5, 22, 2.0, 0, "KOHSAR GRAND CINEMA", "NOW SHOWING · 7PM & 10PM", "#5c1426", "#ffe8a3", "#ffbd4a");
      b.hit(0, 0, 24, 20, 26, "building", "Grand Kohsar Cinema");
    } else if (d.archetype === "hospital") {
      // NORTHSTAR GENERAL HOSPITAL CAMPUS (Terraced medical tower + Emergency Ambulance Bay!)
      b.box(0, 0.18, 0, 74, 0.36, 94, "#cfd7dd"); // Clean campus apron
      b.box(-8, 11, 0, 34, 22, 54, "#e6ecf0"); // Main clinical tower
      b.box(-8, 24.5, -8, 24, 6, 30, "#dce5eb"); // Upper surgical wing
      // Continuous horizontal glass curtain ribbons
      for (const y of [5.5, 10, 14.5, 19]) {
        b.pane(-8, y, 27.1, 31, 2.4, 0.16, "#5b8fa8");
        b.pane(9.1, y, 0, 0.16, 2.4, 50, "#5b8fa8");
      }
      // Iconic Red Medical Cross on tower facade & rooftop H-pad
      b.glow(9.4, 18.5, 0, 0.4, 4.8, 1.4, "#e63946");
      b.glow(9.4, 18.5, 0, 0.4, 1.4, 4.8, "#e63946");
      b.box(-8, 27.7, -8, 14, 0.25, 14, "#4b5563");
      b.glow(-8, 27.9, -8, 8, 0.12, 8, "#fbbf24");
      // Cantilevered EMERGENCY drive-through ambulance canopy!
      b.box(16, 5.4, 4, 14, 1.2, 22, "#f1f5f9");
      b.box(16, 6.2, 4, 14.4, 0.55, 22.4, "#d62828");
      for (const pz of [-5.5, 13.5]) {
        b.box(22.2, 2.7, pz, 0.85, 5.4, 0.85, "#cbd5e1");
      }
      // Ambulance bay driveway markings + parked emergency ambulance
      b.box(16, 0.22, 4, 9, 0.08, 20, "#3b4654");
      b.box(16, 1.5, 4, 3.0, 2.2, 6.6, "#f8fafc"); // Parked ambulance hull
      b.box(16, 1.4, 4, 3.08, 0.45, 6.65, "#dc2626");
      b.glow(16, 2.75, 5.8, 1.6, 0.26, 0.45, "#ef4444");
      // Pharmacy annex & landscaped patient courtyard
      b.box(-8, 3.2, 34, 22, 6.4, 12, "#d8e6e2");
      b.glow(3.2, 5.2, 34, 0.3, 1.4, 6, "#34d399");
      b.tree(20, -28, 8, "#3e704c");
      b.tree(20, 28, 8, "#3e704c");
      b.bistroTable(18, -16);
      b.bistroTable(18, 22);
      b.sign("sig-hosp", 23.2, 6.0, 4, 16, 2.1, Math.PI / 2, "NORTHSTAR HOSPITAL", "24H EMERGENCY · TRAUMA", "#b91c1c", "#ffffff", "#fca5a5");
      b.hit(-8, 2, 18, 32, 26, "building", "Northstar General Hospital");
    } else if (d.archetype === "markaz") {
      // JINNAH SECTOR MARKAZ PLAZA (Islamabad-inspired U-shaped neighborhood commercial hub!)
      b.box(0, 0.16, 0, 74, 0.32, 92, "#cfc5b4"); // Paved central court
      // Central Markaz parking court with crisp bay dividers
      b.box(10, 0.22, 0, 28, 0.08, 44, "#3b434f");
      for (let z = -18; z <= 18; z += 6) {
        b.box(10, 0.28, z, 11, 0.04, 0.2, "#e5e7eb");
      }
      // U-shaped 2-story Markaz retail blocks: Bakery, Pharmacy, Bookstore, Chai & Tandoor
      const shops: Array<[number, number, number, number, string, string, string]> = [
        [-16, -24, 18, 20, "#d7c3a8", "#a64034", "#ffdb78"], // Shalimar Bakery
        [-16, 0, 18, 22, "#cfe0da", "#1d6e5c", "#8affd1"], // Crescent Pharmacy
        [-16, 24, 18, 20, "#d9ccbc", "#26545a", "#f2bd74"], // Khyber Books
        [4, -36, 36, 14, "#d8bfa4", "#993c28", "#ffb859"], // Margalla Chai & Tandoor
        [4, 36, 36, 14, "#cbd4db", "#1b3a5c", "#5be3ff"], // Sadaf Electronics & Mart
      ];
      for (const [sx, sz, sw, sd, wall, awning, neon] of shops) {
        b.box(sx, 4.4, sz, sw, 8.8, sd, wall);
        b.box(sx, 9.0, sz, sw + 0.8, 0.55, sd + 0.8, "#524a42");
        b.pane(sx + (sw < 20 ? sw * 0.5 + 0.08 : 0), 2.1, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 0.08 : -sd * 0.5 - 0.08) : 0), sw < 20 ? 0.14 : sw * 0.72, 2.8, sw < 20 ? sd * 0.72 : 0.14, "#244354");
        b.box(sx + (sw < 20 ? sw * 0.5 + 1.4 : 0), 3.9, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 1.4 : -sd * 0.5 - 1.4) : 0), sw < 20 ? 2.8 : sw * 0.84, 0.35, sw < 20 ? sd * 0.84 : 2.8, awning);
        b.glow(sx + (sw < 20 ? sw * 0.5 + 0.3 : 0), 4.7, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 0.3 : -sd * 0.5 - 0.3) : 0), sw < 20 ? 0.22 : sw * 0.65, 0.85, sw < 20 ? sd * 0.65 : 0.22, neon);
      }
      // Outdoor chai tables, shade umbrellas, parked bicycles, shopping carts & delivery boxes
      for (const tz of [-16, -6, 6, 16]) {
        b.bistroTable(-3.5, tz, tz % 12 === 0 ? "#c95b38" : "#2f7a64");
      }
      b.bike(-5, -26, 0.2, "#d15836");
      b.bike(-5, -24, -0.1, "#376d8c");
      // Shopping cart corral & rear delivery crates + dumpster
      b.box(22, 0.9, -24, 3.2, 1.2, 2.2, "#9ca3af");
      b.box(-27, 0.8, -10, 1.8, 1.4, 2.4, "#2e5e4e"); // Waste container
      b.box(-27, 0.65, -5, 1.3, 1.1, 1.3, "#b07d4f"); // Delivery boxes
      b.box(-27, 0.55, -3.2, 1.1, 0.9, 1.1, "#9a6b40");
      b.tree(24, 26, 8, "#47784c");
      b.sign("sig-markaz", 24, 5.2, 0, 14, 2.1, Math.PI / 2, "JINNAH MARKAZ", "BAKERY · PHARMACY · BOOKS · CHAI", "#1e3a4c", "#ffe6a3", "#e6a947");
      b.hit(-16, 0, 10, 34, 9, "building", "Jinnah Markaz West");
      b.hit(4, -36, 18, 7.5, 9, "building", "Jinnah Markaz North");
      b.hit(4, 36, 18, 7.5, 9, "building", "Jinnah Markaz South");
    } else if (d.archetype === "bazaar") {
      // OLD TOWN ANARKALI BAZAAR (Vibrant overhead textile canopies & hanging lantern garlands along Prospect Row!)
      const canopyColors = ["#c84630", "#d9822b", "#2a7b6f", "#a63a50", "#d4a638", "#35668c"];
      // High overhead bazaar fabric banners spanning above Prospect streets (y = 7.4m — full truck/bus clearance!)
      for (let i = 0; i < 6; i++) {
        const dz = -78 + i * 31;
        if (Math.abs(dz) < 28) continue; // Keep Anarkali Roundabout clear
        b.box(0, 7.6, dz, 19, 0.14, 4.2, canopyColors[i % canopyColors.length]!, 0.08, 0, 0.04);
        for (let l = -3; l <= 3; l++) {
          b.glow(l * 2.5, 6.8, dz, 0.45, 0.62, 0.45, l % 2 ? "#ffd166" : "#ff875c");
        }
      }
      for (let i = 0; i < 6; i++) {
        const dx = -78 + i * 31;
        if (Math.abs(dx) < 28) continue;
        b.box(dx, 7.6, 0, 4.2, 0.14, 19, canopyColors[(i + 2) % canopyColors.length]!, 0, 0, 0.08);
        for (let l = -3; l <= 3; l++) {
          b.glow(dx, 6.8, l * 2.5, 0.45, 0.62, 0.45, l % 2 ? "#ffe38f" : "#ff9b71");
        }
      }
      // Colorful bazaar spice & textile stalls tucked cleanly inside the 4 civic corners (outside the 23m roundabout)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cx = sx * 36;
          const cz = sz * 32;
          b.box(cx, 1.4, cz, 5.2, 2.6, 3.6, "#8c4a32");
          b.box(cx, 3.1, cz, 6.0, 0.35, 4.4, canopyColors[(sx + sz + 4) % canopyColors.length]!);
          b.glow(cx, 2.5, cz, 3.6, 0.35, 2.2, "#ffd98a");
          b.box(cx + sx * 3.5, 0.65, cz, 1.4, 0.85, 1.4, "#d48c3b"); // Spice baskets
        }
      }
      b.sign("sig-bazaar", 0, 8.6, 36, 16, 1.9, 0, "ANARKALI BAZAAR", "SPICES · TEXTILES · STREET FOOD", "#6e222e", "#ffe59c", "#f5a642");
    } else if (d.archetype === "night_market") {
      // SAFFRON NIGHT FOOD MARKET (6 glowing food trucks + overhead Edison string lights + dining plaza!)
      b.box(0, 0.16, 0, 76, 0.32, 58, "#353d49"); // Stone courtyard
      b.box(0, 0.22, 0, 26, 0.08, 46, "#b8a993"); // Central pedestrian dining lane
      const truckColors = ["#c84b31", "#2b7a78", "#d98c2b", "#455a8c", "#9e3b5c", "#4d7c43"];
      // 3 food trucks on west, 3 on east facing the central dining avenue!
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1;
        const tz = -15 + (i % 3) * 15;
        const tx = side * 20;
        b.box(tx, 1.9, tz, 4.4, 3.2, 8.6, truckColors[i]!);
        b.box(tx, 3.6, tz, 4.6, 0.3, 8.8, "#f3ebd9");
        // Open serving hatch & warm glowing kitchen interior!
        b.box(tx - side * 2.8, 3.25, tz, 2.2, 0.16, 5.2, truckColors[i]!, 0, 0, side * 0.25);
        b.glow(tx - side * 2.25, 2.1, tz, 0.22, 1.45, 4.8, "#ffe296");
        // Counter shelf & chalkboard menu
        b.box(tx - side * 2.5, 1.15, tz, 0.75, 0.14, 5.0, "#7c4b30");
        b.box(tx - side * 3.8, 1.2, tz + 4.8, 0.35, 1.5, 0.9, "#1c2229");
      }
      // Overhead Edison festoon string lights crisscrossing the entire dining lane!
      for (const lz of [-20, -10, 0, 10, 20]) {
        b.box(-14, 3.6, lz, 0.22, 7.2, 0.22, "#2f3640");
        b.box(14, 3.6, lz, 0.22, 7.2, 0.22, "#2f3640");
        b.box(0, 6.6, lz, 28, 0.08, 0.08, "#22272e");
        for (let lx = -11; lx <= 11; lx += 2.75) {
          b.glow(lx, 6.2 + (lx * lx) * 0.004, lz, 0.34, 0.34, 0.34, "#ffdf85");
        }
      }
      // Busy communal dining tables down the center
      for (const tz of [-16, -8, 0, 8, 16]) {
        b.bistroTable(-4.5, tz);
        b.bistroTable(4.5, tz);
      }
      b.sign("sig-night", 0, 6.4, 26, 18, 2.1, 0, "SAFFRON NIGHT MARKET", "KARAHI · KEBAB · CHAI · 5PM–2AM", "#4a1b2b", "#ffdf85", "#f59e0b");
      b.hit(-20, 0, 4, 22, 4, "counter", "Food Trucks West");
      b.hit(20, 0, 4, 22, 4, "counter", "Food Trucks East");
    } else if (d.archetype === "construction") {
      // MARGALLA HEIGHTS ACTIVE CONSTRUCTION ZONE (Exposed steel/concrete frame, scaffolding, excavator, site office!)
      b.box(0, 0.14, 0, 84, 0.28, 66, "#8a7c69"); // Graded gravel/dirt site pad
      // Temporary corrugated site fencing & orange/white roadwork barricades
      for (let x = -38; x <= 38; x += 6) {
        b.box(x, 1.0, 31, 5.2, 1.8, 0.25, x % 12 === 0 ? "#d97706" : "#4b5563");
        b.box(x, 1.0, -31, 5.2, 1.8, 0.25, "#4b5563");
      }
      // Multi-story exposed concrete slabs + steel columns (in-progress structure!)
      for (let fl = 0; fl < 5; fl++) {
        const y = 0.4 + fl * 4.4;
        b.box(-4, y, -4, 34, 0.65, 24, "#9ca3af"); // Concrete floor slab
        for (const cx of [-19, -9, 1, 11]) {
          for (const cz of [-14, -4, 6]) {
            b.box(cx, y + 2.2, cz, 0.9, 4.4, 0.9, "#6b7280");
          }
        }
        // Exposed rebar & partial brick infill on lower 2 floors
        if (fl < 2) {
          b.box(-19, y + 2.1, -4, 0.55, 3.8, 18, "#9c523b");
          b.box(-4, y + 2.1, -14, 28, 3.8, 0.55, "#9c523b");
        }
      }
      // Steel scaffolding & safety netting along front face
      for (let x = -18; x <= 10; x += 4.5) {
        b.box(x, 9.5, 9.5, 0.2, 19, 0.2, "#cbd5e1");
      }
      for (const y of [4.8, 9.2, 13.6, 18]) {
        b.box(-4, y, 9.2, 30, 0.22, 1.4, "#b88746");
      }
      // Tower crane mast base (rotating jib animated separately in LivingDestinations!)
      b.box(22, 19, -8, 2.4, 38, 2.4, "#e6a817");
      b.box(22, 0.9, -8, 6.2, 1.8, 6.2, "#6b7280"); // Concrete ballast
      // Yellow excavator & material stacks (steel pipes, lumber, palletized bricks)
      b.box(24, 1.2, 14, 4.2, 1.2, 6.2, "#2c3138"); // Tracks
      b.box(24, 2.7, 13, 3.6, 2.2, 4.6, "#eab308"); // Cab & boom
      b.box(24, 4.4, 18, 0.7, 0.7, 5.4, "#ca8a04", -0.5);
      b.box(-28, 1.1, 16, 4.6, 2.2, 3.8, "#a64b35"); // Brick pallets
      b.box(-20, 0.7, 18, 6.5, 1.2, 2.4, "#c89d66"); // Stacked timber
      // Portable site office container + warning beacon
      b.box(-28, 1.7, -14, 4.2, 3.2, 10.5, "#dbe4eb");
      b.box(-28, 3.4, -14, 4.4, 0.3, 10.8, "#1d4ed8");
      b.glow(-25.8, 2.1, -14, 0.16, 1.1, 2.4, "#ffe7a3");
      b.sign("sig-const", 0, 3.4, 31.6, 16, 2.0, 0, "CAUTION · CONSTRUCTION", "MARGALLA HEIGHTS PHASE II", "#d97706", "#111827", "#fef08a");
      b.hit(-4, -4, 21, 16, 22, "building", "Construction Frame");
      b.hit(24, 14, 3, 4, 4, "counter", "Excavator");
      b.hit(-28, -14, 2.5, 5.5, 3.5, "building", "Site Office");
    } else if (d.archetype === "workshop") {
      // AL-NOOR HISTORIC AUTO WORKSHOP (Open brick bays, hydraulic lift, stacked tires, luminous signage!)
      b.box(0, 0.16, 0, 68, 0.32, 62, "#595e66"); // Concrete forecourt
      b.box(0, 5.2, -10, 42, 10.4, 22, "#7f3c2d"); // Heritage brick workshop hall
      b.box(0, 10.6, -10, 43.2, 0.75, 23, "#3b424c"); // Sawtooth industrial roof cap
      // 3 wide open service bays + interior hydraulic lift & diagnostic light
      for (const bx of [-12, 0, 12]) {
        b.box(bx, 3.1, 1.2, 8.6, 6.0, 0.5, "#1f252d");
        b.glow(bx, 5.8, 1.4, 7.6, 0.35, 0.35, "#fff2c6");
        // Hydraulic two-post lift columns inside bay
        b.box(bx - 2.6, 2.3, -2, 0.35, 4.6, 0.35, "#2563eb");
        b.box(bx + 2.6, 2.3, -2, 0.35, 4.6, 0.35, "#2563eb");
      }
      // Car Wash gantry arch on the east bay
      b.box(24, 3.4, 10, 9.5, 0.9, 6.5, "#1e4b6b");
      b.box(19.5, 1.7, 10, 0.65, 3.4, 6.2, "#2c6891");
      b.box(28.5, 1.7, 10, 0.65, 3.4, 6.2, "#2c6891");
      b.glow(24, 3.9, 13.4, 7.5, 0.5, 0.16, "#7ae2ff");
      // Stacked tires, oil drums, tools & service bay stripes
      for (let k = 0; k < 4; k++) {
        b.box(-24, 0.35 + k * 0.55, 12, 1.2, 0.48, 1.2, "#1c2026");
      }
      b.box(-21, 0.75, 12, 0.9, 1.3, 0.9, "#c93b2b"); // Red oil drum
      b.box(-19.5, 0.75, 12, 0.9, 1.3, 0.9, "#2563eb"); // Blue oil drum
      b.sign("sig-work", 0, 8.6, 1.4, 22, 2.2, 0, "AL-NOOR AUTO WORKS", "COACHWORK · TUNING · CAR WASH", "#2a2e36", "#ffbe55", "#e08b36");
      b.hit(0, -10, 21.5, 11.5, 11, "building", "Al-Noor Auto Workshop");
    } else if (d.archetype === "civic_precinct") {
      // EXCHANGE CIVIC PRECINCT (Police Station + Fire Station + Public Library!)
      b.box(0, 0.16, 0, 82, 0.32, 62, "#c6bfb0");
      // West wing: Police Station with blue beacon & cruiser bay
      b.box(-22, 5.5, -6, 22, 11, 22, "#d8dde3");
      b.box(-22, 11.2, -6, 22.8, 0.6, 22.8, "#1e3a5f");
      b.glow(-22, 7.6, 5.3, 12, 0.8, 0.2, "#38bdf8");
      // Center: Sunlit Public Library with colonnade steps
      b.box(0, 6.8, -8, 18, 13.6, 24, "#dfd2bc");
      for (let i = -3; i <= 3; i++) {
        b.box(i * 2.4, 5.5, 4.4, 0.75, 10.5, 0.75, "#ede3d2");
      }
      // East wing: Fire Station with twin crimson apparatus bay doors!
      b.box(22, 5.2, -6, 22, 10.4, 22, "#9c3329");
      b.box(22, 10.6, -6, 22.8, 0.6, 22.8, "#d9ccb8");
      for (const fx of [17, 27]) {
        b.box(fx, 2.6, 5.2, 6.2, 5.0, 0.4, "#c92a2a");
        b.pane(fx, 3.6, 5.45, 5.2, 1.3, 0.12, "#dbeafe");
      }
      b.sign("sig-pol", -22, 9.2, 5.4, 13, 1.6, 0, "NORTHSTAR POLICE", "EXCHANGE PRECINCT", "#1e3a5f", "#e0f2fe", "#38bdf8");
      b.sign("sig-fire", 22, 8.6, 5.4, 13, 1.6, 0, "FIRE STATION 04", "EMERGENCY RESPONSE", "#7f1d1d", "#fef2f2", "#f87171");
      b.hit(-22, -6, 11.5, 11.5, 12, "building", "Police Precinct");
      b.hit(0, -8, 9.5, 12.5, 14, "building", "Public Library");
      b.hit(22, -6, 11.5, 11.5, 11, "building", "Fire Station");
    } else if (d.archetype === "petrol") {
      // MARGALLA FOOTHILL PETROL & SERVICE OASIS (Glowing cantilevered canopy, pumps, price totem, mart!)
      b.box(0, 0.14, 0, 44, 0.28, 36, "#464d59"); // Concrete service apron
      // Cantilevered Petrol Station Canopy
      b.box(-4, 5.8, 2, 22, 1.3, 14, "#f4f4f0");
      b.box(-4, 6.2, 2, 22.4, 0.55, 14.4, "#d94326"); // Red/amber station fascia band
      b.glow(-4, 5.1, 2, 18, 0.18, 10, "#fff4d1"); // Bright under-canopy LED soffit!
      // 4 fuel pump islands with nozzles & concrete bollards
      for (const px of [-9, 1]) {
        b.box(px, 2.9, 2, 0.85, 5.8, 0.85, "#d8dee6"); // Canopy column
        for (const pz of [-2.4, 6.4]) {
          b.box(px, 0.22, pz, 1.6, 0.32, 3.8, "#cbd5e1");
          b.box(px, 1.25, pz, 0.95, 1.85, 1.25, "#e63946");
          b.glow(px, 1.6, pz + 0.65, 0.68, 0.52, 0.1, "#9ef0ff"); // Digital pump readout
        }
      }
      // Convenience Mart & Highway Chai Shop behind canopy
      b.box(13, 2.6, -4, 11, 5.2, 18, "#e2d7c3");
      b.box(13, 5.4, -4, 11.8, 0.5, 18.8, "#225750");
      b.pane(7.4, 2.1, -4, 0.16, 2.8, 12, "#7ab4c7");
      b.glow(7.3, 4.4, -4, 0.2, 0.75, 10, "#ffcf5c");
      // Tall illuminated highway fuel price totem!
      b.box(-18, 5.4, 12, 2.8, 10.8, 1.1, "#1e3a4c");
      b.glow(-18, 7.6, 12.6, 2.3, 2.2, 0.18, "#ff5c47");
      b.glow(-18, 4.8, 12.6, 2.1, 2.4, 0.18, "#a7f3d0");
      b.bistroTable(12, 10, "#d96b38");
      b.sign("sig-petrol", -4, 6.2, 9.4, 15, 1.7, 0, "NORTHSTAR PETROL", "24H FUEL · WASH · CHAI MART", "#b91c1c", "#fef08a", "#fbbf24");
      b.hit(13, -4, 6, 9.5, 5.6, "building", "Petrol Mart");
      b.hit(-18, 12, 1.6, 1.0, 11, "pole", "Fuel Price Totem");
    } else if (d.archetype === "village") {
      // CHINAR VALLEY VILLAGE & ROADSIDE BAZAAR (Pakistani foothill settlement + mosque minaret + dhaba + farm!)
      b.box(0, 0.14, 0, 74, 0.28, 62, "#a8987e"); // Packed earth village square
      // Terraced mud-plaster & stone village homes with rooftop parapets & laundry lines
      const homes: Array<[number, number, number, number, number, string]> = [
        [-22, -16, 12, 5.2, 10, "#d9c2a3"],
        [-8, -22, 14, 6.0, 11, "#cfb18e"],
        [10, -18, 13, 4.8, 10, "#e2cfb2"],
        [24, -10, 12, 5.4, 12, "#cbb08c"],
        [22, 12, 14, 5.0, 10, "#d7bfa0"],
        [-20, 14, 12, 4.8, 10, "#c8a983"],
      ];
      for (const [hx, hz, hw, hh, hd, col] of homes) {
        b.box(hx, hh * 0.5, hz, hw, hh, hd, col);
        b.box(hx, hh + 0.35, hz, hw + 0.4, 0.7, hd + 0.4, "#b2916c"); // Rooftop parapet
        b.box(hx, 1.6, hz + hd * 0.5 + 0.1, 1.5, 2.7, 0.2, "#593828"); // Carved wooden door
        b.glow(hx - hw * 0.25, hh * 0.55, hz + hd * 0.5 + 0.12, 1.3, 1.3, 0.14, "#ffd98a");
        b.hit(hx, hz, hw * 0.52, hd * 0.52, hh, "building", "Village House");
      }
      // Graceful village mosque with white dome & slender minaret!
      b.box(0, 3.6, -4, 12, 7.2, 11, "#efe9dc");
      b.box(0, 8.6, -4, 6.2, 3.2, 6.2, "#e5efe8", 0, Math.PI / 4); // Dome crown
      b.box(6.8, 9.5, 0.8, 2.1, 19, 2.1, "#f3eee3"); // Slender minaret
      b.box(6.8, 19.6, 0.8, 2.6, 1.4, 2.6, "#2c7a6b"); // Emerald minaret cupola
      b.glow(6.8, 18.2, 0.8, 2.25, 0.65, 2.25, "#ffe49e");
      b.hit(0, -4, 6.5, 6, 10, "building", "Chinar Village Mosque");
      // Vibrant Roadside Chai Dhaba & Fruit Stalls with charpoys & hanging bulbs
      b.box(-6, 1.7, 16, 12, 3.4, 6.5, "#8f3c26");
      b.box(-6, 3.6, 18.5, 13.5, 0.3, 10, "#2b6e5c"); // Shaded reed canopy
      b.glow(-6, 2.9, 19.5, 10, 0.35, 0.35, "#ffdd82");
      b.bistroTable(-9, 22);
      b.bistroTable(-3, 22);
      // Colorful laundry line strung between village rooftops + parked red tractor + hay bales
      b.box(-15, 6.4, -19, 11, 0.06, 0.06, "#444");
      for (let i = 0; i < 4; i++) {
        b.box(-19 + i * 2.5, 5.7, -19, 1.2, 1.2, 0.14, ["#d9534f", "#f0ad4e", "#5bc0de", "#f5f5f5"][i]!);
      }
      b.box(14, 1.3, 18, 2.6, 2.0, 4.2, "#b91c1c"); // Village tractor
      b.box(19, 0.9, 18, 2.2, 1.6, 2.2, "#c8a355"); // Hay bale
      b.tree(16, -6, 8.5, "#487344");
      b.tree(15, 4, 8.0, "#598047");
      b.sign("sig-vil", -6, 4.3, 23.4, 13, 1.6, 0, "CHINAR VALLEY DHABA", "FRESH CHAI · PARATHA · ORCHARD FRUIT", "#7c2d12", "#fef08a", "#f59e0b");
    } else if (d.archetype === "railway") {
      // KOHSAR MOUNTAIN RAILWAY STATION (Heritage hill station, iron track, vintage steam locomotive + coaches!)
      b.box(0, 0.25, 0, 86, 0.5, 36, "#9e9280"); // Gravel station yard
      // Heritage sandstone & forest-green gable station house
      b.box(-6, 4.2, 8, 26, 8.4, 12, "#d8c3a5");
      b.box(-6, 8.8, 8, 28, 1.2, 14.5, "#245448"); // Green hill-station roof
      b.box(-6, 10.6, 8, 22, 2.6, 9, "#1f473d");
      b.box(-6, 4.4, -1, 34, 0.35, 7.5, "#2d5f52"); // Timber platform awning
      for (const px of [-20, -11, -2, 7]) {
        b.box(px, 2.2, -4.2, 0.42, 4.4, 0.42, "#593b2c");
      }
      // Raised stone passenger platform
      b.box(0, 0.75, -1, 66, 1.1, 7.5, "#b7ab98");
      // Railway tracks (steel rails + timber sleepers extending 120m across the mountain shelf!)
      for (let rx = -58; rx <= 58; rx += 2.2) {
        b.box(rx, 0.34, -8.5, 0.45, 0.16, 3.6, "#5c4230");
      }
      b.box(0, 0.48, -7.4, 118, 0.16, 0.22, "#7f8c96");
      b.box(0, 0.48, -9.6, 118, 0.16, 0.22, "#7f8c96");
      // Vintage Steam Locomotive (black boiler, brass dome, red cowcatcher, warm headlamp!)
      b.box(22, 2.4, -8.5, 11.5, 2.6, 3.2, "#1c222a"); // Boiler & cab
      b.box(18, 3.6, -8.5, 3.8, 2.4, 3.3, "#27313d"); // Engineer cab
      b.box(25.5, 4.1, -8.5, 1.0, 2.1, 1.0, "#15191f"); // Smokestack chimney
      b.box(22.5, 3.9, -8.5, 1.3, 1.1, 1.3, "#d4a441"); // Brass steam dome
      b.box(28.4, 1.3, -8.5, 1.6, 1.3, 3.1, "#a62b2b"); // Red cowcatcher
      b.glow(28.1, 2.9, -8.5, 0.24, 0.85, 0.85, "#fff0a8"); // Warm locomotive headlamp
      // Two heritage forest-green & cream passenger coaches!
      for (const cx of [3, -15]) {
        b.box(cx, 2.6, -8.5, 15.5, 3.2, 3.2, "#245749");
        b.box(cx, 4.35, -8.5, 15.9, 0.45, 3.4, "#d9cfb8");
        b.glow(cx, 2.9, -6.85, 13.2, 1.05, 0.12, "#ffe296"); // Warm lit carriage windows
        b.glow(cx, 2.9, -10.15, 13.2, 1.05, 0.12, "#ffe296");
      }
      // Semaphore railway signal mast
      b.box(34, 5.2, -5.5, 0.42, 10.4, 0.42, "#d4cab8");
      b.box(34, 9.2, -4.4, 0.22, 0.65, 2.4, "#dc2626");
      b.glow(34, 9.6, -5.5, 0.55, 0.55, 0.55, "#4ade80");
      b.sign("sig-rail", -6, 6.2, 14.3, 16, 1.8, 0, "KOHSAR RAILWAY", "ALTITUDE 1,420M · MOUNTAIN LINE", "#1e463a", "#ffeaad", "#d4a441");
      b.hit(-6, 8, 13.5, 6.5, 9, "building", "Kohsar Station House");
      b.hit(5, -8.5, 26, 2.2, 4.6, "building", "Mountain Steam Train");
    } else if (d.archetype === "diner") {
      // BIG CEDAR PASS ROADSIDE DINER & SCENIC OVERLOOK!
      b.box(0, 0.14, 0, 38, 0.28, 30, "#4c525c"); // Turnout pad
      b.box(-4, 2.6, -2, 18, 5.2, 10, "#9c3e2c"); // Classic timber & brick roadside diner
      b.box(-4, 5.4, -2, 19.6, 0.6, 11.4, "#284d66"); // Turquoise roof overhang
      b.glow(-4, 4.8, 3.2, 16, 0.45, 0.2, "#ff9955"); // Neon eaves tube
      b.pane(-4, 2.4, 3.1, 14, 2.2, 0.14, "#7cc4d9");
      b.glow(-4, 2.3, 2.7, 13, 1.8, 0.2, "#ffd98c"); // Warm glowing diner interior
      // Towering Highway Roadside Diner Sign ("BIG CEDAR DINER")
      b.box(12, 5.2, 4, 0.55, 10.4, 0.55, "#3b424c");
      b.box(12, 8.2, 4, 7.6, 3.8, 0.8, "#1f3c52");
      b.glow(12, 8.2, 4.45, 7.0, 3.2, 0.16, "#ffcf6e");
      // Outdoor scenic picnic terrace overlooking the mountain pass
      b.bistroTable(-8, 8, "#d97736");
      b.bistroTable(-1, 8, "#2a7b6f");
      b.bistroTable(6, 8);
      b.sign("sig-diner", -4, 6.5, 3.8, 14, 1.8, 0, "BIG CEDAR DINER", "HOT COFFEE · PASS OVERLOOK", "#1e3a4c", "#ffd670", "#f97316");
      b.hit(-4, -2, 9.5, 5.5, 6, "building", "Big Cedar Diner");
    } else if (d.archetype === "farmstead") {
      // PINE CREST FARMSTEAD & ORCHARD (Western Pine Dirt Track destination!)
      b.box(0, 0.14, 0, 56, 0.28, 48, "#94846b");
      b.box(-10, 3.4, -6, 14, 6.8, 11, "#d9cbb4"); // Stone farmhouse
      b.box(-10, 7.6, -6, 15.8, 2.2, 12.6, "#8c4232"); // Terracotta pitched cap
      b.glow(-10, 3.1, -0.4, 6, 1.6, 0.16, "#ffde94");
      b.box(12, 3.8, -8, 15, 7.6, 12, "#87392b"); // Red timber barn
      b.box(12, 8.2, -8, 16.2, 1.6, 13.2, "#464d56");
      // Orchard rows, wooden paddock fence & stacked hay bales
      for (const ox of [-20, -10, 0, 10, 20]) {
        b.tree(ox, 12, 6.5, ox % 20 === 0 ? "#b86b3a" : "#4b7a46");
      }
      for (let fx = -24; fx <= 24; fx += 6) {
        b.box(fx, 0.8, 20, 5.4, 0.22, 0.22, "#6b4d38");
        b.box(fx, 0.65, 20, 0.26, 1.3, 0.26, "#593e2c");
      }
      b.box(2, 0.85, 4, 2.2, 1.5, 2.2, "#cfa858");
      b.box(4.8, 0.85, 4.5, 2.2, 1.5, 2.2, "#c29b4d");
      b.hit(-10, -6, 7.5, 6, 8, "building", "Pine Crest Farmhouse");
      b.hit(12, -8, 8, 6.5, 9, "building", "Pine Crest Barn");
    } else if (d.archetype === "park_pavilion") {
      // CROWN PARK CHAI PAVILION & NEIGHBORHOOD SPORTS COURT!
      b.box(0, 0.14, 0, 38, 0.28, 32, "#c8bca8");
      // Timber chai pavilion
      b.box(-9, 3.6, 0, 11, 0.45, 14, "#2c6154");
      for (const px of [-13.5, -4.5]) {
        for (const pz of [-6, 6]) {
          b.box(px, 1.8, pz, 0.45, 3.6, 0.45, "#6b4330");
        }
      }
      b.box(-9, 1.1, 0, 3.2, 2.2, 6.5, "#8c4a32");
      b.glow(-9, 3.1, 0, 6, 0.3, 8, "#ffe296");
      // Neighborhood basketball / recreation court!
      b.box(9, 0.22, 0, 15, 0.08, 24, "#35687a");
      b.box(9, 0.26, 0, 13.6, 0.04, 22.6, "#b85c38");
      b.box(9, 0.28, 0, 13.6, 0.04, 0.24, "#f4f1ea");
      for (const hz of [-11.5, 11.5]) {
        b.box(9, 2.2, hz, 0.3, 4.4, 0.3, "#374151");
        b.box(9, 3.8, hz - Math.sign(hz) * 0.6, 2.2, 1.3, 0.15, "#f8fafc");
      }
      b.bistroTable(-9, 10, "#d1683a");
      b.bistroTable(-9, -10, "#2f7a64");
      b.sign("sig-park", -9, 4.4, 7.4, 9, 1.3, 0, "CROWN CHAI PAVILION", "KASHMIRI TEA & COURT", "#1f4d43", "#ffe6a3", "#e6a947");
      b.hit(-9, 0, 2.0, 3.6, 3, "counter", "Crown Chai Counter");
    }
  }

  return { solid, lit, glass, signs, colliders };
}

function makeSignTexture(s: SignSpec): T.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = s.border;
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = s.fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 44px system-ui, -apple-system, sans-serif";
  g.fillText(s.title, 256, s.subtitle ? 48 : 64, 468);
  if (s.subtitle) {
    g.font = "700 22px system-ui, -apple-system, sans-serif";
    g.globalAlpha = 0.9;
    g.fillText(s.subtitle, 256, 92, 468);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function InstancedBoxes({
  items,
  mode,
}: {
  items: BoxPart[];
  mode: "solid" | "lit" | "glass";
}) {
  const ref = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !items.length) return;
    const o = new T.Object3D();
    const col = new T.Color();
    for (let i = 0; i < items.length; i++) {
      const [x, y, z, w, h, d, c, rx = 0, rz = 0, ry = 0] = items[i]!;
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz, "YXZ");
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(c));
    }
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);

  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      frustumCulled={false}
      castShadow={mode === "solid"}
      receiveShadow={mode === "solid"}
    >
      <boxGeometry />
      {mode === "lit" ? (
        <meshBasicMaterial toneMapped={false} />
      ) : mode === "glass" ? (
        <meshStandardMaterial
          roughness={0.14}
          metalness={0.35}
          transparent
          opacity={0.78}
        />
      ) : (
        <meshStandardMaterial
          roughness={0.82}
          flatShading
          onBeforeCompile={masonry}
        />
      )}
    </instancedMesh>
  );
}

export function LivingDestinations({
  space,
  hour,
  rain,
}: {
  space: Space;
  hour: number;
  rain: number;
}) {
  const data = useMemo(() => buildAllDestinations(), []);
  const craneRef = useRef<T.Group>(null);
  const steamRef = useRef<T.Group>(null);
  const beaconRef = useRef<T.Group>(null);

  const signTextures = useMemo(() => {
    if (typeof window === "undefined") return [];
    return data.signs.map((s) => ({ spec: s, tex: makeSignTexture(s) }));
  }, [data.signs]);

  useEffect(() => {
    return () => {
      for (const s of signTextures) s.tex.dispose();
    };
  }, [signTextures]);

  // Register solid landmark colliders cleanly into the authoritative GroundIndex
  useLayoutEffect(() => {
    const clean = data.colliders.map((c) =>
      space.add(c.x, c.z, c.hw, c.hd, c.h, c.kind, c.label),
    );
    return () => clean.forEach((rm) => rm());
  }, [space, data.colliders]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const sched = citySchedule(hour, rain, 0);
    // 1. Tower crane jib rotates smoothly during daytime construction hours
    if (craneRef.current) {
      craneRef.current.rotation.y =
        0.5 + Math.sin(t * 0.14) * 0.9 * (0.2 + 0.8 * sched.construction);
    }
    // 2. Vintage steam locomotive rising puffs at Kohsar Mountain Railway Station
    if (steamRef.current) {
      steamRef.current.children.forEach((puff, i) => {
        const phase = (t * 0.55 + i * 0.2) % 1;
        puff.position.set(phase * 4.5, phase * 11, Math.sin(t + i) * phase * 1.4);
        const s = 0.5 + phase * 2.2;
        puff.scale.set(s, s * 0.85, s);
      });
    }
    // 3. Subtle pulsing emergency beacons at Hospital & Police/Fire Precinct
    if (beaconRef.current) {
      const pulse = Math.sin(t * 6) > 0;
      beaconRef.current.children.forEach((b, i) => {
        b.visible = i % 2 === 0 ? pulse : !pulse;
      });
    }
  });

  return (
    <group>
      <InstancedBoxes items={data.solid} mode="solid" />
      <InstancedBoxes items={data.lit} mode="lit" />
      <InstancedBoxes items={data.glass} mode="glass" />

      {/* Illuminated Architectural Canvas Signage */}
      {signTextures.map(({ spec, tex }) => (
        <mesh
          key={spec.id}
          position={[spec.x, spec.y, spec.z]}
          rotation={[0, spec.ry, 0]}
        >
          <planeGeometry args={[spec.w, spec.h]} />
          <meshBasicMaterial map={tex} toneMapped={false} side={T.DoubleSide} />
        </mesh>
      ))}

      {/* Animated Yellow Tower Crane Jib at Margalla Heights Construction Site */}
      <group ref={craneRef} position={[-338, 38.5, -1216]}>
        <mesh position={[12, 0, 0]}>
          <boxGeometry args={[42, 1.8, 1.8]} />
          <meshStandardMaterial color="#f5b81c" roughness={0.55} />
        </mesh>
        <mesh position={[-12, -0.4, 0]}>
          <boxGeometry args={[7, 2.6, 2.8]} />
          <meshStandardMaterial color="#4b5563" roughness={0.8} />
        </mesh>
        <mesh position={[22, -7.5, 0]}>
          <boxGeometry args={[0.25, 14, 0.25]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[22, -14.8, 0]}>
          <boxGeometry args={[3.2, 1.2, 1.6]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>

      {/* Rising Steam Plume from Kohsar Mountain Railway Locomotive */}
      <group ref={steamRef} position={[705.5, 27.5, -1672.5]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <dodecahedronGeometry args={[1.1, 0]} />
            <meshStandardMaterial
              color="#eef2f6"
              transparent
              opacity={0.48}
              roughness={1}
            />
          </mesh>
        ))}
      </group>

      {/* Emergency Beacons (Northstar General Hospital + Exchange Police/Fire) */}
      <group ref={beaconRef}>
        <mesh position={[-1494, 4.1, -36]}>
          <boxGeometry args={[0.55, 0.45, 0.55]} />
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </mesh>
        <mesh position={[-1494, 4.1, -68]}>
          <boxGeometry args={[0.55, 0.45, 0.55]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
        <mesh position={[-382, 11.9, 1213]}>
          <boxGeometry args={[0.65, 0.45, 0.65]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
        <mesh position={[-338, 11.4, 1213]}>
          <boxGeometry args={[0.65, 0.45, 0.65]} />
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
