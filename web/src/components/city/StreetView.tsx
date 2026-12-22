"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {sample,useLook} from "@/game/input/FreeLook";
import type {Space} from "@/game/airspace";
import {Motor,Fleet,savedPaintOf} from "@/game/content/Coachwork";
import type { InkMode } from "./ink/Mode";
import { INK_REFERENCE_COUPE_YELLOW } from "./ink/Coupe";
import {profiles,fleet} from "@/game/content/vehicleShapes";
import {box,moveBody,type Moving,type Contact} from "@/game/physics/Footprints";
import {route as shuttleRoute} from "@/game/post";
import {CollisionView,type Probe} from "./CollisionView";
import {wearAfterImpact} from "@/game/physics/Impact";
import {inputCode} from "@/game/input/bindings";
import {ground} from "@/game/airspace";

import {wet} from "./Surfaces";
import {pavement, surface, urban} from "@/lib/city/relief";
import { nearestNetworkRoad, roadClassGrip } from "@/lib/city/roadNetwork";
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
  hour = 13, rain = 0,
  inkMode = "off",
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
  hour?: number; rain?: number;
  inkMode?: InkMode;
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
  const braking=useRef(false);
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
  // Classic driving-camera distance cycle (V key).
  // 0 → Far (default), 1 → Medium, 2 → Close, 3 → Reset back to original Far.
  useEffect(() => {
    if(inspecting)return;
    const camZoomFar = 1.0;
    const camZoomMedium = 0.85;
    const camZoomClose = 0.7;
    const zoomByState: number[] = [camZoomFar, camZoomMedium, camZoomClose, camZoomFar];

    let camState = 0;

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

      // State 3 is "reset": restore default behind-car orientation too.
      if (camState === 3) {
        look.current.x = 0;
        look.current.y = 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspecting,look]);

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
  const [damage, setDamage]=React.useState(()=>{
    try {return Math.min(100,Math.max(0,Number(localStorage.getItem("wear."+carVariant))||0))} catch{return 0}
  });
  const suspension=useRef({roll:0,pitch:0,speed:0});
  useEffect(()=>{
    onWear(damage);
    try{localStorage.setItem("wear."+carVariant,String(damage))}catch{}
  },[damage,carVariant,onWear]);
  useEffect(() => {
    const onService = () => setDamage(0);
    window.addEventListener("northstar-service", onService);
    return () => window.removeEventListener("northstar-service", onService);
  }, []);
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
        targetPosSmoothed.current.copy(v.position);
        targetYawSmoothed.current=yaw;
        camVel.current.setScalar(0);
        camPos.current.set(x+18*Math.sin(yaw),v.position.y+7,z+18*Math.cos(yaw));
        Object.assign(probe.current,{hits:0,statics:0,hit:undefined});
      }
      if(e.code==="KeyC")rear.current=true;
      if(e.code==="KeyJ")toggleLights(v=>!(v??headlights));
      if(e.code==="KeyY"&&Math.abs(game.state.player.vehicle.speed)<.5)setDamage(0);
    };
    const up=(e:KeyboardEvent)=>{if(e.code==="KeyC")rear.current=false};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    return ()=>{rear.current=false;window.removeEventListener("keydown",down);window.removeEventListener("keyup",up)};
  },[inspecting,headlights,game]);
  const lamps=useRef<THREE.Group>(null);
  const beamTarget=React.useMemo(()=>new THREE.Object3D(),[]);
  const warped=useRef<typeof warp>(null);


  useFrame((_, delta) => {
    const car=game.state.player.vehicle;
    if(warp&&warped.current!==warp){
      game.vehicle.yawVelocity=0;
      warped.current=warp;
      car.position.set(warp.x,1.5,warp.z);car.velocity.setScalar(0);car.speed=0;car.yaw=warp.yaw;car.steerAngle=0;
      car.position.y+=pavement(warp.x,warp.z);targetPosSmoothed.current.copy(car.position);targetYawSmoothed.current=car.yaw;
      camVel.current.setScalar(0);camPos.current.set(warp.x+18*Math.sin(warp.yaw),car.position.y+7,warp.z+18*Math.cos(warp.yaw));
    }
    previous.current.copy(car.position);
    lastYaw.current=car.yaw;
    game.vehicle.condition=1-damage*.005;
    // Clearance for route planning is deliberately separate from contact.
    const solid=(x:number,z:number)=>space.block(x,z,1.9)>ground(x,z)+.5;
    const snapshot = game.update(delta, (fixedDt) => {
      if(!paused)npcTraffic.step(fixedDt, airborne?null:car,time.current,solid,hour,rain);
      if(coastal&&!inspecting){
        const before=previous.current;
        const p=car.position;
        const base=ground(before.x,before.z);
        const body=box("player",carVariant,before.x,before.z,halfW,halfL,roof,base,lastYaw.current);
        const others:Moving[]=[];
        for(const {vehicle:v,id} of npcTraffic.getCars()){
          const {x,z}=v.position;
          v.position.y=1.5+pavement(x,z);
          if(Math.abs(x-p.x)>95||Math.abs(z-p.z)>95)continue;
          const model=fleet[id%fleet.length], [w,d,,h]=profiles[model];
          others.push({body:box("npc",model+" #"+id,x,z,w,d,h,v.position.y-1.5,v.yaw),
            vx:v.velocity.x,vz:v.velocity.z,mass:streetTuning(model).mass,
            slow:dv=>{v.speed=Math.max(0,v.speed-dv);v.velocity.setLength(v.speed)}});
        }
        // Timetabled shuttle follows the same clock and orientation as PostScene.
        const t=time.current,bus=shuttleRoute(t);
        if(Math.abs(bus.x-p.x)<25&&Math.abs(bus.z-p.z)<25){
          const next=shuttleRoute(t+fixedDt);
          others.push({body:box("npc","Crown shuttle",bus.x,bus.z,1.535,5.045,3.865,0,
            (bus.side>0?0:Math.PI)+bus.angle),mass:Infinity,
            vx:(next.x-bus.x)/fixedDt,vz:(next.z-bus.z)/fixedDt,slow:()=>{}});
        }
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
        const targetY=ground(p.x,p.z);
        // Do not damage the car at terrain seams or the water boundary.
        if(targetY<surface(p.x,p.z)||Math.abs(targetY-base)>.85){
          const speed=car.velocity.length();
          report({body:box("terrain","shore / slope",p.x,p.z,.15,.15,.1,targetY),
            x:p.x,z:p.z,nx:-car.velocity.x/(speed||1),nz:-car.velocity.z/(speed||1),
            impulse:mass*speed,speed,depth:0});
          p.x=before.x;p.z=before.z;car.velocity.setScalar(0);car.speed=0;
        }
        const impact=moveBody(body,{x:p.x,z:p.z,yaw:car.yaw},car.velocity,mass,space.physical,others,report);
        if(Math.abs(Math.sin(body.yaw-car.yaw))>1e-6)game.vehicle.yawVelocity=0;
        car.yaw=lastYaw.current=body.yaw;
        p.x=body.x;p.z=body.z;
        if(process.env.NODE_ENV==="development"){
          probe.current.player=body;
          probe.current.others=others;
        }
        if(impact>0){
          car.speed=-car.velocity.x*Math.sin(car.yaw)-car.velocity.z*Math.cos(car.yaw);
          if(impact>4){
            setDamage(old=>wearAfterImpact(old,impact,streetTuning(carVariant).mass));
            window.dispatchEvent(new CustomEvent("northstar-impact",{detail:impact}));
            camVel.current.y+=Math.min(4,impact*.2);
          }
        }
        const road=roadGraph.segments.some(s=>{
          const dx=s.x2-s.x1,dz=s.z2-s.z1;
          const t=THREE.MathUtils.clamp(((p.x-s.x1)*dx+(p.z-s.z1)*dz)/(dx*dx+dz*dz||1),0,1);
          return (s.x1+dx*t-p.x)**2+(s.z1+dz*t-p.z)**2<(s.width*.5)**2;
        });
        const netSurface = nearestNetworkRoad(p.x, p.z);
        const onNetRoad = netSurface.distance < netSurface.width * 0.55 + 1.5;
        game.vehicle.traction = onNetRoad
          ? roadClassGrip(netSurface.roadClass, wet.value)
          : road
            ? 1 - wet.value * 0.28
            : urban(p.x, p.z) < 0
              ? 0.65
              : base > 80
                ? 0.52
                : 0.42;
        before.copy(p);
      }
    }, inspecting);
    if (!inspecting && snapshot.exit) onExit();

    const v = game.state.player.vehicle;
    if(coastal)v.position.y=1.5+ground(v.position.x,v.position.z);
    space.traffic.length=0;
    for(const npc of npcTraffic.getCars())space.traffic.push(npc.vehicle.position);
    space.traffic.push(...remotePlayers);
    if(!airborne&&!walking)onVehiclePose({ x: v.position.x, z: v.position.z, yaw: v.yaw, speed: v.speed });

    if(lamps.current){
      lamps.current.position.copy(v.position);lamps.current.rotation.y=v.yaw;
    }
    if (carRef.current) {
      const sideX = Math.cos(v.yaw) * cfg.sideOffset;
      const sideZ = -Math.sin(v.yaw) * cfg.sideOffset;
      carRef.current.position.set(v.position.x + sideX, v.position.y-1.4, v.position.z + sideZ);
      const front=coastal?ground(v.position.x-3*Math.sin(v.yaw),v.position.z-3*Math.cos(v.yaw)):0;
      const spring=suspension.current;
      spring.roll=THREE.MathUtils.damp(spring.roll,THREE.MathUtils.clamp(-game.vehicle.yawVelocity*v.speed*.006,-.095,.095),7,delta);
      spring.pitch=THREE.MathUtils.damp(spring.pitch,THREE.MathUtils.clamp((v.speed-spring.speed)/Math.max(.01,delta)*.003,-.055,.055),6,delta);
      spring.speed=v.speed;
      carRef.current.rotation.set(Math.atan2(front-v.position.y+1.5,3)+spring.pitch,v.yaw,spring.roll,"YXZ");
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
    const orbitPitch = THREE.MathUtils.clamp(baseOrbitPitch + a.pitch, minOrbitPitch, maxOrbitPitch);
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

    if (!inspecting) {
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
      const baseFov = 55;
      const speed01 = Math.min(1, Math.abs(v.speed) / Math.max(1, driveTuning.maxSpeed));
      const targetFov = baseFov + speed01 * 9;
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, Math.min(1, delta * 4));
      cam.updateProjectionMatrix();
    }

    braking.current = !!(snapshot.brake || snapshot.handbrake);
  });

  return (
    <group>
      {!airborne&&(lights??headlights)&&damage<80&&<group ref={lamps}>
        <primitive object={beamTarget} position={[0,-1.4,-25]}/>
        <spotLight color="#ffe0ae" target={beamTarget} distance={59} angle={.44} penumbra={.76} intensity={1750} position={[0,.1,-5]} />
        <pointLight color="#ff3937" distance={9} intensity={27} position={[0,1,5]} />
      </group>}
      <group visible={!airborne} ref={carRef}>
        <Motor
          id={carVariant}
          damage={damage}
          brake={braking}
          color={
            inkMode === "slice" &&
            carVariant === "cm1" &&
            savedPaintOf("cm1") === null
              ? INK_REFERENCE_COUPE_YELLOW
              : undefined
          }
          inkStyle={inkMode === "slice" && carVariant === "cm1"}
        />
      </group>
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
