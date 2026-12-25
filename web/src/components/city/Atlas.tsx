import { memo, useEffect, useMemo, useRef, useState } from "react";
import { INK, SHEET, roadPaint, roofOn } from "@/lib/city/cartography";
import { LABEL, PALACE, palace, sketches } from "@/lib/city/genesis/chart";
import { HILL, awayFrom, residenceAt } from "@/lib/city/genesis/homes";
import { streets } from "@/lib/city/junctions";
import { shores } from "@/lib/city/sound";
import type { RoadGraph } from "@/game/world/RoadGraph";
import type { Life } from "./Post";
import type { Place } from "@/game/directions";
import { address, nameOf } from "@/game/directions";
import type { PositionedBuilding } from "@/lib/types";
import { snapToDrivingLane } from "@/game/world/RoadGraph";

/** From this zoom on, streets and buildings are drawn again as sharp shapes over the picture. */
const NEAR = 3.4,
  NAMES = 9,
  /** Homes on the hill stand far apart, so their names fit sooner. */
  TITLES = 5.5,
  MOST = 16;
const NAMED = [
  ...shores.map((s) => ({ name: s.name, x: s.x, z: s.z + (s.name === "Meridian" ? 136 : 264), water: false })),
  { name: HILL.name, ...LABEL, water: false },
  { name: "Lake Azure", x: -920, z: -2190, water: true },
  { name: "Calder range", x: -1200, z: -3130, water: false },
  { name: "Juniper Rise", x: 260, z: -1550, water: false },
  { name: "Northstar Sound", x: 330, z: 1690, water: true },
  { name: "Saffron Marina", x: 1700, z: -840, water: true },
];

const crowns = (list: [string, string][]) => list.map(([paint, d]) => <path key={paint} d={d} fill={paint} strokeWidth="2" paintOrder="stroke" />);
/** The city in lines instead of dots, in the units of the world. Nothing here depends on where you look. */
const Survey = memo(function Survey({ buildings }: { buildings: PositionedBuilding[] }) {
  const roads = useMemo(
    () =>
      streets().streets.map((r) => ({
        id: r.id,
        d: "M" + r.pts.map((p) => p[0].toFixed(1) + " " + p[2].toFixed(1)).join("L"),
        paint: roadPaint(r.id, r.hw * 2, r.surface),
        lane: r.hw >= 9 && r.surface !== "dirt" && !r.id.startsWith("pier"),
      })),
    [],
  );
  const homes = useMemo(
    () => buildings.map((b) => ({ b, ...roofOn(b.architecture, b.floors, b.x, b.z) })).sort((a, c) => a.b.z + a.b.depth / 2 - c.b.z - c.b.depth / 2),
    [buildings],
  );
  // Paving under every plot, and the shadow each building throws to the south-east.
  const ground = useMemo(() => {
    let paving = "",
      shade = "";
    for (const { b, lift } of homes) {
      const w = b.width / 2 - 0.6,
        d = b.depth / 2 - 0.6,
        sx = lift * 0.62,
        sz = lift * 0.36;
      paving += `M${b.x - w - 9} ${b.z - d - 11}h${w * 2 + 18}v${d * 2 + 22}h${-w * 2 - 18}Z`;
      shade += `M${b.x - w} ${b.z + d}l${sx} ${sz}h${w * 2}v${-d * 2}l${-sx} ${-sz}Z`;
    }
    return { paving, shade };
  }, [homes]);
  return (
    <>
      <path d={ground.paving} fill="#d9b27e" />
      <path d={ground.shade} fill={INK} fillOpacity=".42" />
      <defs>
        <pattern id="map-panes" width="5.4" height="6.5" patternUnits="userSpaceOnUse">
          <path d="M0 0V6.5M0 0H5.4" stroke={INK} strokeWidth="1.5" strokeOpacity=".62" />
        </pattern>
      </defs>
      <g fill="none" strokeLinejoin="round" strokeLinecap="square">
        {roads.map((r) => (
          <path key={r.id} d={r.d} stroke={INK} strokeWidth={r.paint[0]} />
        ))}
        {roads.map((r) => (
          <path key={r.id} d={r.d} stroke={r.paint[2]} strokeWidth={r.paint[1]} />
        ))}
        {roads.map((r) => r.lane && <path key={r.id} d={r.d} stroke="#fff6dc" strokeWidth="1.8" strokeDasharray="13 10" strokeLinecap="butt" />)}
      </g>
      {sketches().map((h) => (
        <g key={h.home.key} stroke={INK} strokeWidth="1.1" strokeLinejoin="round">
          <path d={h.plot} fill="#a7a44a" />
          <path d={h.court} fill="#e9cf9b" stroke="none" />
          <path d={h.shade} fill={INK} fillOpacity=".42" stroke="none" />
          {crowns(h.behind)}
          {h.blocks.map((b, i) => (
            <g key={i}>
              <path d={b.walls} fill={h.wall} />
              <path d={b.roof} fill={h.paint} />
            </g>
          ))}
          {crowns(h.before)}
        </g>
      ))}
      <g stroke={INK} strokeWidth="1.1" strokeLinejoin="round">
        {homes.map(({ b, paint, wall, lift }) => {
          const w = b.width - 1.2,
            d = b.depth - 1.2,
            x = b.x - w / 2,
            foot = b.z + d / 2;
          return (
            <g key={b.id}>
              <path d={`M${x} ${foot}h${w}v${-lift}h${-w}Z`} fill={wall} />
              <path d={`M${x} ${foot}h${w}v${-lift}h${-w}Z`} fill="url(#map-panes)" />
              <path d={`M${x} ${foot - lift}h${w}v${-d}h${-w}Z`} fill={paint} />
              <path d={`M${x + 2.4} ${foot - lift - 2.4}h${w - 4.8}v${4.8 - d}h${4.8 - w}Z`} fill="none" strokeWidth=".7" strokeOpacity=".6" />
            </g>
          );
        })}
      </g>
    </>
  );
});

export type LivePlayer = {
  id: string;
  x: number;
  z: number;
  yaw?: number;
  mode?: number;
  color: string;
  name: string;
};

export function Atlas({
  graph,
  l,
  buildings,
  homes,
  places,
  otherPlayers = [],
  pick,
  select,
  target,
  route,
  air,
}: {
  graph: RoadGraph;
  l: Life;
  buildings: PositionedBuilding[];
  homes: PositionedBuilding[];
  places: Place[];
  otherPlayers?: LivePlayer[];
  pick: Place | null;
  select: (p: Place & { peerId?: string }) => void;
  target: Place | null;
  route: string[];
  air: boolean;
}) {
  const drag = useRef<number[]>([]);
  const [size, resize] = useState(() => Math.max(innerHeight, innerWidth)),
    [zoom, set] = useState(1),
    [pan, move] = useState([0, 0]);
  useEffect(() => {
    const fit = () => resize(Math.max(innerHeight, innerWidth));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const scale = size / SHEET.side,
    middle = SHEET.z + SHEET.side / 2;
  const pos = (p: { x: number; z: number }) => ({
    left: size / 2 + p.x * scale * zoom + pan[0]!,
    top: size / 2 + (p.z - middle) * scale * zoom + pan[1]!,
  });
  function focus(p: Place | Life["p"], z: number) {
    set(z);
    move([-p.x * scale * z, -(p.z - middle) * scale * z]);
  }
  useEffect(() => {
    if (!pick) return;
    const start = performance.now(),
      end = Math.max(zoom, pick.building?.home ? 6 : 4);
    let id = 0;
    function animate(now: number) {
      const f = 1 - Math.pow(1 - Math.min(1, (now - start) / 290), 3);
      if (!pick || drag.current.length) return;
      set(zoom + (end - zoom) * f);
      move([
        pan[0]! * (1 - f) - pick.x * scale * end * f,
        pan[1]! * (1 - f) - (pick.z - middle) * scale * end * f,
      ]);
      if (f < 1) id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
    // Capture the starting view once per selection, never restart on animation frames.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, scale]);
  const change = (v: number, x = 0, y = 0) => {
    const z = Math.min(MOST, Math.max(0.72, v));
    move([x + ((pan[0]! - x) * z) / zoom, y + ((pan[1]! - y) * z) / zoom]);
    set(z);
  };
  // Routes end at a gate, but the sign of the palace stands on the palace.
  const seat = (p: Place) => pos(p.palace && palace ? palace : p);
  const groups = new Map<string, Place[]>();
  // The palace keeps its own sign at every zoom. A pin too close to it waits behind it until you zoom in.
  const royal = places.find((p) => p.palace), crown = royal && seat(royal);
  if (royal) groups.set("palace", [royal]);
  for (const p of places) {
    if (p === royal) continue;
    const { left, top } = pos(p),
      key = crown && Math.abs(crown.left - left) < 36 && Math.abs(crown.top - top) < 30 ? "palace" : Math.floor(left / 38) + ":" + Math.floor(top / 38);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }
  const pins = Array.from(groups.values(), (group) => seat(group[0]!));
  const path = (air && target ? [l.p, target] : route.map((id) => graph.nodes.get(id)!))
    .map((p) => {
      const { left, top } = pos(p);
      return left + "," + top;
    })
    .join(" ");
  const place = `translate(${size / 2 + pan[0]!} ${size / 2 + pan[1]!}) scale(${scale * zoom}) translate(0 ${-middle})`;
  return (
    <main>
      <div
        className="roadpaper"
        style={{ width: size, height: size }}
        onPointerCancel={() => (drag.current = [])}
        onWheel={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          change(zoom * Math.exp(-e.deltaY * 0.0016), e.clientX - r.left - size / 2, e.clientY - r.top - size / 2);
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          drag.current = [e.clientX, e.clientY, ...pan];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.buttons && drag.current.length) {
            const [x, y, a, b] = drag.current as [number, number, number, number];
            move([a + e.clientX - x, b + e.clientY - y]);
          }
        }}
        onPointerUp={(e) => {
          const [cx, cy] = drag.current;
          drag.current = [];
          if (cx === undefined || cy === undefined || Math.hypot(cx - e.clientX, cy - e.clientY) > 5) return;
          const r = e.currentTarget.getBoundingClientRect(),
            x = (e.clientX - r.left - size / 2 - pan[0]!) / scale / zoom,
            z = (e.clientY - r.top - size / 2 - pan[1]!) / scale / zoom + middle;
          // Roofs are drawn higher up than the plot they stand on. The nearest one in front wins.
          let b: PositionedBuilding | undefined;
          for (const c of buildings)
            if (Math.abs(x - c.x) < c.width / 2 + 2 && z < c.z + c.depth / 2 + 2 && z > c.z - c.depth / 2 - 2 - roofOn(c.architecture, c.floors, c.x, c.z).lift && (!b || c.z > b.z)) b = c;
          b ??= homes.find((h) => awayFrom(h, x, z) < 3);
          if (b) select(address(b));
          else select({ ...snapToDrivingLane(graph, x, z), name: "Road pin" });
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SHEET.large}
          alt=""
          draggable={false}
          style={{ width: size, height: size, transform: `translate(${pan[0]}px,${pan[1]}px) scale(${zoom})` }}
        />
        <svg width={size} height={size} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {zoom > NEAR && (
            <g transform={place}>
              <Survey buildings={buildings} />
            </g>
          )}
          {zoom > NAMES &&
            buildings.map((b) => {
              const { left, top } = pos({ x: b.x, z: b.z - roofOn(b.architecture, b.floors, b.x, b.z).lift });
              if (left < -60 || left > size + 60 || top < -30 || top > size + 30) return null;
              const { name } = address(b),
                fit = ((b.width - 3) * scale * zoom) / (name.length * 0.5);
              return (
                <text key={b.id} className="home" x={left} y={top + 4} textAnchor="middle" fontSize={Math.max(8.5, Math.min(15, fit))}>
                  {name}
                </text>
              );
            })}
          {zoom > TITLES &&
            homes.map((b) => {
              const { left, top: seat } = pos(b),
                big = Math.min(17, 7.5 + zoom * 0.7),
                // The palace has its sign in the middle, so its name goes below that.
                top = b.home === palace?.key ? seat + 30 : seat;
              return (
                <g key={b.id} className="villa" textAnchor="middle">
                  <text x={left} y={top + 3} fontSize={big}>
                    {residenceAt(b)?.title}
                  </text>
                  <text className="home" x={left} y={top + big + 3} fontSize={big * 0.82}>
                    {nameOf(b)}
                  </text>
                </g>
              );
            })}
          {[10, 5.5].map((w) => (
            <polyline key={w} points={path} fill="none" stroke={w === 10 ? INK : "#cf4b32"} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {zoom < 8 &&
            NAMED.map((s) => {
              const { left, top } = pos(s);
              // Slide the name up or down until no pin sits on it.
              const clear = [0, 24, -24, 44, -44].find((o) => !pins.some((p) => Math.abs(p.left - left) < 26 + s.name.length * 4.6 && Math.abs(p.top - (top + o - 5)) < 22)) ?? 0;
              return (
                <text key={s.name} className={s.water ? "water" : undefined} x={left} y={top + clear} textAnchor="middle" fontSize={Math.min(26, 16 + zoom * 2.4)}>
                  {s.name}
                </text>
              );
            })}
        </svg>
        {Array.from(groups.values()).map((group) => {
          const p = group[0]!;
          return (
            <button
              key={p.name}
              className={p.garage ? "dot garage" : p.pad ? "dot pad" : p.palace ? "dot palace" : "dot"}
              style={seat(p)}
              title={group.map((a) => a.name).join(" / ")}
              onClick={() => (group.length > 1 && zoom < MOST ? focus(p, Math.min(MOST, zoom * 3)) : select(p))}
            >
              {p.palace ? (
                <svg viewBox="-17 -27 34 28" aria-hidden="true">
                  {PALACE.map(([paint, d]) => <path key={paint} d={d} fill={paint} />)}
                </svg>
              ) : group.length > 1 ? (
                group.length
              ) : p.garage ? (
                "G"
              ) : p.pad ? (
                "H"
              ) : (
                "◆"
              )}
            </button>
          );
        })}
        {!target && l.cue && (
          <strong className="dot" style={pos(l.cue.point)}>
            ♫
          </strong>
        )}
        {target && (
          <strong className="dot" style={pos(target)}>
            ◎
          </strong>
        )}
        {!target && !l.cue && l.target >= 0 && places[l.target] && (
          <strong className="dot" style={pos(places[l.target]!)}>
            ★
          </strong>
        )}
        {pick && (
          <strong className="dot" style={pos(pick)}>
            ◎
          </strong>
        )}
        {otherPlayers.map((p) => (
          <button
            key={"peer-" + p.id}
            className="dot peer"
            style={{ ...pos(p), background: p.color }}
            title={`${p.name} (live player)`}
            onClick={() => select({ x: p.x, z: p.z, name: p.name, peerId: p.id })}
          >
            <i style={p.yaw != null && p.mode !== 1 ? { rotate: -p.yaw + "rad" } : undefined}>
              {p.mode === 1 ? "●" : p.mode === 2 ? "✦" : "▲"}
            </i>
            <em>{p.name}</em>
          </button>
        ))}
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
        <button data-map-action="1" aria-label="Zoom out" onClick={() => change(zoom / 1.5)}>
          −
        </button>
        <button
          data-map-action="1"
          onClick={() => {
            set(1);
            move([0, 0]);
          }}
        >
          Whole map
        </button>
        <button data-map-action="1" aria-label="Zoom in" onClick={() => change(zoom * 1.5)}>
          +
        </button>
        <button data-map-action="1" onClick={() => focus(l.p, 6)}>Find me</button>
        <span>Click a building or road, then press Enter to navigate</span>
      </footer>
    </main>
  );
}
