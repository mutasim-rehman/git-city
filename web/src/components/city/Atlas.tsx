import { useEffect, useRef, useState } from "react";
import { drawChart } from "./cartography";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";

const symbol = new Map(WORLD_DESTINATIONS.map(d => [d.shortName, {
  hospital:"+", cinema:"▶", petrol:"F", village:"⌂", workshop:"W", school:"S",
  railway:"R", construction:"▤", bazaar:"B", civic_precinct:"C", diner:"D",
  markaz:"M", night_market:"☾", farmstead:"♧", park_pavilion:"P"
}[d.archetype]]));
const chartSize=()=>Math.min(innerHeight*1.55,innerWidth*1.63);
import { shores } from "@/lib/city/sound";

import type { RoadGraph } from "@/game/world/RoadGraph";
import type { Life } from "./Post";

import type { Place } from "@/game/directions";
import { address } from "@/game/directions";
import type { PositionedBuilding } from "@/lib/types";
import { snapToDrivingLane } from "@/game/world/RoadGraph";
const cache = new WeakMap<RoadGraph, HTMLCanvasElement>();
export function Atlas({
  graph,
  l,
  buildings,
  places,
  pick,
  select,
  target,
  route,
  air,
}: {
  graph: RoadGraph;
  l: Life;
  buildings: PositionedBuilding[];
  places: Place[];
  pick: Place | null;
  select: (p: Place) => void;
  target: Place | null;
  route: string[];
  air: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[]>([]);
  const [size, resize] = useState(chartSize),
    [zoom, set] = useState(1),
    [pan, move] = useState([0, 0]);
  useEffect(() => {
    const fit = () => resize(chartSize());
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const scale = size / 8192;
  const pos = (p: { x: number; z: number }) => ({
    left: size / 2 + p.x * scale * zoom + pan[0],
    top: size / 2 + (p.z + 780) * scale * zoom + pan[1],
  });
  function focus(p: Place | Life["p"], z: number) {
    set(z);
    move([-p.x * scale * z, -(p.z + 780) * scale * z]);
  }
  useEffect(() => {
    if (!pick) return;
    const start = performance.now(),
      end = Math.max(zoom, 4);
    let id = 0;
    function animate(now: number) {
      const f = 1 - Math.pow(1 - Math.min(1, (now - start) / 290), 3);
      if (!pick || drag.current.length) return;
      set(zoom + (end - zoom) * f);
      move([
        pan[0] * (1 - f) - pick.x * scale * end * f,
        pan[1] * (1 - f) - (pick.z + 780) * scale * end * f,
      ]);
      if (f < 1) id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
    // Capture the starting view once per selection, never restart on animation frames.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, scale]);
  useEffect(() => {
    const c = canvas.current!,
      g = c.getContext("2d")!;
    const cached = cache.get(graph);
    if (cached) {
      if (cached!==c)g.drawImage(cached, 0, 0);
      return;
    }

    g.save();
    g.scale(c.width/8192,c.width/8192);
    g.translate(4096,4096);
    drawChart(g,graph,buildings);
    g.restore();
    cache.set(graph,c);
  }, [graph, buildings]);
  const change = (v: number, x = 0, y = 0) => {
    const z = Math.min(24, Math.max(0.85, v));
    move([x + ((pan[0] - x) * z) / zoom, y + ((pan[1] - y) * z) / zoom]);
    set(z);
  };
  const groups:Place[][] = [];
  for (const p of places) {
    if(zoom<1.45 && (air ? !p.pad : p.pad || !symbol.has(p.name.split(" · ")[0]))) continue;
    const group=groups.find(([q])=>Math.hypot(q.x-p.x,q.z-p.z)*scale*zoom < (zoom<1.45?22:31));
    if(group)group.push(p);
    else groups.push([p]);
  }
  const path = (
    air && target ? [l.p, target] : route.map((id) => graph.nodes.get(id)!)
  )
    .map((p) => {
      const { left, top } = pos(p);
      return left + "," + top;
    })
    .join(" ");
  return (
    <main>
      <div
        className={"roadpaper"+(zoom<1.45?" overview":"")}
        style={{ width: size, height: size }}
        onPointerCancel={() => (drag.current = [])}
        onWheel={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          change(
            zoom * Math.exp(-e.deltaY * 0.0016),
            e.clientX - r.left - size / 2,
            e.clientY - r.top - size / 2,
          );
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          drag.current = [e.clientX, e.clientY, ...pan];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.buttons && drag.current.length) {
            const [x, y, a, b] = drag.current;
            move([a + e.clientX - x, b + e.clientY - y]);
          }
        }}
        onPointerUp={(e) => {
          const [cx, cy] = drag.current;
          drag.current = [];
          if (
            cx === undefined ||
            Math.hypot(cx - e.clientX, cy - e.clientY) > 5
          )
            return;
          const r = e.currentTarget.getBoundingClientRect(),
            x = (e.clientX - r.left - size / 2 - pan[0]) / scale / zoom,
            z = (e.clientY - r.top - size / 2 - pan[1]) / scale / zoom - 780;
          const b = buildings.find(
            (b) =>
              Math.abs(x - b.x) < b.width / 2 + 2 &&
              Math.abs(z - b.z) < b.depth / 2 + 2,
          );
          if (b) select(address(b));
          else select({ ...snapToDrivingLane(graph, x, z), name: "Road pin" });
        }}
      >
        <canvas
          width={2400}
          height={2400}
          ref={canvas}
          style={{
            width: size,
            height: size,
            transform:
              "translate(" +
              pan[0] +
              "px," +
              (pan[1]+780*scale*zoom) +
              "px) scale(" +
              zoom +
              ")",
          }}
        />
        <svg
          width={size}
          height={size}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          {zoom > 3 &&
            buildings.map((b) => {
              const { left, top } = pos(b),
                w = b.width * scale * zoom,
                h = b.depth * scale * zoom;
              return left > -w &&
                left < size + w &&
                top > -h &&
                top < size + h ? (
                <rect
                  key={b.id}
                  x={left - w / 2}
                  y={top - h / 2}
                  width={w}
                  height={h}
                  fill="#293a42aa"
                  stroke="#d0d9cc"
                  strokeWidth=".6"
                />
              ) : null;
            })}
          {zoom < 8 &&
            [
              ...shores.map((s) => ({
                name: s.name,
                x: s.x,
                z: s.z + (s.name === "Meridian" ? 115 : s.name === "Crown Park" ? -253 : 220),
              })),
              { name: "Lake Azure", x: -900, z: -2190 },
              { name: "C A L D E R", x: -1200, z: -3130 },
              { name: "Chinar Valley", x: 2280, z: 367 },
              { name: "Orchard Road", x: -1550, z: -833 },
              { name: "Juniper Rise", x: 260, z: -1550 },
              { name: "Northstar Sound", x: 300, z: 1610 },
            ].map((s) => {
              const { left, top } = pos(s);
              return (
                <text
                  key={s.name}
                  x={left}
                  y={top}
                  textAnchor="middle"
                  fontWeight="bold"
                  fontFamily="Georgia"
                  fontSize={Math.min(18, 9 + zoom * 2)}
                  fill="#fff6df"
                  stroke="#1c303a"
                  strokeWidth="3"
                  paintOrder="stroke"
                >
                  {s.name}
                </text>
              );
            })}
          {[9, 5].map((w) => (
            <polyline
              key={w}
              points={path}
              fill="none"
              stroke={w === 9 ? "#202847" : "#ffcb65"}
              strokeWidth={w}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {groups.map((group) => {
          const p = group[0];
          return (
            <button
              key={p.name}
              className="dot"
              aria-label={group.map(a=>a.name).join(", ")}
              style={pos(p)}
              title={group.map((a) => a.name).join(" / ")}
              onClick={() =>
                group.length > 1 && zoom < 24
                  ? focus(p, Math.min(24, zoom * 3))
                  : select(p)
              }
            >
              {group.length > 1 ? group.length : p.pad ? "H" : symbol.get(p.name.split(" · ")[0]) ?? "◆"}
            </button>
          );
        })}
        {!target&&l.cue&&<strong className="dot" style={{...pos(l.cue.point),background:"#ffbb53",color:"#122938",pointerEvents:"none"}}>♫</strong>}
        {target && <strong className="dot" style={{...pos(target),background:'#ffcb65',color:'#172433',pointerEvents:'none'}}>◎</strong>}
        {!target && !l.cue && l.target>=0 && places[l.target] && <strong className="dot" style={{...pos(places[l.target]),background:"#ffcb65",color:"#172433",pointerEvents:"none"}}>★</strong>}
        {pick && (
          <strong className="dot" style={pos(pick)}>
            ◎
          </strong>
        )}
        <span className="dot" style={{ ...pos(l.p), rotate: -l.p.yaw + "rad" }}>
          ▲
        </span>
        {l.foot && (
          <b className="dot" style={pos(l.park)}>
            P
          </b>
        )}
      </div>
      <footer>
        <button aria-label="Zoom out" onClick={() => change(zoom / 1.5)}>−</button>
        <button
          onClick={() => {
            set(1);
            move([0, 0]);
          }}
        >
          N ↑
        </button>
        <button aria-label="Zoom in" onClick={() => change(zoom * 1.5)}>+</button>
        <button onClick={() => focus(l.p, 6)}>Locate me</button>　Click a
        building or pin a road
      </footer>
    </main>
  );
}
