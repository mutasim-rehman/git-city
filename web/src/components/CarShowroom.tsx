"use client";

import * as React from "react";
import {DuskReflections} from "./city/Festival";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, useProgress } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { CarVariant, CarModelTuning } from "@/game/content/cars";
import {
  CAR_CONFIGS,
  CAR_VARIANTS,
  DEFAULT_CAR_VARIANT,
  getCarStats, streetTuning,
} from "@/game/content/cars";
import {
  CarModelTuner,
  useCarModelTuning,
} from "@/components/city/CarModelTuner";

function seededRng(seed: number): number {
  return Math.abs((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1);
}

function clamp(x: number, a: number, b: number) {
  return Math.max(a, Math.min(b, x));
}

function updateTriple(
  value: [number, number, number],
  axisIdx: number,
  nextValue: number,
): [number, number, number] {
  const next: [number, number, number] = [value[0], value[1], value[2]];
  next[axisIdx] = nextValue;
  return next;
}

import { Motor, paintOf, paints } from "@/game/content/Coachwork";
function Turntable({
  children,
  speed = 0.35,
}: {
  children: React.ReactNode;
  speed?: number;
}) {
  const ref = React.useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  useFrame((_, dt) => {
    if (!ref.current) return;
    if(process.env.NEXT_PUBLIC_RENDER_TEST==="1") ref.current.rotation.y=0.53;
    else ref.current.rotation.y += dt * speed;
    invalidate();
  });
  return <group ref={ref}>{children}</group>;
}

const GARAGE_PRESET = {
  scale: 2.15,
  position: [0, -0.2, 0] as [number, number, number],
  target: [2.45, 1.8, -1.9] as [number, number, number],
};

const CAR_SHOWROOM_PRESETS: Record<
  CarVariant,
  {
    scaleMul: number;
    position: [number, number, number];
    pivot: [number, number, number];
  }
> = {
  cm1: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
  cm3: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
  cm4: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
  cm5: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
  cm6: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
  cm7: { scaleMul: 2, position: [-0.4, 0, 0.4], pivot: [0, 0.75, 0] },
};

function GarageDebugViz({
  bounds,
  garageOrigin,
  pivot,
}: {
  bounds: { size: THREE.Vector3; center: THREE.Vector3 } | null;
  garageOrigin: [number, number, number];
  pivot: [number, number, number];
}) {
  const axes = React.useMemo(() => new THREE.AxesHelper(3), []);
  return (
    <>
      {/* Garage origin axes */}
      <group position={garageOrigin}>
        <primitive object={axes} />
      </group>

      {/* Car rotation pivot marker */}
      <mesh position={pivot}>
        <sphereGeometry args={[0.22, 20, 20]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>

      {/* Garage bounding box */}
      {bounds && (
        <mesh position={[bounds.center.x, bounds.center.y, bounds.center.z]}>
          <boxGeometry args={[bounds.size.x, bounds.size.y, bounds.size.z]} />
          <meshBasicMaterial
            color="#38bdf8"
            wireframe
            transparent
            opacity={0.65}
          />
        </mesh>
      )}
    </>
  );
}

function Pavilion(){
  const sky=React.useMemo(()=>{
    const c=document.createElement("canvas");c.width=2048;c.height=512;
    const g=c.getContext("2d")!, grad=g.createLinearGradient(0,0,0,512);
    grad.addColorStop(0,"#30435d");grad.addColorStop(.66,"#f6ae7d");grad.addColorStop(1,"#64536a");
    g.fillStyle=grad;g.fillRect(0,0,2048,512);
    for(let i=0;i<68;i++){
      const x=i*31,y=240+Math.sin(i*17)*65+i%6*20;
      g.fillStyle=i%2?"#23344b":"#3d4961";g.fillRect(x,y,30,512);
      g.fillStyle="#ffda95";
      for(let j=0;j<14;j++)if((j+i)%3)g.fillRect(x+5,y+9+12*j,17,3);
    }
    g.fillStyle="#142333";g.fillRect(656,58,736,118);
    g.fillStyle="#ffd68d";g.font="bold 56px sans-serif";g.textAlign="center";g.fillText("N O R T H S T A R",1024,137);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  },[]);
  React.useEffect(()=>()=>sky.dispose(),[sky]);
  return <>{[0,1,2,3].map(side=><group key={side} rotation-y={side*Math.PI/2}>
    <mesh position={[0,4.9,-19]}><planeGeometry args={[38,11]}/><meshBasicMaterial map={sky}/></mesh>
    {Array.from({length:11},(_,i)=><mesh key={i} position={[(i-5)*3.75,4.9,-18.8]}><boxGeometry args={[.15,11,.3]}/><meshStandardMaterial color="#192735"/></mesh>)}
    {[-1,1].map(s=><group key={s} position={[s*11,4.9,-17.5]} rotation-z={s*.39}>
      <mesh><boxGeometry args={[1.31,13,.94]}/><meshStandardMaterial color="#24323b" metalness={.6} roughness={.26}/></mesh>
      <mesh position={[0,0,.49]}><boxGeometry args={[.22,12,.06]}/><meshBasicMaterial color="#ffe1ad"/></mesh>
    </group>)}
    <mesh position={[0,1,-18.7]}><boxGeometry args={[37, .1,.3]}/><meshBasicMaterial color="#ffc481"/></mesh>
  </group>)}
  <mesh position={[0,10.5,0]}><boxGeometry args={[39,.3,39]}/><meshStandardMaterial color="#192735"/></mesh>
  {[-8,-4,0,4,8].map(z=><mesh key={z} position={[0,10.25,z]}><boxGeometry args={[29,.12,.33]}/><meshBasicMaterial color="#fff1ce"/></mesh>)}</>
}

function ShowroomScene({
  lamps,
  paint,
  variant,
  garage,
  carPlacement,
  carScaleMul,
  modelTuning,
  camera,
  debug,
}: {
  variant: CarVariant;
  lamps:boolean;
  paint: string;
  garage: {
    scale: number;
    position: [number, number, number];
    rotationY: number;
  };
  carPlacement: {
    position: [number, number, number];
    pivot: [number, number, number];
    turntableSpeed: number;
  };
  carScaleMul: number;
  modelTuning?: Partial<CarModelTuning>;
  camera: {
    target: [number, number, number];
    posLimits: {
      x: [number, number];
      y: [number, number];
      z: [number, number];
    };
    onLiveChange?: (v: {
      pos: [number, number, number];
      target: [number, number, number];
    }) => void;
  };
  debug: {
    enabled: boolean;
    onGarageBounds?: (b: {
      size: THREE.Vector3;
      center: THREE.Vector3;
    }) => void;
    bounds: { size: THREE.Vector3; center: THREE.Vector3 } | null;
  };
}) {
  const { camera: threeCamera } = useThree();
  const camRig = React.useRef<THREE.Group>(null);
  const controlsRef = React.useRef<OrbitControlsImpl | null>(null);
  const isApplyingClampRef = React.useRef(false);

  const clamp3 = React.useCallback(
    (v: [number, number, number]) => {
      const [x, y, z] = v;
      return [
        clamp(x, camera.posLimits.x[0], camera.posLimits.x[1]),
        clamp(y, camera.posLimits.y[0], camera.posLimits.y[1]),
        clamp(z, camera.posLimits.z[0], camera.posLimits.z[1]),
      ] as [number, number, number];
    },
    [camera.posLimits.x, camera.posLimits.y, camera.posLimits.z],
  );

  const emitLiveCamera = React.useCallback(() => {
    if (!camera.onLiveChange) return;
    const pos = threeCamera.position;
    const t = controlsRef.current?.target;
    const target: [number, number, number] = t
      ? [t.x, t.y, t.z]
      : camera.target;
    camera.onLiveChange({ pos: [pos.x, pos.y, pos.z], target });
  }, [camera, threeCamera]);

  const onControlsChange = React.useCallback(() => {
    if (isApplyingClampRef.current) return;
    // Enforce camera XYZ limits even while orbiting.
    const next = clamp3([
      threeCamera.position.x,
      threeCamera.position.y,
      threeCamera.position.z,
    ]);
    if (
      next[0] !== threeCamera.position.x ||
      next[1] !== threeCamera.position.y ||
      next[2] !== threeCamera.position.z
    ) {
      isApplyingClampRef.current = true;
      threeCamera.position.set(next[0], next[1], next[2]);
      threeCamera.updateMatrixWorld();
      // Avoid calling controls.update() here; it can re-trigger onChange.
      queueMicrotask(() => {
        isApplyingClampRef.current = false;
      });
    }
    emitLiveCamera();
  }, [clamp3, emitLiveCamera, threeCamera]);

  useFrame(({ clock }) => {
    if (!camRig.current) return;
    const t = clock.getElapsedTime();
    camRig.current.position.x = Math.sin(t * 0.22) * 0.6;
    camRig.current.position.y = 0.2 + Math.sin(t * 0.17) * 0.2;
  });

  return (
    <>
      <DuskReflections studio/>
      <color attach="background" args={["#02040b"]} />
      <fog attach="fog" args={["#02040b", 25, 110]} />

      <group ref={camRig}>
        <ambientLight intensity={.36} />
        <rectAreaLight
          args={["#ffdfbd", 14, 12, 5]}
          position={[10, 8, 8]}
          rotation={[0, -0.8, 0]}
        />
        <rectAreaLight
          args={["#7dd3fc", 10, 10, 4]}
          position={[-12, 6, -6]}
          rotation={[0, 0.8, 0]}
        />
        <spotLight
          position={[0, 14, 6]}
          angle={0.35}
          penumbra={0.6}
          intensity={65}
          color="#fff2d9"
          castShadow
        />
        <pointLight
          position={[0, 6, -12]}
          intensity={18}
          color="#a855f7"
          distance={60}
        />
      </group>

      <group
        position={[
          garage.position[0] + 2.85,
          garage.position[1],
          garage.position[2] - 2.3,
        ]}
        rotation-y={garage.rotationY}
        scale={garage.scale / 2.15}
      >
        <directionalLight
          position={[5, 12, 9]}
          intensity={2.45}
          color="#ffe8cc"
          castShadow
        />
        <mesh position={[0, -0.15, 0]} receiveShadow>
          <cylinderGeometry args={[7, 7, 0.65, 80]} />
          <meshStandardMaterial color="#263440" envMapIntensity={.23} metalness={.48} roughness={.31} onBeforeCompile={shader=>{
           shader.vertexShader="varying vec3 floorPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n floorPoint=position;");
           shader.fragmentShader="varying vec3 floorPoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
             vec2 joint=abs(fract(floorPoint.xz*.52+.5)-.5);
             float seam=1.-smoothstep(.002,.009,min(joint.x,joint.y));
             float contact=smoothstep(.24,1.05,length(floorPoint.xz*vec2(.3,.32)));
             diffuseColor.rgb*=mix(.19,1.,contact)*(1.-seam*.63);`);
          }}/>
        </mesh>
        {[5.9, 6.75].map((r) => (
          <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.19, 0]}>
            <ringGeometry args={[r, r + 0.06, 80]} />
            <meshBasicMaterial color="#ffcc71" />
          </mesh>
        ))}
        <mesh position={[0, -0.58, 0]}>
          <cylinderGeometry args={[40, 40, 0.12, 64]} />
          <meshStandardMaterial metalness={.31} roughness={.43} envMapIntensity={.115} color="#253448" />
        </mesh>
        <Pavilion/>
      </group>
      <group
        position={[
          carPlacement.pivot[0] + 2.85,
          carPlacement.pivot[1],
          carPlacement.pivot[2] - 2.3,
        ]}
      >
        <Turntable speed={carPlacement.turntableSpeed}>
          <group
            position={[
              carPlacement.position[0] - carPlacement.pivot[0],
              carPlacement.position[1] - carPlacement.pivot[1],
              carPlacement.position[2] - carPlacement.pivot[2],
            ]}
            castShadow
          >
            <group
              scale={carScaleMul * 0.5 * (modelTuning?.scale ?? 1)}
              rotation-x={modelTuning?.modelTilt ?? 0}
              rotation-y={modelTuning?.modelYaw ?? 0}
            >
              {lamps && [-1,1].map(x=><pointLight key={x} position={[x,1,-5]} intensity={54} distance={9} color="#ffe6b2"/>)}
              <Motor id={variant} color={paint} />
            </group>
          </group>
        </Turntable>
      </group>

      {debug.enabled && (
        <GarageDebugViz
          bounds={debug.bounds}
          garageOrigin={garage.position}
          pivot={carPlacement.pivot}
        />
      )}

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom minDistance={8} maxDistance={17} enableDamping
        enableRotate
        autoRotate={false}
        target={camera.target}
        onChange={onControlsChange}
        minPolarAngle={Math.PI / 3.7}
        maxPolarAngle={Math.PI / 2.05}
      />
    </>
  );
}

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-16 text-[10px] font-mono uppercase tracking-[0.28em] text-emerald-300/80">
        {label}
      </div>
      <div className="h-2 flex-1 overflow-hidden rounded-full border border-emerald-950 bg-black">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-800 to-emerald-400"
          style={{
            width: `${clamp(value, 0, 100)}%`,
            transition: "width 200ms ease-out",
          }}
        />
      </div>
      <div className="w-10 text-right text-[10px] font-mono text-slate-100/90">
        {Math.round(value)}
      </div>
    </div>
  );
}

export function CarShowroom({
  initialCar = DEFAULT_CAR_VARIANT,
  onStart,
  cityLabel, progress=100,
}: {
  initialCar?: CarVariant;
  onStart: (
    car: CarVariant,
    biome: "alpine" | "canyon" | "volcanic" | "tundra" | "cyberpunk",
  ) => void;
  cityLabel?: string; progress?:number;
}) {
  const [idx, setIdx] = React.useState(() =>
    Math.max(0, CAR_VARIANTS.indexOf(initialCar)),
  );
  const variant = CAR_VARIANTS[idx] ?? DEFAULT_CAR_VARIANT;
  const cfg = CAR_CONFIGS[variant];
  const [lamps,setLamps]=React.useState(false);
  const spec=streetTuning(variant);
  const stats = React.useMemo(() => getCarStats(variant), [variant]);

  const [colors, setColors] = React.useState<
    Partial<Record<CarVariant, string>>
  >({});
  const paint = colors[variant] ?? paintOf(variant);
  const [selectedBiome, setSelectedBiome] = React.useState<
    "alpine" | "canyon" | "volcanic" | "tundra" | "cyberpunk"
  >("alpine");

  const [garageScale, setGarageScale] = React.useState(GARAGE_PRESET.scale);
  const [garagePos, setGaragePos] = React.useState<[number, number, number]>(
    GARAGE_PRESET.position,
  );
  const [garageRotY, setGarageRotY] = React.useState(0);
  const [carPos, setCarPos] = React.useState<[number, number, number]>(
    CAR_SHOWROOM_PRESETS[variant]?.position ?? [0, 0.75, 0],
  );
  const [pivot, setPivot] = React.useState<[number, number, number]>(
    CAR_SHOWROOM_PRESETS[variant]?.pivot ?? [0, 0.75, 0],
  );
  const [turntableSpeed, setTurntableSpeed] = React.useState(0.35);
  const [carScaleMul, setCarScaleMul] = React.useState(
    CAR_SHOWROOM_PRESETS[variant]?.scaleMul ?? 1.0,
  );
  const [debugEnabled, setDebugEnabled] = React.useState(false);
  const {
    tuning: modelTuning,
    setTuning: setModelTuning,
    reset: resetModelTuning,
  } = useCarModelTuning(variant);
  const [garageBounds, setGarageBounds] = React.useState<{
    size: THREE.Vector3;
    center: THREE.Vector3;
  } | null>(null);
  const [cameraPos, setCameraPos] = React.useState<[number, number, number]>([
    15, 7.5, 12,
  ]);
  const [cameraFov, setCameraFov] = React.useState(40);
  const [cameraTarget, setCameraTarget] = React.useState<
    [number, number, number]
  >(GARAGE_PRESET.target);
  const [liveCameraPos, setLiveCameraPos] =
    React.useState<[number, number, number]>(cameraPos);
  const [liveCameraTarget, setLiveCameraTarget] =
    React.useState<[number, number, number]>(cameraTarget);
  const cameraPosLimits = React.useMemo(
    () => ({
      x: [-16.95, 16.89] as [number, number],
      y: [2.98, 9.52] as [number, number],
      z: [-17.8, 16.08] as [number, number],
    }),
    [],
  );

  React.useEffect(() => {
    const preset = CAR_SHOWROOM_PRESETS[variant];
    if (!preset) return;
    setCarScaleMul(preset.scaleMul);
    setCarPos(preset.position);
    setPivot(preset.pivot);
  }, [variant]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowRight") setIdx((i) => (i + 1) % CAR_VARIANTS.length);
      if (e.code === "ArrowLeft")
        setIdx((i) => (i - 1 + CAR_VARIANTS.length) % CAR_VARIANTS.length);
      if (e.code === "Enter" && !(e.target instanceof HTMLButtonElement))
        if(progress===100)onStart(variant, selectedBiome);
      if (e.key === "F4") setDebugEnabled((v) => !v);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onStart, variant, selectedBiome,progress]);

  const { active, progress:assetProgress } = useProgress();

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-black">
      <Canvas
        shadows
        frameloop="demand"
        camera={{ position: cameraPos, fov: cameraFov, near: 0.1, far: 250 }}
      >
        <React.Suspense
          fallback={
            <Html center>
              <div className="rounded-xl border border-emerald-900 bg-black/80 px-4 py-3 text-xs text-emerald-100">
                Loading car…
              </div>
            </Html>
          }
        >
          <ShowroomScene lamps={lamps}
            paint={paint}
            variant={variant}
            garage={{
              scale: garageScale,
              position: garagePos,
              rotationY: garageRotY,
            }}
            carPlacement={{ position: carPos, pivot, turntableSpeed }}
            carScaleMul={carScaleMul}
            modelTuning={modelTuning}
            camera={{
              target: cameraTarget,
              posLimits: cameraPosLimits,
              onLiveChange: (v) => {
                setLiveCameraPos(v.pos);
                setLiveCameraTarget(v.target);
              },
            }}
            debug={{
              enabled: debugEnabled,
              onGarageBounds: setGarageBounds,
              bounds: garageBounds,
            }}
          />
        </React.Suspense>
      </Canvas>

      {/* Left panel */}
      <div className="absolute left-3 top-3 z-20 w-[min(320px,94vw)] max-h-[calc(100dvh-7rem)] overflow-y-auto">
        <div className="rounded-2xl border border-emerald-900 bg-black/70 p-4 backdrop-blur-md shadow-[0_0_28px_rgba(6,78,59,0.28)]">
          <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-emerald-300/80">
            Select your car
          </p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold text-slate-100">
                {cfg.label}
              </p>
              <p className="mt-1 text-[11px] text-emerald-200/70">
                {cityLabel ? `Map: ${cityLabel}` : "Map loading…"}
              </p>
            </div>
            <div className="rounded-full border border-emerald-900 bg-black px-3 py-1 text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-100/90">
              {idx + 1}/{CAR_VARIANTS.length}
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="text-xs text-amber-100">{Math.round(spec.maxSpeed*3.6)} km/h　{spec.mass} kg　{spec.accel.toFixed(1)} m/s²</div>
            <button className="text-xs text-white" aria-pressed={lamps} onClick={()=>setLamps(!lamps)}>Lights {lamps?"on":"off"}</button>
            <button className="ml-5 text-xs text-white" onClick={()=>{
              const audio=new AudioContext(),o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
              o.type="triangle";o.frequency.setValueAtTime(46,t);o.frequency.exponentialRampToValueAtTime(90+spec.accel*8,t+.65);o.frequency.exponentialRampToValueAtTime(44,t+1.6);
              g.gain.value=.18;g.gain.exponentialRampToValueAtTime(.001,t+1.85);o.connect(g).connect(audio.destination);o.onended=()=>void audio.close();o.start();o.stop(t+1.9);
            }}>Rev engine</button>
            <StatBar label="Speed" value={stats.speed} />
            <StatBar label="Accel" value={stats.accel} />
            <StatBar label="Handle" value={stats.handling} />
          </div>

          <div className="mt-4 flex gap-3">
            {paints.map((color, i) => (
              <button
                key={color}
                aria-label={
                  [
                    "Vermilion",
                    "Sunflower",
                    "Jade",
                    "Cobalt",
                    "Porcelain",
                    "Ink",
                    "Berry",
                  ][i]
                }
                aria-pressed={color === paint}
                style={{ background: color }}
                className="h-7 w-7 rounded-full border border-white/30 aria-pressed:ring-2 ring-white ring-offset-2 ring-offset-black"
                onClick={() => {
                  setColors({ ...colors, [variant]: color });
                  try {
                    localStorage.setItem("northstar.paint." + variant, color);
                  } catch {}
                }}
              />
            ))}
          </div>
          <div className="mt-4 border-t border-emerald-950 pt-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-emerald-300/80 mb-2">
              Select Biome Preset
            </p>
            <div className="grid grid-cols-2 gap-1 font-mono text-[9px]">
              {(
                ["alpine", "canyon", "volcanic", "tundra", "cyberpunk"] as const
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedBiome(t)}
                  className={`rounded-lg py-1 px-1.5 text-center border transition ${
                    selectedBiome === t
                      ? "border-emerald-700 bg-black text-emerald-100 font-semibold shadow-[0_0_10px_rgba(6,78,59,0.45)]"
                      : "border-emerald-950 bg-black text-emerald-300/65 hover:border-emerald-800 hover:text-emerald-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-emerald-700 bg-black px-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-emerald-100 shadow-[0_0_18px_rgba(6,78,59,0.35)] transition hover:border-emerald-500 hover:text-white"
              disabled={progress<100} onClick={() => onStart(variant, selectedBiome)}
            >
              {progress===100?"Drive":"Preparing streets "+progress+"%"}
            </button>
            {[-1, 1].map((step) => (
              <button
                key={step}
                type="button"
                className="h-10 w-10 rounded-lg border border-white/20 text-white hover:bg-white/20"
                aria-label={step < 0 ? "Previous vehicle" : "Next vehicle"}
                onClick={() =>
                  setIdx(
                    (i) =>
                      (i + step + CAR_VARIANTS.length) % CAR_VARIANTS.length,
                  )
                }
              >
                {step < 0 ? "←" : "→"}
              </button>
            ))}
          </div>

          {/* Garage + model tuning controls (debug) */}
          {debugEnabled && (
            <div className="mt-4 space-y-3">
              <CarModelTuner
                variant={variant}
                tuning={modelTuning}
                onChange={setModelTuning}
                onReset={resetModelTuning}
                onVariantChange={(v) => {
                  const i = CAR_VARIANTS.indexOf(v);
                  if (i >= 0) setIdx(i);
                }}
              />

              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-sky-200/70">
                    Showroom placement
                  </p>
                  <button
                    type="button"
                    className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-mono uppercase tracking-[0.25em] text-white/60 hover:bg-white/10"
                    onClick={() => setDebugEnabled(false)}
                  >
                    Hide
                  </button>
                </div>

                {garageBounds && (
                  <div className="mt-2 text-[10px] font-mono uppercase tracking-[0.18em] text-white/35">
                    Bounds: {garageBounds.size.x.toFixed(2)} ×{" "}
                    {garageBounds.size.y.toFixed(2)} ×{" "}
                    {garageBounds.size.z.toFixed(2)}
                  </div>
                )}

                <div className="mt-3 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                      <span>Garage scale</span>
                      <span className="text-white/30">
                        {garageScale.toFixed(2)}
                      </span>
                    </div>
                    <input
                      className="w-full accent-sky-400"
                      type="range"
                      min={0.1}
                      max={20}
                      step={0.01}
                      value={garageScale}
                      onChange={(e) =>
                        setGarageScale(parseFloat(e.target.value))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(["x", "y", "z"] as const).map((axis, axisIdx) => (
                      <label key={`garage-pos-${axis}`} className="block">
                        <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                          <span>G {axis}</span>
                          <span className="text-white/30">
                            {garagePos[axisIdx].toFixed(2)}
                          </span>
                        </div>
                        <input
                          className="w-full accent-sky-400"
                          type="range"
                          min={-20}
                          max={100}
                          step={0.05}
                          value={garagePos[axisIdx]}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setGaragePos((p) => updateTriple(p, axisIdx, v));
                          }}
                        />
                      </label>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                      <span>Car scale</span>
                      <span className="text-white/30">
                        {carScaleMul.toFixed(2)}
                      </span>
                    </div>
                    <input
                      className="w-full accent-emerald-500"
                      type="range"
                      min={0.05}
                      max={10}
                      step={0.01}
                      value={carScaleMul}
                      onChange={(e) =>
                        setCarScaleMul(parseFloat(e.target.value))
                      }
                    />
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/20 p-2">
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-sky-200/60">
                      Camera
                    </div>
                    <div className="mt-2 space-y-3">
                      <div className="rounded-lg border border-white/10 bg-black/25 px-2 py-2 text-[10px] font-mono uppercase tracking-[0.18em] text-white/45">
                        <div className="flex items-center justify-between">
                          <span>Live pos</span>
                          <span className="text-white/30">
                            {liveCameraPos[0].toFixed(2)},{" "}
                            {liveCameraPos[1].toFixed(2)},{" "}
                            {liveCameraPos[2].toFixed(2)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <span>Live tgt</span>
                          <span className="text-white/30">
                            {liveCameraTarget[0].toFixed(2)},{" "}
                            {liveCameraTarget[1].toFixed(2)},{" "}
                            {liveCameraTarget[2].toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                          <span>FOV</span>
                          <span className="text-white/30">
                            {cameraFov.toFixed(0)}
                          </span>
                        </div>
                        <input
                          className="w-full accent-sky-400"
                          type="range"
                          min={10}
                          max={90}
                          step={1}
                          value={cameraFov}
                          onChange={(e) =>
                            setCameraFov(parseFloat(e.target.value))
                          }
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(["x", "y", "z"] as const).map((axis, axisIdx) => (
                          <label key={`cam-pos-${axis}`} className="block">
                            <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                              <span>Cam {axis}</span>
                              <span className="text-white/30">
                                {cameraPos[axisIdx].toFixed(2)}
                              </span>
                            </div>
                            <input
                              className="w-full accent-sky-400"
                              type="range"
                              min={
                                axis === "x"
                                  ? cameraPosLimits.x[0]
                                  : axis === "y"
                                    ? cameraPosLimits.y[0]
                                    : cameraPosLimits.z[0]
                              }
                              max={
                                axis === "x"
                                  ? cameraPosLimits.x[1]
                                  : axis === "y"
                                    ? cameraPosLimits.y[1]
                                    : cameraPosLimits.z[1]
                              }
                              step={0.1}
                              value={cameraPos[axisIdx]}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                setCameraPos((p) =>
                                  updateTriple(p, axisIdx, v),
                                );
                              }}
                            />
                          </label>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(["x", "y", "z"] as const).map((axis, axisIdx) => (
                          <label key={`cam-target-${axis}`} className="block">
                            <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                              <span>Tgt {axis}</span>
                              <span className="text-white/30">
                                {cameraTarget[axisIdx].toFixed(2)}
                              </span>
                            </div>
                            <input
                              className="w-full accent-emerald-400"
                              type="range"
                              min={-20}
                              max={20}
                              step={0.05}
                              value={cameraTarget[axisIdx]}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                setCameraTarget((p) =>
                                  updateTriple(p, axisIdx, v),
                                );
                              }}
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                      <span>Garage yaw</span>
                      <span className="text-white/30">
                        {garageRotY.toFixed(2)}
                      </span>
                    </div>
                    <input
                      className="w-full accent-sky-400"
                      type="range"
                      min={-Math.PI}
                      max={Math.PI}
                      step={0.01}
                      value={garageRotY}
                      onChange={(e) =>
                        setGarageRotY(parseFloat(e.target.value))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(["x", "y", "z"] as const).map((axis, axisIdx) => (
                      <label key={`car-pos-${axis}`} className="block">
                        <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                          <span>Car {axis}</span>
                          <span className="text-white/30">
                            {carPos[axisIdx].toFixed(2)}
                          </span>
                        </div>
                        <input
                          className="w-full accent-emerald-500"
                          type="range"
                          min={-20}
                          max={20}
                          step={0.05}
                          value={carPos[axisIdx]}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setCarPos((p) => updateTriple(p, axisIdx, v));
                          }}
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(["x", "y", "z"] as const).map((axis, axisIdx) => (
                      <label key={`pivot-${axis}`} className="block">
                        <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                          <span>Pivot {axis}</span>
                          <span className="text-white/30">
                            {pivot[axisIdx].toFixed(2)}
                          </span>
                        </div>
                        <input
                          className="w-full accent-emerald-400"
                          type="range"
                          min={-20}
                          max={20}
                          step={0.05}
                          value={pivot[axisIdx]}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setPivot((p) => updateTriple(p, axisIdx, v));
                          }}
                        />
                      </label>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
                      <span>Turntable speed</span>
                      <span className="text-white/30">
                        {turntableSpeed.toFixed(2)}
                      </span>
                    </div>
                    <input
                      className="w-full accent-emerald-400"
                      type="range"
                      min={0}
                      max={2.0}
                      step={0.01}
                      value={turntableSpeed}
                      onChange={(e) =>
                        setTurntableSpeed(parseFloat(e.target.value))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {active && (
            <div className="mt-3 text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-300/70">
              Streaming assets… {Math.round(assetProgress)}%
            </div>
          )}
        </div>
      </div>

      {/* Title */}
      <div className="pointer-events-none absolute inset-x-6 bottom-6 z-20 flex items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-[10px] font-mono uppercase tracking-[0.45em] text-emerald-400/80">
            Git City
          </p>
          <p className="mt-2 text-sm text-slate-100/80">
            Pick a car and a paint finish. Use the arrow keys to change models.
          </p>
        </div>
        <div className="text-right text-[10px] font-mono uppercase tracking-[0.35em] text-white/25">
          Press Enter to start
        </div>
      </div>
    </div>
  );
}

// Deterministic “warm-up” so lighting doesn’t look identical each reload.
void seededRng(1);
