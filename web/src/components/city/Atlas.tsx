import { useEffect, useRef, useState } from "react";
import { land, surface } from "@/lib/city/relief";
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
  const [size, resize] = useState(() =>
      Math.max(innerHeight, innerWidth),
    ),
    [zoom, set] = useState(1),
    [pan, move] = useState([0, 0]);
  useEffect(() => {
    const fit = () => resize(Math.max(innerHeight, innerWidth));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const scale = size / 6400;
  const pos = (p: { x: number; z: number }) => ({
    left: size / 2 + p.x * scale * zoom + pan[0],
    top: size / 2 + (p.z + 560) * scale * zoom + pan[1],
  });
  function focus(p: Place | Life["p"], z: number) {
    set(z);
    move([-p.x * scale * z, -(p.z + 560) * scale * z]);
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
        pan[1] * (1 - f) - (pick.z + 560) * scale * end * f,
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
      g.drawImage(cached, 0, 0);
      return;
    }

    const n = c.width / 4;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i / n - 0.5) * 6400,
          z = (j / n - 0.5) * 6400 - 560,
          h = land(x, z),
          d = h - surface(x, z);
        g.fillStyle =
          d < 0
            ? d < -25
              ? "#397787"
              : d < -10
                ? "#50969b"
                : "#79b7ac"
            : d < 4
              ? "#f2d79b"
              : h > 380
                ? "#e8e2cb"
                : h > 200
                  ? "#9cac8e"
                  : h > 80
                    ? "#71937b"
                    : "#a4ba87";
        g.fillRect(i * 4, j * 4, 4, 4);
        if (h > 40 && h % 42 < 5) {
          g.fillStyle = "#335b4738";
          g.fillRect(i * 4, j * 4, 4, 4);
        }
      }
    g.scale(c.width / 6400, c.width / 6400);
    g.translate(3200, 3760);
    for (const s of shores) {
      g.fillStyle = s.color + "92";
      g.fillRect(s.x - s.n * s.w, s.z - 420, s.n * s.w * 2, 840);
      g.setLineDash([22, 12]);
      g.strokeStyle = "#68563b";
      g.lineWidth = 5;
      g.strokeRect(s.x - s.n * s.w, s.z - 420, s.n * s.w * 2, 840);
      g.setLineDash([]);
    }
    g.fillStyle = "#578363";
    g.fillRect(-144, -315, 288, 630);
    g.fillStyle = "#273a4080";
    for (const b of buildings)
      g.fillRect(b.x - b.width / 2, b.z - b.depth / 2, b.width, b.depth);
    for (const road of graph.segments) {
      g.beginPath();
      g.moveTo(road.x1, road.z1);
      g.lineTo(road.x2, road.z2);
      const cls = road.roadClass;
      const isHighway =
        cls === "highway" || cls === "mountain" || cls === "bridge" || /^(calder|span|ringway)/.test(road.id);
      const isArterial = cls === "arterial" || cls === "avenue";
      const isRural = cls === "rural";
      const isDirt = cls === "dirt";
      if (isDirt) {
        g.setLineDash([14, 10]);
        g.lineWidth = 8;
        g.strokeStyle = "#8a6845";
        g.stroke();
        g.setLineDash([]);
      } else if (isRural) {
        g.lineWidth = 14;
        g.strokeStyle = "#6c5d4c";
        g.stroke();
        g.lineWidth = 9;
        g.strokeStyle = "#e8d2a6";
        g.stroke();
      } else if (isHighway) {
        g.lineWidth = 24;
        g.strokeStyle = "#786450";
        g.stroke();
        g.lineWidth = 15;
        g.strokeStyle = "#ffdc89";
        g.stroke();
      } else if (isArterial) {
        g.lineWidth = 15;
        g.strokeStyle = "#7b6d5a";
        g.stroke();
        g.lineWidth = 10;
        g.strokeStyle = "#fff1c7";
        g.stroke();
      } else {
        g.lineWidth = 9;
        g.strokeStyle = "#fff6de";
        g.stroke();
      }
    }

    g.strokeStyle = "#007e77";
    g.lineWidth = 25;
    g.beginPath();
    g.moveTo(11, -200);
    g.lineTo(11, -895);
    g.stroke();
    const copy = document.createElement("canvas");
    copy.width = c.width;
    copy.height = c.height;
    copy.getContext("2d")!.drawImage(c, 0, 0);
    cache.set(graph, copy);
  }, [graph, buildings]);
  const change = (v: number, x = 0, y = 0) => {
    const z = Math.min(24, Math.max(0.55, v));
    move([x + ((pan[0] - x) * z) / zoom, y + ((pan[1] - y) * z) / zoom]);
    set(z);
  };
  const groups = new Map<string, Place[]>();
  for (const p of places) {
    const { left, top } = pos(p),
      key = Math.floor(left / 38) + ":" + Math.floor(top / 38);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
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
        className="roadpaper"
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
            z = (e.clientY - r.top - size / 2 - pan[1]) / scale / zoom - 560;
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
              pan[1] +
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
                z: s.z + (s.name === "Meridian" ? 136 : 264),
              })),
              { name: "Lake Azure", x: -900, z: -2190 },
              { name: "C A L D E R", x: -1200, z: -3130 },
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
                  fontSize={Math.min(18, 11 + zoom * 2)}
                  fill="#18333b"
                  stroke="#eee6cf"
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
        {Array.from(groups.values()).map((group) => {
          const p = group[0];
          return (
            <button
              key={p.name}
              className="dot"
              style={pos(p)}
              title={group.map((a) => a.name).join(" / ")}
              onClick={() =>
                group.length > 1 && zoom < 24
                  ? focus(p, Math.min(24, zoom * 3))
                  : select(p)
              }
            >
              {group.length > 1 ? group.length : p.pad ? "H" : "◆"}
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
        <button onClick={() => change(zoom / 1.5)}>−</button>
        <button
          onClick={() => {
            set(1);
            move([0, 0]);
          }}
        >
          N ↑
        </button>
        <button onClick={() => change(zoom * 1.5)}>+</button>
        <button onClick={() => focus(l.p, 6)}>Locate me</button>　Click a
        building or pin a road
      </footer>
    </main>
  );
}
