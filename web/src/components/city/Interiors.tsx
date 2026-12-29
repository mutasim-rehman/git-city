"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { INSIDES, SEATS, opened, seatOf } from "@/lib/city/genesis/inside";
import { RESIDENCES } from "@/lib/city/genesis";
import { ROWS, furnished, type Furnished } from "@/ink/build/genesis/inside";
import { masonry, printed, solid } from "@/ink/build/masonry";
import type { Lamp, Printed } from "@/ink/build/press";
import { signMesh } from "@/ink/build/signs";
import { NO_POOLS, inkUniforms } from "@/ink/language";
import { shine } from "@/ink/lamplight";
import { visit } from "@/game/world/visit";
import { LEVEL } from "@/lib/city/genesis/inside/suites";
import { shelter } from "@/game/world/shelter";
import { stroller } from "@/game/world/plough";
import { onAnchor } from "./bend";
import { cover, outside } from "./coverage";
import { settle } from "./cull";
import { register } from "./People";
import type { Quality } from "@/ink/Finish";

/**
 * The rooms of the homes on Genesis Heights. A home is furnished by a helper thread while you
 * come up the road and is taken apart again when you leave. Its doors swing open for you.
 */
const NEAR = { low: 48, medium: 58, high: 78, ultra: 78 } as const;
const FAR = { low: 78, medium: 95, high: 118, ultra: 118 } as const;
/** Interior body (furniture/detail) waits until closer; doors stay for approach continuity. */
const DETAIL = { low: 22, medium: 32, high: 48, ultra: 56 } as const;
type Hung = { hinge: T.Group; x: number; y: number; z: number; side: 1 | -1; w: number; open: number };
type Shown = { root: T.Group; body: T.Mesh; doors: Hung[]; reach: number; x: number; z: number; key: string; off: () => void };

function mesh(p: Printed) {
  const m = new T.Mesh(printed(p), [masonry(false, false, true)]);
  m.position.set(...p.centre);
  m.scale.setScalar(0.01);
  m.updateMatrix();
  m.matrixAutoUpdate = false;
  return settle(m);
}
function raise(f: Furnished, sheet: T.DataTexture): Shown {
  const home = RESIDENCES.find((r) => r.key === f.key)!, open = opened().find((o) => o.r === home)!, root = new T.Group(), body = mesh(f.solid), wide = sheet.image.width as number, data = sheet.image.data as Float32Array;
  // Let walls reject covered terrain and city fragments through ordinary depth testing.
  body.renderOrder = -1;
  root.add(body);
  const {geometry}=body,{ranges,faces}=f;
  geometry.addGroup(0,f.solid.index.length,0);
  const unwatch=onAnchor(camera=>{
    if(!root.visible || !body.visible)return;
    cover(faces,camera);
    // Coalesce consecutive ranges without rearranging triangles or re-uploading indices.
    let n=0;
    for(const r of ranges){
      if(outside(r.x,r.y,r.z,r.w,r.h,r.d,true))continue;
      const prev=geometry.groups[n-1];
      if(prev && prev.start+prev.count===r.start){prev.count+=r.count;continue;}
      const group=geometry.groups[n++];
      if(group){group.start=r.start;group.count=r.count;}
      else geometry.addGroup(r.start,r.count,0);
    }
    geometry.groups.length=n;
  });
  const signs = signMesh(f.extras.signs);
  if (signs) root.add(signs);
  // The light of its rooms goes on the sheet all homes share.
  const lamps: Lamp[] = [];
  for (let n = 0; n < f.light.length / (ROWS * 4); n++) {
    for (let row = 0; row < ROWS; row++) data.set(f.light.subarray((n * ROWS + row) * 4, (n * ROWS + row + 1) * 4), (row * wide + f.from + n) * 4);
    // People and whatever moves take their light from the map of lamps, like in the street.
    const [x, , z, reach] = f.light.subarray(n * ROWS * 4, n * ROWS * 4 + 4);
    lamps.push([x!, home.y + open.inside.rooms[n]!.y, z!, Math.min(9, reach! * 0.8), 0.9, 1]);
  }
  sheet.needsUpdate = true;
  const doors = f.leaves.map((l): Hung => {
    const hinge = new T.Group(), m = solid(l.printed, false);
    settle(m);
    hinge.position.set(l.x, l.y, l.z);
    hinge.rotation.y = l.yaw;
    hinge.add(m);
    root.add(hinge);
    const c = Math.cos(l.yaw), s = Math.sin(l.yaw), half = l.w / 2;
    return { hinge, x: l.x - c * l.side * half, y: l.y, z: l.z + s * l.side * half, side: l.side, w: l.w, open: 0 };
  });
  const offs = [unwatch,shine("inside " + f.key, lamps), register("inside " + f.key, f.extras.people)];
  return { root, body, doors, reach: open.reach, x: home.x, z: home.z, key: f.key, off: () => { offs.forEach((g) => g()); root.removeFromParent(); root.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); } };
}

export default function Interiors({ fine = 1, quality = "medium" }: { fine?: number; quality?: Quality }) {
  // Finish compiles the entire scene (including hidden meshes) against the actual
  // half-float target and sunlight during loading. Include the home variant there,
  // so the first visit doesn't link it synchronously during a walk.
  const root = useMemo(() => {
    const group = new T.Group();
    const primer = new T.Mesh(new T.BufferGeometry(), masonry(false,false,true));
    // Without normals Three compiles a different, flat-shaded shader.
    primer.geometry.setAttribute("normal",new T.BufferAttribute(new Int8Array(0),4,true));
    primer.visible = false;
    group.add(primer);
    return group;
  }, []);
  const sheet = useMemo(() => {
    const t = new T.DataTexture(new Float32Array(RESIDENCES.length * SEATS * ROWS * 4), RESIDENCES.length * SEATS, ROWS, T.RGBAFormat, T.FloatType);
    t.minFilter = t.magFilter = T.NearestFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  const work = useRef({ shown: new Map<string, Shown>(), asked: "", next: 0, worker: null as Worker | null, ready: [] as Furnished[] });
  const near = NEAR[quality] * fine;
  const far = FAR[quality] * fine;
  const detail = DETAIL[quality] * fine;
  useEffect(() => {
    const w = work.current;
    const refresh = () => {
      for (const [key, shown] of w.shown) {
        shown.root.visible = visit.active ? visit.active.r.key === key : INSIDES[key]?.rooms[0]?.y !== LEVEL;
        const home = RESIDENCES.findIndex(r => r.key === key);
        const width = sheet.image.width as number;
        INSIDES[key]!.rooms.forEach((room, index) => {
          const offset = (width + seatOf(home,index) - 1) * 4 + 3;
          (sheet.image.data as Float32Array)[offset] = visit.dimmed.has(key + "/" + room.key) ? 1 : 0;
        });
      }
      sheet.needsUpdate = true;
    };
    visit.refresh = refresh;
    inkUniforms.inkHomes.value = sheet;
    try {
      w.worker = new Worker(new URL("../../ink/build/genesis/inside/inside.worker.ts", import.meta.url));
      w.worker.onmessage = ({ data }: MessageEvent<Furnished | string>) => { if (typeof data !== "string") w.ready.push(data); else w.asked = ""; };
      w.worker.onerror = () => { w.worker?.terminate(); w.worker = null; w.asked = ""; };
    } catch { w.worker = null; }
    return () => {
      if (visit.refresh === refresh) visit.refresh = null;
      w.worker?.terminate();
      w.worker = null;
      w.shown.forEach((s) => s.off());
      w.shown.clear();
      visit.ready.clear();
      w.ready.length = 0;
      w.asked = "";
      if (inkUniforms.inkHomes.value === sheet) inkUniforms.inkHomes.value = NO_POOLS;
      sheet.dispose();
    };
  }, [sheet]);
  useFrame(({ camera }, dt) => {
    const w = work.current, now = performance.now(), { x, y, z } = camera.position;
    const f = w.ready.shift();
    if (f) { w.asked = ""; if (!w.shown.has(f.key)) { const s = raise(f, sheet); w.shown.set(f.key, s); root.add(s.root); visit.ready.add(f.key); visit.refresh?.(); } }

    for (const s of w.shown.values()) {
      const away = Math.max(0, Math.hypot(x - s.x, z - s.z) - s.reach);
      const inside = visit.active?.r.key === s.key;
      // Doors stay for approach; furniture/detail body waits until near the door or entered.
      s.body.visible = !!(s.root.visible && (inside || away < detail));
      for (const d of s.doors) {
        // Allow a closing leaf to settle before skipping inactive homes.
        if (!s.root.visible && !d.open) continue;
        const nearDoor = !s.root.visible ? Infinity : Math.min(stroller.live && Math.abs(stroller.y - d.y) < 3 ? Math.hypot(stroller.x - d.x, stroller.z - d.z) : 99, Math.abs(y - d.y) < 4 ? Math.hypot(x - d.x, z - d.z) + 1 : 99), want = nearDoor < 3.4 + d.w / 2 ? 1 : 0;
        if (d.open === want) continue;
        d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt * 2.1);
        const k = d.open * d.open * (3 - 2 * d.open);
        d.hinge.children[0]!.parent!.rotation.y = (d.hinge.userData.yaw ??= d.hinge.rotation.y) - d.side * k * 1.5;
      }
    }
    if (now < w.next) return;
    w.next = now + 200;
    let best = "", least = near;
    for (const o of opened()) {
      const away = visit.active === o || visit.gate === o ? -1 : Math.max(0, Math.hypot(x - o.r.x, z - o.r.z) - o.reach), have = w.shown.get(o.r.key);
      if (have && away > far) { have.off(); visit.ready.delete(o.r.key); w.shown.delete(o.r.key); }
      else if (!have && away < least) { least = away; best = o.r.key; }
    }
    if (!best || w.asked) return;
    w.asked = best;
    if (w.worker) w.worker.postMessage(best);
    else { const made = furnished(best); if (made) w.ready.push(made); else w.asked = ""; }
  });
  return <primitive object={root} />;
}

/** The name of the room you have just walked into, lettered like a caption in a comic. It goes away by itself. */
export function RoomCaption() {
  const [hint, setHint] = useState("");
  const [now, set] = useState<{ home: string; room: string } | null>(null), [seen, show] = useState(false), last = useRef("");
  useEffect(() => {
    let away = 0;
    const t = window.setInterval(() => {
      const gate = visit.gate?.r;
      setHint(!stroller.live ? "" : visit.active ? "I - Leave " + visit.active.r.title : gate ? (visit.ready.has(gate.key) ? "I - Enter " : "Opening ") + gate.title : "");
      const h = shelter.here, key = h ? h.home.r.key + "/" + h.room.key + "/" + visit.dimmed.has(h.home.r.key + "/" + h.room.key) : "";
      if (key === last.current) return;
      last.current = key;
      window.clearTimeout(away);
      if (!h) return show(false);
      set({ home: h.home.r.title, room: h.room.name + (key.endsWith("/true") ? " · L to brighten" : " · L to dim") });
      show(true);
      away = window.setTimeout(() => show(false), 3200);
    }, 180);
    return () => { window.clearInterval(t); window.clearTimeout(away); };
  }, []);
  return <>{hint && <button className="visit-home" onClick={() => { visit.requested = true; }}>{hint}</button>}{now && <div className="room-caption" data-on={seen} aria-live="polite"><b>{now.room}</b><span>{now.home}</span></div>}</>;
}
export { INSIDES, seatOf };
