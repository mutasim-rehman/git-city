export default (k) => [
  { id: "t-avenue", length: 3, hour: 21, weather: { rain: 1, cloud: 1 }, wet: 1, heart: [0, -230],
    camera: k.move([{ t: 0, eye: [6, 2.2, -188], at: [0, 6, -260], mm: 32, iris: 0.06, focus: 30 }, { t: 3, eye: [5, 2.6, -196], at: [0, 6, -270] }]) },
  { id: "t-garage", length: 3, set: "garage", hour: 17, garage: { id: "northstar", slot: 0, turn: (t) => 2.32 + t * 0.05 },
    camera: k.move([{ t: 0, eye: [-5, 2.2, 16], at: [1.5, 1.8, 6.5], mm: 40, iris: 0.05 }, { t: 3, eye: [-3, 2.0, 16], at: [1.5, 1.8, 6.5] }]) },
  { id: "t-dome", length: 3, set: "observatory", hour: 20, near: 0.12,
    camera: k.move([{ t: 0, eye: [3.4, 2.6, 22], at: [0, 4.2, 8], mm: 24, iris: 0.02, focus: 8 }, { t: 3, eye: [2.6, 2.6, 20], at: [0, 4.2, 8] }]) },
];
