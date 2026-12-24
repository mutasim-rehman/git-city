/** Damage after a hit that changed the car's speed by `speed`, in units/s. */
export function wearAfterImpact(old:number, speed:number, frailty=1) {
  const hit=Math.pow(Math.max(0,speed-4),1.5)*.24*frailty;
  return Math.min(100,old+Math.ceil(hit*(1+old/250)));
}
