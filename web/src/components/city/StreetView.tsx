"use client";

import type { Room } from "@/game/net/room";
import React, { useEffect, useMemo, useRef } from "react";
import { InkLamp } from "@/ink/Lamp";
import {sample,useLook} from "@/game/input/FreeLook";
import type {Space} from "@/game/airspace";
import {Motor,Fleet,type Seat} from "@/game/content/Coachwork";
import {Cabin,cabinPlan,Driver,restingDrive} from "@/game/content/Cabin";
import {plough} from "@/game/world/plough";
import type { InkMode } from "./ink/Mode";
import {shapeOf,type Ride} from "@/game/content/rides";
import {OWN,pool} from "@/game/world/motorpool";
import {box,moveBody,type Contact} from "@/game/physics/Footprints";
import {GRAVITY} from "@/game/physics/VehicleController";
import {route as shuttleRoute} from "@/game/post";
import {CollisionView,type Probe} from "./CollisionView";
import {wearAfterImpact} from "@/game/physics/Impact";
import {inputCode} from "@/game/input/bindings";
import {ground} from "@/game/airspace";
import {TyreTrail} from "./TyreTrail";

import {eyeLine,wet} from "./Surfaces";
import {surface, urban} from "@/lib/city/relief";
import { nearestNetworkRoad, roadClassGrip } from "@/lib/city/roadNetwork";
import { useFrame, useThree } from "@react-three/fiber";

import * as THREE from "three";
import type { PositionedBuilding } from "@/lib/types";
import { Game } from "@/game/Game";
import { snapToDrivingLane, type RoadGraph } from "@/game/world/RoadGraph";
import { NpcTraffic } from "@/game/ai/NpcTraffic";
import {
  getGameCarConfig,
  vehicleTuningFromModel,
  type CarVariant,
} from "@/game/content/cars";

export type { CarVariant };

function lerpAngle(a: number, b: number, t: number): number {
  const twoPi = Math.PI * 2;
  const diff = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
  return a + diff * t;
}
// ─── Street View ──────────────────────────────────────────────────────────────

// ─── Car model — corrects GLB orientation mismatches ─────────────────────────
//
//  Most downloaded car GLBs are exported with:
//    • Z as the forward axis  (Three.js uses -Z as "forward" for cameras)
//    • The model rolled ~30° because the exporter used Y-up differently
//
//  We wrap the primitive in a group that:
//    1. rotation-y={Math.PI}   — flips the car to face -Z (same as player forward)
//    2. rotation-x={0}         — no tilt correction needed once Y is right
//  If your specific GLB still looks tilted, adjust CAR_MODEL_TILT below.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Per-variant car configuration ───────────────────────────────────────────
//
//  Each car has its own tuning values because every GLB is exported differently:
//    scale         — world-unit size of the model
//    modelYaw      — Y-rotation (radians) to align GLB's native forward with Three.js -Z
//    modelTilt     — X-rotation (radians) to correct any side-lean in the GLB
//    forwardOffset — how far ahead of the camera the car appears (hood distance)
//    downOffset    — how far below eye level (higher = more buried, lower = floating)
//    sideOffset    — lateral nudge (negative = left, positive = right)
//    speed         — movement units per second when W/S held
//    eyeOffset     — camera height above ground (higher = taller viewpoint, lower = lower)
// ─────────────────────────────────────────────────────────────────────────────

/** True on the painted width of any road in the street plan. */
function onRoad(graph:RoadGraph,x:number,z:number){
  return graph.segments.some(s=>{
    const dx=s.x2-s.x1,dz=s.z2-s.z1;
    const t=THREE.MathUtils.clamp(((x-s.x1)*dx+(z-s.z1)*dz)/(dx*dx+dz*dz||1),0,1);
    return (s.x1+dx*t-x)**2+(s.z1+dz*t-z)**2<(s.width*.5)**2;
  });
}

export function StreetView({
  onExit,space,airborne,time,paused,walking,onWear,
  inspecting = false,warp,coastal=false,headlights=false,
  hour = 13, rain = 0,
  inkMode = "off",
  focusBuilding,
  carVariant,ride=null,rideKey=OWN,rideWear=0,
  onVehiclePose,
  roadGraph,
  npcMaxCars,
  viewRadius,
  moonPosition,
  room,
  defaultSpawn,
}: {
  onWear:(n:number)=>void;
  onExit: () => void;space:Space;airborne:boolean;time:{current:number};paused:boolean;walking:boolean;
  inspecting?:boolean;headlights?:boolean;coastal?:boolean;warp?:{x:number;z:number;yaw:number}|null;
  hour?: number; rain?: number;
  inkMode?: InkMode;
  focusBuilding: PositionedBuilding | null;
  carVariant: CarVariant;
  /** What you drive when it is not your own car: which one it is, and how worn it was when you got in. */
  ride?:Ride|null;rideKey?:string;rideWear?:number;
  onVehiclePose: (pose: { x: number; y: number; z: number; yaw: number; speed: number }) => void;
  roadGraph: RoadGraph;
  defaultSpawn: { x: number; z: number };
  npcMaxCars: number;
  viewRadius: number;
  moonPosition: [number, number, number];
  room: Room | null;
}) {
  const { camera } = useThree();

  const spawnConfig = useMemo(() => {
    let rawX: number;
    let rawZ: number;
    let fallbackYaw = Math.PI;

    if (focusBuilding) {
      const bx = focusBuilding.x;
      const bz = focusBuilding.z;
      const buildingPos = new THREE.Vector3(bx, 0, bz);
      let dir = buildingPos.clone().normalize();
      if (!Number.isFinite(dir.x) || !Number.isFinite(dir.z) || dir.lengthSq() === 0) {
        dir = new THREE.Vector3(1, 0, 0);
      }
      const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
      rawX = bx + dir.x * -18 + right.x * 10;
      rawZ = bz + dir.z * -18 + right.z * 10;
      const roughSpawn = new THREE.Vector3(rawX, 0, rawZ);
      const toBuilding = buildingPos.clone().sub(roughSpawn).normalize();
      fallbackYaw = Math.atan2(-toBuilding.x, -toBuilding.z);
    } else {
      rawX = defaultSpawn.x;
      rawZ = defaultSpawn.z;
    }

    const lane = snapToDrivingLane(roadGraph, rawX, rawZ);
    const spawnPos = new THREE.Vector3(lane.x, 1.5, lane.z);
    const toMoon = new THREE.Vector3(moonPosition[0] - spawnPos.x, 0, moonPosition[2] - spawnPos.z).normalize();
    const direction=toMoon.x*lane.headingX+toMoon.z*lane.headingZ>=0?1:-1;
    const yaw=lane.headingX||lane.headingZ?Math.atan2(-lane.headingX*direction,-lane.headingZ*direction):fallbackYaw;
    return { pos: spawnPos, yaw };
  }, [focusBuilding, moonPosition, defaultSpawn.x, defaultSpawn.z, roadGraph]);

  // Separate ref for the car group — positioned and rotated every frame
  const carRef = useRef<THREE.Group | null>(null);

  const cfg = getGameCarConfig(carVariant), shape = shapeOf(ride, carVariant);
  const driveTuning = useMemo(() => {
    const tuning = vehicleTuningFromModel(cfg);
    if (!coastal) return tuning;
    return shape.spec;
  }, [cfg, coastal, shape]);

  const game = useMemo(() => {
    return new Game({
      initialPosition: spawnConfig.pos,
      initialYaw: spawnConfig.yaw,
      vehicleTuning: driveTuning,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawnConfig.pos.x, spawnConfig.pos.z, spawnConfig.yaw]);

  useEffect(() => {
    game.setVehicleTuning(driveTuning);
  }, [game, driveTuning]);

  const npcTraffic = useMemo(() => new NpcTraffic(roadGraph, npcMaxCars,spawnConfig.pos), [roadGraph, npcMaxCars,spawnConfig.pos]);
  useEffect(()=>{pool.traffic=npcTraffic;return ()=>{if(pool.traffic===npcTraffic)pool.traffic=null}},[npcTraffic]);
  const braking=useRef(false);
  useEffect(() => {
    if(inspecting)return;
    const detach = game.input.attach();
    return detach;
  }, [game,inspecting]);

  // The camera hangs off the drawn car. Only its height, angle and distance ease,
  // so the car never slides back and forth in the frame when frame times vary.
  const rig = useRef({ yaw: spawnConfig.yaw, y: spawnConfig.pos.y, reach: 0, room: 1, shake: 0, phase: 0, tilt: 0, over: 0 });

  // Orbit-style driving camera: faster response and a wider vertical arc.
  const baseOrbitPitch = coastal?.036:.18;
  const minOrbitPitch = -1.08;
  const maxOrbitPitch = 1.22;
  const look=useLook(!inspecting);
  const zoom = useRef(1);
  const pivot=useRef(new THREE.Vector3());
  // The driver's seat: where the eye is, and what the head is doing.
  const seat=useRef<0|1|2>(0) as Seat,inside=useRef(false),drive=useRef(restingDrive());
  const eye=useMemo(()=>new THREE.Vector3(...(shape.base?cabinPlan(shape.base).eye:shape.eye!)),[shape]);
  const head=useRef({lean:0,nod:0,turn:0,was:0,at:new THREE.Vector3(),body:new THREE.Quaternion(),gaze:new THREE.Quaternion(),e:new THREE.Euler()});
  // Classic driving-camera distance cycle (V key).
  // 0: low behind the car (default), 1: wide, 2: close, 3: the driver's seat.
  useEffect(() => {
    if(inspecting)return;
    const zoomByState: number[] = [1, 1.4, 0.8, 1];

    let camState = inside.current ? 3 : 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (inputCode(e)!=="KeyV") return;
      if (e.repeat) return;

      const t = e.target as HTMLElement | null;
      const tag = (t?.tagName ?? "").toLowerCase();
      const isTyping =
        tag === "input" ||
        tag === "textarea" ||
        (t?.getAttribute?.("contenteditable") === "true");
      if (isTyping) return;

      camState = (camState + 1) % 4;

      look.current.zoom = zoomByState[camState];

      // Sitting down and getting out again both start by looking ahead.
      inside.current = camState === 3;
      if (inside.current || camState === 0) {
        look.current.x = look.current.yaw = 0;
        look.current.y = look.current.pitch = 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspecting,look]);

  const [halfW,halfL,roof]=shape.size;
  const street=shape.spec;
  const mass=street.mass;
  const probe=useRef<Probe>({hits:0,statics:0,others:[]});
  const checkpoint=useRef(-1);
  const previous=useRef(new THREE.Vector3());
  const lastYaw=useRef(0);
  type Spot={x:number;z:number;yaw:number};
  const dry=useRef<{under:number;since:number;old:Spot|null;next:Spot|null}>({under:0,since:0,old:null,next:null});
  const rear=useRef(false);
  const [lights, toggleLights]=React.useState<boolean|null>(null);
  // Every vehicle carries its own scars. Only those of your own car are kept for next time.
  const [worn, wearOut]=React.useState<Record<string,number>>(():Record<string,number>=>{
    try {return {[OWN]:Math.min(100,Math.max(0,Number(localStorage.getItem("wear."+carVariant))||0))}} catch{return {}}
  });
  const damage=worn[rideKey]??rideWear;
  const setDamage=(next:number|((old:number)=>number))=>wearOut(all=>({...all,[rideKey]:typeof next==="number"?next:next(all[rideKey]??rideWear)}));
  // Body on springs: roll, pitch and ride height, each with its own velocity.
  const suspension=useRef({roll:0,rollV:0,pitch:0,pitchV:0,heave:0,heaveV:0,slope:0,bank:0});
  const air=useRef({y:0,vy:0,ground:0,ready:false});
  const lastHit=useRef(0);
  useEffect(()=>{
    onWear(damage);
    if(rideKey===OWN)try{localStorage.setItem("wear."+carVariant,String(damage))}catch{}
  },[damage,carVariant,rideKey,onWear]);
  useEffect(()=>()=>{eyeLine.value=0},[]);
  useEffect(() => {
    const onService = () => wearOut(all => ({ ...all, [rideKey]: 0 }));
    window.addEventListener("northstar-service", onService);
    return () => window.removeEventListener("northstar-service", onService);
  }, [rideKey]);
  useEffect(()=>{
    if(inspecting)return;
    const down=(e:KeyboardEvent)=>{
      if(e.repeat||e.ctrlKey||e.altKey)return;
      if(process.env.NODE_ENV==="development" && e.code==="F9" && probe.current.enabled){
        e.preventDefault();
        // Diagnostic starting poses only. No steering or velocity assistance.
        const runs=[
          [395,0,-Math.PI/2], // Crown to Prospect bridge
          [0,-1375,0],       // Calder bend
          [6.3,200,0],      // curbside clearance
          [0,-240,Math.PI/2], // planter
          [0,-162,Math.PI/2], // park
          [0,-262,-Math.PI/2], // street lamp
          [180,-210,0], // building
        ];
        checkpoint.current=(checkpoint.current+1)%runs.length;
        const [x,z,yaw]=runs[checkpoint.current];
        const v=game.state.player.vehicle;
        v.position.set(x,1.5+ground(x,z),z);
        v.yaw=yaw;v.speed=v.steerAngle=game.vehicle.yawVelocity=0;
        v.velocity.setScalar(0);
        air.current.ready=false;game.settle();
        Object.assign(rig.current,{yaw,y:v.position.y,reach:0,room:1,shake:0});
        Object.assign(probe.current,{hits:0,statics:0,hit:undefined});
      }
      if(e.code==="KeyC")rear.current=true;
      if(e.code==="KeyJ")toggleLights(v=>!(v??headlights));
      if(e.code==="KeyY"&&Math.abs(game.state.player.vehicle.speed)<.5)wearOut(all=>({...all,[rideKey]:0}));
    };
    const up=(e:KeyboardEvent)=>{if(e.code==="KeyC")rear.current=false};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    return ()=>{rear.current=false;window.removeEventListener("keydown",down);window.removeEventListener("keyup",up)};
  },[inspecting,headlights,game,rideKey]);
  const motionOut=useRef({speed:0,steer:0,spinning:0,locked:false});
  const lamps=useRef<THREE.Group>(null);
  const warped=useRef<typeof warp>(null);


  useFrame((_, delta) => {
    const car=game.state.player.vehicle,view=rig.current;
    if(warp&&warped.current!==warp){
      game.vehicle.reset();air.current.ready=false;
      warped.current=warp;
      car.position.set(warp.x,1.5+ground(warp.x,warp.z),warp.z);car.velocity.setScalar(0);car.speed=0;car.yaw=warp.yaw;car.steerAngle=0;
      game.settle();
      Object.assign(view,{yaw:warp.yaw,y:car.position.y,reach:0,room:1,shake:0});
    }
    previous.current.copy(car.position);
    lastYaw.current=car.yaw;
    // Loose street furniture gives way, but it costs a little speed and a thump.
    Object.assign(plough,{live:coastal&&!inspecting&&!airborne,x:car.position.x,y:car.position.y,z:car.position.z,yaw:car.yaw,vx:car.velocity.x,vz:car.velocity.z,halfW,halfL});
    if(plough.struck){
      const keep=1-Math.min(.22,plough.struck*.035),pace=Math.hypot(car.velocity.x,car.velocity.z);
      car.velocity.x*=keep;car.velocity.z*=keep;car.speed*=keep;
      view.shake=Math.min(1,view.shake+Math.min(.3,pace*.008*plough.struck));
      suspension.current.heaveV+=Math.min(.8,pace*.02*plough.struck);
      window.dispatchEvent(new CustomEvent("northstar-impact",{detail:Math.min(5,pace*.16*plough.struck)}));
      plough.struck=0;
    }
    game.vehicle.condition=1-damage*.005;
    // A knock rocks the body on its springs, shakes the camera and marks the car.
    const crash=(change:number,dx:number,dz:number)=>{
      const spring=suspension.current,sin=Math.sin(car.yaw),cos=Math.cos(car.yaw);
      game.vehicle.jolt(car,change);
      spring.pitchV+=THREE.MathUtils.clamp((-dx*sin-dz*cos)*.045,-.9,.9);
      spring.rollV+=THREE.MathUtils.clamp((-dx*cos+dz*sin)*-.06,-1.1,1.1);
      if(change<2.5)return;
      view.shake=Math.min(1,view.shake+change*.05);
      spring.heaveV+=Math.min(1.6,change*.09);
      const now=performance.now();
      if(change>4&&now-lastHit.current>180){
        lastHit.current=now;
        setDamage(old=>wearAfterImpact(old,change,street.frailty));
        window.dispatchEvent(new CustomEvent("northstar-impact",{detail:change}));
      }
    };
    // Clearance for route planning is deliberately separate from contact.
    const solid=(x:number,z:number)=>{const g=ground(x,z);return space.block(x,z,1.9,g+4)>g+.5};
    const snapshot = game.update(delta, (fixedDt) => {
      if(!paused)npcTraffic.step(fixedDt, airborne?null:car,time.current,solid,hour,rain,space.physical);
      if(coastal&&!inspecting){
        const before=previous.current,wheel=game.vehicle,lift=air.current;
        const p=car.position;
        if(!lift.ready){lift.ready=true;lift.y=lift.ground=ground(before.x,before.z);lift.vy=0}
        const report=(hit:Contact)=>{
          if(hit.body.kind==="pole"&&hit.impulse>mass*7)space.poles.get(hit.body.id)?.fall();
          if(process.env.NODE_ENV==="development"){
            const state=probe.current;
            if(hit.impulse>0 && (hit.body.id!==state.hit?.body.id || performance.now()-(state.when??0)>300)){
              state.hits++;
              if(hit.body.kind!=="npc")state.statics++;
            }
            const now=performance.now();
            const fresh=state.hit?.body.id!==hit.body.id || now-(state.when??0)>300;
            if(fresh || !state.hit || hit.impulse>state.hit.impulse)state.hit=hit;
            state.when=now;
          }
        };
        // Banks, cliffs and the waterline. The bumper meets them first, so look
        // ahead by half a car in the direction of travel. Anything steeper than
        // about 50 degrees is a wall: the car hits it and drops back.
        const run=Math.hypot(p.x-before.x,p.z-before.z);
        if(run>1e-4){
          const ux=(p.x-before.x)/run,uz=(p.z-before.z)/run;
          const facing=Math.abs(-ux*Math.sin(car.yaw)-uz*Math.cos(car.yaw));
          const reach=(halfW+(halfL-halfW)*facing)*.82;
          const tip={x:p.x+ux*reach,z:p.z+uz*reach};
          const face=ground(tip.x,tip.z)-lift.y,step=ground(p.x,p.z)-lift.y;
          const shore=!wheel.airborne&&(ground(p.x+ux*reach*.55,p.z+uz*reach*.55)<surface(tip.x,tip.z)||ground(p.x,p.z)<surface(p.x,p.z));
          if(shore||face>reach*1.22+.4||step>.95+run*1.4){
            const at=step>.95+run*1.4?p:tip;
            let nx=ground(at.x-2,at.z)-ground(at.x+2,at.z),nz=ground(at.x,at.z-2)-ground(at.x,at.z+2);
            if(shore){nx=-nx;nz=-nz}
            const steep=Math.hypot(nx,nz);
            if(steep<.4||nx*ux+nz*uz>-.05*steep){nx=-ux;nz=-uz}else{nx/=steep;nz/=steep}
            const v=car.velocity,closing=-(v.x*nx+v.z*nz);
            if(closing>0){
              const kick=closing*(1+(shore?.05:.2*Math.min(1,closing/8)));
              const tx=v.x+closing*nx,tz=v.z+closing*nz,scrape=Math.hypot(tx,tz);
              const rub=scrape>.01?Math.min(1,.4*closing/scrape):0;
              const dx=nx*kick-tx*rub,dz=nz*kick-tz*rub;
              v.x+=dx;v.z+=dz;
              report({body:box("terrain","shore / slope",at.x,at.z,.15,.15,.1,ground(at.x,at.z)),x:at.x,z:at.z,nx,nz,impulse:mass*kick,speed:closing,depth:0});
              if(shore)wheel.jolt(car,0);else crash(kick,dx,dz);
            }
            // Keep the part of the move that runs along the bank, if it is open.
            const into=Math.min(0,(p.x-before.x)*nx+(p.z-before.z)*nz);
            const x=p.x-into*nx,z=p.z-into*nz,rest=ground(x,z);
            const open=rest>=surface(x,z)&&rest-lift.y<.95+run;
            p.x=open?x:before.x;p.z=open?z:before.z;
          }
        }
        const body=box("player",carVariant,before.x,before.z,halfW,halfL,roof,lift.y,lastYaw.current);
        const others=npcTraffic.bodiesNear(p.x,p.z,18);
        if(room)others.push(...room.near(p.x,p.z,18));
        // Timetabled shuttle follows the same clock and orientation as PostScene.
        const t=time.current,bus=shuttleRoute(t);
        if(Math.abs(bus.x-p.x)<25&&Math.abs(bus.z-p.z)<25){
          const next=shuttleRoute(t+fixedDt);
          others.push({body:box("npc","Crown shuttle",bus.x,bus.z,1.535,5.045,3.865,0,
            (bus.side>0?0:Math.PI)+bus.angle),mass:Infinity,
            vx:(next.x-bus.x)/fixedDt,vz:(next.z-bus.z)/fixedDt,push:()=>{}});
        }
        const motion={x:car.velocity.x,z:car.velocity.z,spin:wheel.yawVelocity},wanted=car.yaw;
        const impact=moveBody(body,{x:p.x,z:p.z,yaw:car.yaw},motion,mass,space.physical,others,report);
        car.yaw=lastYaw.current=body.yaw;
        p.x=body.x;p.z=body.z;
        if(process.env.NODE_ENV==="development"){
          probe.current.player=body;
          probe.current.others=others;
        }
        if(impact>0){
          const dx=motion.x-car.velocity.x,dz=motion.z-car.velocity.z;
          car.velocity.x=motion.x;car.velocity.z=motion.z;
          wheel.yawVelocity=THREE.MathUtils.clamp(motion.spin,-5,5);
          crash(impact,dx,dz);
        }else if(Math.abs(Math.sin(body.yaw-wanted))>1e-6)wheel.yawVelocity*=.3;
        const netSurface = nearestNetworkRoad(p.x, p.z);
        const onNetRoad = netSurface.distance < netSurface.edge;
        const floor=ground(p.x,p.z);
        wheel.traction = onNetRoad
          ? roadClassGrip(netSurface.roadClass, wet.value)
          : onRoad(roadGraph,p.x,p.z)
            ? 1 - wet.value * 0.28
            : urban(p.x, p.z) < 0
              ? 0.7
              : floor > 80
                ? 0.52
                : 0.46;
        // Slope under the car, from the four corners. Smoothed so that crossing the
        // edge of a road or a facet of terrain does not kick.
        const span=2.6,most=1.3;
        // A sheer drop beside the car, such as a bridge edge, is not a slope.
        const near=(x:number,z:number)=>{const h=ground(x,z)-floor;return Math.abs(h)>span*1.5?0:h};
        const gx=THREE.MathUtils.clamp((near(p.x+span,p.z)-near(p.x-span,p.z))/(2*span),-most,most);
        const gz=THREE.MathUtils.clamp((near(p.x,p.z+span)-near(p.x,p.z-span))/(2*span),-most,most);
        const settle=1-Math.exp(-fixedDt*11);
        wheel.slopeX+=(gx-wheel.slopeX)*settle;
        wheel.slopeZ+=(gz-wheel.slopeZ)*settle;
        // Follow the ground, but leave it over a crest faster than gravity allows.
        if(Math.abs(floor-lift.y)>60){lift.y=lift.ground=floor;lift.vy=0}
        const rise=(floor-lift.ground)/fixedDt;
        lift.ground=floor;
        lift.vy-=GRAVITY*fixedDt;
        const next=lift.y+lift.vy*fixedDt;
        if(next<=floor+.015){
          const drop=wheel.airborne?Math.min(16,rise)-lift.vy:0;
          if(drop>1.4){
            suspension.current.heaveV-=Math.min(3.4,drop*.34);
            view.shake=Math.min(1,view.shake+drop*.022);
            if(drop>13)crash((drop-9)*.9,0,0);
          }
          // Small lips are climbed over a few frames, not in one jump.
          lift.y=floor-lift.y>.12?lift.y+Math.min(floor-lift.y,Math.max(.12,(floor-lift.y)*.45)):floor;
          lift.vy=THREE.MathUtils.clamp(rise,-13,8);
          wheel.airborne=false;
        } else {
          lift.y=next;
          if(next>floor+.14)wheel.airborne=true;
        }
        p.y=1.5+lift.y;
        // A car that ends up under water is back on dry ground a moment later.
        const safe=dry.current;
        if(surface(p.x,p.z)>lift.y+1.1){
          safe.under+=fixedDt;
          car.velocity.multiplyScalar(Math.max(0,1-fixedDt*2.2));
          if(safe.under>1.5&&safe.old){
            p.x=safe.old.x;p.z=safe.old.z;car.yaw=lastYaw.current=safe.old.yaw;
            car.velocity.set(0,0,0);car.speed=0;wheel.yawVelocity=0;
            lift.y=lift.ground=ground(p.x,p.z);lift.vy=0;p.y=1.5+lift.y;
            safe.under=0;safe.next=safe.old;
          }
        }else{
          safe.under=0;safe.since+=fixedDt;
          if(safe.since>1&&!wheel.airborne&&floor>surface(p.x,p.z)+.3&&Math.hypot(wheel.slopeX,wheel.slopeZ)<.3){
            safe.since=0;safe.old=safe.next;safe.next={x:p.x,z:p.z,yaw:car.yaw};
          }
        }
        before.copy(p);
      }
    }, inspecting);
    if (!inspecting && snapshot.exit) onExit();

    const v = game.state.player.vehicle;
    if(coastal&&(inspecting||!air.current.ready)){v.position.y=1.5+ground(v.position.x,v.position.z);game.settle()}
    npcTraffic.blend=game.blend;
    const shown=game.shown.position,yaw=game.shown.yaw,dt=Math.min(delta,.05);
    space.traffic.length=0;
    for(const npc of npcTraffic.getCars())space.traffic.push(npc.vehicle.position);
    if(room)for(const p of room.near(shown.x,shown.z,60))space.traffic.push(p.body);
    if(!airborne&&!walking)onVehiclePose({ x: shown.x, y: shown.y-1.4, z: shown.z, yaw, speed: v.speed });

    if(lamps.current){
      lamps.current.position.copy(shown);lamps.current.rotation.y=yaw;
    }
    const spring=suspension.current,wheel=game.vehicle;
    if (carRef.current) {
      const sin=Math.sin(yaw),cos=Math.cos(yaw),{x,z}=shown;
      if(coastal&&!wheel.airborne){
        // Sit on all four wheels: slope along the car and across it.
        const ease=1-Math.exp(-dt*13);
        const here=ground(x,z),at=(u:number,w:number,far:number)=>{const h=ground(u,w)-here;return Math.abs(h)>far?0:h};
        spring.slope+=(Math.atan2(at(x-3*sin,z-3*cos,4.6)-at(x+3*sin,z+3*cos,4.6),6)-spring.slope)*ease;
        spring.bank+=(Math.atan2(at(x+1.6*cos,z-1.6*sin,2.5)-at(x-1.6*cos,z+1.6*sin,2.5),3.2)-spring.bank)*ease;
      }else if(coastal){
        // In the air the nose follows the arc of the jump.
        spring.slope+=(THREE.MathUtils.clamp(Math.atan2(air.current.vy,Math.max(7,Math.abs(v.speed))),-.9,.5)-spring.slope)*(1-Math.exp(-dt*2.4));
      }
      const pace=Math.abs(v.speed),rough=Math.max(0,.9-wheel.traction)*Math.min(1,pace/9);
      const jolt=wheel.airborne?0:rough*(Math.sin(x*2.7+z*1.9)+Math.sin(x*1.1-z*3.3))*2.2;
      const h=dt/2,firm=street.spring,damp=Math.sqrt(firm)*1.05;
      // A car rolls out of the bend. Two wheels lie down into it.
      const lean=shape.tilt?THREE.MathUtils.clamp(wheel.sway*-.036,-shape.tilt,shape.tilt):THREE.MathUtils.clamp(wheel.sway*.0058*street.lean,-.17,.17),most=Math.max(.3,shape.tilt??0);
      for(let i=0;i<2;i++){
        spring.rollV+=((lean-spring.roll)*firm-spring.rollV*damp)*h;
        spring.pitchV+=((THREE.MathUtils.clamp(wheel.surge*.0034*street.lean,-.1,.085)-spring.pitch)*firm-spring.pitchV*damp)*h;
        spring.heaveV+=((wheel.airborne?.09:0)-spring.heave)*130*h+(jolt-spring.heaveV*12)*h;
        spring.roll=THREE.MathUtils.clamp(spring.roll+spring.rollV*h,-most,most);
        spring.pitch=THREE.MathUtils.clamp(spring.pitch+spring.pitchV*h,-.2,.2);
        spring.heave=THREE.MathUtils.clamp(spring.heave+spring.heaveV*h,-.17,.16);
      }
      carRef.current.position.set(x,shown.y-1.4+spring.heave,z);
      carRef.current.rotation.set(spring.slope+spring.pitch,yaw,spring.bank+spring.roll,"YXZ");
    }
    motionOut.current.speed=v.speed;motionOut.current.steer=v.steerAngle;motionOut.current.spinning=wheel.spinning;motionOut.current.locked=!!snapshot.handbrake;

    // In a slide, look towards where the car is going rather than where it points.
    view.yaw=lerpAngle(view.yaw,yaw+THREE.MathUtils.clamp(wheel.slip,-.7,.7)*.5,1-Math.exp(-dt*(wheel.stun>.05?2.6:7.5)));
    view.y+=(shown.y-view.y)*(1-Math.exp(-dt*(wheel.airborne?9:15)));
    if(Math.abs(shown.y-view.y)>7)view.y=shown.y;
    const speed01=Math.min(1,Math.abs(v.speed)/Math.max(1,driveTuning.maxSpeed));
    view.reach+=(speed01*2.4+THREE.MathUtils.clamp(wheel.surge*.075,-1.1,1.5)-view.reach)*(1-Math.exp(-dt*3));
    view.shake*=Math.exp(-dt*6.5);view.phase+=dt;

    const a=sample(look.current,delta,!inspecting&&Math.abs(v.speed)>1.5);
    zoom.current+=(a.zoom-zoom.current)*(1-Math.exp(-delta*18));
    const distance=(coastal?shape.reach:18)*zoom.current+view.reach;
    const orbitYaw=view.yaw+a.yaw+(rear.current?Math.PI:0);
    const orbitPitch=THREE.MathUtils.clamp(baseOrbitPitch+a.pitch,minOrbitPitch,maxOrbitPitch);
    const level=Math.cos(orbitPitch)*distance;
    const focusY=view.y+(coastal?shape.high:cfg.eyeOffset*.42+2.4);
    // Uphill the camera sinks and looks at the summit. Downhill it rises and looks into the valley.
    view.tilt+=((coastal&&!wheel.airborne?spring.slope:0)-view.tilt)*(1-Math.exp(-dt*2));
    const above=coastal?1.0*zoom.current*zoom.current-Math.sin(view.tilt)*level*.5*Math.cos(a.yaw+(rear.current?Math.PI:0)):3.5;

    // The driver looks back past the whole car, so then only its shadow is left.
    const seated=inside.current&&!inspecting&&!airborne&&!walking&&!!carRef.current;
    seat.current=seated?rear.current?2:1:0;
    const h=head.current;
    if(seated&&carRef.current){
      Object.assign(drive.current,{speed:v.speed,top:driveTuning.maxSpeed,steer:v.steerAngle,sway:wheel.sway,surge:wheel.surge,heave:spring.heave,shake:view.shake});
      carRef.current.visible=true;
      const calm=1-Math.exp(-dt*5);
      // Lean into the curve, nod a little under the brakes, glance to where the wheels point.
      h.lean+=(THREE.MathUtils.clamp(-wheel.sway*.0035,-.05,.05)-h.lean)*calm;
      h.nod+=(THREE.MathUtils.clamp(wheel.surge*.0011,-.022,.012)-h.nod)*calm;
      h.turn+=(v.steerAngle*.16*Math.min(1,Math.abs(v.speed)/6)+THREE.MathUtils.clamp(wheel.slip,-.5,.5)*.35-h.turn)*(1-Math.exp(-dt*3.5));
      carRef.current.updateWorldMatrix(true,false);
      camera.position.copy(h.at.copy(eye).setX(eye.x+h.lean)).applyMatrix4(carRef.current.matrixWorld);
      // The head follows the road up and down, but only half of what the springs do.
      h.body.setFromEuler(h.e.set((wheel.airborne?spring.slope*.6:spring.slope)+spring.pitch*.45,yaw,spring.bank*.8+spring.roll*.4,"YXZ"));
      const turn=rear.current?Math.PI:0,far=THREE.MathUtils.clamp(Math.atan2(Math.sin(a.yaw),Math.cos(a.yaw)),-2.5,2.5);
      h.gaze.setFromEuler(h.e.set(THREE.MathUtils.clamp(-.07-a.pitch*.8+h.nod,-1.0,.75),far+turn+h.turn,h.lean*-.35,"YXZ"));
      camera.quaternion.copy(h.body).multiply(h.gaze);
      if(view.shake>.004){
        const s=view.shake*view.shake*.05;
        camera.position.y+=Math.sin(view.phase*47)*s;
        camera.rotateZ(Math.sin(view.phase*39+1.7)*s*.5);
      }
      eyeLine.value=0;
    }else if (!inspecting) {
      const anchor=pivot.current.set(shown.x,focusY,shown.z);
      camera.position.set(shown.x+Math.sin(orbitYaw)*level,Math.max(shown.y-.42,focusY+Math.sin(orbitPitch)*distance+above),shown.z+Math.cos(orbitYaw)*level);
      const full=camera.position.distanceTo(anchor);
      space.clip(camera.position,anchor,space.traffic);
      // Close in at once when something blocks the view, back off gently after.
      const room=full>.01?camera.position.distanceTo(anchor)/full:1;
      const eased=Math.min(room,view.room+dt*1.5);
      if(eased<room&&room>.01)camera.position.lerpVectors(anchor,camera.position,eased/room);
      view.room=eased;
      // Over the roof of a car that stands where the camera wants to be.
      view.over+=(Math.max(0,pool.roof(camera.position.x,camera.position.z)+.75-camera.position.y)-view.over)*(1-Math.exp(-dt*9));
      if(view.over>.01)camera.position.y+=view.over;
      eyeLine.value=camera.position.distanceTo(anchor);
      if(carRef.current)carRef.current.visible=eyeLine.value>4.8;
      if(view.shake>.004){
        const s=view.shake*view.shake*.9;
        camera.position.y+=Math.sin(view.phase*47)*s;
        camera.position.x+=Math.sin(view.phase*39+1.7)*s*.7;
      }
      camera.lookAt(anchor);
    }else eyeLine.value=0;

    // Subtle speed feel: widen FOV a bit at high speed
    const cam = camera as THREE.PerspectiveCamera;
    if (!inspecting && "fov" in cam) {
      const wanted=seated?62*THREE.MathUtils.clamp(a.zoom,.72,1.12)+speed01*3:55+speed01*10;
      cam.fov += (wanted - cam.fov) * (h.was===(seated?1:0) ? 1 - Math.exp(-dt * 4) : 1);
      h.was=seated?1:0;
      cam.updateProjectionMatrix();
    }

    braking.current = !!(snapshot.brake || snapshot.handbrake);
  });

  return (
    <group>
      {!airborne&&(lights??headlights)&&damage<80&&<group ref={lamps}>
        <group position={[0,-.3,.15-halfL]}><InkLamp slot={0} color="#ffd38c" reach={70} power={3.4} to={[0,-.05,-1]} spread={.46} /></group>
        <group position={[0,-.2,halfL-.05]}><InkLamp slot={1} color="#ff3414" reach={5.2} power={.40} to={[0,-.62,.78]} spread={1.2} dim={()=>braking.current?2.4:1} /></group>
      </group>}
      <group visible={!airborne} ref={carRef}>
        <Motor
          id={shape.base??carVariant}
          ride={ride}
          damage={damage}
          brake={braking}
          motion={motionOut}
          seat={seat}
        />
        {shape.base&&<Cabin id={shape.base} seat={seat} drive={drive} />}
        {!walking&&(shape.base||shape.rider)&&<Driver id={shape.base??carVariant} seat={seat} rider={shape.rider} />}
      </group>
      {process.env.NODE_ENV==="development"&&<CollisionView probe={probe} space={space} graph={roadGraph}/>}
      <Fleet traffic={npcTraffic} radius={viewRadius}/>
      {coastal&&!airborne&&<TyreTrail game={game} size={shape.size} />}
    </group>
  );
}
