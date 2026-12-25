import { OVAL } from "@/lib/city/park";
import { seen } from "../palette";
import { M, type Press, type Pt } from "./press";

/**
 * The Sunday match at Crown Park. One ball every twenty seconds, and every one of them is
 * written down in full before it is bowled: where each player walks, what they do and how the
 * ball flies. The numbers come from the clock alone, so everybody watches the same match.
 */
const { PI, abs, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math;
export const BALL = 20;
/** Balls in one innings of the clock. After an hour the other side bats. */
const HOUR = 180;
type P2 = [number, number];
type V3 = [number, number, number];
/** When, where. Between two stops they walk or run in a straight line. */
type Stop = [t: number, x: number, z: number];
/** From when to when, which pose, how far through it at the start and at the end, and where they face. */
export type Deed = { from: number; to: number; pose: number; a: number; b: number; face?: number };
export type Track = { stops: Stop[]; deeds: Deed[]; /** Seen only between these times. */ from?: number; to?: number };
type Leg = { from: number; to: number; a: V3; b: V3; peak: number; /** Rolls and slows down. */ rolls?: boolean };
export type Result = "none" | "one" | "two" | "four" | "six" | "caught" | "bowled" | "left" | "blocked";
export type Plan = { kind: "ball" | "over" | "new"; end: 1 | -1; striker: number; other: number; ids: [number, number, number]; out: number; result: Result; seed: number };
export type Scene = { plan: Plan; hour: number; players: Track[]; bats: (Track | null)[]; umpires: Track[]; ball: Leg[]; /** When the crowd claps. */ clap: [number, number] | null; /** When the bails fly. */ bails: number };

const rnd = (n: number) => { const v = sin(n * 78.233 + 11.7) * 43758.5453; return v - floor(v); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** `off` is the side the batter's chest looks at, `down` runs from the batter to the bowler. The two ends mirror each other. */
const spot = (end: number, off: number, down: number): P2 => [OVAL.x + end * off, OVAL.z + end * (12 - down)];
/** Nobody steps over the rope. */
const inside = ([x, z]: P2, k = 0.965): P2 => { const u = (x - OVAL.x) / OVAL.w, v = (z - OVAL.z) / OVAL.d, r = hypot(u, v); return r > k ? [OVAL.x + (u / r) * k * OVAL.w, OVAL.z + (v / r) * k * OVAL.d] : [x, z]; };

/* ---- the field ---- */
/** Bowler's mark, keeper, slip, point, cover, mid off, mid on, midwicket, fine leg, third man, long off. */
const FIELD: P2[] = [[2.4, 44], [0.7, -8.4], [4.6, -8], [18, 1.5], [21, 14], [9.5, 31], [-9.5, 32], [-19, 14], [-19, -37], [21, -35], [22, 62]];
const MARK = 0, KEEPER = 1, SLIP = 2, WAYS = FIELD.map((f) => inside(spot(1, ...f))), BACK = FIELD.map((f) => inside(spot(-1, ...f)));
/** Who stands where. From one end everyone has their own number. From the other they take the nearest place, and mid on bowls. */
const TAKES = (() => {
  const who = [...FIELD.keys()], far = (k: number, r: number) => (r === KEEPER ? (k === KEEPER ? 0 : 1e6) : r === MARK ? (k === 6 ? 0 : 1e6) : hypot(WAYS[k]![0] - BACK[r]![0], WAYS[k]![1] - BACK[r]![1]) ** 2);
  for (let better = true; better; ) {
    better = false;
    for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) if (far(i, who[j]!) + far(j, who[i]!) < far(i, who[i]!) + far(j, who[j]!) - 1e-6) { [who[i], who[j]] = [who[j]!, who[i]!]; better = true; }
  }
  return { 1: [...FIELD.keys()], [-1]: who } as Record<1 | -1, number[]>;
})();
const role = (end: 1 | -1, k: number) => TAKES[end][k]!;
const post = (end: 1 | -1, k: number) => inside(spot(end, ...FIELD[role(end, k)]!));
/** After a wicket they come together beside the pitch. Those on the rope come only part of the way. */
const huddle = (end: 1 | -1, k: number): P2 => { const r = role(end, k), a = (k / 11) * 2 * PI, h: P2 = [OVAL.x - 11 + cos(a) * 3, OVAL.z - end * 2 + sin(a) * 3]; if (r < 8) return h; const p = post(end, k); return [lerp(p[0], h[0], 0.45), lerp(p[1], h[1], 0.45)]; };
const WAIT: Record<"striker" | "other", P2> = { striker: [-0.62, 0.2], other: [-3, 23.2] };
/** The way from the pitch to the door of the club. */
export const GATE: P2 = [99.6, 207];
const DOOR: P2 = [109.4, 207];

/* ---- the score book ---- */
const RESULTS: [Result, number][] = [["blocked", 0.12], ["left", 0.08], ["none", 0.13], ["one", 0.24], ["two", 0.12], ["four", 0.15], ["six", 0.06], ["caught", 0.055], ["bowled", 0.045]];
const books = new Map<number, Plan[]>();
function book(hour: number) {
  let b = books.get(hour);
  if (b) return b;
  b = [];
  const base = ((hour % 9973) + 9973) % 9973;
  let end: 1 | -1 = 1, striker = 0, other = 1, next = 2, bowled = 0, ids: [number, number, number] = [0, 1, 2], wait = false;
  while (b.length < HOUR) {
    const seed = base * 211 + b.length * 7.3, plan: Plan = { kind: "ball", end, striker, other, ids, out: -1, result: "none", seed };
    b.push(plan);
    if (wait) { plan.kind = "new"; wait = false; continue; }
    if (bowled === 6 || b.length === HOUR) { plan.kind = "over"; bowled = 0; end = end === 1 ? -1 : 1; [striker, other] = [other, striker]; continue; }
    let r = rnd(seed);
    for (const [name, share] of RESULTS) { plan.result = name; if (r < share) break; r -= share; }
    // The last ball of the hour takes no wicket, so the next book opens cleanly.
    if (b.length > HOUR - 3 && (plan.result === "caught" || plan.result === "bowled")) plan.result = "none";
    bowled++;
    if (plan.result === "one") [striker, other] = [other, striker];
    if (plan.result === "caught" || plan.result === "bowled") {
      plan.out = striker;
      const fresh = 3 - striker - other;
      ids = [...ids]; ids[fresh] = ++next; striker = fresh; wait = true;
    }
  }
  if (books.size > 4) books.clear();
  books.set(hour, b);
  return b;
}
const planAt = (n: number) => book(floor(n / HOUR))[((n % HOUR) + HOUR) % HOUR]!;
/** For the test pictures: the next ball with this result. */
export function find(kind: string, from: number) { for (let n = from; n < from + HOUR * 2; n++) { const p = planAt(n); if (p.kind === kind || (p.kind === "ball" && p.result === kind)) return n; } return from; }

/* ---- writing one ball ---- */
const scenes = new Map<number, Scene>();
export function sceneAt(n: number): Scene {
  let s = scenes.get(n);
  if (!s) { if (scenes.size > 8) scenes.clear(); scenes.set(n, (s = write(n))); }
  return s;
}
const last = (t: Track): P2 => { const s = t.stops[t.stops.length - 1]!; return [s[1], s[2]]; };
function write(n: number): Scene {
  const plan = planAt(n), after = planAt(n + 1), { end, seed } = plan, at = (off: number, down: number) => spot(end, off, down), R = (k: number) => rnd(seed + k * 3.17);
  const start = (k: number) => (plan.kind === "new" ? huddle(end, k) : post(end, k)), goal = (k: number) => (after.kind === "new" ? huddle(after.end, k) : post(after.end, k));
  const players: Track[] = Array.from({ length: 11 }, (_, k) => ({ stops: [[0, ...start(k)]], deeds: [] })), bats: (Track | null)[] = [null, null, null], ball: Leg[] = [];
  const umpires = [1, -1].map((e): Track => ({ stops: [[0, ...(e === end ? at(-17, 0.4) : at(-0.7, 30.5))]], deeds: [] }));
  const scene: Scene = { plan, hour: floor(n / HOUR), players, bats, umpires, ball, clap: null, bails: -1 };
  /** Walk home in good time for the next ball. */
  const home = (t: Track, from: number, to: P2, pace = 2.7) => { const p = last(t), l = hypot(to[0] - p[0], to[1] - p[1]); t.stops.push([from, ...p], [min(19.5, from + max(0.2, l / pace)), ...to]); };
  const place = (p: Plan, who: number): P2 => spot(p.end, ...(who === p.striker ? WAIT.striker : WAIT.other));
  [1, -1].forEach((e, i) => { if (after.end !== end) umpires[i]!.stops.push([4 + i, ...last(umpires[i]!)], [14 + i * 2, ...(e === after.end ? spot(after.end, -17, 0.4) : spot(after.end, -0.7, 30.5))]); });

  if (plan.kind !== "ball") {
    players.forEach((t, k) => {
      if (plan.kind === "new") t.deeds.push({ from: 0, to: 7.5, pose: [14, 2, 14, 5, 2, 14, 4, 2, 13, 5, 14][k]!, a: 0.15, b: 0.15, face: role(end, k) < 8 ? atan2(OVAL.x - 11 - t.stops[0]![1], OVAL.z - end * 2 - t.stops[0]![2]) : undefined });
      home(t, plan.kind === "new" ? 7.6 + R(k) * 1.5 : 0.8 + R(k) * 1.6, goal(k), 2.9);
    });
    for (const who of [plan.striker, plan.other]) {
      const now = place(plan, who), t: Track = { stops: [[0, ...now]], deeds: [{ from: 0, to: 20, pose: 22, a: 0, b: 0 }] };
      if (plan.kind === "new" && who === plan.striker) {
        // The next one in, past the one who is out.
        t.stops = [[0.6, ...DOOR], [4.2, GATE[0], GATE[1] - 1.6], [15.6, OVAL.x + 6, now[1] - end], [17.4, ...now]];
        t.from = 0.6;
        scene.clap = [2, 6.5];
      } else home(t, 2 + R(who) * 2, place(after, who), 2);
      bats[who] = t;
    }
    if (plan.kind === "new") {
      const before = sceneAt(n - 1), gone = before.plan.out, was = before.bats[gone];
      if (was) { const p = last(was), l = hypot(GATE[0] - p[0], GATE[1] + 1.6 - p[1]) / 2.7; bats[gone] = { stops: [[0, ...p], [l, GATE[0], GATE[1] + 1.6], [l + 3.8, DOOR[0], DOOR[1] + 0.6]], deeds: [{ from: 0, to: 20, pose: 22, a: 0, b: 0 }], to: l + 3.8 }; }
    }
    return scene;
  }

  /* The bowler runs in, everybody walks in with them. */
  const FREE = 3.6, HIT = 4.5, LATE = 10, { result } = plan, bowler = players.findIndex((_, k) => role(end, k) === MARK), keeper = players.findIndex((_, k) => role(end, k) === KEEPER), B = players[bowler]!, K = players[keeper]!;
  /** One of them comes in too far every time, and walks back on their own. */
  const idle = floor(R(30) * 11);
  const walked = players.map((t, k): P2 => {
    const r = role(end, k), [x, z] = start(k);
    if (r === MARK) return at(2.6, 17);
    // Between two balls nobody stands to attention: arms folded, hands behind, a word, a wave to move somebody, a clap for the bowler.
    const habit = [4, 5, 2, 7, 14, 8, 5, 4][floor(R(k + 40) * 8)]!, other = [14, 4, 2, 5, 13, 7, 14, 8][floor(R(k + 60) * 8)]!, mid = 9 + R(k + 80) * 3;
    t.deeds.push({ from: 0, to: 1 + R(k) * 0.4, pose: habit, a: 0.6, b: 0.6 }, { from: mid, to: mid + 2 + R(k + 20) * 2, pose: other, a: 0.6, b: 0.6 }, { from: 16 + R(k), to: 20, pose: [4, 5, 2, 7, 14, 8, 5, 4][floor(rnd(after.seed + (k + 40) * 3.17) * 8)]!, a: 0.6, b: 0.6 });
    if (r === KEEPER || r === SLIP) { t.deeds.push({ from: 1, to: 1.7, pose: 13, a: 0, b: 1 }, { from: 1.7, to: HIT, pose: 13, a: 1, b: 1 }, { from: HIT, to: HIT + 0.6, pose: 13, a: 1, b: 0 }); return [x, z]; }
    // Hands on the knees as the arm comes over, some lower than others.
    const low = 0.72 + 0.28 * R(k + 9), [bx, bz] = at(0, 1), l = hypot(bx - x, bz - z), far = k === idle ? 6.5 : 3.4, w: P2 = [x + ((bx - x) / l) * far, z + ((bz - z) / l) * far];
    t.stops.push([(k === idle ? 0.4 : 1) + R(k) * 0.4, x, z], [2.9 + R(k) * 0.3, ...w]);
    t.deeds.push({ from: 2.9 + R(k) * 0.3, to: 3.5, pose: 13, a: 0, b: low }, { from: 3.5, to: HIT + 0.2, pose: 13, a: low, b: low }, { from: HIT + 0.2, to: HIT + 0.65, pose: 13, a: low, b: 0 });
    return w;
  });
  B.stops.push([0.5, ...at(2.4, 44)], [1.6, ...at(2.2, 40)], [FREE, ...at(1.15, 24.3)], [4.4, ...at(2.1, 18.6)], [5.1, ...at(2.6, 17)]);
  B.deeds.push({ from: 0, to: 3, pose: 12, a: 0, b: 0 }, { from: 3, to: FREE, pose: 12, a: 0.03, b: 0.5 }, { from: FREE, to: 4.35, pose: 12, a: 0.5, b: 0.999 });

  /* The ball on its way down the pitch. */
  const free = at(0.9, 23.6), leave = result === "left", wide = leave ? 0.85 : result === "bowled" ? 0 : 0.12, drop = at(0.45, 5 + R(1) * 2.5), meet = at(wide, 0.95), high = leave ? 1.35 : [0.72, 1.15, 0.8, 0.5][0]!;
  ball.push({ from: FREE, to: 4.2, a: [free[0], 2.95, free[1]], b: [drop[0], 0.14, drop[1]], peak: 0.25 }, { from: 4.2, to: HIT, a: [drop[0], 0.14, drop[1]], b: [meet[0], high, meet[1]], peak: 0.06 });

  /* What becomes of it. `turn` is the way it goes: 0 straight back past the bowler, positive on the off side. */
  const S = bats[plan.striker] = { stops: [[0, ...place(plan, plan.striker)]], deeds: [] } as Track, O = bats[plan.other] = { stops: [[0, ...place(plan, plan.other)]], deeds: [{ from: 0, to: 20, pose: 22, a: 0, b: 0 }] } as Track, stance = end * PI / 2;
  const hits = !leave && result !== "bowled" && result !== "blocked";
  let turn = 0, target: P2 = at(1.6, 5.5), arrive = HIT + 1.1, peak = 0;
  const chosen = (list: number[]) => { const r = list[floor(R(2) * list.length)]!; return players.findIndex((_, k) => role(end, k) === r); };
  let catcher = keeper;
  if (result === "none" || result === "one" || result === "caught") {
    catcher = chosen(result === "none" ? [3, 4, 5, 6, 7] : result === "one" ? [8, 9, 10, 7, 4] : [4, 5, 6, 7, 10]);
    const [wx, wz] = walked[catcher]!, [bx, bz] = meet, a = atan2(wx - bx, wz - bz) + (R(3) - 0.5) * (result === "caught" ? 0.16 : 0.3), l = hypot(wx - bx, wz - bz) * (result === "caught" ? 0.96 : 0.9 + R(4) * 0.06);
    target = inside([bx + sin(a) * l, bz + cos(a) * l]);
    arrive = HIT + (result === "caught" ? 2.5 + R(5) * 0.7 : max(1, min(3, l / 17)));
    if (result === "caught") peak = 8 + R(6) * 5;
  } else if (result === "two" || result === "four" || result === "six") {
    const ways = result === "six" ? [-20, -10, 9, 19] : result === "four" ? [38, 63, 104, -14, -44, -74, 14, -112] : [34, 64, -16, -46, -78, 108], a = ((ways[floor(R(2) * ways.length)]! + (R(3) - 0.5) * 8) * PI) / 180;
    const [bx, bz] = meet, [dx, dz] = [spot(end, sin(a), cos(a))[0] - spot(end, 0, 0)[0], spot(end, sin(a), cos(a))[1] - spot(end, 0, 0)[1]], u = (bx - OVAL.x) / OVAL.w, v = (bz - OVAL.z) / OVAL.d, p = dx / OVAL.w, q = dz / OVAL.d;
    // How far it is to the rope that way.
    const A = p * p + q * q, H = u * p + v * q, l = (-H + sqrt(H * H - A * (u * u + v * v - 0.97))) / A, k = result === "two" ? 0.8 : result === "four" ? 1 : 1.07;
    target = [bx + dx * l * k, bz + dz * l * k];
    arrive = HIT + (result === "six" ? 3.3 + l * 0.006 : result === "four" ? 1.7 + l * 0.018 : 2.6 + l * 0.012);
    if (result === "six") peak = 17 + R(6) * 7;
    let best = 1e9;
    walked.forEach(([x, z], i) => { const r = role(end, i), far = hypot(x - target[0], z - target[1]) + (r === MARK || r === KEEPER || r === SLIP ? 60 : 0); if (far < best) { best = far; catcher = i; } });
  } else if (result === "blocked") target = at((R(3) - 0.5) * 5, 3.5 + R(4) * 2.5);
  turn = (atan2((target[0] - meet[0]) * end, -(target[1] - meet[1]) * end) * 180) / PI;

  /* The shot. */
  const shot = result === "six" || result === "caught" ? 2 : !hits ? 3 : abs(turn) > 58 && abs(turn) < 135 ? 1 : 0, swing = (from: number, to: number, a: number, b: number) => S.deeds.push({ from, to, pose: 11, a: shot + a, b: shot + b, face: stance }), runs = result === "one" ? 1 : result === "two" ? 2 : 0;
  swing(0, HIT - 1, 0, 0); swing(HIT - 1, HIT - 0.32, 0, 0.36); 
  if (leave) { swing(HIT - 0.32, HIT + 0.5, 0.36, 0.36); swing(HIT + 0.5, HIT + 1.1, 0.86, 0.999); }
  else { swing(HIT - 0.32, HIT - 0.12, 0.36, 0.42); swing(HIT - 0.12, HIT, 0.42, 0.5); swing(HIT, HIT + 0.2, 0.5, 0.64); if (!runs) { swing(HIT + 0.2, HIT + 1.5, 0.64, 0.7); swing(HIT + 1.5, HIT + 2.2, 0.8, 0.999); } else swing(HIT + 0.2, HIT + 0.42, 0.64, 0.7); }
  S.deeds.push({ from: runs ? HIT + 0.42 : HIT + 2.2, to: 20, pose: 22, a: 0, b: 0 });

  /* The running. They pass each other on the side away from the bowler. */
  let safe = HIT;
  const crease = (t: Track, lane: number, first: number, second: number) => { let now = HIT + 0.42; for (let i = 0; i < runs; i++) { t.stops.push([now, ...(i ? last(t) : last(t))]); const to = i % 2 ? first : second, half = 3.05; t.stops.push([now + 0.35, ...at(lane, i % 2 ? second + (first - second) * 0.09 : first + (second - first) * 0.09)], [now + half, ...at(lane, to)]); now += half; } safe = now; };
  O.stops.push([FREE, ...last(O)], [HIT, ...at(-3.2, 21)]);
  if (runs) { crease(S, -1.7, 0.8, 23.4); crease(O, -3.6, 23.4, 0.8); }
  else if (result === "four") { S.stops.push([HIT + 0.9, ...last(S)], [HIT + 2.6, ...at(-1.6, 9)], [HIT + 3.6, ...at(-1.8, 10)]); safe = HIT + 4; }

  /* The ball leaves the bat, somebody gathers it. */
  const from: V3 = [meet[0], high, meet[1]], F = players[catcher]!, dash = (t: Track, to: P2, by: number) => { const p = last(t), l = hypot(to[0] - p[0], to[1] - p[1]), top = 8.4; t.stops.push([max(HIT + 0.3, by - max(l / 4.4, 0.3)), ...p], [max(by, HIT + 0.3 + l / top), ...to]); return max(by, HIT + 0.3 + l / top); };
  const keep = at(0, -2.6), hold = (t: Track, when: number, w: number) => t.deeds.push({ from: when - 0.55, to: when - 0.15, pose: 18, a: w * 0.5, b: w }, { from: when - 0.15, to: when + 0.35, pose: 18, a: w, b: w });
  let back = HIT + 2, thrown = 0;
  /** Whoever holds the ball gives it to the bowler, who walks to the mark with it. */
  const giveBack = (t: Track, when: number, y = 1.9) => {
    // After a long chase the bowler is already on the way back to the mark, and takes it there.
    const [x, z] = last(t), wait = at(2.6, 17), mark = goal(bowler), k = min(1, max(0, (when + 1.4 - LATE) / min(19.5 - LATE, hypot(mark[0] - wait[0], mark[1] - wait[1]) / 2.6))), to: P2 = [lerp(wait[0], mark[0], k), lerp(wait[1], mark[1], k)], l = hypot(to[0] - x, to[1] - z), fly = max(0.8, l / 19);
    t.deeds.push({ from: when - 0.45, to: when + 0.45, pose: 16, a: 0, b: 0.999, face: atan2(to[0] - x, to[1] - z) });
    ball.push({ from: when, to: when + fly, a: [x, y + 0.7, z], b: [to[0], 1.9, to[1]], peak: 0.8 + l * 0.07 });
    hold(B, when + fly, 0.15);
    back = when + fly + 0.1;
  };
  const field = (when: number) => {
    // Bend, turn, throw to the keeper, who has come up to the stumps.
    F.deeds.push({ from: when - 0.2, to: when + 0.5, pose: 17, a: 0, b: 0.999 });
    if (catcher === keeper) { giveBack(F, when + 1); return; }
    thrown = when + 1.45;
    const [x, z] = last(F), go = when + 0.95, l = hypot(keep[0] - x, keep[1] - z), t = max(0.7, l / 25);
    ball.push({ from: when + 0.25, to: go, a: [x, 0.3, z], b: [x, 2.6, z], peak: 0 }); ball[ball.length - 1]!.rolls = undefined;
    F.deeds.push({ from: when + 0.5, to: when + 1.4, pose: 16, a: 0, b: 0.999, face: atan2(keep[0] - x, keep[1] - z) });
    ball.push({ from: go, to: go + t, a: [x, 2.7, z], b: [keep[0], 1.75, keep[1]], peak: 0.3 + l * 0.075 });
    K.stops.push([HIT + 0.6, ...last(K)], [HIT + 1.9, ...keep]);
    hold(K, go + t, 0.2);
    ball.push({ from: go + t, to: go + t + 0.75, a: [keep[0], 1.75, keep[1]], b: [keep[0], 1.75, keep[1]], peak: 0 });
    giveBack(K, max(go + t + 0.75, 0));
  };
  if (leave) {
    const [kx, kz] = last(K), y = 1.45;
    ball.push({ from: HIT, to: HIT + 0.36, a: from, b: [kx, y, kz], peak: 0.1 }, { from: HIT + 0.36, to: HIT + 1.6, a: [kx, y, kz], b: [kx, y, kz], peak: 0 });
    K.deeds = K.deeds.filter((d) => d.from < HIT).concat({ from: 1.7, to: HIT, pose: 13, a: 1, b: 1 }, { from: HIT, to: HIT + 1.1, pose: 18, a: 0, b: 0.05 });
    giveBack(K, HIT + 1.6);
  } else if (result === "bowled") {
    const st = at(0, -1.5), lie = at(1.2, -6);
    ball.push({ from: HIT, to: HIT + 0.09, a: from, b: [st[0], 0.95, st[1]], peak: 0 }, { from: HIT + 0.09, to: HIT + 1, a: [st[0], 0.95, st[1]], b: [lie[0], 0.13, lie[1]], peak: 0.2, rolls: true });
    scene.bails = HIT + 0.09;
  } else if (result === "caught") {
    const when = dash(F, target, arrive - 0.15), y = 2.95;
    ball.push({ from: HIT, to: max(arrive, when), a: from, b: [target[0], y, target[1]], peak });
    hold(F, max(arrive, when), 0.95);
    const up = max(arrive, when) + 0.55;
    ball.push({ from: up - 0.55, to: up, a: [target[0], y, target[1]], b: [target[0], 2.4, target[1]], peak: 0 }, { from: up, to: up + 1.7, a: [target[0], 2.4, target[1]], b: [target[0], 2.4, target[1]], peak: 7 });
    F.deeds.push({ from: up - 0.2, to: up + 2.2, pose: 19, a: 0, b: 0 });
  } else if (result === "six") {
    const rope = inside(target), when = arrive + 1.9;
    dash(F, rope, arrive + 1.2);
    // Somebody behind the rope throws it back.
    ball.push({ from: HIT, to: arrive, a: from, b: [target[0], 0.2, target[1]], peak }, { from: arrive, to: arrive + 0.7, a: [target[0], 0.2, target[1]], b: [target[0], 0.2, target[1]], peak: 1.2 }, { from: arrive + 0.7, to: when, a: [target[0], 0.2, target[1]], b: [rope[0], 0.16, rope[1]], peak: 2.4 });
    field(when);
  } else if (result === "four") {
    const rope = inside(target), when = dash(F, rope, arrive + 0.9);
    ball.push({ from: HIT, to: arrive, a: from, b: [target[0], 0.16, target[1]], peak: 0.4, rolls: true }, { from: arrive, to: when, a: [target[0], 0.16, target[1]], b: [rope[0], 0.16, rope[1]], peak: 0 });
    field(when);
  } else {
    const when = dash(F, target, arrive);
    ball.push({ from: HIT, to: when, a: from, b: [target[0], 0.16, target[1]], peak: result === "blocked" ? 0 : 0.3, rolls: true });
    field(when);
  }

  /* The umpire at the bowler's end has the last word, and the ground answers. */
  const judge = umpires[end === 1 ? 1 : 0]!, call = (pose: number, t: number) => judge.deeds.push({ from: t, to: t + 3.4, pose, a: 0, b: 0 });
  const wicket = result === "caught" || result === "bowled", fell = result === "bowled" ? HIT + 0.1 : arrive;
  if (result === "four") { call(21, arrive + 0.3); scene.clap = [arrive - 0.2, arrive + 4.4]; }
  if (result === "six") { call(19, arrive + 0.3); scene.clap = [arrive - 0.6, arrive + 5]; }
  if (wicket) {
    call(20, fell + 0.9);
    scene.clap = [fell + 0.3, fell + 5.5];
    players.forEach((t, k) => {
      const wild = k === bowler || k === catcher || k === keeper;
      if (k !== catcher || result === "bowled") { t.deeds = t.deeds.filter((x) => x.from < HIT); t.deeds.push({ from: fell + 0.15 + R(k) * 0.4, to: fell + (wild ? 3 : 1.8), pose: 19, a: 0, b: 0 }); }
      home(t, fell + (k === catcher && result === "caught" ? 3.4 : 2 + R(k)), goal(k), 5);
      t.deeds.push({ from: 13 + R(k) * 2, to: 20, pose: [14, 2, 14, 5, 2, 14, 4, 2, 14, 14, 5][k]!, a: 0, b: 0 });
    });
    // A long look at the ground, and then the long walk.
    S.stops.push([fell + 3.4, ...last(S)]);
    const p = last(S), l = hypot(GATE[0] - p[0], GATE[1] + 1.6 - p[1]), go = min(1, ((20 - fell - 3.4) * 2.5) / l);
    S.stops.push([20, lerp(p[0], GATE[0], go), lerp(p[1], GATE[1] + 1.6, go)]);
    home(O, 11, place(after, plan.other), 2);
    return scene;
  }

  /* Back to where they started, or to the next place. */
  players.forEach((t, k) => {
    if (k === bowler) { home(t, min(max(back + 0.2, 8.2), LATE), goal(k), 2.6); t.deeds.push({ from: back, to: 20, pose: 12, a: 0, b: 0 }); }
    else { const done = max(k === catcher && thrown ? thrown : k === catcher || k === keeper ? back : 0, HIT + 2.2 + R(k) * 2.2); home(t, done, goal(k), 2.3); }
  });
  for (const [t, who] of [[S, plan.striker], [O, plan.other]] as const) home(t, max(safe + 1.4, HIT + 3), place(after, who), 2);
  // They take guard again in good time.
  if (after.kind === "ball") { const t = bats[after.striker]!; t.deeds.push({ from: 18.6, to: 20.01, pose: 11, a: 0, b: 0, face: (after.end * PI) / 2 }); }
  return scene;
}

/* ---- reading it ---- */
/** Where somebody is. */
export function placeAt(t: Track, u: number, out: { x: number; z: number }) {
  const s = t.stops;
  let i = 1;
  while (i < s.length && s[i]![0] < u) i++;
  const a = s[i - 1]!, b = s[min(i, s.length - 1)]!, k = b[0] > a[0] ? min(1, max(0, (u - a[0]) / (b[0] - a[0]))) : 1;
  out.x = lerp(a[1], b[1], k); out.z = lerp(a[2], b[2], k);
  return out;
}
/** What they are doing. A later line in the script wins. */
export function deedAt(t: Track, u: number) { for (let i = t.deeds.length - 1; i >= 0; i--) { const d = t.deeds[i]!; if (u >= d.from && u < d.to) return d; } return null; }
/** Where the ball is, or false while somebody holds it. */
export function ballAt(s: Scene, u: number, out: { x: number; y: number; z: number }) {
  for (const l of s.ball) {
    if (u < l.from || u >= l.to) continue;
    const t = (u - l.from) / (l.to - l.from), k = l.rolls ? (1 - Math.exp(-1.7 * t)) / (1 - Math.exp(-1.7)) : t, hop = l.rolls ? 1 : 4 * t * (1 - t);
    out.x = lerp(l.a[0], l.b[0], k); out.z = lerp(l.a[2], l.b[2], k);
    // A rolling ball drops from the bat, skips twice and then hugs the grass.
    out.y = l.rolls ? max(l.b[1], l.a[1] * (1 - t * 7)) + l.peak * abs(sin(t * 16)) * max(0, 1 - t * 2.2) : lerp(l.a[1], l.b[1], t) + l.peak * hop;
    return true;
  }
  return false;
}

/* ---- things ---- */
const paint = seen;
/** Red leather, a raised seam round the middle and a row of stitches on either side of it. */
export const drawBall = (p: Press) => {
  const round: Pt[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * PI; return [max(0.01, cos(a)), sin(a)]; });
  p.ink(paint("#b3242c")).lathe(round, 0, 0, 0, 26, true).ink(paint("#f0e2c4"), M.paint, { line: 1 }).lathe([[0.996, -0.05], [1.035, -0.018], [1.035, 0.018], [0.996, 0.05]], 0, 0, 0, 26, true);
  p.ink(paint("#f0e2c4"), M.paint, { line: 0 });
  const on = (a: number, h: number): [number, number, number] => { const r = sqrt(1 - h * h) * 1.02; return [sin(a) * r, h, cos(a) * r]; };
  for (const h of [-0.14, 0.14]) for (let i = 0; i < 34; i++) { const a = (i / 34) * PI * 2; p.quad(...on(a - 0.028, h - 0.034), ...on(a + 0.028, h - 0.034), ...on(a + 0.028, h + 0.034), ...on(a - 0.028, h + 0.034)); }
};
export const drawBail = (p: Press) => { p.ink(paint("#e8c98c")).rod(-0.15, 0, 0, 0.15, 0, 0, 0.032); };
/** One stroke of the trail: a sliver one long, thin at the back. */
export const drawStroke = (p: Press) => { p.ink(paint("#2b2338"), M.paint, { line: 0 }); const w = 1; for (const [ax, ay] of [[w, 0], [0, w]] as const) p.quad(-ax, -ay, 1, ax, ay, 1, ax * 0.8, ay * 0.8, 0, -ax * 0.8, -ay * 0.8, 0).quad(ax, ay, 1, -ax, -ay, 1, -ax * 0.8, -ay * 0.8, 0, ax * 0.8, ay * 0.8, 0); };
/** The covers: a canvas roof on wheels, long enough for both wickets. Origin in the middle of the pitch. */
export const drawCover = (p: Press) => {
  const L = 16.4, W = 3.7, low = 0.95, top = 2.5, n = 8, cream = paint("#efe3c8"), green = paint("#2c6a4a"), steel = paint("#4a4f58");
  for (let i = 0; i < n; i++) {
    const a = -L + (2 * L * i) / n, b = -L + (2 * L * (i + 1)) / n, sag = 0.12;
    p.ink(i % 2 ? cream : green, M.cloth);
    for (const e of [-1, 1]) {
      const m = (a + b) / 2, put = (u: number, v: number, s: number, t: number) => { const q: V3[] = [[0, top - s, u], [e * W, low - s, u], [e * W, low - t, v], [0, top - t, v]]; const [c, d, f, g] = e > 0 ? [q[3]!, q[2]!, q[1]!, q[0]!] : [q[0]!, q[1]!, q[2]!, q[3]!]; p.quad(...c, ...d, ...f, ...g); };
      put(a, m, 0, sag); put(m, b, sag, 0);
      // A valance with a scalloped edge.
      p.at(e * W, 0, m, (e * PI) / 2, () => { const h = (b - a) / 2; for (let k = 0; k < 4; k++) { const x = -h + (k * h) / 2; p.face(x, x + h / 2, low - 0.32, low - 0.02, 0.01); p.flat([[x, low - 0.32], [x + h / 4, low - 0.48], [x + h / 2, low - 0.32]], 0.01); } });
    }
  }
  p.ink(paint("#26303a"), M.cloth);
  for (const e of [-1, 1]) p.at(0, 0, e * L, e > 0 ? 0 : PI, () => p.flat([[-W, 0.55], [W, 0.55], [W, low], [0, top], [-W, low]], -0.05));
  p.ink(steel, M.iron); p.rod(0, top + 0.03, -L - 0.2, 0, top + 0.03, L + 0.2, 0.06);
  for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) {
    const z = -L + 0.4 + (i * (2 * L - 0.8)) / 4;
    p.ink(steel, M.iron).rod(e * W, 0.3, z, e * W, low, z, 0.06);
    p.at(e * (W + 0.02), 0.36, z, PI / 2, () => p.ink(steel, M.iron).plate(Array.from({ length: 9 }, (_, k): P2 => [cos((k / 9) * 2 * PI) * 0.34, sin((k / 9) * 2 * PI) * 0.34]), -0.07, 0.07, true));
  }
  // Ropes and tyres against the wind.
  for (const e of [-1, 1]) for (const z of [-11, 0, 11]) { p.ink(cream, M.iron, { line: 1 }).rod(e * W, low, z, e * (W + 2), 0.14, z, 0.035); p.ink(paint("#2a2a30"), M.iron).lathe([[0.26, 0.1], [0.56, 0.1], [0.62, 0.24], [0.56, 0.38], [0.26, 0.38], [0.22, 0.24], [0.26, 0.1]], e * (W + 2.1), 0, z, 10, true); }
};
