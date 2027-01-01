"use client";

import { SHEET, roadPaint } from "@/lib/city/cartography";
import { PALACE, palace, sketches } from "@/lib/city/genesis/chart";
import { GARAGES } from "@/lib/city/garages";
import * as React from "react";
import type { RoadGraph, RoadNodeId } from "../world/RoadGraph";
import type { LayoutRect } from "@/lib/city/layout";

type Props = {
  graph: RoadGraph;air?:boolean;
  playerXZ: { x: number; z: number } | null;
  playerYaw?: number | null;
  otherPlayers?: Array<{ id: string; x: number; z: number; yaw?: number; mode?: number; color: string; name: string }>;
  speed?:number;
  walking?:boolean;
  destinationXZ: { x: number; z: number } | null;
  route: RoadNodeId[];
  raceLine?: { x: number; z: number }[];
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
): { x: number; y: number; w: number; h: number } {
  const tl = project(bounds, rect.minX, rect.minZ, size);
  const br = project(bounds, rect.maxX, rect.maxZ, size);
  return {
    x: Math.min(tl.x, br.x),
    y: Math.min(tl.y, br.y),
    w: Math.abs(br.x - tl.x),
    h: Math.abs(br.y - tl.y),
  };
}

export function Minimap({
  mask,graph,air,
  playerXZ,
  playerYaw = null,
  otherPlayers = [],
  destinationXZ, speed=0, walking=false,
  route, raceLine,
  sectors = [],
  park = null,
  lake = null,
  size = 180,
}: Props) {
  const bounds = React.useMemo(()=>air?{minX:-4350,maxX:4350,minZ:-4350,maxZ:4350}:graph.bounds,[air,graph]);
  const follow=!!playerXZ&&mask!==undefined
  // The same drawn sheet as the big map, laid under the live roads.
  const sheet = React.useMemo(() => {
    if (!graph.segments.some((r) => r.id.startsWith("calder"))) return null;
    const a = project(bounds, SHEET.x, SHEET.z, size),
      b = project(bounds, SHEET.x + SHEET.side, SHEET.z + SHEET.side, size);
    return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
  }, [bounds, graph, size]);

  const roads = React.useMemo(
    () =>
      graph.segments.map((seg) => {
        const a = project(bounds, seg.x1, seg.z1, size),
          b = project(bounds, seg.x2, seg.z2, size),
          c = seg.roadClass,
          dirt = c === "dirt",
          big = c === "highway" || c === "mountain" || c === "bridge" || seg.id.startsWith("calder") || seg.id.startsWith("span"),
          main = big || c === "avenue" || c === "arterial" || seg.kind === "arterial",
          [, , paint] = roadPaint(seg.id, seg.width, c);
        return {
          id: seg.id,
          line: { x1: a.x, y1: a.y, x2: b.x, y2: b.y },
          color: paint,
          width: seg.width,
          thin: big ? 2.6 : main ? 2 : 1.1,
          dirt,
        };
      }),
    [graph, bounds, size],
  );
  // The homes on the hill, in the units of the world, scaled down as one group.
  const homes = React.useMemo(() => {
    const o = project(bounds, 0, 0, size), s = project(bounds, 1, 0, size).x - o.x;
    return (
      <g transform={`translate(${o.x} ${o.y}) scale(${s})`} stroke="#17181d" strokeWidth={1.6} strokeLinejoin="round">
        {sketches().map((h) => (
          <g key={h.home.key}>
            <path d={h.plot} fill="#a7a44a" />
            <path d={h.court} fill="#e9cf9b" stroke="none" />
            {h.blocks.map((b, i) => <g key={i}><path d={b.walls} fill={h.wall} /><path d={b.roof} fill={h.paint} /></g>)}
          </g>
        ))}
      </g>
    );
  }, [bounds, size]);
  const routePoints = React.useMemo(() => {
    if (!raceLine && !route.length) return "";
    const pts = (raceLine ?? route.map((id) => graph.nodes.get(id)).filter(Boolean))
      .map((n) => project(bounds, n!.x, n!.z, size))
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    return pts.join(" ");
  }, [route, raceLine, graph, size, bounds]);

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
  // At street scale nearby stops fall underneath the player glyph.
  // Keep a bearing cue in view for both near and off-screen targets.
  const bearing = follow && playerP && destP
    ? Math.atan2(destP.y-playerP.y,destP.x-playerP.x) : null;
  const range = playerP && destP ? Math.hypot(destP.y-playerP.y,destP.x-playerP.x)*zoom : 0;
  const playerArrow = React.useMemo(() => {
    if (!playerP || playerYaw == null) return "";
    const heading = playerYaw - Math.PI;
    const tipX = playerP.x + Math.sin(heading) * 17;
    const tipY = playerP.y + Math.cos(heading) * 17;
    const leftX = playerP.x + Math.sin(heading + 2.5) * 14;
    const leftY = playerP.y + Math.cos(heading + 2.5) * 14;
    const rightX = playerP.x + Math.sin(heading - 2.5) * 14;
    const rightY = playerP.y + Math.cos(heading - 2.5) * 14;
    return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${leftX.toFixed(1)},${leftY.toFixed(1)} ${rightX.toFixed(1)},${rightY.toFixed(1)}`;
  }, [playerP, playerYaw]);

  return (
    <div
      className="pointer-events-none select-none"
      style={{ width: size, height: size }}
      aria-label="Minimap"
    >
      <svg
        width={size}
        height={size}
        viewBox={follow&&playerP?`${playerP.x-frame/2} ${playerP.y-frame/2} ${frame} ${frame}`:`0 0 ${size} ${size}`}
        className="overflow-hidden"
      >
        <g>
        <rect
          x={0}
          y={0}
          width={size - 4}
          height={size - 4}
          fill="#17627b"
        />

        {sheet && <image href={SHEET.small} {...sheet} preserveAspectRatio="none" />}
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
            fill="#93993c"
            fillOpacity={sheet ? 0 : 1}
            stroke="#17181d"
            strokeOpacity={sheet ? 0 : 1}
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
              width={r.w}
              height={r.h}
              fill={sheet || mask === undefined ? "none" : mask & (1 << s.id) ? "#eed3a0" : "#d9b27e"}
              stroke="#17181d"
              strokeOpacity={sheet ? 0 : 0.4}
              strokeWidth={0.8/zoom}
            />
          );
        })}

        {/* Ink first, then the road on top, so crossings join up. */}
        {[true, false].map((ink) => (
          <g key={ink ? "ink" : "road"} strokeLinecap="round">
            {roads.map((r) => (
              <line
                key={r.id}
                {...r.line}
                stroke={ink ? "#17181d" : r.color}
                strokeWidth={(follow ? r.width / 34 : r.thin) + (ink ? 1.7 / zoom : 0)}
                strokeDasharray={r.dirt && !ink ? `${3 / zoom} ${2.2 / zoom}` : undefined}
              />
            ))}
          </g>
        ))}
        {sheet && homes}
        {sheet && palace && (() => {
          const p = project(bounds, palace.x, palace.z, size);
          return (
            <g transform={`translate(${p.x} ${p.y}) scale(${1 / zoom}) translate(0 12)`} stroke="#17181d" strokeWidth={1.7} strokeLinejoin="round">
              {PALACE.map(([paint, d]) => <path key={paint} d={d} fill={paint} />)}
            </g>
          );
        })()}
        {GARAGES.map((g) => {
          const p = project(bounds, g.x, g.z, size);
          return (
            <g key={g.id} transform={`translate(${p.x} ${p.y}) scale(${1 / zoom})`}>
              <rect x={-6} y={-6} width={16} height={16} fill="#17181d" />
              <rect x={-8} y={-8} width={16} height={16} fill="#e6a632" stroke="#17181d" strokeWidth={2.2} />
              <text y={4.6} fontSize={13} fontWeight={900} fontFamily="var(--serif)" textAnchor="middle" fill="#17181d">G</text>
            </g>
          );
        })}

        {routePoints && <polyline points={routePoints} fill="none" stroke="#17181d" strokeWidth={8/zoom} strokeLinejoin="round" strokeLinecap="round" />}
        {routePoints && (
          <polyline
            points={routePoints}
            fill="none"
            stroke="#cf4b32"
            strokeWidth={4.2/zoom}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {air&&playerP&&destP&&<line x1={playerP.x} y1={playerP.y} x2={destP.x} y2={destP.y} stroke="#cf4b32" strokeDasharray="3 2"/>}
        {destP && (!follow || (range >= 20 && range < size/2-10)) && (
          <g transform={`translate(${destP.x} ${destP.y}) scale(${1/zoom}) translate(${-destP.x} ${-destP.y})`}>
            <circle cx={destP.x} cy={destP.y} r={15} fill="none" stroke="#17181d" strokeWidth={4.4} />
            <circle cx={destP.x} cy={destP.y} r={15} fill="none" stroke="#e6a632" strokeWidth={2} />
            <circle cx={destP.x} cy={destP.y} r={7} fill="#e6a632" stroke="#17181d" strokeWidth={2.6} />
          </g>
        )}

        {playerP && (
          <g transform={`translate(${playerP.x} ${playerP.y}) scale(${1/zoom}) translate(${-playerP.x} ${-playerP.y})`}>
            {/* A paper edge outside the ink keeps the arrow clear of dark roofs. */}
            {playerArrow && <polygon points={playerArrow} fill="#17181d" stroke="#fcf4e2" strokeWidth={8} strokeLinejoin="round" />}
            {playerArrow && <polygon points={playerArrow} fill="#cf4b32" stroke="#17181d" strokeWidth={3.2} strokeLinejoin="round" />}
            {!playerArrow && <circle cx={playerP.x} cy={playerP.y} r={6} fill="#cf4b32" stroke="#17181d" strokeWidth={2.6} />}
          </g>
        )}

        {bearing !== null && playerP && (range < 20 || range >= size/2-10) && (
          <g transform={`translate(${playerP.x} ${playerP.y}) rotate(${bearing*180/Math.PI}) scale(${1/zoom})`}>
            <path transform={`translate(${range<20 ? 21 : size/2-13} 0)`}
              d="M 8 0 L -6 -7 L -3 0 L -6 7 Z" fill="#e6a632" stroke="#17181d" strokeWidth={2.2}/>
          </g>
        )}
        {remotePoints.map((p) => {
          const dx = playerP ? p.pt.x - playerP.x : 0;
          const dy = playerP ? p.pt.y - playerP.y : 0;
          const distPx = playerP ? Math.hypot(dx, dy) * zoom : 0;
          const edge = size / 2 - 12;
          const offscreen = follow && playerP && distPx >= edge;
          if (offscreen && playerP) {
            const angle = Math.atan2(dy, dx);
            return (
              <g key={`other-${p.id}`} transform={`translate(${playerP.x} ${playerP.y}) rotate(${(angle * 180) / Math.PI}) scale(${1 / zoom})`}>
                <path
                  transform={`translate(${edge} 0)`}
                  d="M 8 0 L -5 -6 L -2.5 0 L -5 6 Z"
                  fill={p.color}
                  stroke="#fcf4e2"
                  strokeWidth={4.5}
                  strokeLinejoin="round"
                />
                <path
                  transform={`translate(${edge} 0)`}
                  d="M 8 0 L -5 -6 L -2.5 0 L -5 6 Z"
                  fill={p.color}
                  stroke="#17181d"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </g>
            );
          }
          const tag = p.name.length > 10 ? p.name.slice(0, 9) + "…" : p.name;
          const heading = p.yaw != null ? (-(p.yaw * 180) / Math.PI) : null;
          return (
            <g key={`other-${p.id}`} transform={`translate(${p.pt.x} ${p.pt.y}) scale(${1 / zoom})`}>
              {heading !== null && p.mode !== 1 ? (
                <g transform={`rotate(${heading})`}>
                  <polygon points="0,-10 7,8 0,4 -7,8" fill="#17181d" stroke="#fcf4e2" strokeWidth={5.5} strokeLinejoin="round" />
                  <polygon points="0,-10 7,8 0,4 -7,8" fill={p.color} stroke="#17181d" strokeWidth={2.2} strokeLinejoin="round" />
                </g>
              ) : (
                <>
                  <circle cx={0} cy={0} r={7.5} fill="#fcf4e2" />
                  <circle cx={0} cy={0} r={6} fill={p.color} stroke="#17181d" strokeWidth={2.2} />
                </>
              )}
              <text
                y={-13}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={800}
                fill="#17181d"
                stroke="#fcf4e2"
                strokeWidth={3.6}
                paintOrder="stroke"
              >
                {tag}
              </text>
            </g>
          );
        })}
        </g>
      </svg>
    </div>
  );
}
