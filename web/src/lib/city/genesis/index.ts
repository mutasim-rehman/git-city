import type { Place } from "../placeLayout";
import { bougainvillea } from "./bougainvillea";
import { cypress } from "./cypress";
import { gulmohar } from "./gulmohar";
import { jharoka } from "./jharoka";
import { liner } from "./liner";
import { nine } from "./nine";
import { noor } from "./noor";
import { observatory } from "./observatory";
import { palace } from "./palace";
import { pavilion } from "./pavilion";
import { pomegranate } from "./pomegranate";
import { sixteen } from "./sixteen";
import { skyline } from "./skyline";
import { steps } from "./steps";
import { wind } from "./wind";
import { winter } from "./winter";

/**
 * Genesis Heights: the private hill east of the city, with one home drawn for each of its owners.
 *
 * To add a home:
 *  1. Add a line to RESIDENCES. Its pad must lie beside Founder's Drive.
 *  2. Write lib/city/genesis/<key>.ts: what is solid, trees, parked cars, where people walk. List it in GROUNDS.
 *  3. Write ink/build/genesis/<key>.ts: the drawing. List it in HOMES there.
 *  4. Give it a nameplate in ink/build/boards.ts, called home_<key>.
 * Everything else reads this list: the ground, the driveway, search, the profile, the map and the minimap.
 */
export type Tier = "palace" | "mansion" | "villa";
export type Residence = {
  /** Name of its two files. */
  key: string;
  /** GitHub username of the owner, spelled as on GitHub. */
  owner: string;
  /** Set for an owner who has no GitHub account: the name to show. Search finds them all the same, and their page shows the house only. */
  guest?: string;
  title: string;
  tier: Tier;
  /** Middle of the pad, height of its level ground, and the turn. The street side is the home's own +z. */
  x: number; y: number; z: number; yaw: number;
  /** Where the city can be seen: "back" homes stand below the road, "front" homes above it and look over it. */
  view: "back" | "front";
  /** Where the driveway comes in on the street side: the home's own x. It arrives level and 8 wide. */
  gate: number;
};
/** Half width and half depth of the level ground each home gets. */
export const PAD: Record<Tier, readonly [number, number]> = { palace: [80, 64], mansion: [36, 30], villa: [24, 20] };

/** In the order you pass them, from the foot of the hill to the top. */
export const RESIDENCES: Residence[] = [
  { key: "bougainvillea", owner: "Aqsa-Fayaz", title: "Bougainvillea", tier: "villa", x: 1773.3, y: 11, z: -80.4, yaw: -1.784, view: "front", gate: 14 },
  { key: "jharoka", owner: "Hamza-Jehangir", title: "Jharoka House", tier: "villa", x: 1700.2, y: 14.1, z: -140.4, yaw: 1.522, view: "back", gate: -14 },
  { key: "steps", owner: "laraib-b", title: "White Steps", tier: "villa", x: 1715.1, y: 24.2, z: -223.7, yaw: 1.266, view: "back", gate: 14 },
  { key: "liner", owner: "Armubakh", title: "The Liner", tier: "villa", x: 1810, y: 28.8, z: -250, yaw: -2.006, view: "front", gate: 14 },
  { key: "pomegranate", owner: "manal-aamir", title: "Pomegranate Court", tier: "villa", x: 1812.2, y: 61.4, z: -165.9, yaw: 1.564, view: "back", gate: -14 },
  { key: "sixteen", owner: "short-int-ali", title: "Sixteen Beams", tier: "villa", x: 1890.8, y: 65.3, z: -147.2, yaw: -1.48, view: "front", gate: 14 },
  { key: "pavilion", owner: "yayaq1", title: "The Long Pavilion", tier: "villa", x: 1932.2, y: 95.3, z: -243.4, yaw: 1.287, view: "back", gate: 14 },
  { key: "nine", owner: "aarab-malik", title: "Level Nine", tier: "villa", x: 2024.7, y: 102.5, z: -277.5, yaw: -1.813, view: "front", gate: -14 },
  { key: "observatory", owner: "ahmadinho11", title: "The Observatory", tier: "villa", x: 1956.9, y: 105.1, z: -337.6, yaw: 1.35, view: "back", gate: 14 },
  { key: "wind", owner: "ammar-kashif", title: "Windcatcher House", tier: "villa", x: 2126.5, y: 120, z: -333, yaw: -1.365, view: "front", gate: -14 },
  { key: "winter", owner: "muntaha-asim", title: "The Winter Garden", tier: "mansion", x: 2038, y: 128, z: -183.1, yaw: 1.709, view: "back", gate: 20 },
  { key: "cypress", owner: "ArhumKhan10", title: "Cypress Hall", tier: "mansion", x: 2140.7, y: 134.3, z: -188.7, yaw: -1.385, view: "front", gate: 20 },
  { key: "skyline", owner: "mohammad-malik", title: "Skyline House", tier: "mansion", x: 2051.3, y: 136, z: -103.3, yaw: 1.572, view: "back", gate: 20 },
  { key: "gulmohar", owner: "iffah-kashif", guest: "Iffah Kashif", title: "Gulmohar House", tier: "mansion", x: 2056.7, y: 144.7, z: -10, yaw: 1.746, view: "back", gate: 20 },
  { key: "noor", owner: "FatimaMalik131", title: "Noor Court", tier: "mansion", x: 2072.7, y: 157.1, z: 79.3, yaw: 1.702, view: "back", gate: -20 },
  { key: "palace", owner: "mutasim-rehman", title: "Genesis Palace", tier: "palace", x: 2230, y: 194, z: 0, yaw: 1.571, view: "back", gate: 0 },
];
export const GROUNDS: Record<string, Place> = { bougainvillea, cypress, gulmohar, jharoka, liner, nine, noor, observatory, palace, pavilion, pomegranate, sixteen, skyline, steps, wind, winter };

const byOwner = new Map(RESIDENCES.map((r) => [r.owner.toLowerCase(), r]));
/** The home of this developer on the hill, if there is one. Upper and lower case do not matter. */
export const residenceOf = (login: string) => byOwner.get(login.toLowerCase());
