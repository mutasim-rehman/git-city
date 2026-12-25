// The two people the film follows. The boy points at a star in the first shot. The woman drives. Together they go and find it.
// Their numbers dress them, so they look the same in every shot.
export const WOMAN = { seed: 233, look: "dupatta" }, BOY = { seed: 255, look: "child", size: 0.8 };

/** The two in the car: she sits behind the wheel, he sits beside her. */
export const crew = [
  { at: [0.7, 0.34, -0.4], ...WOMAN, pose: 10 },
  { at: [-0.66, 0.5, -0.42], ...BOY, pose: 1 },
];
