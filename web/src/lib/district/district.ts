import snapshot from "./connected.json";
import { design, hash, families, type Part } from "./architecture";

export interface Project {
  name: string;
  description: string | null;
  topics: string[] | null;
  language: string | null;
  stars: number | null;
  forks: number | null;
  updated_at: string | null;
}
export interface Resident {
  username: string;
  commits: number | null;
  repositories: number | null;
  projects: Project[];
}
export const residents: Record<string, Resident> = snapshot.people;
export interface Edge {
  a: string;
  b: string;
  weight: number;
  topics: string[];
  projects: string[];
  kind: string;
  sources?: string[];
  context?: string[];
}
export const edges: Edge[] = snapshot.edges;
export const capacity = snapshot.capacity;
const palettes = [
  ["#efe1bc", "#345481", "#a74834"],
  ["#bbc6c7", "#315560", "#db9551"],
  ["#a65644", "#433f50", "#ddb780"],
  ["#d9bab1", "#573f68", "#9b654d"],
  ["#f0e3ce", "#516953", "#879d61"],
  ["#8799ad", "#283e62", "#be8556"],
  ["#c59b6c", "#55434c", "#e9dfcc"],
  ["#c3c9a8", "#276576", "#b87251"],
];
const streetNames = [
  "Kachnar",
  "Chinar",
  "Shakarparian",
  "Saidpur",
  "Simly",
  "Daman",
  "Jasmine",
  "Margalla",
];
const ranked = [...snapshot.buildings].sort(
  (a, b) =>
    activity(b.members) - activity(a.members) || a.id.localeCompare(b.id),
);
function activity(ids: string[]) {
  return ids.reduce(
    (sum, id) => sum + Math.log2(1 + (residents[id].commits ?? 0)),
    0,
  );
}
export const ownerIndex = new Map<string, number>();
export const district = snapshot.buildings.map((b, index) => {
  const seed = hash(b.id),
    rank = ranked.findIndex((p) => p.id === b.id) / ranked.length;
  const tier =
    rank < 0.065 ? "Landmark" : rank < 0.32 ? "Distinctive" : "Neighbourhood";
  const ids = b.members;
  ids.forEach((id) => ownerIndex.set(id, index));
  const commits = ids.reduce((a, id) => a + (residents[id].commits ?? 0), 0);
  const repositories = ids.reduce(
    (a, id) => a + (residents[id].repositories ?? 0),
    0,
  );
  const grammar = design({
    username: b.id,
    commits,
    repositories,
    stars: null,
    cohort: null,
    language: null,
  });
  const links = edges.filter((e) => ids.includes(e.a) && ids.includes(e.b));
  const signature =
    links[0]?.topics.join("|") ||
    residents[ids[0]].projects.find((p) => p.language)?.language ||
    "local";
  const [masonry, glass, accent] =
    palettes[((seed >>> 7) + hash(signature)) % palettes.length];
  const stretch =
    tier === "Landmark"
      ? 1.08
      : tier === "Distinctive"
        ? 0.84
        : 0.36 + (seed % 37) / 100;
  const setback = 0.66 + ((seed >>> 12) % 26) / 100;
  const parts: Part[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    surface: Part["surface"] = "stone",
    shape: Part["shape"] = "box",
    turn = 0,
  ) => {
    parts.push({
      position: [x, y + h / 2, z],
      size: [w, h, d],
      shape,
      surface,
      color,
      turn,
    });
  };
  const floors = ids.map(
    (id) =>
      1 +
      Number((residents[id].commits ?? 0) > 400) +
      Number((residents[id].commits ?? 0) > 4000),
  );
  const storeys = floors.reduce((a, v) => a + v, 0),
    pitch = 1.05,
    podium = 1.1 + storeys * pitch;
  // A street-facing occupied podium supports a narrower, offset upper volume.
  const width = 8 + (seed % 38) / 10,
    depth = 5 + ((seed >>> 8) % 28) / 10;
  add(0, 0, 0, width, podium, depth, masonry);
  const windows: {
    uid: string;
    project: number;
    x: number;
    y: number;
    z: number;
  }[] = [];
  let floor = 1;
  const workspaces = ids.map((uid, i) => {
    const count = floors[i],
      start = floor;
    const projects = residents[uid].projects;
    const cells = Math.max(4, Math.ceil(projects.length / count));
    for (let f = 0; f < count; f++) {
      const y = 1.1 + (floor - 1) * pitch;
      add(0, y - 0.12, 0, width + 0.35, 0.18, depth + 0.34, accent);
      for (let j = 0; j < cells; j++) {
        const x = width * ((j + 0.5) / cells - 0.5),
          z = depth / 2 + 0.03,
          project = f * cells + j;
        add(
          x,
          y + 0.1,
          z,
          (width * 0.76) / cells,
          0.72,
          0.11,
          project < projects.length ? "#d69f65" : glass,
          "glass",
        );
        if (project < projects.length)
          windows.push({ uid, project, x, y: y + 0.46, z: z + 0.09 });
      }
      for (const side of [-1, 1])
        add(
          side * width * 0.502,
          y + 0.12,
          0,
          0.11,
          0.62,
          depth * 0.83,
          glass,
          "glass",
        );
      floor++;
    }
    return { uid, start, end: floor - 1, id: b.id + "/office/" + uid };
  });
  // Recessed entrances, loggias and a street canopy give the base human scale.
  add(0, 0.85, depth * 0.5 + 0.48, width * 0.93, 0.2, 1.2, accent);
  for (let i = 0; i < 5; i++)
    add(
      width * (i / 5 - 0.4),
      0,
      depth * 0.5 + 0.87,
      0.13,
      0.85,
      0.13,
      masonry,
    );
  add(0, 0.03, depth * 0.5, width * 0.78, 0.78, 0.13, glass, "glass");
  const compose = (
    sx: number,
    sy: number,
    sz: number,
    ox: number,
    oz: number,
  ) => {
    for (const p of grammar.parts) {
      const color =
        p.surface === "glass"
          ? glass
          : p.color === "#b97151"
            ? accent
            : ["#d7c9a7", "#ede1c9", "#c4b394", "#cfad91"].includes(p.color)
              ? masonry
              : p.color;
      parts.push({
        ...p,
        color,
        position: [
          ox + p.position[0] * sx,
          podium + p.position[1] * sy,
          oz + p.position[2] * sz,
        ],
        size: [p.size[0] * sx, p.size[1] * sy, p.size[2] * sz],
      });
    }
  };
  const split = (seed >>> 9) % 4;
  // Street blocks have inhabited facades of their own. Recessed galleries,
  // projecting bays and roof profiles distinguish even adjoining residences.
  const gallery = (
    base: number,
    levels: number,
    span: number,
    d: number,
    ox: number,
    oz: number,
  ) => {
    const bays = 3 + ((seed >>> 4) % 3),
      p = 1.48;
    add(ox, base, oz, span, p * levels, d, masonry);
    for (let level = 0; level < levels; level++) {
      const bottom = base + level * p;
      for (let i = 0; i < bays; i++) {
        const x = ox + span * ((i + 0.5) / bays - 0.5),
          front = oz + d / 2 + 0.085;
        add(
          x,
          bottom + 0.22,
          front,
          (span * 0.67) / bays,
          0.96,
          0.12,
          glass,
          "glass",
        );
        add(
          x,
          bottom + 0.18,
          front + 0.11,
          (span * 0.78) / bays,
          0.13,
          0.45,
          "#ddd6bf",
        );
        if ((i + level + split) % 3 === 0) {
          add(
            x,
            bottom + 0.25,
            front + 0.44,
            (span * 0.8) / bays,
            0.28,
            0.16,
            accent,
          );
          add(
            x,
            bottom + 0.98,
            front + 0.14,
            (span * 0.83) / bays,
            0.1,
            0.62,
            accent,
          );
        }
      }
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
          add(
            ox + side * span * 0.502,
            bottom + 0.23,
            oz + (d * (i - 1)) / 3,
            0.12,
            0.9,
            d * 0.22,
            glass,
            "glass",
          );
      add(ox, bottom + p - 0.12, oz, span + 0.19, 0.13, d + 0.22, "#dfd5be");
    }
    return base + p * levels;
  };
  const streetBlock = tier === "Neighbourhood" && seed % 5 !== 0;
  if (streetBlock) {
    const levels = 1 + ((seed >>> 6) % 4);
    const top = gallery(
      podium,
      levels,
      width * 0.9,
      depth * 0.7,
      0,
      -depth * 0.12,
    );
    const n = 3 + (seed % 3),
      span = (width * 0.93) / n;
    for (let i = 0; i < n; i++)
      add(
        width * 0.93 * ((i + 0.5) / n - 0.5),
        podium,
        depth * 0.35,
        span,
        1.45,
        0.43,
        masonry,
        "stone",
        "arcade",
      );
    if (split === 0) {
      add(
        0,
        top,
        -depth * 0.12,
        width * 0.94,
        1.75,
        depth * 0.75,
        accent,
        "stone",
        "shed",
      );
      for (const side of [-1, 1])
        add(side * width * 0.3, top + 0.7, -0.5, 0.48, 1.7, 0.5, masonry);
    } else if (split === 1) {
      gallery(top, 1, width * 0.52, depth * 0.52, -width * 0.15, -0.62);
      add(width * 0.3, top, 0.1, width * 0.2, 0.24, depth * 0.42, "#789254");
    } else if (split === 2) {
      for (let i = 0; i < 5; i++)
        add(
          width * (i - 2) * 0.15,
          top + 1.12,
          -0.54,
          0.15,
          0.16,
          depth * 0.61,
          accent,
        );
      for (const side of [-1, 1])
        add(side * width * 0.29, top, -0.5, 0.18, 1.16, 0.18, masonry);
    } else {
      add(
        -width * 0.25,
        top,
        -0.45,
        width * 0.39,
        1.55,
        depth * 0.51,
        accent,
        "metal",
        "dome",
      );
      add(width * 0.25, top, -0.5, width * 0.21, 0.75, depth * 0.28, glass);
    }
  } else if (tier === "Landmark" && ranked[0].id === b.id) {
    const base = gallery(podium, 4, width, depth, 0, 0);
    for (let k = 0; k < 4; k++) {
      const radius = width * (0.79 - k * 0.11),
        y = base + k * 3.25;
      add(0, y, 0, radius, 3.25, radius, glass, "glass", "drum");
      add(
        0,
        y + 2.9,
        0,
        radius + 0.45,
        0.4,
        radius + 0.45,
        masonry,
        "stone",
        "drum",
      );
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * i) / 6;
        add(
          Math.cos(angle) * radius * 0.5,
          y,
          Math.sin(angle) * radius * 0.5,
          0.23,
          3.15,
          0.23,
          masonry,
          "stone",
          "drum",
        );
      }
    }
    add(
      0,
      base + 13,
      0,
      width * 0.53,
      4.6,
      width * 0.53,
      accent,
      "metal",
      "dome",
    );
    add(0, base + 17.55, 0, 0.5, 2.8, 0.5, accent, "metal", "spire");
  } else if (split === 0 || (tier === "Landmark" && split === 1)) {
    compose(0.46, stretch, 0.66, -width * 0.24, 0);
    compose(0.41, stretch * 0.64, 0.58, width * 0.24, -0.24);
    if (tier === "Landmark")
      add(
        0,
        podium + grammar.height * stretch * 0.32,
        0,
        width * 0.36,
        0.85,
        1.4,
        glass,
        "glass",
      );
  } else {
    compose(setback, stretch, 0.7, (split - 2) * 0.68, -0.35);
    if (split === 3) {
      const wing = grammar.height * stretch * 0.48;
      add(
        -width * 0.37,
        podium,
        0.2,
        width * 0.22,
        wing,
        depth * 0.64,
        glass,
        "glass",
      );
      for (let y = 1; y < wing; y += 1.9)
        add(
          -width * 0.37,
          podium + y,
          0.2,
          width * 0.24,
          0.16,
          depth * 0.67,
          masonry,
        );
    }
  }
  const col = b.lot % snapshot.columns,
    row = Math.floor(b.lot / snapshot.columns);
  const x = (col - (snapshot.columns - 1) / 2) * 14.3 + (col >= 5 ? 6 : -6);
  const z = (row - 3.5) * 13.8 + Math.floor(row / 2) * 1.8;
  const height = Math.max(...parts.map((p) => p.position[1] + p.size[1] / 2));
  const family = ranked[0].id === b.id ? 1 : grammar.family;
  const name =
    streetNames[row % streetNames.length] + " " + families[family][0];
  return {
    ...b,
    name,
    parts,
    height,
    windows,
    workspaces,
    links,
    tier,
    commits,
    repositories,
    x,
    z,
    row,
    col,
    street: streetNames[row % streetNames.length],
    family,
  };
});
export const districtDepth = Math.max(...district.map((b) => b.z)) + 8;
