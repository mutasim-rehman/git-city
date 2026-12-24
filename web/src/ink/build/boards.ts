/**
 * Boards that belong to one place: the cinema, the station, the food street.
 * Only words, colours and where each board sits on the sheet are kept here, so
 * the helper threads can use it too. The painting is done in signs.ts.
 */
export type BoardStyle = "title" | "arch" | "stone" | "rail" | "shop" | "blade" | "totem" | "times" | "film" | "menu" | "notice" | "verse"
  // Nameplates and road signs on Genesis Heights.
  | "plate" | "way"
  // One hand for each of the eight garages.
  | "star" | "deco" | "taxi" | "tiles" | "neon" | "stencil" | "carved" | "glaze";
export type Board = { at: [number, number, number, number]; style: BoardStyle; en: string; ur: string; ink: [string, string, string]; more?: string[] };
/** The shared sheet: shop boards and posters above this line, the boards of the special places below it. */
export const SHEET = { w: 2048, h: 6400, from: 2048, homes: 4096 };
/** Where the names of the garages begin. The rows above them belong to nameplates and road signs. */
const GARAGES = 5504;

const title = (i: number, en: string, ur: string, ink: Board["ink"], style: BoardStyle = "title"): Board => ({ at: [(i % 2) * 1024, SHEET.from + Math.floor(i / 2) * 128, 1024, 128], style, en, ur, ink });
const shop = (i: number, en: string, ur: string, ink: Board["ink"], style: BoardStyle = "shop"): Board => ({ at: [(i % 4) * 512, SHEET.from + 1024 + Math.floor(i / 4) * 96, 512, 96], style, en, ur, ink });
const garage = (i: number, style: BoardStyle, en: string, ur: string, ink: Board["ink"]): Board => ({ at: [(i % 2) * 1024, GARAGES + Math.floor(i / 2) * 128, 1024, 128], style, en, ur, ink });
/** An engraved nameplate: name of the house, and its owner's GitHub name below. */
const plate = (i: number, en: string, owner: string, ink: Board["ink"]): Board => ({ at: [(i % 2) * 1024, SHEET.homes + Math.floor(i / 2) * 128, 1024, 128], style: "plate", en, ur: "@" + owner, ink });
/** A road sign on Genesis Heights. */
const way = (i: number, en: string, ur: string, ink: Board["ink"]): Board => ({ at: [i * 512, SHEET.homes + 1280, 512, 128], style: "way", en, ur, ink });
const LOW = SHEET.from + 1600;

// Ground, lettering, second colour.
export const BOARD = {
  cinema: title(0, "KOHSAR GRAND CINEMA", "کوہسار گرینڈ سینما", ["#7a1f2b", "#fbe3a8", "#f0a93a"], "arch"),
  tonight: title(1, "MONSOON HIGHWAY", "مون سون ہائی وے", ["#f6e6c2", "#231d1c", "#b8342f"]),
  hospital: title(2, "NORTHSTAR GENERAL HOSPITAL", "نارتھ اسٹار جنرل ہسپتال", ["#f2e4c6", "#1f4f55", "#b8342f"]),
  emergency: title(3, "EMERGENCY", "ایمرجنسی", ["#b8342f", "#fbf0d8", "#fbf0d8"]),
  markaz: title(4, "JINNAH MARKAZ", "جناح مرکز", ["#1f5f62", "#fbe9c0", "#eab044"], "arch"),
  anarkali: title(5, "ANARKALI BAZAAR", "انارکلی بازار", ["#7d2430", "#fbdf9c", "#ee9a35"], "arch"),
  saffron: title(6, "SAFFRON FOOD STREET", "زعفران فوڈ اسٹریٹ", ["#24365a", "#fbd678", "#e5663a"], "arch"),
  library: title(7, "PUBLIC LIBRARY", "عوامی کتب خانہ", ["#e9cf9f", "#5a3a2c", "#b9834e"], "stone"),
  police: title(8, "POLICE STATION", "پولیس اسٹیشن", ["#22386a", "#fbf0d8", "#c23a35"]),
  fire: title(9, "FIRE STATION", "فائر اسٹیشن", ["#a92b26", "#fbe7b4", "#f0b13c"]),
  alnoor: title(10, "AL-NOOR AUTO WORKS", "النور آٹو ورکس", ["#e7a93a", "#211c1f", "#a92b26"], "arch"),
  petrol: title(11, "NORTHSTAR PETROL", "نارتھ اسٹار پیٹرول", ["#c4372d", "#fdf0d2", "#f3c14c"]),
  dhaba: title(12, "CHINAR DHABA", "چنار ڈھابہ", ["#2b6a4a", "#fbe8b8", "#e99b35"], "arch"),
  cedar: title(13, "BIG CEDAR DINER", "دیودار ڈھابہ", ["#1c3f45", "#fbd98a", "#dc6a36"], "arch"),
  farm: title(14, "PINE CREST FARM", "پائن کریسٹ فارم", ["#8a4a2e", "#fbe8c0", "#e6b04a"]),
  heights: title(15, "MARGALLA HEIGHTS", "مارگلہ ہائٹس", ["#e8b13c", "#241d1c", "#b8342f"]),

  northstar: garage(0, "star", "NORTHSTAR WORKS", "نارتھ اسٹار ورکس", ["#1f4b3f", "#fbeac4", "#e6a83c"]),
  midtown: garage(1, "deco", "MIDTOWN MOTORS", "مڈ ٹاؤن موٹرز", ["#1c2546", "#f0c566", "#f7e3b0"]),
  lantern: garage(2, "taxi", "LANTERN LANE AUTOS", "لالٹین گلی آٹوز", ["#9c2b2c", "#fbe0a0", "#f2b33d"]),
  fountain: garage(3, "tiles", "FOUNTAIN COURT", "فوارہ کورٹ", ["#f0dcb0", "#1d5a66", "#b4573c"]),
  prism: garage(4, "neon", "PRISM SPEED LAB", "پرزم اسپیڈ لیب", ["#1a1b30", "#ff6fae", "#63e3f2"]),
  docknine: garage(5, "stencil", "DOCK NINE", "گودی نمبر ۹", ["#23292d", "#f2e2bd", "#e0902f"]),
  azure: garage(6, "carved", "AZURE PASS LODGE", "ازور پاس لاج", ["#6d432a", "#fbe6bd", "#3f8f86"]),
  corniche: garage(7, "glaze", "CORNICHE BOATHOUSE", "کورنیش بوٹ ہاؤس", ["#f3ead6", "#1f5a8c", "#d9593a"]),

  // The cricket club has the last row of the sheet to itself.
  cricket: { at: [0, 6016, 1024, 128], style: "arch", en: "CROWN PARK CRICKET CLUB", ur: "کراؤن پارک کرکٹ کلب", ink: ["#1d4a43", "#fbe9c0", "#e6a83c"] } as Board,
  members: { at: [1024, 6016, 512, 96], style: "shop", en: "Members' Stand", ur: "ممبرز اسٹینڈ", ink: ["#1f3b5c", "#fbe9c0", "#e6b04a"] } as Board,
  trophies: { at: [1536, 6016, 512, 96], style: "shop", en: "Trophy Room", ur: "ٹرافی روم", ink: ["#7a1f2b", "#fbe3a8", "#f0a93a"] } as Board,

  // The four lanes of the old quarter.
  poets: { at: [0, 6144, 1024, 128], style: "arch", en: "KUCHA SHAIRAN", ur: "کوچہ شاعراں", ink: ["#24365a", "#fbe3a8", "#e6a83c"] } as Board,
  pigeon: { at: [1024, 6144, 1024, 128], style: "arch", en: "KABOOTAR GALI", ur: "کبوتر گلی", ink: ["#1f5f62", "#fbe9c0", "#eab044"] } as Board,
  jasmine: { at: [0, 6272, 1024, 128], style: "arch", en: "CHAMBELI GALI", ur: "چنبیلی گلی", ink: ["#7a1f2b", "#fbe9c0", "#e9ae3c"] } as Board,
  kites: { at: [1024, 6272, 1024, 128], style: "arch", en: "PATANG GALI", ur: "پتنگ گلی", ink: ["#2f6b4a", "#fbe3a8", "#ee9a35"] } as Board,

  bakery: shop(0, "Shalimar Bakery", "شالیمار بیکری", ["#a64034", "#ffe2a0", "#f3c04e"]),
  pharmacy: shop(1, "Crescent Pharmacy", "کریسنٹ فارمیسی", ["#1d6e5c", "#fbf0d8", "#a9dcc0"]),
  books: shop(2, "Khyber Books", "خیبر بکس", ["#26545a", "#fbe2b0", "#f2bd74"]),
  tandoor: shop(3, "Margalla Tandoor", "مارگلہ تندور", ["#993c28", "#ffe0a0", "#ffb859"]),
  radio: shop(4, "Sadaf Electronics", "صدف الیکٹرانکس", ["#1b3a5c", "#fbe9c8", "#e9a23c"]),
  karahi: shop(5, "Lahori Karahi", "لاہوری کڑاہی", ["#8c2b32", "#ffe2a0", "#ffb566"]),
  kebab: shop(6, "Chapli Kebab", "چپلی کباب", ["#c4562c", "#fff0cd", "#5a1f1c"]),
  kulfi: shop(7, "Kulfi Falooda", "قلفی فالودہ", ["#d98aa0", "#4b1c34", "#fbeccb"]),
  jalebi: shop(8, "Garam Jalebi", "گرم جلیبی", ["#e3a02f", "#5b1f1a", "#a92b26"]),
  gol: shop(9, "Gol Gappay", "گول گپے", ["#2f8583", "#fdeac2", "#f0b541"]),
  biryani: shop(10, "Student Biryani", "بریانی ہاؤس", ["#5b2340", "#fbdf9c", "#e58a3c"]),
  fish: shop(11, "Dar-ul-Mahi Fish", "لاہوری مچھلی", ["#24365a", "#f7dfa6", "#5fb1a4"]),
  paan: shop(12, "Paan and Soda", "پان شاپ", ["#2f6b4a", "#fdeac2", "#d5432f"]),
  chaiBar: shop(13, "Doodh Patti Chai", "دودھ پتی چائے", ["#6e3a22", "#fbe3b4", "#e9a83a"]),
  tickets: shop(14, "Tickets", "ٹکٹ گھر", ["#7a1f2b", "#fbe3a8", "#f0a93a"]),
  waiting: shop(15, "Waiting Room", "انتظار گاہ", ["#1f4b3f", "#fbe9c0", "#e6b04a"]),
  tuck: shop(16, "Tuck Shop", "ٹک شاپ", ["#1f5f62", "#fbe9c0", "#eab044"]),
  tyres: shop(17, "Tyre Puncture", "ٹائر پنکچر", ["#211c1f", "#f6d078", "#c4372d"]),
  wash: shop(18, "Car Wash", "سروس اسٹیشن", ["#2a6f93", "#fbf0d8", "#f3c14c"]),
  careful: shop(19, "Work in Progress", "احتیاط، کام جاری ہے", ["#e6a02c", "#211c1f", "#a92b26"]),
  crown: shop(20, "Crown Chai", "کراؤن چائے خانہ", ["#1f4d43", "#ffe6a3", "#e6a947"]),
  mother: shop(21, "Horn please", "ماں کی دعا جنت کی ہوا", ["#b8342f", "#fbe6bd", "#f2b33d"], "verse"),
  again: shop(22, "Keep distance", "پھر ملیں گے", ["#1f5f62", "#fbe6bd", "#f0a93a"], "verse"),
  fruit: shop(23, "Orchard Fruit", "تازہ پھل", ["#6d7a2c", "#fdf0cc", "#c4372d"]),

  blade: { at: [0, LOW, 128, 448], style: "blade", en: "KOHSAR", ur: "کوہسار", ink: ["#7a1f2b", "#fff0c0", "#f0a93a"] } as Board,
  price: { at: [128, LOW, 192, 448], style: "totem", en: "NORTHSTAR", ur: "پیٹرول", ink: ["#c4372d", "#fdf0d2", "#1c3f45"], more: ["272.10", "278.45", "LPG 254"] } as Board,
  station: { at: [320, LOW, 512, 160], style: "rail", en: "KOHSAR", ur: "کوہسار", ink: ["#f0bb3c", "#1c1a1c", "#1c1a1c"], more: ["1,420 m"] } as Board,
  times: { at: [320, LOW + 160, 512, 288], style: "times", en: "DEPARTURES", ur: "روانگی", ink: ["#1b2a2c", "#f5e3bf", "#f0bb3c"], more: ["Rawalpindi  6.40", "Lake Azure  9.15", "Calder Pass  12.05", "Chinar  15.30", "Night Mail  21.50"] } as Board,
  hero: { at: [832, LOW, 352, 448], style: "film", en: "MONSOON HIGHWAY", ur: "مون سون ہائی وے", ink: ["#e08a3c", "#fbe9c4", "#7a1f2b"] } as Board,
  commit: { at: [1184, LOW, 352, 448], style: "film", en: "THE LAST COMMIT", ur: "آخری کمٹ", ink: ["#1f4f55", "#f6cf6a", "#b8342f"] } as Board,
  menu: { at: [1536, LOW, 256, 256], style: "menu", en: "TODAY", ur: "آج", ink: ["#26333a", "#f5e3bf", "#e9ae3c"], more: ["Karahi  1200", "Naan  40", "Chai  80", "Kulfi  150"] } as Board,
  notice: { at: [1792, LOW, 256, 256], style: "notice", en: "HARD HATS", ur: "ہیلمٹ پہنیں", ink: ["#e6a02c", "#211c1f", "#fdf0d2"] } as Board,
  toll: { at: [1536, LOW + 256, 512, 96], style: "shop", en: "Mountain Line", ur: "پہاڑی ریل", ink: ["#1f4b3f", "#fbe9c0", "#e6b04a"] } as Board,
  home_palace: plate(0, "GENESIS PALACE", "mutasim-rehman", ["#17212b", "#f3cf7e", "#c99a45"]),
  home_noor: plate(1, "NOOR COURT", "FatimaMalik131", ["#1d5558", "#fbeecb", "#d9b45e"]),
  home_skyline: plate(2, "SKYLINE HOUSE", "mohammad-malik", ["#26282d", "#f5e6c4", "#c9783f"]),
  home_cypress: plate(3, "CYPRESS HALL", "ArhumKhan10", ["#5b2a22", "#fbe6bd", "#d8a34c"]),
  home_winter: plate(4, "THE WINTER GARDEN", "muntaha-asim", ["#234436", "#f7ecca", "#8fb79a"]),
  home_steps: plate(5, "WHITE STEPS", "laraib-b", ["#f1e6d0", "#21466f", "#2f6f9c"]),
  home_jharoka: plate(6, "JHAROKA HOUSE", "Hamza-Jehangir", ["#6e2f22", "#fbe2ae", "#e0a04a"]),
  home_bougainvillea: plate(7, "BOUGAINVILLEA", "Aqsa-Fayaz", ["#8b2450", "#fdeed2", "#f0bd62"]),
  home_pavilion: plate(8, "THE LONG PAVILION", "yayaq1", ["#2b231f", "#f0dfb8", "#b5653a"]),
  home_pomegranate: plate(9, "POMEGRANATE COURT", "manal-aamir", ["#f0dcb4", "#7a1f2b", "#b8443a"]),
  home_observatory: plate(10, "THE OBSERVATORY", "ahmadinho11", ["#24365a", "#f5e3bf", "#e0a93f"]),
  home_liner: plate(11, "THE LINER", "Armubakh", ["#f3e9d6", "#1f3f5c", "#c4472f"]),
  home_nine: plate(12, "LEVEL NINE", "aarab-malik", ["#3c2350", "#fbe08a", "#e56a4a"]),
  home_sixteen: plate(13, "SIXTEEN BEAMS", "short-int-ali", ["#3a2a20", "#f6dfae", "#8aa04c"]),
  home_gulmohar: { ...plate(14, "GULMOHAR HOUSE", "", ["#7c2a1e", "#fdebc4", "#f0a24a"]), ur: "Iffah Kashif" },
  home_wind: plate(15, "WINDCATCHER HOUSE", "ammar-kashif", ["#243a78", "#fbeecb", "#eab44e"]),
  genesis: way(0, "GENESIS HEIGHTS", "Private hill, visitors welcome", ["#17212b", "#f3cf7e", "#c99a45"]),
  founders: way(1, "FOUNDER'S DRIVE", "Slow, bends ahead", ["#1f4b3f", "#fbe9c0", "#e6b04a"]),
  lookout: way(2, "CITY VIEW", "Stop here", ["#5b3a2a", "#fbe9c0", "#e6b04a"]),
  palaceWay: way(3, "GENESIS PALACE", "Straight on", ["#1f4b3f", "#fbe9c0", "#e6b04a"]),
  school: { at: [1536, LOW + 352, 512, 96], style: "shop", en: "Reading Room", ur: "مطالعہ گاہ", ink: ["#5a3a2c", "#fbe6bd", "#e6b04a"] } as Board,
} satisfies Record<string, Board>;
export type BoardName = keyof typeof BOARD;
const NAMES = Object.keys(BOARD) as BoardName[];
/** Cell numbers below this are the common shop boards and posters. */
export const OWN = 72;
export const cellFor = (name: BoardName) => OWN + NAMES.indexOf(name);
export const boardAt = (cell: number): Board | undefined => (cell >= OWN ? BOARD[NAMES[cell - OWN]!] : undefined);
/** Width over height, so a board is never stretched. */
export const ratio = (name: BoardName) => BOARD[name].at[2] / BOARD[name].at[3];
