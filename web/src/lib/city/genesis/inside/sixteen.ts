import { seen } from "@/ink/palette";
import type { Inside, Look } from "./plan";

/**
 * Sixteen Beams: one tall hall under the beams, a fire in the middle of the house, a kitchen behind
 * it, and a bedroom in the loft that looks down into the hall. The hall and the loft lean with the
 * roof, so ink/build/genesis/inside/sixteen.ts draws their walls.
 */
const PI = Math.PI, HONEY = seen("#c98f58"), BOARDS = seen("#a8703f"), CREAM = seen("#e9dcc0"), PINE = seen("#2c5a55"), RUST = seen("#a84e32"), MOSS = seen("#5f6d38"), WALNUT = seen("#6d432b"), SLATE = seen("#4b5f62"), INK = seen("#26343a");
export const CX = -7;
const wood: Look = { wall: HONEY, stuff: "plank", floor: "boards", floorPaint: BOARDS, trim: WALNUT, ceiling: CREAM, top: "beams", beam: WALNUT };

export const sixteen: Inside = {
  rooms: [
    {
      key: "hall", name: "The hall of beams", box: [CX - 7.7, CX + 7.7, -2.4, 7.4], y: 1, high: 13, shell: false, look: { ...wood, top: "none" },
      n: [{ kind: "door", at: CX - 4.2, w: 2 }, { kind: "door", at: CX + 5.3, w: 1.8 }],
      s: [{ kind: "window", at: CX - 4.2, w: 5.2, foot: 0.05, high: 7 }, { kind: "door", at: CX, w: 2.6, high: 3.8 }, { kind: "window", at: CX + 4.2, w: 5.2, foot: 0.05, high: 7 }],
      lamps: [{ x: CX, y: 6.4, z: 3, reach: 15 }, { x: CX, y: 1.4, z: -0.6, reach: 7.5, hue: [1.35, 0.66, 0.26] }],
      decks: [{ box: [CX - 4.6, CX + 4.6, -2.4, -0.1], y: 4.6, rails: "s", rail: "turned", paint: WALNUT }],
      things: [
        ["hearth", CX, -1.85, 0, { h: 12, second: seen("#9b6a50") }], ["rug", CX, 2.3, 0, { w: 6, d: 4.4, paint: SLATE }], ["sofa", CX - 3.9, 2.3, PI / 2, { paint: CREAM, second: PINE, w: 4 }], ["sofa", CX + 3.9, 2.3, -PI / 2, { paint: HONEY, second: CREAM, w: 4 }], ["coffee", CX, 2.4, 0, { w: 1.8, d: 1.3 }],
        ["wingchair", CX - 2.4, 5.2, PI - 0.5, { paint: MOSS }], ["lamp", CX - 5.6, -0.4], ["lamp", CX + 5.4, 4.9], ["palm", CX - 6.5, 5.9, 0, { h: 3.6 }], ["plant", CX + 6.6, 6.2, 0, { h: 2.6 }],
        ["bookcase", CX + 2.9, -2.05, 0, { w: 1.7, h: 3.4 }], ["logs", CX - 2.4, -1.9, 0.1], ["chandelier", CX, 3, 0, { y: 11.2, h: 4.4, w: 4.4 }], ["picture", CX - 2.6, -2.4, 0, { y: 2.6, w: 1.1, h: 1.4, seed: 4 }], ["cat", CX + 1.6, 0.3, 0.6, { n: 1, paint: seen("#c9753a") }], ["books", CX - 5.2, 5.6, 0.3],
        ["bookcase", CX - 4.15, -2, 0, { y: 4.6, w: 0.74, h: 1.85, paint: WALNUT }], ["bookcase", CX + 4.15, -2, 0, { y: 4.6, w: 0.74, h: 1.85, paint: WALNUT }], ["picture", CX - 3.2, -2.4, 0, { y: 6.5, w: 0.9, h: 1.2, seed: 8 }], ["picture", CX + 3.2, -2.4, 0, { y: 6.5, w: 0.9, h: 1.2, seed: 13 }],
      ],
      people: [[CX + 3.8, 1.5, -PI / 2, 1, "kameez"], [CX - 1, 5.6, 0.2, 7, "sadri"]],
    },
    {
      key: "kitchen", name: "The kitchen", box: [-12.3, -3.7, -13.2, -2.7], y: 1, high: 4.2, look: { ...wood, wall: CREAM, stuff: "plaster", dado: [PINE, 1.4, "panel"], floor: "tile", floorPaint: PINE, ceiling: HONEY },
      s: [{ kind: "door", at: CX - 4.2, w: 2 }], e: [{ kind: "door", at: -3.5, w: 1.5 }], w: [{ kind: "window", at: -6.4, w: 2.2, foot: 1.7, high: 3.3, paint: WALNUT }], n: [{ kind: "window", at: -8.6, w: 2.4, foot: 1.7, high: 3.4, paint: WALNUT }],
      lamps: [{ x: -9, y: 3, z: -6.4, reach: 10 }, { x: -9.4, y: 2.8, z: -11.8, reach: 6 }],
      things: [
        ["cooker", -10.9, -12.65, 0], ["sinkunit", -8.5, -12.65, 0, { paint: PINE }], ["counter", -6.5, -12.65, 0, { paint: PINE, w: 1.6 }], ["fridge", -11.65, -10.9, PI / 2, { paint: RUST }], ["cupboard", -11.8, -8.8, PI / 2, { paint: PINE, w: 1.8 }],
        ["dining", -8.9, -6.2, PI / 2, { w: 4.4, d: 3.2, n: 2, second: RUST }], ["pendant", -8.9, -6.2, 0, { paint: PINE, h: 1.3, w: 1.2 }], ["rug", -8.9, -6.2, PI / 2, { w: 5, d: 3.6, paint: RUST }], ["sconce", -8.6, -13.2, 0, { y: 3.8 }], ["shelf", -6.4, -13.2, 0, { y: 2.6, w: 1.6 }], ["plant", -11.7, -4.65, 0, { h: 1.8 }],
      ],
      people: [[-9.6, -11.5, PI, 0, "dupatta"]],
    },
    {
      key: "lobby", name: "The boot room", box: [-3.4, 0.2, -7.1, -2.7], y: 1, high: 3.9, look: { ...wood, floor: "stone", floorPaint: SLATE, dado: [WALNUT, 1.6, "plank"] },
      s: [{ kind: "door", at: CX + 5.3, w: 1.8 }], w: [{ kind: "door", at: -3.5, w: 1.5 }], n: [{ kind: "door", at: -1.9, w: 1.5, high: 3.3 }], e: [{ kind: "gap", at: -5.7, w: 2.4, high: 3.5 }],
      things: [["bench", -3, -5.6, PI / 2, { w: 1.9, d: 0.7, paint: RUST }], ["hooks", -3.4, -5.6, PI / 2, { y: 2.7 }], ["lantern", -1.5, -4.9, 0, { h: 0.5 }], ["mat", -1.5, -4.9, 0, { w: 2, d: 1.6, paint: RUST }]],
    },
    {
      key: "passage", name: "The passage", box: [0.5, 3.1, -7.1, -4.3], y: 1, high: 3.9, look: { ...wood, floor: "stone", floorPaint: SLATE },
      w: [{ kind: "gap", at: -5.7, w: 2.4, high: 3.5 }], e: [{ kind: "gap", at: -5.7, w: 2.4, high: 3.5 }],
      things: [["gallery", 1.8, -7.1, 0, { seed: 5, y: 2.6, w: 1 }], ["sconce", 1.8, -4.3, PI, { y: 2.6 }]],
    },
    {
      key: "entry", name: "The front door", box: [3.4, 6.3, -9.4, -3.1], y: 0.14, high: 4.5, look: { ...wood, wall: CREAM, stuff: "plaster", floor: "stone", floorPaint: SLATE, dado: [PINE, 1.5, "panel"] },
      s: [{ kind: "door", at: 4.7, w: 2, high: 3.9 }], w: [{ kind: "gap", at: -5.7, w: 2.4, high: 4.3 }],
      things: [["console", 4.85, -9.05, 0, { w: 2.2 }], ["mirror", 4.85, -9.4, 0, { y: 2.9 }], ["rug", 4.85, -5.8, PI / 2, { w: 4, d: 1.8, paint: PINE }], ["urn", 5.85, -3.7, 0, { paint: RUST }], ["lantern", 4.85, -6, 0, { h: 0.7 }], ["tapestry", 6.3, -6.4, -PI / 2, { w: 2.2, h: 2.4, paint: RUST, y: 2.6 }]],
    },
    {
      key: "bath", name: "The bathroom", box: [-3.4, -0.3, -11, -7.4], y: 1, high: 3.6, look: { wall: CREAM, stuff: "plaster", dado: [PINE, 1.8, "tile"], floor: "check", floorPaint: CREAM, floorPaint2: INK, trim: WALNUT, ceiling: CREAM, top: "plain" },
      s: [{ kind: "door", at: -1.9, w: 1.5, high: 3.3 }],
      things: [["bath", -1.85, -10.4, 0, { w: 2.6, d: 1.1 }], ["basin", -3.05, -8.6, PI / 2, { w: 1.2, d: 0.7 }], ["mirror", -3.38, -8.6, PI / 2, { y: 2.25, w: 1.1, h: 1.25 }], ["towels", -0.45, -9.2, -PI / 2, { w: 0.9, d: 0.2 }], ["lantern", -1.9, -9, 0, { h: 0.4, w: 0.8 }]],
    },
    {
      key: "loft", name: "The loft", box: [CX - 4.6, CX + 4.6, -13.2, -2.7], y: 5.6, high: 7.4, shell: false, look: { ...wood, top: "none" },
      s: [{ kind: "door", at: CX - 3, w: 1.7, high: 3.1 }, { kind: "door", at: CX + 3, w: 1.7, high: 3.1 }], n: [{ kind: "window", at: CX, w: 2.4, foot: 0.7, high: 3.1 }],
      lamps: [{ x: CX - 1.4, y: 3.4, z: -7.4, reach: 11 }, { x: CX - 1.6, y: 1.4, z: -11.8, reach: 5 }],
      things: [
        ["bed", -8.7, -10.6, 0, { paint: PINE, second: CREAM, w: 3.2, d: 3.6 }], ["nightstand", -6.55, -12.2, 0], ["nightstand", -10.7, -12, 0, { w: 0.7 }], ["rug", -8.7, -7.4, 0, { w: 4.4, d: 2.8, paint: RUST }], ["desk", -10.6, -5.2, PI / 2, { w: 2.4 }], ["office", -9.3, -5.2, -PI / 2, { paint: PINE }],
        ["bookcase", -7, -3.05, PI, { w: 2.6, h: 2.6 }], ["chest", -8.7, -8.1, 0, { paint: RUST, w: 1.7 }], ["lantern", CX - 1.4, -7.4, 0, { y: 6, h: 1.8 }], ["plant", -6.2, -11.6, 0, { h: 1.5, free: true }],
      ],
    },
  ],
  stairs: [{ box: [-5.5, -3.8, -11.2, -4.4], up: "s", y0: 1, y1: 5.6, paint: WALNUT, runner: RUST, walls: "e", rail: "turned" }],
  doors: [{ x: 4.7, z: -2.86, y: 0.14, w: 2, h: 3.86, turn: 0, paint: seen("#1f5a56"), style: "plank", trim: seen("#d79c3c") }],
};
