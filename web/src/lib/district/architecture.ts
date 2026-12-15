export interface Profile {
  username: string;
  commits: number | null;
  repositories: number | null;
  stars: number | null;
  language: string | null;
  cohort: string | null;
}

export const families = [
  [
    "Glass spire",
    "Modern glass",
    "Slender glazed shafts rise beside a lower shoulder tower.",
  ],
  [
    "Crown tower",
    "Art Deco",
    "Stepped shoulders and limestone fins draw the eye to a gilded spire.",
  ],
  [
    "Cantilever house",
    "Brutalist",
    "A narrow concrete core carries projecting, offset galleries.",
  ],
  [
    "Orbital laboratory",
    "Futuristic research",
    "An elevated instrument pod sits above a ring of observation decks.",
  ],
  [
    "Kiln works",
    "Industrial",
    "A brick workshop shares its yard with kiln stacks and a sawtooth roof.",
  ],
  [
    "Courtyard haveli",
    "Pakistani vernacular",
    "Shaded wings frame an open court, with a domed corner pavilion and pierced screens.",
  ],
  [
    "Arcade house",
    "Minimalist commercial",
    "A thin canopy shelters a recessed shopfront and an open colonnade.",
  ],
  [
    "Hillside gardens",
    "Terraced ecological",
    "Inhabited steps carry planted terraces, receding toward the ridge.",
  ],
  [
    "Bridge campus",
    "Modular technology",
    "Two separate work blocks connect through an elevated glazed bridge.",
  ],
  [
    "Helix pavilion",
    "Organic",
    "Elliptical floor plates turn and drift around a curved spine.",
  ],
] as const;

export type Shape = "box" | "drum" | "dome" | "spire" | "shed" | "arcade";
export type Surface = "stone" | "glass" | "metal" | "light";
export interface Part {
  shape: Shape;
  surface: Surface;
  color: string;
  position: [number, number, number];
  size: [number, number, number];
  turn: number;
}

export function hash(value: string) {
  let result = 2166136261;
  for (const char of value.trim().toLowerCase())
    result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}

export function design(profile: Profile) {
  const seed = hash(profile.username);
  const family = seed % families.length;
  const width = 6.5 + ((seed >>> 12) % 30) / 10;
  const depth = 6 + ((seed >>> 8) % 32) / 10;
  const height =
    6 + Math.min(19, Math.log2(1 + Math.max(0, profile.commits ?? 0)) * 1.32);
  const bays =
    2 +
    Math.min(
      5,
      Math.floor(Math.log2(1 + Math.max(0, profile.repositories ?? 0)) / 1.7),
    );
  const glass = profile.language
    ? ["#498787", "#687f91", "#71978c", "#546f7b"][hash(profile.language) % 4]
    : "#738380";
  const stone = ["#d7c9a7", "#ede1c9", "#c4b394", "#cfad91"][(seed >>> 5) % 4];
  const copper = "#a76b45",
    leaf = "#748a53",
    brick = "#b97151",
    trim = "#f2deb7";
  const parts: Part[] = [];
  // Coordinates use a bottom elevation; all stored primitive origins are centered.
  function add(
    shape: Shape,
    x: number,
    bottom: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    surface: Surface = "stone",
    turn = 0,
  ) {
    parts.push({
      shape,
      surface,
      color,
      position: [x, bottom + h / 2, z],
      size: [w, h, d],
      turn,
    });
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = stone,
  ) {
    add("box", x, y, z, w, h, d, color, color === glass ? "glass" : "stone");
  }
  function fins(
    x: number,
    y: number,
    z: number,
    span: number,
    h: number,
    color = trim,
  ) {
    for (let i = 0; i < bays; i++)
      block(x + span * ((i + 0.5) / bays - 0.5), y, z, 0.19, h, 0.28, color);
  }
  // Window strips follow the exposed faces of a wing, including its side elevations.
  function windows(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rows: number,
    pitch: number,
  ) {
    for (let row = 0; row < rows; row++) {
      for (let bay = 0; bay < bays; bay++) {
        const offset = (bay + 0.5) / bays - 0.5;
        for (const side of [-1, 1]) {
          block(
            x + w * offset,
            y + row * pitch,
            z + side * d * 0.502,
            (w * 0.66) / bays,
            pitch * 0.36,
            0.08,
            glass,
          );
          block(
            x + side * w * 0.502,
            y + row * pitch,
            z + d * offset,
            0.08,
            pitch * 0.36,
            (d * 0.66) / bays,
            glass,
          );
        }
      }
    }
  }
  const variant = (seed >>> 15) % 3;
  const w = width,
    d = depth,
    h = height;
  const steps = 3 + ((seed >>> 18) % 4);
  switch (family) {
    case 0:
      block(-w * 0.15, 0, 0, w * 0.65, h * 1.38, d * 0.78, glass);
      block(
        w * 0.3,
        0,
        d * 0.12,
        w * 0.36,
        h * (0.5 + variant * 0.23),
        d * 0.76,
        glass,
      );
      for (let i = 0; i < bays; i++)
        block(
          w * 0.48,
          0,
          d * 0.12 + (i / bays - 0.4) * d * 0.65,
          0.12,
          h * (0.5 + variant * 0.23),
          0.14,
          trim,
        );
      fins(-w * 0.15, 0, d * 0.39, w * 0.62, h * 1.38);
      for (let i = 1; i <= steps; i++)
        block(
          -w * 0.15,
          (h * 1.32 * i) / steps,
          0,
          w * 0.67,
          0.17,
          d * 0.8,
          trim,
        );
      block(-w * 0.15, h * 1.38, 0, w * 0.35, 1, d * 0.5, copper);
      break;
    case 1:
      for (let i = 0; i < 3 + variant; i++) {
        const stepH = (h * 1.05) / (3 + variant),
          taper = 1 - (i * 0.58) / (2 + variant);
        block(0, stepH * i, 0, w * taper, stepH, d * taper);
        windows(
          0,
          stepH * i + stepH * 0.26,
          0,
          w * taper,
          d * taper,
          2,
          stepH * 0.38,
        );
      }
      fins(0, 0, d * 0.5, w * 0.86, h * 0.45);
      add(
        "spire",
        0,
        h * 1.05,
        0,
        w * 0.38,
        h * 0.29,
        d * 0.38,
        copper,
        "metal",
      );
      break;
    case 2:
      block(0, 0, 0, w * 0.4, h, d * 0.55);
      for (let i = 0; i < steps; i++) {
        const x = ((i % 2) - 0.5) * w * (0.12 + variant * 0.18),
          y = (h * (i + 0.45)) / steps;
        block(x, y, 0, w * 0.85, (h * 0.55) / steps, d);
        block(x, y + 0.3, d * 0.503, w * 0.73, 0.32, 0.09, glass);
      }
      break;
    case 3:
      add("drum", 0, 0, 0, w * 0.39, h * 0.73, d * 0.39, glass, "glass");
      for (let i = 0; i < steps; i++)
        add(
          "drum",
          0,
          h * (0.24 + (0.47 * i) / steps),
          0,
          w * (0.55 + (0.4 * i) / steps),
          0.38,
          d * (0.55 + (0.4 * i) / steps),
          trim,
        );
      for (let i = 0; i < variant; i++) {
        const x = (i === 0 ? 1 : -1) * w * 0.44;
        add("drum", x, 0, 0, w * 0.12, h * 0.54, d * 0.12, trim);
        add("dome", x, h * 0.54, 0, w * 0.23, 1.3, d * 0.23, copper, "metal");
      }
      add("drum", 0, h * 0.7, 0, w, 1.5, d, copper, "metal");
      add(
        "dome",
        0,
        h * 0.7 + 1.5,
        0,
        w * 0.98,
        h * 0.24,
        d * 0.98,
        glass,
        "glass",
      );
      break;
    case 4:
      block(-w * 0.1, 0, 0, w * 0.78, h * 0.38, d, brick);
      for (let i = 0; i < bays; i++)
        add(
          "shed",
          -w * 0.49 + (w * 0.78 * (i + 0.5)) / bays,
          h * 0.38,
          0,
          (w * 0.78) / bays,
          1.4,
          d,
          trim,
        );
      windows(-w * 0.1, h * 0.14, 0, w * 0.78, d, 1, h * 0.28);
      for (let i = 0; i < 1 + variant; i++) {
        const z = ((i + 0.5) / (1 + variant) - 0.5) * d * 0.9,
          stack = h * (0.88 - i * 0.19);
        add("drum", w * 0.42, 0, z, w * 0.16, stack, d * 0.16, brick);
        add("drum", w * 0.42, stack - 0.65, z, w * 0.19, 0.65, d * 0.19, trim);
      }
      break;
    case 5:
      for (const side of [-1, 1])
        block(side * w * 0.38, 0, 0, w * 0.24, h * 0.42, d, brick);
      for (const side of [-1, 1])
        windows(side * w * 0.38, h * 0.1, 0, w * 0.24, d, 2, h * 0.18);
      block(0, 0, -d * 0.38, w * 0.55, h * 0.49, d * 0.24, brick);
      block(0, h * 0.29, d * 0.38, w * 0.62, 0.55, d * 0.2, trim);
      fins(0, 0, d * 0.38, w * 0.65, h * 0.29);
      for (const side of variant === 0 ? [-1] : variant === 1 ? [1] : [-1, 1]) {
        block(
          side * w * 0.38,
          h * 0.42,
          d * 0.29,
          w * 0.24,
          h * 0.12,
          d * 0.25,
        );
        add(
          "dome",
          side * w * 0.38,
          h * 0.54,
          d * 0.29,
          w * 0.3,
          1.4,
          d * 0.31,
          copper,
        );
      }
      break;
    case 6:
      block(0, 0, -d * 0.12, w * 0.85, h * 0.25, d * 0.7, glass);
      fins(0, 0, d * 0.42, w * 0.95, h * 0.26);
      block(0, h * 0.25, 0, w, 0.46, d, trim);
      block(
        -w * 0.09,
        h * 0.25 + 0.46,
        -d * 0.08,
        w * 0.78,
        h * 0.29,
        d * 0.73,
      );
      if (variant > 0)
        block(
          -w * 0.19,
          h * 0.54 + 0.46,
          -d * 0.14,
          w * (0.35 + variant * 0.12),
          h * 0.13,
          d * 0.48,
          glass,
        );
      block(-w * 0.09, h * 0.43, d * 0.29, w * 0.73, 0.6, 0.1, glass);
      break;
    case 7:
      for (let i = 0; i < steps; i++) {
        const depth = d * (1 - (i * (0.46 + variant * 0.18)) / steps),
          z = (depth - d) / 2,
          y = (h * 0.78 * i) / steps;
        block(0, y, z, w, (h * 0.78) / steps, depth);
        block(0, y + (h * 0.78) / steps, z, w + 0.16, 0.25, depth + 0.12, leaf);
        for (let j = 0; j < 2; j++) {
          const x = (j - 0.5) * w * 0.57,
            front = z + depth * 0.5 - 0.4,
            top = y + (h * 0.78) / steps + 0.25;
          add("drum", x, top, front, 0.16, 0.65, 0.16, copper);
          add("dome", x, top + 0.65, front, 1.15, 0.85, 1.15, leaf);
        }
        block(0, y + 0.48, z + depth * 0.5, w * 0.8, 0.46, 0.1, glass);
      }
      break;
    case 8:
      for (const side of [-1, 1]) {
        const top = h * (side === 1 ? 0.83 : 0.64);
        block(side * w * 0.34, 0, 0, w * 0.32, top, d);
        windows(side * w * 0.34, top * 0.14, 0, w * 0.32, d, 3, top * 0.24);
        fins(side * w * 0.34, 0, d * 0.5, w * 0.3, top, glass);
      }
      if (variant > 0)
        block(
          0,
          h * 0.14,
          -d * 0.26,
          w * 0.48,
          h * 0.12,
          d * 0.33,
          variant === 1 ? stone : glass,
        );
      block(0, h * 0.43, 0, w * 0.45, h * 0.15, d * 0.48, glass);
      block(0, h * 0.58, 0, w * 0.46, 0.25, d * 0.52, trim);
      break;
    case 9:
      for (let i = 0; i < steps + 2; i++) {
        const y = (h * i) / (steps + 2),
          angle = i * (0.16 + variant * 0.2) + (seed % 11) * 0.1,
          x = w * (0.1 + variant * 0.07) * Math.sin(angle);
        add(
          "drum",
          x,
          y,
          0,
          w * 0.76,
          h / (steps + 2),
          d * 0.55,
          glass,
          "glass",
          angle,
        );
        add(
          "drum",
          x,
          y + h / (steps + 2) - 0.22,
          0,
          w * 0.85,
          0.28,
          d * 0.62,
          trim,
          "stone",
          angle,
        );
      }
      break;
  }
  // Illuminated entry marker doubles as a human-scale reference across families.
  add("box", -w * 0.32, 0.18, d * 0.54, 0.45, 0.9, 0.45, "#ffdaa2", "light");
  return { family, variant, bays, height, parts };
}
