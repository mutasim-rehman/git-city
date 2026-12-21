import { distance, type Point } from "./airspace";
import { signalPhase } from "../lib/city/civic";
export const stops = [
  {
    name: "Crown Post",
    person: "Noor",
    x: 11,
    z: -200,
    color: "#ef653c",
    sign: "POST",
    note: "A bakery closed before the last tram. Could you bring Sana her old shop key?",
  },
  {
    name: "Orchard Steps",
    person: "Sana",
    x: 11,
    z: -281,
    color: "#dc7847",
    sign: "BREAD",
    note: "My first loaf in seven years! Take the recipe to my brother at the clock.",
  },
  {
    name: "Clock Arcade",
    person: "Rafi",
    x: 11,
    z: -571,
    color: "#149890",
    sign: "COFFEE",
    note: "I saved a roll of film from the last festival. Mina still has a darkroom.",
  },
  {
    name: "Meridian Lab",
    person: "Mina",
    x: 11,
    z: -895,
    color: "#745aaa",
    sign: "FILM",
    note: "These portraits belong to the families who ran the flower boats. Find Jun on the east shore.",
  },
  {
    name: "Prism Gardens",
    person: "Jun",
    x: 1151,
    z: -895,
    color: "#da5278",
    sign: "BLOOM",
    note: "That's my mother! Deliver her pressed violets to the record seller.",
  },
  {
    name: "Prospect Radio",
    person: "Ali",
    x: 1151,
    z: 56,
    color: "#287ba3",
    sign: "VINYL",
    note: "She sang on this recording. The projectionist across the river will know the tune.",
  },
  {
    name: "Westbank Pictures",
    person: "Pia",
    x: -1139,
    z: 56,
    color: "#df5839",
    sign: "CINEMA",
    note: "Our screen needs a frame. A sketch for the workshop, if you're heading south.",
  },
  {
    name: "Red Hook Press",
    person: "Ash",
    x: -1139,
    z: 895,
    color: "#356379",
    sign: "PRINT",
    note: "Here are the opening night posters. Leave them by the docks.",
  },
  {
    name: "Exchange Pier",
    person: "Sol",
    x: 11,
    z: 895,
    color: "#008c80",
    sign: "TICKETS",
    note: "Save the first seat for Noor. Take this ticket back to the park.",
  },
];
export const coats = [
  "#f1502e",
  "#147e92",
  "#ffbc30",
  "#9954be",
  "#2d9962",
  "#202c49",
];
export const unlock = [0, 0, 1, 3, 6, 9];
export const empty = {
  done: 0,
  carrying: false,
  coat: 0,
  skin: 0,
  hat: true,
  credits: 0,
  daily: 0,
  posted: 0,
};
export type Profile = typeof empty;
export function readPost(city: string): Profile {
  try {
    const raw = JSON.parse(localStorage.getItem("post1." + city) || "{}");
    const p = { ...empty };
    for (const key of ["done", "credits", "daily", "posted", "coat", "skin"] as const) {
      if (Number.isSafeInteger(raw[key]) && raw[key] >= 0) p[key] = raw[key];
    }
    if (p.coat >= coats.length || unlock[p.coat] > p.done) p.coat = 0;
    if (p.skin > 2) p.skin = 0;
    p.hat = raw.hat !== false;
    p.carrying = raw.carrying === true;
    return p;
  } catch {
    return { ...empty };
  }
}
export function job(p: Profile, day: number) {
  day = p.carrying && p.posted ? p.posted : day;
  const daily = p.done >= stops.length;
  const from = daily ? day % stops.length : p.done;
  const to = (from + (daily ? 2 + (day % 6) : 1)) % stops.length;
  return {
    from,
    to,
    goal: p.carrying ? to : from,
    finished: daily && p.daily === day,
    daily,
  };
}
export function deliver(p: Profile, day: number) {
  const j = job(p, day);
  if (j.finished) return p;
  if (!p.carrying) return { ...p, carrying: true, posted: day };
  return {
    ...p,
    carrying: false,
    done: p.done + 1,
    credits: p.credits + (j.daily ? 120 : 50),
    daily: j.daily ? p.posted || day : p.daily,
    posted: 0,
  };
}
export function route(t: number) {
  // Each run includes a boarding window at both termini and every curb.
  const ids = [0, 1, 2, 3, 2, 1],
    phase = (t % 96) / 16,
    i = Math.floor(phase),
    a = ids[i],
    b = ids[(i + 1) % 6];
  const u = Math.max(0, ((phase - i) * 16 - 5) / 11),
    f = u * u * (3 - 2 * u);
  const side = b > a ? 1 : -1;
  // Turn beyond the stop, away from the boarding queue and parked cars.
  const end = b === 0 || b === 3;
  const angle = end ? Math.max(0, (u - 0.84) / 0.16) * Math.PI : 0;
  return {
    x: 5.55 * side * Math.cos(angle),
    angle,
    z: stops[a].z + (stops[b].z - stops[a].z) * f - side * 12 * Math.sin(angle),
    side,
    at: a,
    next: b,
    open: u === 0,
    seconds: Math.ceil((1 - phase + i) * 16),
  };
}
export function nearest(p: Point) {
  return stops.findIndex((s) => distance(s, p) < 5.8);
}
export function green(x: number, z: number, t: number) {
  return signalPhase(x, z, t) < 9;
}
