export function wearAfterImpact(old:number, speed:number, mass:number) {
  const energy=.5*mass*Math.max(0,speed-4)**2;
  return Math.min(100,old+Math.ceil(energy/6000*(1+old/250)));
}
