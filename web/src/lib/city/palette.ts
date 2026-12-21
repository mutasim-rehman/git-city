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
    "#BF7051",
    "#C18C61",
    "#347D65",
    "#465D83",
    "#E8D5A5",
    "#273C58",
    "#D77C75",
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
    fogGolden: "#F4B477",
    fogMidday: "#75B9DA",
    fogOvercast: "#86A9A7",
    fogNight: "#14243D",
    sunGolden: "#F4B477",
    sunMidday: "#F3CF83",
    moonLight: "#E8D5A5",
    hemiSkyDay: "#BCDDE0",
    hemiGroundDay: "#497D69",
    hemiSkyNight: "#346A78",
    hemiGroundNight: "#14243D",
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
    alpineMeadow: "#83AD52",
    valleyLush: "#347D65",
    foothillDry: "#91B86C",
    meadowBase: "#497D69",
    wetRock: "#2c343a",
    screeWarm: "#7a7064",
    screeCool: "#595c63",
  },

  // ── Botanical & Vegetation ────────────────────────────────────────────────
  foliage: {
    deodarDark: "#263E59",
    deodarMid: "#347D65",
    deodarLight: "#497D69",
    chinarGreen: "#83AD52",
    oliveGreen: "#91B86C",
    sageGreen: "#497D69",
    autumnAmber: "#a86834",
    autumnGold: "#bd8d46",
    blossomMuted: "#b87473",
    blossomCream: "#d9c8b4",
    barkDark: "#47372e",
    barkWarm: "#5c4639",
    grassLush: "#83AD52",
    grassDry: "#C18C61",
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
    asphalt: "#344C5C",
    sidewalk: "#C18C61",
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
    roughness: 0.29,
    metalness: 0.24,
    clearcoat: 0.78,
    clearcoatRoughness: 0.135,
    envMapIntensity: 0.9,
  },
  carGlass: {
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 0.68,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.08,
  },
  chrome: {
    roughness: 0.1,
    metalness: 0.96,
    envMapIntensity: 1.15,
  },
  rubber: {
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.3,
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
