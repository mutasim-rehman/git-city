/**
 * What each part of a car is made of. The drawing of all of them is in coachInk.ts:
 * the slot number travels with every corner of the model.
 */
export const MAT = {
  PAINT_GLOSS: 0,
  PAINT_SATIN: 1,
  PAINT_MATTE: 2,
  RUBBER: 3,
  PLASTIC: 4,
  ALUMINUM: 5,
  CHROME: 6,
  GLASS_DARK: 7,
  LEATHER: 8,
  FABRIC: 9,
  PANEL_GAP: 10,
  LAMP_LENS: 11,
  /** A picture from the paint shop sheet, see livery.ts. */
  ART: 12,
} as const;

export type MatSlot = (typeof MAT)[keyof typeof MAT];
export type PaintFinishMode = "gloss" | "satin" | "matte";

export function paintSlotForFinish(mode: PaintFinishMode): MatSlot {
  if (mode === "satin") return MAT.PAINT_SATIN;
  if (mode === "matte") return MAT.PAINT_MATTE;
  return MAT.PAINT_GLOSS;
}
