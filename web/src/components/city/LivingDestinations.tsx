"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { citySchedule, isBusinessOpenFactor } from "@/lib/city/schedule";
import { masonry, daylight } from "./Surfaces";
import { applyStylizedShader } from "@/lib/city/stylizedShader";
import { Planting } from "./Planting";
import { venueLayout, type Batch, type Finish, type SignSpec } from "@/lib/city/venues";

function makeSigns(specs: SignSpec[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = Math.ceil(specs.length / 4)*128;
  const g = canvas.getContext("2d")!;
  const vertices: number[] = [], uv: number[] = [], idx: number[] = [];
  specs.forEach((s,i) => {
    const left = (i % 4)*512, top = Math.floor(i/4)*128;
    g.save();
    g.translate(left,top);
    g.fillStyle = s.bg;
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = s.border;
    g.lineWidth = 5;
    g.strokeRect(7, 7, 498, 114);
    g.fillStyle = s.fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    // Each tile is 4:1. Undo the different stretches of the marquee, upright
    // movie posters and square blade letters before drawing their type.
    const aspect = s.w/s.h;
    g.translate(256,0);
    g.scale(4/aspect,1);
    if (s.id.startsWith("poster-")) {
      g.fillStyle=s.border;
      g.beginPath();
      g.arc(0,49,29,0,2*Math.PI);
      g.fill();
      g.fillStyle=s.bg;
      for(let k=0;k<4;k++)g.fillRect(-31,52+k*6,62,2);
      g.fillStyle=s.fg;
      g.font="900 19px system-ui, sans-serif";
      g.fillText(s.title,0,96,72);
    } else {
      g.font = "900 "+(s.subtitle?56:88)+"px system-ui, sans-serif";
      g.fillText(s.title, 0, s.subtitle ? 43 : 64, 116*aspect);
      if (s.subtitle) {
        g.font = "700 30px system-ui, sans-serif";
        g.fillText(s.subtitle, 0, 91, 113*aspect);
      }
    }
    g.restore();
    const k=vertices.length/3;
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]) {
      vertices.push(s.x+(x-.5)*s.w*Math.cos(s.ry),s.y+(y-.5)*s.h,s.z-(x-.5)*s.w*Math.sin(s.ry));
      uv.push((left+3+x*506)/canvas.width,1-(top+3+(1-y)*122)/canvas.height);
    }
    idx.push(k,k+1,k+2,k,k+2,k+3);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return {tex,geo};
}

// Per mounted scene, shared by every cell. Pass these resources as references
// rather than JSX children so an individual mesh never owns their disposal.
function venueAssets() {
  const box = new T.BoxGeometry();
  const stone = new T.MeshStandardMaterial({roughness:.82});
  stone.onBeforeCompile=masonry;
  const glass = new T.MeshStandardMaterial({roughness:.18,metalness:.14,envMapIntensity:1.1});
  glass.customProgramCacheKey = () => "canvas-venue-glass";
  glass.onBeforeCompile = (shader) =>
    applyStylizedShader(shader, {
      rampStrength: 0.68,
      shadowTintStrength: 0.44,
      rimStrength: 0.34,
      brushStrength: 0,
      specStyle: 0.86,
    });
  const geometry = {
    solid:box, glass:box, lit:box,
    round:new T.CylinderGeometry(.5,.5,1,12),
    canopy:new T.CylinderGeometry(.05,.5,1,12),
    orb:new T.SphereGeometry(.5,20,12),
  };
  const steam = new T.DodecahedronGeometry(1.1,0);
  return { geometry, stone, glass, steam, dispose(){
    for (const primitive of new Set(Object.values(geometry))) primitive.dispose();
    steam.dispose();
    stone.dispose();
    glass.dispose();
  }};
}
type Assets = ReturnType<typeof venueAssets>;

// Keep broad roof planes and walls even if very thin. A single long edge
// alone (railings, grille bars, wires) does not warrant a distant draw.
function detailBand(w:number,h:number,d:number) {
  const span=Math.max(w,h,d);
  const area=Math.max(w*h,w*d,h*d);
  if (area>=47 || h>=12) return 0;
  if (area>=11 || h>=6) return 1;
  return span>=3.4 ? 2 : 3;
}

// Prefixes of one instance buffer. No geometry swaps or per-frame uploads.
function Parts({cell,mode,hour,assets}: {cell:Batch; mode: Finish; hour:number; assets:Assets}) {
  const ref=useRef<T.InstancedMesh>(null);
  const lit=useRef<T.MeshBasicMaterial>(null);
  const items=cell.parts[mode];
  const counts=useRef([0,0,0,0]);
  const level=useRef(3);
  useLayoutEffect(() => {
    const m = ref.current!;
    const o = new T.Object3D(), col = new T.Color();
    let i=0;
    for(let band=0;band<4;band++) {
      for(const [x,y,z,w,h,d,c,rx=0,rz=0,ry=0] of items) {
        if(detailBand(w,h,d)!==band)continue;
        o.position.set(x,y,z);
        o.rotation.set(rx,ry,rz,"YXZ");
        o.scale.set(w,h,d);
        o.updateMatrix();
        m.setMatrixAt(i,o.matrix);
        m.setColorAt(i++,col.set(c));
      }
      counts.current[band]=i;
    }
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);

  useFrame(({camera,scene}) => {
    const m=ref.current!;
    const distance=m.boundingSphere!.distanceToPoint(camera.position);
    const far=scene.fog instanceof T.Fog ? scene.fog.far : 2900;
    // Hysteresis keeps detail stable when stopped near a changeover.
    const band=distance<(level.current===3?258:230) ? 3 :
      distance<(level.current>=2?542:505) ? 2 :
      distance<(level.current>=1?1020:960) ? 1 : 0;
    level.current=band;
    m.count=counts.current[band];
    m.visible=m.count>0 && distance<far+30;
    m.castShadow=distance<155 && mode!=="glass" && mode!=="lit";
    if (m.visible && lit.current) {
      const {hours}=cell;
      const open=hours ? isBusinessOpenFactor(hour,hours.openHour,hours.closeHour) : .75;
      lit.current.color.setScalar(.14 + open*(1.14-.77*daylight.value));
    }
  });
  return (
    <instancedMesh ref={ref}
      args={[assets.geometry[mode],mode==="glass" ? assets.glass : assets.stone,items.length]}
      receiveShadow={mode!=="lit"}>
      {mode === "lit" && <meshBasicMaterial ref={lit} toneMapped={false} />}
    </instancedMesh>
  );
}

function anchor(kind: NonNullable<Batch["hours"]>["archetype"], x:number, y:number, z:number): [number,number,number] {
  const d=WORLD_DESTINATIONS.find(d=>d.archetype===kind)!;
  const c=Math.cos(d.yaw),s=Math.sin(d.yaw);
  return [d.x+x*c+z*s,d.y+y,d.z-x*s+z*c];
}

export function LivingDestinations({
  space,
  hour,
  rain,
}: {
  space: Space;
  hour: number;
  rain: number;
}) {
  const data = venueLayout();
  const assets=useMemo(venueAssets,[]);
  useEffect(()=>()=>assets.dispose(),[assets]);
  const craneRef = useRef<T.Group>(null);
  const steamRef = useRef<T.Group>(null);
  const beaconRef = useRef<T.Group>(null);

  const signs = useMemo(() => makeSigns(data.signs), [data.signs]);
  useEffect(() => () => { signs.tex.dispose(); signs.geo.dispose(); }, [signs]);

  // Register solid landmark colliders cleanly into the authoritative GroundIndex
  useLayoutEffect(() => {
    const clean = data.colliders.map((c) =>
      space.add(c.x, c.z, c.hw, c.hd, c.h, c.kind, c.label, c.y, c.yaw),
    );
    return () => clean.forEach((rm) => rm());
  }, [space, data.colliders]);

  useFrame(({ clock,camera }) => {
    const t = clock.elapsedTime;
    const sched = citySchedule(hour, rain, 0);
    // 1. Tower crane jib rotates smoothly during daytime construction hours
    if (craneRef.current) {
      craneRef.current.rotation.y =
        0.5 + Math.sin(t * 0.14) * 0.9 * (0.2 + 0.8 * sched.construction);
    }
    // 2. Vintage steam locomotive rising puffs at Kohsar Mountain Railway Station
    if (steamRef.current) {
      steamRef.current.visible=steamRef.current.position.distanceToSquared(camera.position)<460*460;
    }
    if (steamRef.current?.visible) {
      steamRef.current.children.forEach((puff, i) => {
        const phase = (t * 0.55 + i * 0.2) % 1;
        puff.position.set(phase * 4.5, phase * 11, Math.sin(t + i) * phase * 1.4);
        const s = 0.5 + phase * 2.2;
        puff.scale.set(s, s * 0.85, s);
      });
    }
    // 3. Subtle pulsing emergency beacons at Hospital & Police/Fire Precinct
    if (beaconRef.current) {
      const pulse = Math.sin(t * 6) > 0;
      beaconRef.current.children.forEach((b, i) => {
        b.visible = i % 2 === 0 ? pulse : !pulse;
      });
    }
  });

  return (
    <group>
      {data.cells.map(cell=>(Object.keys(cell.parts) as Finish[]).map(mode=>
        cell.parts[mode].length ? <Parts key={cell.id+mode} cell={cell} mode={mode} hour={hour} assets={assets}/> : null))}
      <Planting rows={data.crowns} kind="crown"/>
      <Planting rows={data.trunks} kind="trunk"/>
      <mesh geometry={signs.geo}>
        <meshBasicMaterial map={signs.tex} toneMapped={false}/>
      </mesh>

      {/* Animated Yellow Tower Crane Jib at Margalla Heights Construction Site */}
      <group ref={craneRef} position={anchor("construction",22,38.5,-8)}>
        <mesh position={[12, 0, 0]} geometry={assets.geometry.solid} scale={[42,1.8,1.8]}>
          <meshStandardMaterial color="#f5b81c" roughness={0.55} />
        </mesh>
        <mesh position={[-12, -0.4, 0]} geometry={assets.geometry.solid} scale={[7,2.6,2.8]}>
          <meshStandardMaterial color="#4b5563" roughness={0.8} />
        </mesh>
        <mesh position={[22, -7.5, 0]} geometry={assets.geometry.solid} scale={[.25,14,.25]}>
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[22, -14.8, 0]} geometry={assets.geometry.solid} scale={[3.2,1.2,1.6]}>
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>

      {/* Rising Steam Plume from Kohsar Mountain Railway Locomotive */}
      <group ref={steamRef} position={anchor("railway",25.5,5.5,-8.5)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={assets.steam}>
            <meshStandardMaterial
              color="#eef2f6"
              transparent
              opacity={0.48}
              roughness={1}
            />
          </mesh>
        ))}
      </group>

      {/* Emergency Beacons (Northstar General Hospital + Exchange Police/Fire) */}
      <group ref={beaconRef}>
        <mesh position={anchor("hospital",15.47,2.97,5.8)} geometry={assets.geometry.solid} scale={[.55,.45,.55]}>
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </mesh>
        <mesh position={anchor("hospital",16.53,2.97,5.8)} geometry={assets.geometry.solid} scale={[.55,.45,.55]}>
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
        <mesh position={anchor("civic_precinct",-22,11.7,5)} geometry={assets.geometry.solid} scale={[.65,.45,.65]}>
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
        <mesh position={anchor("civic_precinct",22,11.15,5)} geometry={assets.geometry.solid} scale={[.65,.45,.65]}>
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
