"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {sample,useLook} from "@/game/input/FreeLook";
import type {Space} from "@/game/airspace";
import {Motor,Fleet} from "@/game/content/Coachwork";
import {profiles} from "@/game/content/vehicleShapes";
import {box,moveBody,substance,type Moving,type Contact} from "@/game/physics/Footprints";
import {route as shuttleRoute} from "@/game/post";
import {CollisionView,type Probe} from "./CollisionView";
import {impactPanel,damageAt,readDamage,freshDamage,totalWear} from "@/game/physics/Impact";
import {inputCode} from "@/game/input/bindings";
import {ground} from "@/game/airspace";

import {wet} from "./Surfaces";
import {pavement, surface, urban} from "@/lib/city/relief";
import {TrafficPhysics} from "@/game/physics/TrafficPhysics";
import {recall} from "@/game/physics/Recovery";
import {Ride} from "@/game/physics/Ride";
import {roadContact} from "@/game/physics/RoadContact";

import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";

import * as THREE from "three";
import type { CityId, PositionedBuilding } from "@/lib/types";
import { Game } from "@/game/Game";
import { snapToDrivingLane, type RoadGraph } from "@/game/world/RoadGraph";
import { NpcTraffic } from "@/game/ai/NpcTraffic";
import {
  streetTuning, getGameCarConfig,
  vehicleTuningFromModel,
  type CarVariant,
} from "@/game/content/cars";

export type { CarVariant };

function lerpAngle(a: number, b: number, t: number): number {
  const twoPi = Math.PI * 2;
  const diff = ((b - a + Math.PI) % twoPi) - Math.PI;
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

export type NetPlayerState = {
  id: string;
  name: string;
  city: CityId;
  carVariant: CarVariant;
  color: string;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  isNpc?: boolean;
};

function VehicleLabel({
  name,
  color,
}: {
  name: string;
  color: string;
}) {
  return (
    <Html center distanceFactor={28} style={{ pointerEvents: "none" }}>
      <div
        className="rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white shadow-[0_0_18px_rgba(0,0,0,0.5)]"
        style={{ borderColor: color, background: "rgba(2,6,23,0.78)" }}
      >
        {name}
      </div>
    </Html>
  );
}

function RemoteStreetCar({ player }: { player: NetPlayerState }) {
  const groupRef = useRef<THREE.Group | null>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(player.x, .08+pavement(player.x,player.z), player.z);
    groupRef.current.rotation.set(0, player.yaw, 0);
  });
  return (
    <group>
      <group ref={groupRef}><Motor id={player.carVariant}/></group>
      <group position={[player.x, 10.5, player.z]}>
        <VehicleLabel name={player.name} color={player.color} />
      </group>
    </group>
  );
}

export function StreetView({
  onExit,space,airborne,time,paused,walking,onWear,
  inspecting = false,warp,coastal=false,headlights=false,
  hour = 13, rain = 0, snow = 0,
  focusBuilding,
  carVariant,
  onVehiclePose,
  roadGraph,
  npcMaxCars,
  viewRadius,
  moonPosition,
  remotePlayers,
  localPlayerName,
  localPlayerColor,
  defaultSpawn,
}: {
  onWear:(n:number)=>void;
  onExit: () => void;space:Space;airborne:boolean;time:{current:number};paused:boolean;walking:boolean;
  inspecting?:boolean;headlights?:boolean;coastal?:boolean;warp?:{x:number;z:number;yaw:number}|null;
  hour?: number; rain?: number; snow?: number;
  focusBuilding: PositionedBuilding | null;
  carVariant: CarVariant;
  onVehiclePose: (pose: { x: number; z: number; yaw: number; speed: number }) => void;
  roadGraph: RoadGraph;
  defaultSpawn: { x: number; z: number };
  npcMaxCars: number;
  viewRadius: number;
  moonPosition: [number, number, number];
  remotePlayers: NetPlayerState[];
  localPlayerName: string;
  localPlayerColor: string;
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

  const cfg = getGameCarConfig(carVariant);
  const driveTuning = useMemo(() => {
    const tuning = vehicleTuningFromModel(cfg);
    if (!coastal) return tuning;
    return streetTuning(carVariant);
  }, [cfg, coastal, carVariant]);

  const game = useMemo(() => {
    return new Game({
      initialPosition: spawnConfig.pos,
      initialYaw: spawnConfig.yaw,
      vehicleTuning: driveTuning,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawnConfig.pos.x, spawnConfig.pos.z, spawnConfig.yaw, driveTuning.maxSpeed, driveTuning.accel, driveTuning.maxSteerAngle]);

  useEffect(() => {
    game.setVehicleTuning(driveTuning);
  }, [game, driveTuning]);

  const npcTraffic = useMemo(() => new NpcTraffic(roadGraph, npcMaxCars,spawnConfig.pos), [roadGraph, npcMaxCars,spawnConfig.pos]);
  const fleet=useMemo(()=>new TrafficPhysics(npcTraffic.getCars()),[npcTraffic]);
  const braking=useRef(false);
  const effects=useRef({sound:0,skip:0});
  useEffect(() => {
    if(inspecting)return;
    const detach = game.input.attach();
    return detach;
  }, [game,inspecting]);

  // Camera spring state (world space)
  const camPos = useRef(new THREE.Vector3(spawnConfig.pos.x, spawnConfig.pos.y + cfg.eyeOffset + 10, spawnConfig.pos.z + 30));
  const camVel = useRef(new THREE.Vector3());
  const localLabelRef = useRef<THREE.Group | null>(null);

  // Orbit-style driving camera: faster response and a wider vertical arc.
  const baseOrbitPitch = coastal?.036:.18;
  const minOrbitPitch = -1.08;
  const maxOrbitPitch = 1.22;
  const look=useLook(!inspecting);
  const zoom = useRef(1);
  const pivot=useRef(new THREE.Vector3());
  const viewIndex=useRef(0);
  // Cycle through three chase distances and the driver's seat.
  useEffect(() => {
    if(inspecting)return;
    const camZoomFar = 1.0;
    const camZoomMedium = 0.85;
    const camZoomClose = 0.7;
    const zoomByState: number[] = [camZoomFar, camZoomMedium, camZoomClose, camZoomFar];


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

      const camState=viewIndex.current=(viewIndex.current+1)%(coastal?4:3);

      look.current.zoom = zoomByState[camState];

      if (camState === 3 || camState===0) {
        look.current.x = 0;
        look.current.y = 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspecting,look,coastal]);

  // Smooth camera target (reduces perceived shake from fast steering / physics jitter)
  const targetPosSmoothed = useRef(new THREE.Vector3(spawnConfig.pos.x, spawnConfig.pos.y, spawnConfig.pos.z));
  const targetYawSmoothed = useRef(spawnConfig.yaw);
  const tmpDesired = useRef(new THREE.Vector3());
  const tmpToTarget = useRef(new THREE.Vector3());

  const [halfW,halfL,,roof]=profiles[carVariant];
  const mass=streetTuning(carVariant).mass;
  const probe=useRef<Probe>({hits:0,statics:0,others:[]});
  const checkpoint=useRef(-1);
  const previous=useRef(new THREE.Vector3());
  const lastYaw=useRef(0);
  const rear=useRef(false);
  const [lights, toggleLights]=React.useState<boolean|null>(null);
  const [wear,setWear]=React.useState(()=>readDamage(carVariant));
  const crush=wear.panels, damage=totalWear(wear);
  const ride=useMemo(()=>new Ride(),[game]);
  const safe=useRef({x:spawnConfig.pos.x,z:spawnConfig.pos.z,yaw:spawnConfig.yaw});
  const tow=useRef(false);
  const start=useRef(new THREE.Vector3());
  const roadAt=useMemo(()=>roadContact(roadGraph.segments),[roadGraph]);
  useEffect(()=>{
    onWear(damage);
    try{localStorage.setItem("wear."+carVariant,String(damage));localStorage.setItem("mechanical."+carVariant,JSON.stringify(wear))}catch{}
  },[damage,carVariant,onWear,wear]);
  useEffect(() => {
    const onService = (e:Event) => {if((e as CustomEvent).detail?.kind==="repair")setWear(freshDamage())};
    window.addEventListener("northstar-service", onService);
    return () => window.removeEventListener("northstar-service", onService);
  }, []);
  useEffect(()=>{
    if(inspecting)return;
    const horn=()=>{const p=game.state.player.vehicle.position;space.motion.notify(p.x,p.z,28)};
    window.addEventListener("northstar-horn",horn);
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
        ride.reset();game.vehicle.reset();v.yaw=yaw;v.speed=v.steerAngle=game.vehicle.yawVelocity=0;
        v.velocity.setScalar(0);
        targetPosSmoothed.current.copy(v.position);
        targetYawSmoothed.current=yaw;
        camVel.current.setScalar(0);
        camPos.current.set(x+18*Math.sin(yaw),v.position.y+7,z+18*Math.cos(yaw));
        Object.assign(probe.current,{hits:0,statics:0,hit:undefined});
      }
      if(e.code==="KeyC")rear.current=true;
      if(e.code==="KeyJ")toggleLights(v=>!(v??headlights));
      if(e.code==="KeyY"&&Math.abs(game.state.player.vehicle.speed)<.5){
        if(e.shiftKey)tow.current=true;
        else setWear(freshDamage());
      }
    };
    const up=(e:KeyboardEvent)=>{if(e.code==="KeyC")rear.current=false};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    return ()=>{window.removeEventListener("northstar-horn",horn);rear.current=false;window.removeEventListener("keydown",down);window.removeEventListener("keyup",up)};
  },[inspecting,headlights,game,ride,space]);
  const lamps=useRef<THREE.Group>(null);
  const beamTarget=React.useMemo(()=>new THREE.Object3D(),[]);
  const warped=useRef<typeof warp>(null);


  useFrame((_, delta) => {
    const car=game.state.player.vehicle;
    if(tow.current){
      const home={x:spawnConfig.pos.x,z:spawnConfig.pos.z,yaw:spawnConfig.yaw};
      const a=recall(space,safe.current,halfW,halfL,roof,roadAt)??recall(space,home,halfW,halfL,roof,roadAt);
      if(a){
        car.position.set(a.x,a.y+1.5,a.z);
        car.yaw=targetYawSmoothed.current=a.yaw;
        car.speed=car.steerAngle=0;
        car.velocity.setScalar(0);
        ride.reset();game.vehicle.reset();tow.current=false;
        targetPosSmoothed.current.copy(car.position);
        camPos.current.set(a.x+18*Math.sin(a.yaw),car.position.y+7,a.z+18*Math.cos(a.yaw));
        camVel.current.setScalar(0);
      }
    }
    if(warp&&warped.current!==warp){
      ride.reset();game.vehicle.reset();
      game.vehicle.yawVelocity=0;
      warped.current=warp;
      car.position.set(warp.x,1.5,warp.z);car.velocity.setScalar(0);car.speed=0;car.yaw=warp.yaw;car.steerAngle=0;
      car.position.y+=pavement(warp.x,warp.z);targetPosSmoothed.current.copy(car.position);targetYawSmoothed.current=car.yaw;
      camVel.current.setScalar(0);camPos.current.set(warp.x+18*Math.sin(warp.yaw),car.position.y+7,warp.z+18*Math.cos(warp.yaw));
    }
    previous.current.copy(car.position);
    lastYaw.current=car.yaw;
    game.vehicle.condition=damage>=100||wear.engine>=85?0:1-wear.engine*.007-damage*.002;
    game.vehicle.pull=(wear.wheels[0]-wear.wheels[1])*.0025+(crush[2]-crush[3])*.00065;
    // Clearance for route planning is deliberately separate from contact.
    const solid=(x:number,z:number)=>space.block(x,z,1.9)>ground(x,z)+.5;
    const snapshot = game.update(delta, (fixedDt) => {
      const debug=process.env.NODE_ENV==="development"||process.env.NEXT_PUBLIC_RENDER_TEST==="1";
      const clock=debug?performance.now():0;
      const motion=space.motion,fx=effects.current;
      if(!paused){
        fx.sound-=fixedDt;
        if(coastal)fleet.begin();
        npcTraffic.step(fixedDt, airborne?null:car,time.current,solid,hour,rain,snow,space.pedestrians);
        if(coastal){
          fleet.finish(space,car.position,fixedDt);
          space.driver.vehicles=fleet.near;
          motion.step(fixedDt,space.physical,ground,car.position);
        }
      }
      if(coastal&&!inspecting){
        const before=previous.current;
        const p=car.position;
        start.current.copy(before);
        const base=Number.isFinite(ride.y)?ride.y:ground(before.x,before.z);
        const body=box("player",carVariant,before.x,before.z,halfW,halfL,roof,base,lastYaw.current);
        const others:Moving[]=[];
        for(const o of fleet.near)if(Math.abs(o.body.x-p.x)<16&&Math.abs(o.body.z-p.z)<16)others.push(o);
        for(const o of motion.props)if(!o.broken&&Math.abs(o.body.x-p.x)<13&&Math.abs(o.body.z-p.z)<13)others.push(o);
        // Timetabled shuttle follows the same clock and orientation as PostScene.
        const t=time.current,bus=shuttleRoute(t);
        if(Math.abs(bus.x-p.x)<25&&Math.abs(bus.z-p.z)<25){
          const next=shuttleRoute(t+fixedDt);
          others.push({body:box("npc","Crown shuttle",bus.x,bus.z,1.535,5.045,3.865,0,
            (bus.side>0?0:Math.PI)+bus.angle),mass:Infinity,
            vx:(next.x-bus.x)/fixedDt,vz:(next.z-bus.z)/fixedDt,slow:()=>{}});
        }
        let strongest=0, panel=0,side=0,long=0,nx=0,nz=0;
        const report=(hit:Contact)=>{
          if(hit.impulse>strongest){strongest=hit.impulse;panel=impactPanel(hit.nx,hit.nz,body.yaw);nx=hit.nx;nz=hit.nz;
            const dx=hit.x-body.x,dz=hit.z-body.z;
            side=(dx*Math.cos(body.yaw)-dz*Math.sin(body.yaw))/halfW;
            long=(dx*Math.sin(body.yaw)+dz*Math.cos(body.yaw))/halfL;}
          const mat=substance(hit.body);
          const scrape=Math.abs(hit.nx*car.velocity.z-hit.nz*car.velocity.x);
          if(fx.sound<=0 && (hit.impulse>50||scrape>4)){
            const force=Math.min(25,hit.impulse/mass+scrape*.22);
            motion.burst(hit.x,body.y+.6,hit.z,mat,force,body.y+.12);
            if(hit.impulse/mass>13)motion.burst(hit.x,body.y+1.6,hit.z,"glass",force,body.y+.12);
            if(force>.5)motion.notify(hit.x,hit.z,7+force);
            window.dispatchEvent(new CustomEvent("northstar-impact",{detail:{speed:Math.max(force,Math.min(5,hit.impulse/180)),material:mat}}));
            fx.sound=.16;
          }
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
        const impact=moveBody(body,{x:p.x,z:p.z,yaw:car.yaw},car.velocity,mass,space.physical,others,report,game.vehicle);
        if(Math.abs(Math.sin(body.yaw-car.yaw))>1e-6)game.vehicle.yawVelocity=0;
        car.yaw=lastYaw.current=body.yaw;
        p.x=body.x;p.z=body.z;
        if(process.env.NODE_ENV==="development"){
          probe.current.player=body;
          probe.current.others=others;
        }
        space.driver.body=body;
        space.driver.speed=car.velocity.length();
        if(impact>0)car.speed=-car.velocity.x*Math.sin(car.yaw)-car.velocity.z*Math.cos(car.yaw);
        ride.step(car,game.vehicle,halfW,halfL,fixedDt,ground,roadAt,urban,wet.value,snow);
        space.driver.rpm=game.vehicle.rpm;
        space.driver.slip=game.vehicle.slip;
        space.driver.surface=ride.surface;
        const shock=Math.max(impact,ride.landing*.82);
        if(shock>4){
          if(ride.landing*.82>impact){panel=ride.pitch>0?1:0;side=long=0}
          setWear(old=>damageAt(old,panel,shock,mass,side,long));
          if(ride.landing>5)window.dispatchEvent(new CustomEvent("northstar-impact",{detail:{speed:shock,material:"rubber"}}));
          camVel.current.addScaledVector(tmpToTarget.current.set(nx,.35,nz),Math.min(6,shock*.32));
        }
        if(++fx.skip%4===0){
          const loose=["dirt","mud","grass","gravel","sand","snow"].includes(ride.surface);
          const skid=game.vehicle.slip>2.8||braking.current;
          if(!ride.airborne&&Math.abs(car.speed)>4)for(const q of [ride.wheels[2],ride.wheels[3]]){
            if(skid&&!loose)motion.emit(q.x,q.y+.16,q.z,0x25272b,.32,4,"mark",0,0,0,q.y,car.yaw);
            if(loose||skid||wet.value>.3)motion.emit(q.x,q.y+.22,q.z,wet.value>.3?0x9ebaca:loose?0xb49775:0xc1bdba,.24,.46,"puff",-car.velocity.x*.14,1.45,-car.velocity.z*.14);
          }
          if(wear.engine>27){
            const x=p.x-Math.sin(car.yaw)*halfL*.73,z=p.z-Math.cos(car.yaw)*halfL*.73;
            motion.emit(x,ride.y+1.75,z,wear.engine>60?0x4a4742:0x958f88,.27,1.4,"puff",.38,1.9,.22);
            if(wear.engine>50&&fx.skip%20===0)motion.emit(x,ride.y+.16,z,0x322c26,.43,6,"mark");
          }
        }
        if(ride.y<surface(p.x,p.z)-.65||Math.abs(p.x)>4260||Math.abs(p.z)>4260) tow.current=true;
        else if(roadAt(p.x,p.z)&&!ride.airborne&&!impact&&Math.abs(ride.roll)<.14&&
          Math.hypot(p.x-safe.current.x,p.z-safe.current.z)>22){
          safe.current.x=p.x;safe.current.z=p.z;safe.current.yaw=car.yaw;
        }
        if(debug){
          probe.current.ms=(probe.current.ms??0)*.95+(performance.now()-clock)*.05;
          probe.current.active=1+motion.active+fleet.near.length;
          probe.current.ride=ride;probe.current.velocity=car.velocity;
        }
        before.copy(p);
      }
    }, inspecting);
    if(inspecting)space.driver.speed=0;
    if(process.env.NEXT_PUBLIC_RENDER_TEST==="1") Object.assign(window,{northstarPhysics:{
      x:car.position.x,z:car.position.z,y:car.position.y,speed:car.speed,gear:game.vehicle.gear,
      damage,active:probe.current.active,ms:probe.current.ms,surface:ride.surface,
      moved:space.motion.props.filter(o=>Math.hypot(o.body.x-o.home.x,o.body.z-o.home.z)>.5).length,
      broken:space.motion.props.filter(o=>o.broken).length,
      poles:space.poles.size
    }});
    if (!inspecting && snapshot.exit) onExit();

    const v = game.state.player.vehicle;
    if(coastal && !Number.isFinite(ride.y))v.position.y=1.5+ground(v.position.x,v.position.z);
    space.traffic.length=0;
    for(const npc of npcTraffic.getCars())if(npc.active)space.traffic.push(npc.vehicle.position);
    space.traffic.push(...remotePlayers);
    if(!airborne&&!walking)onVehiclePose({ x: v.position.x, z: v.position.z, yaw: v.yaw, speed: v.speed });

    const alpha=game.alpha,interpolate=coastal&&!inspecting&&Number.isFinite(ride.y)&&start.current.distanceToSquared(v.position)<16;
    const plane={pitch:THREE.MathUtils.lerp(ride.previousPitch,ride.pitch,alpha),roll:THREE.MathUtils.lerp(ride.previousRoll,ride.roll,alpha)};
    if(lamps.current){
      lamps.current.position.copy(v.position);
      lamps.current.rotation.set(plane.pitch,v.yaw,plane.roll,"YXZ");
    }
    if (carRef.current) {
      const sideX = Math.cos(v.yaw) * cfg.sideOffset;
      const sideZ = -Math.sin(v.yaw) * cfg.sideOffset;
      if(interpolate)carRef.current.position.lerpVectors(start.current,v.position,alpha);
      else carRef.current.position.copy(v.position);
      carRef.current.position.x+=sideX;carRef.current.position.y-=1.4;carRef.current.position.z+=sideZ;
      carRef.current.rotation.set(plane.pitch,v.yaw,plane.roll,"YXZ");
    }
    if (localLabelRef.current) {
      localLabelRef.current.position.set(v.position.x, v.position.y + 9.2, v.position.z);
    }

    // Chase camera (spring-damper) behind the car
    const smoothAlpha = 1 - Math.exp(-delta * (coastal?16:9));
    targetPosSmoothed.current.lerp(v.position, smoothAlpha);
    targetYawSmoothed.current = lerpAngle(targetYawSmoothed.current, v.yaw, smoothAlpha);

    const a=sample(look.current,delta,!inspecting&&Math.abs(v.speed)>1.5);
    zoom.current+=(a.zoom-zoom.current)*(1-Math.exp(-delta*18));
    const distance = Math.max(18, cfg.forwardOffset * 0.7) * zoom.current;
    const orbitYaw = targetYawSmoothed.current + a.yaw + (rear.current ? Math.PI : 0);
    const orbitPitch = THREE.MathUtils.clamp(baseOrbitPitch + a.pitch - plane.pitch*.52*Math.cos(a.yaw), minOrbitPitch, maxOrbitPitch);
    const horizontalDistance = Math.cos(orbitPitch) * distance;
    const focusY = targetPosSmoothed.current.y + cfg.eyeOffset * 0.42 + (coastal?1.57:2.4);
    const desired = tmpDesired.current.set(
      targetPosSmoothed.current.x + Math.sin(orbitYaw) * horizontalDistance,
      focusY + Math.sin(orbitPitch) * distance + 3.5,
      targetPosSmoothed.current.z + Math.cos(orbitYaw) * horizontalDistance,
    );
    desired.y = Math.max(v.position.y - .42, desired.y);

    // critically damped-ish spring
    const k = coastal?138:24;
    // Slightly overdamp to avoid “shaky” oscillation while keeping the orbit snappy.
    const c = (coastal?1.6:2.05) * Math.sqrt(k);
    const x = camPos.current;
    const xd = camVel.current;
    const toTarget = tmpToTarget.current.copy(desired).sub(x);
    xd.addScaledVector(toTarget, k * Math.min(delta, 0.05));
    xd.multiplyScalar(Math.exp(-c * Math.min(delta, 0.05)));
    x.addScaledVector(xd, Math.min(delta, 0.05));

    const cabin=coastal && viewIndex.current===3 && !rear.current;
    if (!inspecting && cabin && carRef.current) {
      const body=carRef.current;
      body.visible=true;
      const height=Math.min(roof-.37,profiles[carVariant][2]+.62);
      camera.position.set(-halfW*.34,height,-.02).applyQuaternion(body.quaternion).add(body.position);
      camera.quaternion.copy(body.quaternion);
      camera.rotateY(THREE.MathUtils.clamp(a.yaw,-1.25,1.25));
      camera.rotateX(THREE.MathUtils.clamp(-.11-a.pitch,-.54,.32));
    } else if (!inspecting) {
      camera.position.copy(x);
      // Keep the chase spring for driving, bypass its lag during direct mouse input.
      if(performance.now()-a.last<200){camera.position.copy(desired);x.copy(desired);xd.setScalar(0)}
      const anchor=pivot.current.set(targetPosSmoothed.current.x,focusY,targetPosSmoothed.current.z);
      space.clip(camera.position,anchor,space.traffic);
      if(carRef.current)carRef.current.visible=camera.position.distanceTo(anchor)>4.8;
      camera.lookAt(targetPosSmoothed.current.x, focusY, targetPosSmoothed.current.z);
    }

    // Subtle speed feel: widen FOV a bit at high speed
    const cam = camera as THREE.PerspectiveCamera;
    if (!inspecting && "fov" in cam) {
      const baseFov = cabin ? 74 : 55;
      const speed01 = Math.min(1, Math.abs(v.speed) / Math.max(1, driveTuning.maxSpeed));
      const targetFov = baseFov + speed01 * 9;
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, Math.min(1, delta * 4));
      cam.updateProjectionMatrix();
    }

    braking.current = !!(snapshot.brake || snapshot.handbrake);
  });

  return (
    <group>
      {!airborne&&(lights??headlights)&&crush[0]<=65&&<group ref={lamps}>
        <primitive object={beamTarget} position={[0,-1.4,-25]}/>
        <spotLight color="#ffe0ae" target={beamTarget} distance={59} angle={.44} penumbra={.76} intensity={1750} position={[0,.1,-5]} />
        <pointLight color="#ff3937" distance={9} intensity={27} position={[0,1,5]} />
      </group>}
      <group visible={!airborne} ref={carRef}><Motor id={carVariant} damage={damage} crush={crush} mechanical={wear} ride={coastal?ride:undefined} brake={braking} lightsOn={lights??headlights}/></group>
      {localPlayerName&&<group ref={localLabelRef} position={[spawnConfig.pos.x, 10.5, spawnConfig.pos.z]}>
        <VehicleLabel name={localPlayerName} color={localPlayerColor} />
      </group>}
      {remotePlayers.map((p) => (
        <RemoteStreetCar key={p.id} player={p} />
      ))}
      {process.env.NODE_ENV==="development"&&<CollisionView probe={probe} space={space} graph={roadGraph}/>}
      <Fleet traffic={npcTraffic} radius={viewRadius}/>
    </group>
  );
}
