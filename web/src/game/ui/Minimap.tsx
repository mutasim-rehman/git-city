"use client";

import { drawChart } from "@/components/city/cartography";
import type { PositionedBuilding } from "@/lib/types";
import * as React from "react";
import type { RoadGraph, RoadNodeId } from "../world/RoadGraph";
import type { LayoutRect } from "@/lib/city/layout";

type Props = {
  graph: RoadGraph;air?:boolean;
  buildings?: PositionedBuilding[];
  playerXZ: { x: number; z: number } | null;
  playerYaw?: number | null;
  playerColor?: string;
  otherPlayers?: Array<{ id: string; x: number; z: number; color: string; name: string }>;
  speed?:number;
  walking?:boolean;
  destinationXZ: { x: number; z: number } | null;
  route: RoadNodeId[];
  sectors?: Array<{ id: number; rect: LayoutRect }>;
  park?: LayoutRect | null;
  lake?: LayoutRect | null;
  mask?:number;
  size?: number;
};

function project(
  bounds: LayoutRect,
  x: number,
  z: number,
  size: number,
): { x: number; y: number } {
  const pad = 12;
  const w = bounds.maxX - bounds.minX || 1;
  const d = bounds.maxZ - bounds.minZ || 1;
  const s = Math.min((size - pad * 2) / w, (size - pad * 2) / d);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  return {
    x: size / 2 + (x - cx) * s,
    y: size / 2 + (z - cz) * s,
  };
}

function rectToSvg(
  bounds: LayoutRect,
  rect: LayoutRect,
  size: number,
): { x: number; y: number; width: number; height: number } {
  const tl = project(bounds, rect.minX, rect.minZ, size);
  const br = project(bounds, rect.maxX, rect.maxZ, size);
  return {
    x: Math.min(tl.x, br.x),
    y: Math.min(tl.y, br.y),
    width: Math.abs(br.x - tl.x),
    height: Math.abs(br.y - tl.y),
  };
}

export function Minimap({
  mask,graph,air,buildings,
  playerXZ,
  playerYaw = null,
  playerColor = "rgba(236,72,153,0.95)",
  otherPlayers = [],
  destinationXZ, speed=0, walking=false,
  route,
  sectors = [],
  park = null,
  lake = null,
  size = 180,
}: Props) {
  const bounds = React.useMemo(()=>air?{minX:-4350,maxX:4350,minZ:-4350,maxZ:4350}:graph.bounds,[air,graph]);
  const follow=!!playerXZ&&mask!==undefined
  const regional=mask!==undefined;
  const chart=React.useMemo(()=>{
    if(!regional || !buildings)return null;
    const c=document.createElement("canvas");
    c.width=c.height=2048;
    const ctx=c.getContext("2d")!;
    ctx.scale(.25,.25);
    ctx.translate(4096,4096);
    drawChart(ctx,graph,buildings,true);
    return c;
  },[graph,buildings,regional]);
  const paper=React.useRef<HTMLCanvasElement>(null);
  const routePoints = React.useMemo(() => {
    if (!route.length) return "";
    const pts = route
      .map((id) => graph.nodes.get(id))
      .filter(Boolean)
      .map((n) => project(bounds, n!.x, n!.z, size))
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    return pts.join(" ");
  }, [route, graph, size, bounds]);

  const playerP = playerXZ ? project(bounds, playerXZ.x, playerXZ.z, size) : null;
  const destP = destinationXZ
    ? project(bounds, destinationXZ.x, destinationXZ.z, size)
    : null;
  const remotePoints = React.useMemo(() => {
    return otherPlayers.map((p) => ({
      ...p,
      pt: project(bounds, p.x, p.z, size),
    }));
  }, [bounds, otherPlayers, size]);

  const zoom=follow?(air?3:walking?15:12-Math.min(6,Math.abs(speed)*.27)):1
  const frame= size/zoom
  const px=playerXZ?.x, pz=playerXZ?.z;
  React.useLayoutEffect(()=>{
    if(!chart||px===undefined||pz===undefined||!paper.current)return;
    const ctx=paper.current.getContext("2d")!;
    const metres=Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ)*frame/(size-24);
    const source=metres*.25;
    ctx.fillStyle="#234657";
    ctx.fillRect(0,0,size*2,size*2);
    ctx.drawImage(chart,1024+.25*px-source/2,1024+.25*pz-source/2,source,source,0,0,size*2,size*2);
  },[px,pz,chart,bounds,frame,size]);
  // At street scale nearby stops fall underneath the player glyph.
  // Keep a bearing cue in view for both near and off-screen targets.
  const bearing = follow && playerP && destP
    ? Math.atan2(destP.y-playerP.y,destP.x-playerP.x) : null;
  const range = playerP && destP ? Math.hypot(destP.y-playerP.y,destP.x-playerP.x)*zoom : 0;
  const playerArrow = React.useMemo(() => {
    if (!playerP || playerYaw == null) return "";
    const heading = playerYaw - Math.PI;
    const tipX = playerP.x + Math.sin(heading) * 14;
    const tipY = playerP.y + Math.cos(heading) * 14;
    const leftX = playerP.x + Math.sin(heading + 2.45) * 10;
    const leftY = playerP.y + Math.cos(heading + 2.45) * 10;
    const rightX = playerP.x + Math.sin(heading - 2.45) * 10;
    const rightY = playerP.y + Math.cos(heading - 2.45) * 10;
    return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${leftX.toFixed(1)},${leftY.toFixed(1)} ${rightX.toFixed(1)},${rightY.toFixed(1)}`;
  }, [playerP, playerYaw]);

  return (
    <div
      className="pointer-events-none select-none"
      style={{ width: size, height: size, position:"relative",overflow:"hidden" }}
      aria-label="Minimap"
    >
      {chart&&follow&&<canvas ref={paper} width={size*2} height={size*2}
        style={{position:"absolute",inset:0,width:size,height:size}}/>}
      <svg
        style={{position:"relative"}}
        width={size}
        height={size}
        viewBox={follow&&playerP?`${playerP.x-frame/2} ${playerP.y-frame/2} ${frame} ${frame}`:`0 0 ${size} ${size}`}
        className="overflow-hidden"
      >
        <g>
        {(!chart||!follow)&&<>
        <rect
          x={0}
          y={0}
          width={size - 4}
          height={size - 4}
          rx={8}
          fill="rgba(0,0,0,0.55)"
          stroke="rgba(168,85,247,0.4)"
          strokeWidth={2}
        />


        {lake && (
          <rect
            {...rectToSvg(bounds, lake, size)}
            fill="rgba(56,189,248,0.35)"
            stroke="rgba(14,165,233,0.5)"
            strokeWidth={1}
          />
        )}

        {park && (
          <rect
            {...rectToSvg(bounds, park, size)}
            fill="rgba(34,197,94,0.35)"
            stroke="rgba(22,163,74,0.6)"
            strokeWidth={1.5/zoom}
          />
        )}

        {sectors.map((s) => {
          const r = rectToSvg(bounds, s.rect, size);
          return (
            <rect
              key={`sector-${s.id}`}
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              fill={mask===undefined?"none":mask&(1<<s.id)?"#2c535d":"#253849"}
              stroke="rgba(148,163,184,0.2)"
              strokeWidth={0.8/zoom}
            />
          );
        })}

        {graph.segments.map((seg) => {
          const p1 = project(bounds, seg.x1, seg.z1, size);
          const p2 = project(bounds, seg.x2, seg.z2, size);
          const cls = seg.roadClass;
          const isDirt = cls === "dirt";
          const isRural = cls === "rural";
          const isHighway =
            cls === "highway" || cls === "mountain" || cls === "bridge" || seg.id.startsWith("calder") || seg.id.startsWith("span");
          const isMajor = isHighway || cls === "avenue" || cls === "arterial" || seg.kind === "arterial";
          const stroke = follow
            ? isDirt
              ? "#a68560"
              : isRural
                ? "#d4be96"
                : isHighway
                  ? "#ffd980"
                  : isMajor
                    ? "#f3e5c9"
                    : "#86a2ae"
            : isDirt
              ? "rgba(180,140,95,0.65)"
              : isHighway
                ? "#fbda8a"
                : isMajor
                  ? "rgba(251,191,36,0.55)"
                  : size > 250
                    ? "rgba(205,226,227,0.65)"
                    : "rgba(148,163,184,0.22)";
          const sw = isHighway ? 2.6 : isMajor ? 2.0 : isDirt ? 1.1 : 1;
          return (
            <line
              key={seg.id}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={stroke}
              strokeWidth={follow ? seg.width / 34 : sw}
              strokeDasharray={isDirt ? `${3 / zoom} ${2.2 / zoom}` : undefined}
              strokeLinecap="round"
            />
          );
        })}

        </>}
        {routePoints && (
          <polyline
            points={routePoints}
            fill="none"
            stroke="#ffcb65"
            strokeWidth={2.5/zoom}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {air&&playerP&&destP&&<line x1={playerP.x} y1={playerP.y} x2={destP.x} y2={destP.y} stroke="#7bffdf" strokeDasharray="3 2"/>}
        {destP && (!follow || (range >= 20 && range < size/2-10)) && (
          <g transform={`translate(${destP.x} ${destP.y}) scale(${1/zoom}) translate(${-destP.x} ${-destP.y})`}>
            <circle cx={destP.x} cy={destP.y} r={18} fill="rgba(125,211,252,0.08)" />
            <circle cx={destP.x} cy={destP.y} r={6} fill="rgba(125,211,252,0.95)" />
          </g>
        )}

        {playerP && (
          <g transform={`translate(${playerP.x} ${playerP.y}) scale(${1/zoom}) translate(${-playerP.x} ${-playerP.y})`}>
            {playerArrow && (
              <polygon
                points={playerArrow}
                fill="#95ffea"
                stroke="rgba(15,23,42,0.9)"
                strokeWidth={1.9}
                strokeLinejoin="round"
              />
            )}
            <circle cx={playerP.x} cy={playerP.y} r={2.4} fill={playerColor} />
            <circle cx={playerP.x} cy={playerP.y} r={11} fill="rgba(255,246,212,0.09)" />
          </g>
        )}

        {bearing !== null && playerP && (range < 20 || range >= size/2-10) && (
          <g transform={`translate(${playerP.x} ${playerP.y}) rotate(${bearing*180/Math.PI}) scale(${1/zoom})`}>
            <path transform={`translate(${range<20 ? 21 : size/2-13} 0)`}
              d="M 8 0 L -6 -7 L -3 0 L -6 7 Z" fill="#ffcf69" stroke="#102930" strokeWidth={1.6}/>
          </g>
        )}
        {remotePoints.map((p) => (
          <g key={`other-${p.id}`}>
            <circle cx={p.pt.x} cy={p.pt.y} r={4.5/zoom} fill={p.color} />
          </g>
        ))}
        </g>
        {follow&&playerP&&<text x={playerP.x} y={playerP.y-frame*.39} fontSize={12/zoom} textAnchor="middle" fill="white" stroke="#122631" paintOrder="stroke" strokeWidth={3/zoom}>N</text>}
      </svg>
    </div>
  );
}
