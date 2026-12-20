/**
 * Northstar — Project Renaissance
 * Centralized Art Direction Palette & Material System
 *
 * Visual Language: "Margalla Dusk & Alpine Meridian"
 * - Sophisticated stylized naturalism with disciplined value hierarchy.
 * - Controlled saturation: avoids neon primaries, pure #ffffff, and pure #000000.
 * - Warm limestone/ochre/terracotta masonry balanced against cool slate-blue
 *   aerial perspective, deep alpine conifers, and rich metallic automotive finishes.
 */

export const PALETTE = {
  // ── Automotive Coachwork Finishes ──────────────────────────────────────────
  carPaints: [
    "#9e261d", // 0: Rosso Scuderia (deep lacquered crimson)
    "#c98a2c", // 1: Saffron Ochre (warm metallic gold)
    "#1c4d44", // 2: Alpine British Racing Green
    "#203e68", // 3: Midnight Cobalt Metallic
    "#d8d0c1", // 4: Warm Limestone Chalk
    "#232730", // 5: Obsidian Graphite Metallic
    "#63283d", // 6: Deep Mulberry Metallic
  ] as const,

  carMaterials: {
    chrome: "#c4ccd0",
    satinAlloy: "#9aa4ac",
    gunmetal: "#414852",
    trimDark: "#1c2028",
    rubber: "#1b1d22",
    glassTint: "#182834",
    leather: "#5a3929",
    leatherAccent: "#8b5c3e",
    headlightWarm: "#f5e8cc",
    tailRed: "#b81d22",
    brakeCaliper: "#9e2b20",
    exhaustSteel: "#899299",
  },

  // ── Atmospheric & Sky Palette ──────────────────────────────────────────────
  atmosphere: {
    fogGolden: "#c8b3a2",
    fogMidday: "#a8bfd1",
    fogOvercast: "#8e9ba6",
    fogNight: "#141d30",
    sunGolden: "#ffd9ad",
    sunMidday: "#fff3e0",
    moonLight: "#7c98cc",
    hemiSkyDay: "#9bc0e0",
    hemiGroundDay: "#6e5d4e",
    hemiSkyNight: "#4e6796",
    hemiGroundNight: "#221e2b",
  },

  // ── Water Bodies (Linear/sRGB tuned — zero neon cyan) ─────────────────────
  water: {
    lakeShallow: [0.11, 0.29, 0.30] as const,   // Glacial mineral jade
    lakeDeep: [0.025, 0.095, 0.14] as const,    // Deep alpine slate-teal
    marinaShallow: [0.085, 0.21, 0.25] as const,// Sheltered harbor teal-blue
    marinaDeep: [0.022, 0.078, 0.125] as const, // Deep harbor navy
    oceanShallow: [0.075, 0.19, 0.24] as const, // Coastal slate blue-green
    oceanDeep: [0.016, 0.055, 0.105] as const,  // Deep oceanic indigo-slate
    foam: [0.84, 0.88, 0.89] as const,
    pond: "#1f4a50",
  },

  // ── Geology & Terrain (Margalla Hills & Northern Pakistan) ────────────────
  terrain: {
    snow: "#dfe4e8",
    cliffDark: "#4e5159",
    cliffMid: "#6f6d6c",
    limestoneWarm: "#8f8578",
    sandShore: "#bfb096",
    alpineMeadow: "#69754c",
    valleyLush: "#3e5c3b",
    foothillDry: "#76824e",
    meadowBase: "#546e42",
    wetRock: "#2c343a",
    screeWarm: "#7a7064",
    screeCool: "#595c63",
  },

  // ── Botanical & Vegetation ────────────────────────────────────────────────
  foliage: {
    deodarDark: "#1d3d33",
    deodarMid: "#294e3e",
    deodarLight: "#375e47",
    chinarGreen: "#3b5e39",
    oliveGreen: "#5c6f42",
    sageGreen: "#4a6345",
    autumnAmber: "#a86834",
    autumnGold: "#bd8d46",
    blossomMuted: "#b87473",
    blossomCream: "#d9c8b4",
    barkDark: "#47372e",
    barkWarm: "#5c4639",
    grassLush: "#4f6838",
    grassDry: "#85804c",
  },

  // ── Urban Architecture & Infrastructure ───────────────────────────────────
  architecture: {
    travertine: "#c4b69f",
    sandstone: "#b59d7f",
    warmPlaster: "#cfc4b2",
    terracotta: "#8f4e3a",
    weatheredBrick: "#784235",
    slateConcrete: "#6c7075",
    architecturalMetal: "#313b46",
    bronzeTrim: "#755a3e",
    curtainBlue: "#365063",
    curtainSlate: "#465866",
    curtainBronze: "#5d5a54",
    asphalt: "#2e333c",
    sidewalk: "#9e988e",
    quayStone: "#78726a",
    roadStripe: "#d9ceb6",
    roadYellow: "#c79a4a",
  },

  // ── Maritime & Waterfront ─────────────────────────────────────────────────
  maritime: {
    hullWhite: "#ddd7cb",
    hullCream: "#d4c8b2",
    hullNavy: "#1e3448",
    hullForest: "#1f423a",
    hullBurgundy: "#6b282b",
    hullSlate: "#475561",
    hullOchre: "#a87638",
    teakDeck: "#8c6545",
    weatheredTimber: "#6e5642",
    pilingDark: "#3f362e",
    sailCream: "#dfd8c8",
    sailTanbark: "#9e4b33",
    sailSlate: "#4b5f6e",
    cleatIron: "#2a3036",
    fenderRubber: "#1e2126",
    lanternWarm: "#f2c682",
  },

  // ── Festival & Accents (Refined, never radioactive) ───────────────────────
  festival: {
    kiteSilk: ["#b83a3c", "#cf7f32", "#dfd4bc", "#6e2944"] as const,
    kiteJade: ["#1e4f5c", "#2a8784", "#dfd4bc", "#265f6b"] as const,
    pennants: ["#b54448", "#c98b36", "#2a7570", "#d9cdb6", "#7a3852"] as const,
  },
} as const;

/** Shared PBR surface descriptors for consistent material light response */
export const MATERIAL_PRESETS = {
  carPaint: {
    roughness: 0.22,
    metalness: 0.56,
    clearcoat: 1.0,
    clearcoatRoughness: 0.065,
    envMapIntensity: 1.55,
  },
  carGlass: {
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
  },
  chrome: {
    roughness: 0.12,
    metalness: 0.94,
    envMapIntensity: 1.6,
  },
  rubber: {
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.45,
  },
  timber: {
    roughness: 0.82,
    metalness: 0.02,
  },
  stone: {
    roughness: 0.88,
    metalness: 0.03,
  },
  wetStone: {
    roughness: 0.24,
    metalness: 0.08,
  },
  marineGelcoat: {
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  },
  sailcloth: {
    roughness: 0.86,
    metalness: 0.0,
  },
} as const;
