import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";

export const settings = { sensitivity: 1, invert: false, recenter: true };
if (typeof window !== "undefined") {
  try {
    Object.assign(
      settings,
      JSON.parse(localStorage.getItem("northstar-look") || "{}"),
    );
  } catch {}
}
export function saveLook() {
  try {
    localStorage.setItem("northstar-look", JSON.stringify(settings));
  } catch {}
}
export function release() {
  if (document.pointerLockElement) document.exitPointerLock();
}
export const typing = (e: KeyboardEvent) =>
  (e.target as HTMLElement)?.closest?.(
    "input,textarea,select,[contenteditable=true]",
  );
export function useLook(active: boolean) {
  const canvas = useThree((s) => s.gl.domElement);
  const look = useRef({
    yaw: 0,
    pitch: 0,
    x: 0,
    y: 0,
    last: 0,
    drag: false,
    zoom: 1,
  });
  useEffect(() => {
    if (!active) return;
    const a = look.current;
    let px = 0,
      py = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
      a.drag = true;
      px = e.clientX;
      py = e.clientY;
      if (e.pointerType === "mouse" && !document.pointerLockElement) {
        try {
          canvas.requestPointerLock?.()?.catch(() => {});
        } catch {}
      }
    };
    const move = (e: MouseEvent) => {
      const locked = document.pointerLockElement === canvas;
      if (!locked && !a.drag) return;
      const dx = locked ? e.movementX : e.clientX - px,
        dy = locked ? e.movementY : e.clientY - py;
      px = e.clientX;
      py = e.clientY;
      if (!(dx || dy)) return;
      a.last = performance.now();
      a.x -= dx * 0.0038 * settings.sensitivity;
      a.y = Math.max(
        -1.32,
        Math.min(
          1.36,
          a.y + dy * 0.0034 * settings.sensitivity * (settings.invert ? -1 : 1),
        ),
      );
    };
    const end = () => {
      a.drag = false;
    };
    const blur = () => {
      end();
      release();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && document.pointerLockElement) {
        e.stopImmediatePropagation();
        blur();
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      a.zoom = Math.max(
        0.58,
        Math.min(1.7, a.zoom * Math.exp(e.deltaY * 0.001)),
      );
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("mousemove", move);
    const touch = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") move(e);
    };
    document.addEventListener("pointermove", touch);
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
    document.addEventListener("pointerlockchange", end);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", esc, true);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("wheel", wheel);
      document.removeEventListener("mousemove", move);
      document.removeEventListener("pointermove", touch);
      document.removeEventListener("pointerup", end);
      document.removeEventListener("pointercancel", end);
      document.removeEventListener("pointerlockchange", end);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", esc, true);
      blur();
    };
  }, [active, canvas]);
  return look;
}
export function sample(
  a: ReturnType<typeof useLook>["current"],
  dt: number,
  follow: boolean,
) {
  if (
    follow &&
    settings.recenter &&
    !a.drag &&
    performance.now() - a.last > 2600
  ) {
    const k = 1 - Math.exp(-dt * 1.7);
    a.x -= Math.atan2(Math.sin(a.x), Math.cos(a.x)) * k;
    a.y *= 1 - k;
  }
  const k = 1 - Math.exp(-dt * 24);
  a.yaw += (a.x - a.yaw) * k;
  a.pitch += (a.y - a.pitch) * k;
  return a;
}
