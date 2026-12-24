/** The player's car as loose street furniture sees it, and what hitting that furniture costs. */
export const plough = {
  live: false,
  x: 0,
  z: 0,
  y: 0,
  yaw: 0,
  vx: 0,
  vz: 0,
  halfW: 2,
  halfL: 4.8,
  /** Things struck since the car last looked, weighted by how heavy they are. */
  struck: 0,
};
