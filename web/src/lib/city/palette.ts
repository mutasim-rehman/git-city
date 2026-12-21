/**
 * NORTHSTAR — Project Canvas
 * Centralized Stylized Animated-Film Palette & Material System
 *
 * Visual Identity:
 *  - Arcane: Painterly architecture, dramatic lighting, intentional imperfections
 *  - Studio Ghibli: Lush nature, expressive clouds, warm sunlit villages
 *  - Zelda: Real-time soft cel shading, readable foliage clusters, crisp silhouettes
 *  - Firewatch: Atmospheric depth, layered colored fog, chromatic shadows
 *  - Pakistani Metropolis: Warm terracotta, travertine, indigo-teal woodwork, vibrant bazaars
 */

export const MOOD_PALETTES = {
  morning: ["#BCDDE0", "#F6DCA3", "#91B86C", "#497D69", "#C18C61"],
  afternoon: ["#75B9DA", "#F3CF83", "#83AD52", "#347D65", "#BF7051"],
  sunset: ["#F4B477", "#D77C75", "#89658F", "#465D83", "#273C58"],
  night: ["#14243D", "#263E59", "#346A78", "#E9AD65", "#E8D5A5"],
  rain: ["#344C5C", "#587F85", "#86A9A7", "#CF9764", "#E9D4AD"],
} as const;

export const PALETTE = {
  // ── Stylized Automotive Coachwork Finishes (harmonious animated-film tones) ─
  carPaints: [
    "#c94836", // 0: Vermilion Lacquer (Arcane crimson)
    "#e5a83b", // 1: Marigold Taxi Yellow (anime city taxi warmth)
    "#2e7064", // 2: Alpine Teal-Green (Ghibli forest coupe)
    "#335e8a", // 3: Cerulean Slate Blue
    "#e8dfd0", // 4: Warm Cream Chalk
    "#313b4a", // 5: Midnight Indigo Graphite
    "#82415c", // 6: Dusty Mulberry
  ] as const,

  carMaterials: {
    chrome: "#d4dce0",
    satinAlloy: "#a9b4bd",
    gunmetal: "#424c5c",
    trimDark: "#242c38",
    rubber: "#21262e",
    glassTint: "#29465e",
    leather: "#6e4632",
    leatherAccent: "#a46d49",
    headlightWarm: "#f6dca3",
    tailRed: "#d63b38",
    brakeCaliper: "#c44536",
    exhaustSteel: "#949fa8",
  },

  // ── Atmospheric & Sky Palette ──────────────────────────────────────────────
  atmosphere: {
    fogGolden: "#f4b477",
    fogMidday: "#bcdde0",
    fogOvercast: "#86a9a7",
    fogNight: "#263e59",
    sunGolden: "#f4b477",
    sunMidday: "#f6dca3",
    moonLight: "#8cb5cf",
    hemiSkyDay: "#75b9da",
    hemiGroundDay: "#c18c61",
    hemiSkyNight: "#346a78",
    hemiGroundNight: "#14243d",
  },

  // ── Water Bodies (Stylized Ghibli / Zelda mineral teal & cerulean) ─────────
  water: {
    lakeShallow: [0.22, 0.56, 0.56] as const,
    lakeDeep: [0.09, 0.27, 0.39] as const,
    marinaShallow: [0.19, 0.49, 0.54] as const,
    marinaDeep: [0.08, 0.23, 0.35] as const,
    oceanShallow: [0.18, 0.46, 0.55] as const,
    oceanDeep: [0.07, 0.20, 0.34] as const,
    foam: [0.95, 0.94, 0.89] as const,
    pond: "#3a7d7b",
  },

  // ── Geology & Terrain (Ghibli meadows + Firewatch terraced stone) ──────────
  terrain: {
    snow: "#e6eef2",
    cliffDark: "#475361",
    cliffMid: "#6a7178",
    limestoneWarm: "#b59d82",
    sandShore: "#dfc79e",
    alpineMeadow: "#83ad52",
    valleyLush: "#497d69",
    foothillDry: "#91b86c",
    meadowBase: "#76a352",
    wetRock: "#344c5c",
    screeWarm: "#9c8369",
    screeCool: "#5b6c75",
  },

  // ── Botanical & Vegetation (lush sunlit greens + cool spruce shadows) ──────
  foliage: {
    deodarDark: "#2b5c4d",
    deodarMid: "#347d65",
    deodarLight: "#497d69",
    chinarGreen: "#6b994e",
    oliveGreen: "#83ad52",
    sageGreen: "#5e8f65",
    autumnAmber: "#cf8746",
    autumnGold: "#e2ab55",
    blossomMuted: "#d77c75",
    blossomCream: "#f2dfbe",
    barkDark: "#523d34",
    barkWarm: "#735340",
    grassLush: "#83ad52",
    grassDry: "#b8b064",
  },

  // ── Urban Architecture & Infrastructure (Arcane + Pakistani warmth) ────────
  architecture: {
    travertine: "#dfd2ba",
    sandstone: "#cfa87e",
    warmPlaster: "#e6d8c0",
    terracotta: "#bf7051",
    weatheredBrick: "#a65540",
    slateConcrete: "#6c7b88",
    architecturalMetal: "#334759",
    bronzeTrim: "#8c6844",
    curtainBlue: "#48748c",
    curtainSlate: "#526e82",
    curtainBronze: "#7a6d5e",
    asphalt: "#36404d",
    sidewalk: "#c4b8a4",
    quayStone: "#948a7e",
    roadStripe: "#ebe0c7",
    roadYellow: "#e5a83b",
  },

  // ── Maritime & Waterfront (Stylized coastal village warmth) ────────────────
  maritime: {
    hullWhite: "#ebe2d1",
    hullCream: "#e5d3b3",
    hullNavy: "#284763",
    hullForest: "#2f6b5a",
    hullBurgundy: "#943b3c",
    hullSlate: "#547285",
    hullOchre: "#cf8c42",
    teakDeck: "#a6754b",
    weatheredTimber: "#876348",
    pilingDark: "#4e3e34",
    sailCream: "#f2e7d0",
    sailTanbark: "#bf6243",
    sailSlate: "#587f85",
    cleatIron: "#344452",
    fenderRubber: "#262d36",
    lanternWarm: "#e9ad65",
  },

  // ── Festival & Accents ─────────────────────────────────────────────────────
  festival: {
    kiteSilk: ["#cf5648", "#e5a145", "#f2e5c9", "#89658f"] as const,
    kiteJade: ["#2e6f7a", "#499688", "#f2e5c9", "#346a78"] as const,
    pennants: ["#d77c75", "#e9ad65", "#497d69", "#f2e5c9", "#89658f"] as const,
  },
} as const;

/** Shared stylized surface descriptors (soft painted matte-satin response) */
export const MATERIAL_PRESETS = {
  carPaint: {
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.65,
  },
  carGlass: {
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.5,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.85,
  },
  chrome: {
    roughness: 0.22,
    metalness: 0.78,
    envMapIntensity: 0.85,
  },
  rubber: {
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.22,
  },
  timber: {
    roughness: 0.88,
    metalness: 0.0,
  },
  stone: {
    roughness: 0.9,
    metalness: 0.0,
  },
  wetStone: {
    roughness: 0.34,
    metalness: 0.04,
  },
  marineGelcoat: {
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  },
  sailcloth: {
    roughness: 0.9,
    metalness: 0.0,
  },
} as const;
