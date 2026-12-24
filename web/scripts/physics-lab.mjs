// Driving, crashes, slopes and smoothness, measured without a browser.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(id,ctx,next){
  if(id.startsWith("@/"))return next(new URL("../src/"+id.slice(2)+(/\.[jt]s$/.test(id)?"":".ts"),import.meta.url).href,ctx);
  if(id.startsWith(".")&&!/\.[jt]s$/.test(id))return next(id+".ts",ctx);
  return next(id,ctx);
}});
const {Vector3}=await import("three");
const {VehicleController,GRAVITY}=await import("../src/game/physics/VehicleController.ts");
const {GroundIndex,box,moveBody}=await import("../src/game/physics/Footprints.ts");
const {profiles}=await import("../src/game/content/vehicleShapes.ts");
const {wearAfterImpact}=await import("../src/game/physics/Impact.ts");
const {CAR_VARIANTS,streetTuning,getCarStats}=await import("../src/game/content/cars.ts");
const {DEFAULT_VEHICLE_TUNING,createDefaultVehicleState}=await import("../src/game/state.ts");
const dt=1/60,rows=[];
for(const id of CAR_VARIANTS){
  const spec=streetTuning(id),[w,d,,h]=profiles[id];
  const make=()=>({c:new VehicleController({...DEFAULT_VEHICLE_TUNING,...spec}),car:createDefaultVehicleState(new Vector3(),0)});
  const press=(o,throttle=0,steer=0,brake=0,handbrake=false)=>o.c.step(o.car,{throttle,steer,brake,handbrake},dt);
  // Speed and brakes.
  let o=make(),half=0,t=0;
  for(;t<14;t+=dt){press(o,1);if(!half&&o.car.speed>18)half=t}
  assert.ok(Math.abs(o.car.speed-spec.maxSpeed)<.5,id+" reaches its top speed, got "+o.car.speed);
  let from=o.car.position.z;
  while(o.car.speed>.01)press(o,0,0,1);
  const stop=from-o.car.position.z;
  // Head-on into a wall: bounce back, never through, never stuck to it.
  o=make();const walls=new GroundIndex();walls.add(box("building","wall",0,-70,30,1,5));
  let hit=0,entry=0,rebound=0;
  for(let i=0;i<500;i++){
    const last=o.car.position.clone(),yaw=o.car.yaw;
    press(o,hit?0:1);
    const b=box("player",id,last.x,last.z,w,d,h,0,yaw),m={x:o.car.velocity.x,z:o.car.velocity.z,spin:o.c.yawVelocity};
    const speed=Math.abs(m.z);
    const dv=moveBody(b,{x:o.car.position.x,z:o.car.position.z,yaw:o.car.yaw},m,spec.mass,walls,[],()=>{});
    o.car.position.set(b.x,0,b.z);o.car.yaw=b.yaw;o.car.velocity.set(m.x,0,m.z);
    if(dv>3&&!hit){hit=dv;entry=speed;rebound=m.z}
    if(dv>0){o.c.yawVelocity=m.spin;o.c.jolt(o.car,dv)}
  }
  assert.ok(o.car.position.z-d>-69.2,id+" stays outside the wall");
  assert.ok(rebound>.1*entry&&rebound<.35*entry,id+" bounces back at a believable speed "+rebound+" from "+entry);
  assert.ok(o.car.position.z-d>-68.6,id+" ends clear of the wall");
  // Clip a wall with one corner: the car must spin.
  const corner=new GroundIndex();corner.add(box("building","post",w*.8,-d-.4,.5,.5,5));
  const b=box("player",id,0,0,w,d,h),m={x:0,z:-18,spin:0};
  moveBody(b,{x:0,z:-.6,yaw:0},m,spec.mass,corner,[],()=>{});
  assert.ok(Math.abs(m.spin)>.6,id+" spins off a corner hit, got "+m.spin);
  // Rear-end another car: both keep the total momentum.
  let other={vx:0,vz:-4,mass:1500};const lead=box("npc","lead",0,-d-4.9,2,4.8,3);
  const r=box("player",id,0,0,w,d,h),q={x:0,z:-20,spin:0};
  const total=spec.mass*-20+1500*-4;
  moveBody(r,{x:0,z:-.6,yaw:0},q,spec.mass,new GroundIndex(),[{body:lead,...other,spin:0,push:(x,z)=>{other.vx+=x;other.vz+=z}}],()=>{});
  assert.ok(Math.abs(spec.mass*q.z+1500*other.vz-total)<1,"momentum is kept");
  assert.ok(other.vz<q.z,"the car in front is thrown ahead");
  // Hills. Steepest grass slope the car can climb from rest, and proof it slides back above it.
  let climb=0;
  for(let deg=4;deg<60;deg+=2){
    const e=make();e.c.traction=.7;e.c.slopeZ=-Math.tan(deg*Math.PI/180);
    for(let i=0;i<240;i++)press(e,1);
    if(-e.car.position.z>6)climb=deg;else break;
  }
  const steep=make();steep.c.traction=.5;steep.c.slopeZ=-Math.tan(55*Math.PI/180);
  for(let i=0;i<120;i++)press(steep,1);
  assert.ok(steep.car.position.z>1.5,id+" slides back down a 55 degree face under full throttle");
  const parked=make();parked.c.slopeZ=-.15;for(let i=0;i<120;i++)press(parked);
  assert.ok(Math.abs(parked.car.position.z)<.02,id+" stays parked on an ordinary hill");
  const across=make();across.c.traction=.5;across.c.slopeX=1.3;for(let i=0;i<120;i++)press(across);
  assert.ok(across.car.position.x<-.8,id+" slides sideways down a steep bank, got "+across.car.position.x);
  const camber=make();camber.c.slopeX=.2;for(let i=0;i<120;i++)press(camber);
  assert.ok(Math.abs(camber.car.position.x)<.02,id+" does not creep sideways on a gentle camber, got "+camber.car.position.x);
  // Grip while cornering and how far it runs on through a hard turn.
  const g=make();g.car.velocity.set(0,0,-20);for(let i=0;i<120;i++)press(g,.6,1);
  const wear=wearAfterImpact(0,hit,spec.frailty);
  assert.ok(wear>0&&wear<100);assert.equal(wearAfterImpact(0,3,spec.frailty),0);
  rows.push({car:id,top_kmh:Math.round(spec.maxSpeed*3.6),to_65kmh_s:+half.toFixed(1),stop_m:+stop.toFixed(1),bounce:(rebound/entry).toFixed(2),wall_damage:wear,climb_deg:climb,turn_deg_2s:Math.round(Math.abs(g.car.yaw)*57.3),...getCarStats(id)});
}
console.table(rows);
for(const key of ["top_kmh","to_65kmh_s","stop_m","climb_deg","turn_deg_2s"])assert.ok(new Set(rows.map(r=>r[key])).size>=4,"cars differ in "+key);
// Smoothness: uneven screen refreshes must still move the drawn car evenly.
const {Game}=await import("../src/game/Game.ts");
{
  const game=new Game({initialPosition:new Vector3(),initialYaw:0,vehicleTuning:streetTuning("cm3")});
  game.input.consumeSnapshot=()=>({throttle:1,brake:0,steer:0,handbrake:false});
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const raw=[],drawn=[];let a=0,b=0;
  for(let i=0;i<900;i++){
    game.update(1/50+(rnd()-.5)*.006);
    const p=game.state.player.vehicle.position.z,s=game.shown.position.z;
    if(i>700){raw.push(a-p);drawn.push(b-s)}
    a=p;b=s;
  }
  const spread=l=>{const m=l.reduce((x,y)=>x+y)/l.length;return Math.sqrt(l.reduce((x,y)=>x+(y-m)**2,0)/l.length)/m};
  console.log("uneven movement per frame: physics "+(spread(raw)*100).toFixed(1)+"%, drawn "+(spread(drawn)*100).toFixed(1)+"%");
  assert.ok(spread(drawn)<.05&&spread(drawn)<spread(raw)/4);
}
console.log("gravity",GRAVITY,"all checks passed");
