"use client";

import { useEffect, useState } from "react";
import type { Point } from "@/game/airspace";
import { nearestDestination, type WorldDestination } from "@/lib/city/landUse";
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
        title: `${d.shortName}: full tank and a wash`,
        body: "Filled up, washed, and every dent is out.",
      });
    } else if (d.interaction === "repair") {
      window.dispatchEvent(new CustomEvent("northstar-service", { detail: { kind: "repair" } }));
      setToast({
        title: `${d.shortName}: good as new`,
        body: "Panels straightened, engine tuned. No damage left.",
      });
    } else {
      setToast({
        title: `${d.name} (${next.size}/14 discovered)`,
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
        <div className="pp place-card">
          <div>
            <small>
              {near.district}, {isOpen ? "open now" : "closed for the night"}
            </small>
            <strong>{near.name}</strong>
          </div>
          <button
            type="button"
            onClick={() => interact(near)}
            className="pp-btn small"
          >
            <kbd>E</kbd> {near.promptLabel}
          </button>
        </div>
      )}
      {toast && (
        <div className="pp toast-strip">
          <strong>{toast.title}</strong>
          {toast.body}
        </div>
      )}
    </>
  );
}
