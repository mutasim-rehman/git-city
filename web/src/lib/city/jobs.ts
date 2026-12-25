// Each approach takes the driver through the places that depend on the relay.
export const jobs: [string, number, number][][] = [
  [],
  [],
  [["Collect the market lanterns", -2, -1]],
  [
    ["Restart the terrace pump", 2, -2],
    ["Open the sluice", -1, -2],
  ],
  [
    ["Guide the fleet in", -3, 2],
    ["Light the eastern pier", 3, 2],
  ],
  [
    ["Tune the roof aerial", -2, 1],
    ["Carry the broadcast", 1, -2],
  ],
  [
    ["Collect the clay", 2, -2],
    ["Fire the west kiln", -2, -2],
    ["Deliver the tiles", -2, 2],
  ],
];
