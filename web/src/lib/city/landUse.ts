/**
 * Spatial land use, individual business identities and destinations.
 * Distributes commercial, civic, healthcare, entertainment, automotive, industrial,
 * and rural life across ALL 7 urban districts and the surrounding Margalla countryside
 * while preserving 100% of GitHub developer-building associations.
 */

export type LandUseFamily =
  | "retail"
  | "hospitality"
  | "healthcare"
  | "entertainment"
  | "public"
  | "automotive"
  | "industrial"
  | "construction"
  | "rural";

export type InteractionKind = "refuel" | "repair" | "dine" | "visit";

export type SoundZoneKind =
  | "commercial"
  | "bazaar"
  | "dining"
  | "construction"
  | "hospital"
  | "industrial"
  | "waterfront"
  | "rural"
  | "railway"
  | "park"
  | "highway";

export interface BusinessIdentity {
  name: string;
  subtitle: string;
  family: LandUseFamily;
  primary: string;
  accent: string;
  openHour: number;
  closeHour: number;
  outdoorSeating?: boolean;
}

export interface WorldDestination {
  id: string;
  name: string;
  shortName: string;
  district: string;
  sectorId: number; // -1 for countryside/foothills
  family: LandUseFamily;
  archetype:
    | "cinema"
    | "hospital"
    | "markaz"
    | "bazaar"
    | "night_market"
    | "construction"
    | "workshop"
    | "civic_precinct"
    | "petrol"
    | "village"
    | "railway"
    | "diner"
    | "school"
    | "farmstead"
    | "park_pavilion";
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  openHour: number;
  closeHour: number;
  interaction: InteractionKind;
  promptLabel: string;
  story: string;
  soundZone: SoundZoneKind;
  crowdRole:
    | "shopper"
    | "diner"
    | "medical"
    | "worker"
    | "commuter"
    | "stroller"
    | "vendor"
    | "villager";
  trafficRoles: Array<
    "private" | "taxi" | "delivery" | "truck" | "ambulance" | "police" | "construction" | "scooter"
  >;
}

/**
 * 36+ original Pakistani & Northstar business identities for storefronts,
 * neighborhood Markaz centers, corner stores, dhabas, pharmacies, and workshops.
 */
export const BUSINESS_IDENTITIES: BusinessIdentity[] = [
  // Retail & Markaz
  { name: "SHALIMAR", subtitle: "BAKERY & SWEETS", family: "retail", primary: "#a64034", accent: "#ffdb78", openHour: 6.5, closeHour: 22.5 },
  { name: "KHYBER", subtitle: "BOOKS & PRESS", family: "retail", primary: "#26545a", accent: "#f2bd74", openHour: 9, closeHour: 21 },
  { name: "POTOHAR", subtitle: "GENERAL STORE", family: "retail", primary: "#3d6a4c", accent: "#e4f08e", openHour: 7, closeHour: 23 },
  { name: "SADAF", subtitle: "ELECTRONICS", family: "retail", primary: "#1b3a5c", accent: "#5be3ff", openHour: 10, closeHour: 22 },
  { name: "ZARI", subtitle: "FABRICS & TAILOR", family: "retail", primary: "#7c2d4a", accent: "#ffc470", openHour: 10, closeHour: 22 },
  { name: "BLUE AREA", subtitle: "SUPERMART", family: "retail", primary: "#1e5148", accent: "#88f2be", openHour: 8, closeHour: 23.5 },
  { name: "CHINAR", subtitle: "CORNER BODEGA", family: "retail", primary: "#8f4b2b", accent: "#ffcf73", openHour: 6.5, closeHour: 23.5 },
  { name: "NOOR", subtitle: "OPTICS & WATCHES", family: "retail", primary: "#2b4257", accent: "#86e5ff", openHour: 10, closeHour: 21.5 },
  // Food & Hospitality
  { name: "MARGALLA", subtitle: "CHAI & TANDOOR", family: "hospitality", primary: "#993c28", accent: "#ffb859", openHour: 6, closeHour: 2, outdoorSeating: true },
  { name: "ZAIQA", subtitle: "TRUCK DHABA", family: "hospitality", primary: "#b85026", accent: "#ffdf78", openHour: 6, closeHour: 2, outdoorSeating: true },
  { name: "QUETTA", subtitle: "PARATHA & TEA", family: "hospitality", primary: "#276453", accent: "#ffe388", openHour: 5.5, closeHour: 2.5, outdoorSeating: true },
  { name: "SAFFRON", subtitle: "KARAHI HOUSE", family: "hospitality", primary: "#8c2b32", accent: "#ffb566", openHour: 12, closeHour: 1.5, outdoorSeating: true },
  { name: "ROAST", subtitle: "COASTAL CAFE", family: "hospitality", primary: "#2a4440", accent: "#f6a562", openHour: 7.5, closeHour: 23, outdoorSeating: true },
  { name: "KASHMIR", subtitle: "PINK TEA BAR", family: "hospitality", primary: "#7d3556", accent: "#ffbad3", openHour: 15, closeHour: 1, outdoorSeating: true },
  { name: "SERAI", subtitle: "BOUTIQUE HOTEL", family: "hospitality", primary: "#1c334a", accent: "#f5c469", openHour: 0, closeHour: 24 },
  { name: "CEDAR", subtitle: "PASS DINER", family: "hospitality", primary: "#284d66", accent: "#ff8c59", openHour: 6.5, closeHour: 23.5, outdoorSeating: true },
  // Healthcare
  { name: "CRESCENT", subtitle: "24H PHARMACY", family: "healthcare", primary: "#1d6e5c", accent: "#8affd1", openHour: 0, closeHour: 24 },
  { name: "SHIFA", subtitle: "FAMILY CLINIC", family: "healthcare", primary: "#285878", accent: "#a8ecff", openHour: 8, closeHour: 22 },
  { name: "MARGALLA", subtitle: "DENTAL STUDIO", family: "healthcare", primary: "#2d6473", accent: "#d4f7ff", openHour: 9, closeHour: 20 },
  // Entertainment
  { name: "KOHSAR", subtitle: "GRAND CINEMA", family: "entertainment", primary: "#7d2239", accent: "#ffd066", openHour: 13, closeHour: 2 },
  { name: "VOLT", subtitle: "RETRO ARCADE", family: "entertainment", primary: "#3b2369", accent: "#e070ff", openHour: 12, closeHour: 1 },
  { name: "MEHRAN", subtitle: "VINYL & MUSIC", family: "entertainment", primary: "#333d52", accent: "#ff9b52", openHour: 11, closeHour: 22 },
  { name: "ORBIT", subtitle: "JAZZ LOUNGE", family: "entertainment", primary: "#40214a", accent: "#ff5c8a", openHour: 18, closeHour: 2 },
  // Public Services
  { name: "NORTHSTAR", subtitle: "POST & COURIER", family: "public", primary: "#22465c", accent: "#ffc661", openHour: 8, closeHour: 19 },
  { name: "CITY", subtitle: "PUBLIC LIBRARY", family: "public", primary: "#4f463d", accent: "#f2d6a2", openHour: 8.5, closeHour: 20 },
  // Automotive & Industrial
  { name: "AL-NOOR", subtitle: "AUTO WORKSHOP", family: "automotive", primary: "#47423c", accent: "#ffad47", openHour: 8, closeHour: 20 },
  { name: "RAWAL", subtitle: "TYRE & WASH", family: "automotive", primary: "#264861", accent: "#7ae2ff", openHour: 7.5, closeHour: 22 },
  { name: "INDUS", subtitle: "LOGISTICS HUB", family: "industrial", primary: "#594139", accent: "#ffae70", openHour: 6, closeHour: 20 },
];

/**
 * Shared local footprint in metres for rendering, pedestrian paths and terrain grading.
 */
export const destinationAprons: Record<WorldDestination["archetype"], {w:number;d:number;h:number}> = {
  cinema: {w:74,d:56,h:0.28},
  construction: {w:84,d:66,h:0.24},
  hospital: {w:74,d:94,h:0.28},
  markaz: {w:74,d:92,h:0.24},
  bazaar: {w:94,d:88,h:0},
  night_market: {w:76,d:58,h:0.24},
  civic_precinct: {w:82,d:62,h:0.26},
  workshop: {w:68,d:62,h:0.25},
  park_pavilion: {w:38,d:32,h:0.21},
  petrol: {w:44,d:36,h:0.14},
  village: {w:74,d:62,h:0.15},
  railway: {w:86,d:36,h:0.25},
  diner: {w:38,d:30,h:0.15},
  farmstead: {w:56,d:48,h:0.15},
  school: {w:48,d:46,h:0.15},
};

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: "dest-kohsar-cinema",
    name: "Grand Kohsar Historic Cinema",
    shortName: "Kohsar Cinema",
    district: "Meridian",
    sectorId: 1,
    family: "entertainment",
    archetype: "cinema",
    x: 360,
    y: 0,
    z: -1208,
    yaw: 0,
    radius: 44,
    openHour: 13,
    closeHour: 2,
    interaction: "visit",
    promptLabel: "Check evening showtimes",
    story:
      "Built in 1964 with a curved art-deco marquee and hand-painted film posters. Its neon blade sign glows across Meridian every evening as classic cinema crowds gather under the canopy.",
    soundZone: "commercial",
    crowdRole: "shopper",
    trafficRoles: ["taxi", "private", "scooter"],
  },
  {
    id: "dest-construction-meridian",
    name: "Margalla Heights Construction Site",
    shortName: "Construction Zone",
    district: "Meridian",
    sectorId: 1,
    family: "construction",
    archetype: "construction",
    x: -360,
    y: 0,
    z: -1208,
    yaw: 0,
    radius: 48,
    openHour: 7.5,
    closeHour: 17.5,
    interaction: "visit",
    promptLabel: "Inspect construction board",
    story:
      "Phase II mixed-use tower rising on the northern boulevard — steel rebar frames, active tower crane, site trailers, and concrete deliveries running from dawn until dusk.",
    soundZone: "construction",
    crowdRole: "worker",
    trafficRoles: ["construction", "truck", "delivery"],
  },
  {
    id: "dest-northstar-hospital",
    name: "Northstar General Hospital",
    shortName: "General Hospital",
    district: "Westbank",
    sectorId: 3,
    family: "healthcare",
    archetype: "hospital",
    x: -1500,
    y: 0,
    z: -52,
    yaw: Math.PI / 2,
    radius: 46,
    openHour: 0,
    closeHour: 24,
    interaction: "visit",
    promptLabel: "Visit Emergency triage desk",
    story:
      "Westbank's 24-hour regional medical campus featuring a drive-through ambulance canopy, emergency wing, pharmacy annex, and rooftop air-rescue pad.",
    soundZone: "hospital",
    crowdRole: "medical",
    trafficRoles: ["ambulance", "private", "taxi"],
  },
  {
    id: "dest-jinnah-markaz",
    name: "Jinnah Sector Markaz Plaza",
    shortName: "Jinnah Markaz",
    district: "Westbank",
    sectorId: 3,
    family: "retail",
    archetype: "markaz",
    x: -1500,
    y: 0,
    z: 52,
    yaw: Math.PI / 2,
    radius: 46,
    openHour: 7,
    closeHour: 23,
    interaction: "dine",
    promptLabel: "Order cardamom chai & paratha",
    story:
      "Inspired by Islamabad's neighborhood Markaz centers: a lively U-shaped commercial court uniting Shalimar Bakery, Crescent Pharmacy, Khyber Books, and outdoor chai tables around local parking.",
    soundZone: "commercial",
    crowdRole: "shopper",
    trafficRoles: ["private", "delivery", "taxi", "scooter"],
  },
  {
    id: "dest-anarkali-bazaar",
    name: "Old Town Anarkali Bazaar",
    shortName: "Anarkali Bazaar",
    district: "Prospect Row",
    sectorId: 2,
    family: "retail",
    archetype: "bazaar",
    x: 1140,
    y: 0,
    z: 0,
    yaw: 0,
    radius: 68,
    openHour: 9,
    closeHour: 23.5,
    interaction: "dine",
    promptLabel: "Sample spiced street snacks",
    story:
      "Prospect Row's colorful covered bazaar radiating from Anarkali Circle — shaded by woven fabric banners, warm lanterns, spice merchants, tailors, and bustling late-evening foot traffic.",
    soundZone: "bazaar",
    crowdRole: "vendor",
    trafficRoles: ["scooter", "taxi", "delivery"],
  },
  {
    id: "dest-saffron-night-market",
    name: "Saffron Night Food Market",
    shortName: "Night Food Market",
    district: "Exchange Point",
    sectorId: 4,
    family: "hospitality",
    archetype: "night_market",
    x: 360,
    y: 0,
    z: 1208,
    yaw: 0,
    radius: 46,
    openHour: 17,
    closeHour: 2,
    interaction: "dine",
    promptLabel: "Grab sizzling karahi & chai",
    story:
      "As sunset settles over Exchange Waterfront, glowing food trucks roll open their hatches beneath canopies of Edison bulbs — serving chapli kebab, karahi, kulfi, and steaming chai until 2 AM.",
    soundZone: "dining",
    crowdRole: "diner",
    trafficRoles: ["taxi", "private", "scooter", "delivery"],
  },
  {
    id: "dest-exchange-civic",
    name: "Exchange Civic Precinct & Library",
    shortName: "Civic Precinct",
    district: "Exchange Point",
    sectorId: 4,
    family: "public",
    archetype: "civic_precinct",
    x: -360,
    y: 0,
    z: 1208,
    yaw: 0,
    radius: 46,
    openHour: 0,
    closeHour: 24,
    interaction: "visit",
    promptLabel: "Browse civic directory",
    story:
      "Home to the Exchange Police Precinct, Red Engine Fire Station, and the sunlit Waterfront Public Library — keeping southern neighborhoods connected and safe.",
    soundZone: "commercial",
    crowdRole: "commuter",
    trafficRoles: ["police", "private", "delivery"],
  },
  {
    id: "dest-alnoor-workshop",
    name: "Al-Noor Historic Auto Workshop",
    shortName: "Al-Noor Workshop",
    district: "Red Hook Works",
    sectorId: 6,
    family: "automotive",
    archetype: "workshop",
    x: -873,
    y: 0,
    z: 1208,
    yaw: 0,
    radius: 44,
    openHour: 7.5,
    closeHour: 21,
    interaction: "repair",
    promptLabel: "Tune & repair vehicle",
    story:
      "A beloved brick coachwork & mechanics garage in Red Hook Works — open bays, hydraulic lifts, stacked rally tires, and master mechanics ready to restore any battered bodywork.",
    soundZone: "industrial",
    crowdRole: "worker",
    trafficRoles: ["truck", "delivery", "private"],
  },
  {
    id: "dest-crown-pavilion",
    name: "Crown Park Chai Pavilion & Court",
    shortName: "Park Chai Pavilion",
    district: "Crown Park",
    sectorId: 0,
    family: "hospitality",
    archetype: "park_pavilion",
    x: 84,
    y: 0,
    z: 245,
    yaw: -Math.PI / 2,
    radius: 36,
    openHour: 6.5,
    closeHour: 22,
    interaction: "dine",
    promptLabel: "Take tea under the banyan shade",
    story:
      "A breezy timber pavilion beside the neighborhood sports court in Crown Park where morning walkers, students, and families linger over Kashmiri chai.",
    soundZone: "park",
    crowdRole: "stroller",
    trafficRoles: ["private", "taxi"],
  },
  {
    id: "dest-margalla-petrol",
    name: "Margalla Foothill Petrol Oasis",
    shortName: "Margalla Petrol",
    district: "Coastal Corniche",
    sectorId: -1,
    family: "automotive",
    archetype: "petrol",
    x: 1102,
    y: 2,
    z: 716,
    yaw: 0.35,
    radius: 42,
    openHour: 0,
    closeHour: 24,
    interaction: "refuel",
    promptLabel: "Refuel & wash vehicle",
    story:
      "The crossroads oasis linking Exchange Point, Prospect Row, and the Chinar Valley countryside — glowing canopy, 24-hour pumps, tyre air bay, and hot highway tea.",
    soundZone: "highway",
    crowdRole: "commuter",
    trafficRoles: ["private", "truck", "delivery", "taxi"],
  },
  {
    id: "dest-chinar-village",
    name: "Chinar Valley Village & Bazaar",
    shortName: "Chinar Village",
    district: "Chinar Foothills",
    sectorId: -1,
    family: "rural",
    archetype: "village",
    x: 1888,
    y: 14,
    z: 538,
    yaw: -0.65,
    radius: 62,
    openHour: 6,
    closeHour: 21.5,
    interaction: "dine",
    promptLabel: "Rest at Chinar roadside dhaba",
    story:
      "A peaceful Pakistani foothill settlement nestled beneath eastern ridges — lime-washed stone houses, a slender white minaret, roadside fruit baskets, charpoys, and a bustling chai dhaba.",
    soundZone: "rural",
    crowdRole: "villager",
    trafficRoles: ["delivery", "scooter", "private"],
  },
  {
    id: "dest-kohsar-railway",
    name: "Kohsar Mountain Railway Station",
    shortName: "Mountain Railway",
    district: "Margalla Ringway",
    sectorId: -1,
    family: "public",
    archetype: "railway",
    x: 680,
    y: 22,
    z: -1664,
    yaw: 0,
    radius: 50,
    openHour: 6,
    closeHour: 22,
    interaction: "visit",
    promptLabel: "Admire the vintage mountain train",
    story:
      "A heritage sandstone hill station perched along the Northern Ringway where a green-and-gold steam locomotive idles gently beside the timber platform canopy.",
    soundZone: "railway",
    crowdRole: "commuter",
    trafficRoles: ["private", "taxi", "delivery"],
  },
  {
    id: "dest-big-cedar-diner",
    name: "Big Cedar Pass Roadside Diner",
    shortName: "Big Cedar Diner",
    district: "Calder Pass",
    sectorId: -1,
    family: "hospitality",
    archetype: "diner",
    x: -1643,
    y: 59,
    z: -1752,
    yaw: 0.73,
    radius: 36,
    openHour: 6.5,
    closeHour: 23.5,
    interaction: "dine",
    promptLabel: "Stop for mountain coffee & view",
    story:
      "A beloved mountain-pass landmark cantilevered above the pine valley — glowing neon sign, warm booths, truck turnout, and sweeping golden-hour vistas.",
    soundZone: "rural",
    crowdRole: "diner",
    trafficRoles: ["private", "truck"],
  },
  {
    id: "dest-pine-crest-farm",
    name: "Pine Crest Farmstead & Orchard",
    shortName: "Pine Crest Farm",
    district: "Western Foothills",
    sectorId: -1,
    family: "rural",
    archetype: "farmstead",
    x: -1956,
    y: 26,
    z: -760,
    yaw: Math.PI / 2,
    radius: 46,
    openHour: 6,
    closeHour: 20,
    interaction: "visit",
    promptLabel: "Explore the foothill orchard",
    story:
      "Reached via the dusty Western Pine Track: stone barn, terraced orchards, timber fencing, stacked hay bales, and quiet mountain winds far from downtown traffic.",
    soundZone: "rural",
    crowdRole: "villager",
    trafficRoles: ["delivery", "private"],
  },
  {
    id: "dest-chinar-school",
    name: "Chinar Valley Primary School",
    shortName: "Chinar School",
    district: "Chinar Foothills",
    sectorId: -1,
    family: "public",
    archetype: "school",
    x: 1996,
    y: 18,
    z: 860,
    yaw: 1.72,
    radius: 48,
    openHour: 7,
    closeHour: 15,
    interaction: "visit",
    promptLabel: "Read the school noticeboard",
    story: "The village cricket club meets in the schoolyard on Fridays. The head teacher keeps a spare bat in the shaded verandah.",
    soundZone: "rural",
    crowdRole: "commuter",
    trafficRoles: ["private", "scooter"],
  },
];

/** Nearest destination within optional range */
export function nearestDestination(
  x: number,
  z: number,
  maxRange = Infinity,
): { dest: WorldDestination; distance: number } | null {
  let best: WorldDestination | null = null;
  let bestD = maxRange;
  for (let i = 0; i < WORLD_DESTINATIONS.length; i++) {
    const d = WORLD_DESTINATIONS[i]!;
    const dist = Math.hypot(x - d.x, z - d.z);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best ? { dest: best, distance: bestD } : null;
}

/** Spatial land-use query for any world coordinate (used by traffic, audio, and UI) */
export function zoneRoleAt(x: number, z: number): SoundZoneKind {
  const near = nearestDestination(x, z, 110);
  if (near && near.distance < near.dest.radius * 1.9) {
    return near.dest.soundZone;
  }
  if (Math.abs(x) < 150 && Math.abs(z) < 320) return "park";
  if (x < -700 && z > 420) return "industrial";
  if (x > 680 && Math.abs(z) < 420) return "bazaar";
  if (Math.abs(x) > 1500 && Math.abs(z) < 1260) return "waterfront";
  if (Math.abs(x) < 450 && Math.abs(z) < 1260) return "commercial";
  if (z < -1300 || x > 1580 || x < -1580) return "rural";
  return "highway";
}
