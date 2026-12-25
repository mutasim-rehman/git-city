import { createRoot } from "react-dom/client";
import { useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as T from "three";
import { grain } from "@/components/city/Surfaces";
import { installInk } from "@/ink/language";
import { installBend, bendState } from "@/components/city/bend";
import { Finish } from "@/ink/Finish";
import { InkSky } from "@/ink/Sky";
import { Daylight } from "@/ink/Daylight";
import type { Air } from "@/ink/chapters";
import { SCENES } from "@lab/scenes";
import { GarageScreen } from "@/components/GarageScreen";
import { FlatScreen } from "@/components/FlatScreen";
import { DiscoveryScreen } from "@/components/DiscoveryScreen";
import { parcels } from "@/lib/city/sound";

installInk(grain.value);
installBend();

/** ?scene=street&hour=16.4&rain=0&view=x,y,z,lx,ly,lz */
const ask = new URLSearchParams(location.search);
const num = (k: string, d: number) => (ask.has(k) ? Number(ask.get(k)) : d);

function Rig() {
  const start = useMemo(() => (ask.get("view") ?? "").split(",").map(Number), []);
  useEffect(() => {
    const w = window as unknown as { __view?: number[] };
    if (start.length === 6) w.__view = start;
  }, [start]);
  useFrame(({ scene }) => {
    (window as unknown as { __scene: T.Scene }).__scene = scene;
  });
  return null;
}

function Lab() {
  const [air, setAir] = useState<Air>({ hour: num("hour", 16.4), cloud: num("cloud", 0.15), rain: num("rain", 0), mist: num("mist", 0), snow: num("snow", 0) });
  const [scene, setScene] = useState(ask.get("scene") ?? "street");
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    Object.assign(window, { __air: (a: Partial<Air>) => setAir((o) => ({ ...o, ...a })), __setScene: setScene, __again: () => setTurn((n) => n + 1) });
  }, []);
  const Scene = SCENES[scene] ?? SCENES.street!;
  return (
    <div style={{ position: "fixed", inset: 0, background: "#fbc4a8" }}>
      <Canvas
        dpr={1}
        shadows="percentage"
        gl={{ antialias: false, alpha: false, preserveDrawingBuffer: true }}
        camera={{ position: [0, 5, 18], fov: 55, near: 0.35, far: 6500 }}
      >
        <fog attach="fog" args={["#fbc4a8", 130, num("fog", 4200)]} />
        <Daylight air={air} wet={Math.max(air.rain, num("wet", 0))} />
        <InkSky radius={5000} cover={Math.max(air.cloud, air.rain, air.snow, air.mist)} />
        <Scene key={turn} air={air} />
        <Rig />
        <Finish tier={(ask.get("tier") as "high") ?? "high"} />
      </Canvas>
    </div>
  );
}
void bendState;
fetch("/repo/qa/ink/lab/shot.js").then((r) => r.text()).then((t) => (0, eval)(t));
/** ?page=garage&id=prism or ?page=house opens one screen of the game without loading the city behind it. */
const TOWERS = ask.get("page") === "find" ? parcels().map((l) => ({ x: l.x + 76, z: l.z + 56, w: l.width, d: l.depth, h: l.floors * 4.2 })) : [];
const PAGES: Record<string, () => React.ReactNode> = {
  garage: () => <GarageScreen initialCar="cm1" initialGarage={ask.get("id") ?? "northstar"} onStart={() => {}} back={() => {}} />,
  find: () => <DiscoveryScreen city="islamabad" kind={num("kind", 0)} title={["Margalla Observatory", "Saidpur Computing Museum", "Hill Vault"][num("kind", 0)]!} towers={TOWERS} back={() => {}} />,
  house: () => <FlatScreen city="islamabad" person={ask.get("person") ?? ""} back={() => {}} />,
};
const Page = PAGES[ask.get("page") ?? ""];
if (Page) {
  // A picture can only be copied from a canvas that keeps it.
  const open = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, o?: object) => unknown;
  Object.assign(HTMLCanvasElement.prototype, { getContext(this: HTMLCanvasElement, kind: string, o?: object) { return open.call(this, kind, kind === "webgl2" ? { ...o, preserveDrawingBuffer: true } : o); } });
}
createRoot(document.getElementById("root")!).render(Page ? <Page /> : <Lab />);
