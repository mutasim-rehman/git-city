"use client";

import { useEffect, useState } from "react";
import type { Point } from "@/game/airspace";
import { nearestDestination, WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { isBusinessOpenFactor } from "@/lib/city/schedule";

const STORAGE_KEY = "northstar.visited.v1";

function loadVisited(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

export function DestinationPrompt({
  pose,
  hour,
  active,
}: {
  pose: Point | null;
  hour: number;
  active: boolean;
}) {
  const [visited, setVisited] = useState<Set<string>>(() => loadVisited());
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  const hit = active && pose ? nearestDestination(pose.x, pose.z, 54) : null;
  const near: WorldDestination | null =
    hit && hit.distance <= Math.max(32, hit.dest.radius * 0.95) ? hit.dest : null;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(id);
  }, [toast]);

  const interact = (d: WorldDestination) => {
    const next = new Set(visited);
    next.add(d.id);
    setVisited(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch {}
    window.dispatchEvent(new CustomEvent("northstar-note", { detail: { hz: 523 } }));
    if (d.interaction === "refuel") {
      window.dispatchEvent(new CustomEvent("northstar-service", { detail: { kind: "refuel" } }));
      setToast({
        title: `${d.shortName} · Full Tank & Wash`,
        body: "Vehicle refueled, washed, and bodywork restored to 0% damage.",
      });
    } else if (d.interaction === "repair") {
      window.dispatchEvent(new CustomEvent("northstar-service", { detail: { kind: "repair" } }));
      setToast({
        title: `${d.shortName} · Coachwork Restored`,
        body: "Master mechanics straightened the panels, tuned the engine, and reset wear to 0%.",
      });
    } else {
      setToast({
        title: `${d.name} (${next.size}/${WORLD_DESTINATIONS.length} discovered)`,
        body: d.story,
      });
    }
  };

  useEffect(() => {
    if (!near || !active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === "KeyE") {
        interact(near);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near?.id, active, visited]);

  const isOpen = near ? isBusinessOpenFactor(hour, near.openHour, near.closeHour) > 0.35 : false;

  return (
    <>
      {near && (
        <div className="pointer-events-auto absolute bottom-16 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-amber-300/35 bg-slate-950/88 px-4 py-2.5 text-slate-100 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/90">
              {near.district} · {isOpen ? "Open" : "Quiet Hours"}
            </span>
            <strong className="text-sm font-semibold">{near.name}</strong>
          </div>
          <button
            type="button"
            onClick={() => interact(near)}
            className="rounded-xl bg-amber-300 px-3 py-1.5 font-mono text-xs font-bold text-slate-950 transition hover:bg-amber-200"
          >
            [E] {near.promptLabel}
          </button>
        </div>
      )}
      {toast && (
        <div className="pointer-events-none absolute top-20 left-1/2 z-50 w-[min(28rem,90vw)] -translate-x-1/2 rounded-2xl border border-amber-300/40 bg-slate-950/92 px-5 py-3.5 text-slate-100 shadow-2xl backdrop-blur-md">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300">
            {toast.title}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">{toast.body}</p>
        </div>
      )}
    </>
  );
}
