"use client";

/** Other players: their cars, themselves on foot, or their helicopter, with a name above. */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as T from "three";
import { supabase } from "@/lib/supabaseClient";
import { Motor, paintOf, type WheelsInput } from "@/game/content/Coachwork";
import { Driver } from "@/game/content/Cabin";
import type { CarVariant } from "@/game/content/cars";
import { shapeOf, type Ride } from "@/game/content/rides";
import { ground } from "@/game/airspace";
import { hash } from "@/lib/district/architecture";
import { rideOf, Room, supabaseWire, wearing, tabWire, type OpenWire, type Peer, type Place, type Seen } from "@/game/net/room";
import type { Mode } from "@/game/net/track";
import { bentLabel } from "./bend";
import { Airframe, Blades } from "./Kestrel";
import { gait, outfitFor, Person, type Act } from "./People";

function chooseWire(): OpenWire | null {
  if (process.env.NEXT_PUBLIC_RENDER_TEST === "1") {
    const q = new URLSearchParams(location.search);
    if (q.get("room") === "tab") return tabWire({ lag: 90, shake: 80, loss: 0.03 });
  }
  return supabase && supabaseWire(supabase);
}

/** Joins the city's room once the player is out on the street, and stays until they leave the city. */
export function useRoom(city: string, playing: boolean, name: string, car: CarVariant, outing: number, ride: Ride | null = null, raceWire?: OpenWire) {
  const [entered, enter] = useState(false),
    [room, setRoom] = useState<Room | null>(null);
  if (playing && !entered) enter(true);
  // The paint may have changed in the garage, so every outing looks again.
  const me = useMemo(() => ({ name, ...wearing(car, paintOf(car), ride) }), [name, car, outing, ride]);
  const latest = useRef(me);
  useEffect(() => {
    latest.current = me;

    room?.introduce(me);
  }, [room, me]);
  useEffect(() => {
    const wire = entered ? raceWire ?? chooseWire() : null;
    if (!wire) return;
    const who = latest.current,
      next = new Room(city, who, wire);
    // Closing the tab says goodbye at once instead of leaving a parked ghost.
    const bye = () => next.close();
    window.addEventListener("pagehide", bye);
    setRoom(next);
    return () => {
      window.removeEventListener("pagehide", bye);
      next.close();
      setRoom(null);
    };
  }, [city, entered, raceWire]);
  return room;
}
const never = () => () => {};
const alone: Seen = { peers: [], status: "offline" };
/** Redraws when people come and go, not when they move. */
export function usePeers(room: Room | null) {
  return useSyncExternalStore(room?.subscribe ?? never, () => room?.seen ?? alone, () => alone);
}

function Avatar({ peer, night }: { peer: Peer; night: boolean }) {
  const root = useRef<T.Group>(null),
    rotor = useRef<T.Group>(null),
    label = useRef<HTMLDivElement>(null),
    motion = useRef<WheelsInput>({ speed: 0, steer: 0, spinning: 0, locked: false }),
    brake = useRef(false),
    act = useRef<Act>({ phase: 0, stride: 0, pose: 0 }),
    was = useRef({ speed: 0, yaw: 0, slope: 0, bank: 0 });
  const [mode, setMode] = useState<Mode>(0);
  const outfit = useMemo(() => outfitFor(hash(peer.name), hash(peer.name) % 2 ? "courier" : "courierCap"), [peer.name]);
  const { body, look } = peer, ride = useMemo(() => rideOf({ body, look } as Peer), [body, look]), shape = shapeOf(ride, peer.car), roof = shape.size[2];
  useFrame(({ camera }, delta) => {
    const g = root.current,
      s = peer.track.shown;
    if (!g) return;
    const far = Math.hypot(s.x - camera.position.x, s.z - camera.position.z);
    g.visible = s.ready && far < 900;
    if (label.current) label.current.style.opacity = g.visible && far < 240 ? "1" : "0";
    if (!g.visible) return;
    if (s.mode !== mode) setMode(s.mode);
    const dt = Math.min(0.05, delta),
      w = was.current,
      sn = Math.sin(s.yaw),
      cs = Math.cos(s.yaw),
      speed = -s.vx * sn - s.vz * cs;
    g.position.set(s.x, s.y, s.z);
    if (s.mode === 0) {
      const here = ground(s.x, s.z),
        k = 1 - Math.exp(-dt * 10),
        onRoad = Math.abs(s.y - here) < 1,
        rise = (x: number, z: number, most: number) => {
          const h = ground(x, z) - here;
          return onRoad && Math.abs(h) < most ? h : 0;
        };
      w.slope += (Math.atan2(rise(s.x - 3 * sn, s.z - 3 * cs, 4.6) - rise(s.x + 3 * sn, s.z + 3 * cs, 4.6), 6) - w.slope) * k;
      w.bank += (Math.atan2(rise(s.x + 1.6 * cs, s.z - 1.6 * sn, 2.5) - rise(s.x - 1.6 * cs, s.z + 1.6 * sn, 2.5), 3.2) - w.bank) * k;
      const turn = Math.atan2(Math.sin(s.yaw - w.yaw), Math.cos(s.yaw - w.yaw)) / Math.max(dt, 1e-3),
        slower = (Math.abs(w.speed) - Math.abs(speed)) / Math.max(dt, 1e-3),
        lean = T.MathUtils.clamp(turn * speed * 0.0035, -0.09, 0.09);
      g.rotation.set(w.slope, s.yaw, w.bank + lean, "YXZ");
      motion.current.speed = speed;
      motion.current.steer = T.MathUtils.clamp((turn * 5) / Math.max(4, Math.abs(speed)), -0.6, 0.6);
      brake.current = slower > 5 && Math.abs(speed) > 0.5;
    } else if (s.mode === 1) {
      const pace = Math.hypot(s.vx, s.vz);
      const step = gait(pace);
      act.current.phase += dt * (pace > 0.2 ? step.turn : 1.2);
      act.current.stride = pace > 0.2 ? step.stride : 0;
      // On foot the heading sent is where they look. Face the way they walk.
      const face = pace > 0.4 ? Math.atan2(-s.vx, -s.vz) : g.rotation.y;
      g.rotation.set(0, g.rotation.y + Math.atan2(Math.sin(face - g.rotation.y), Math.cos(face - g.rotation.y)) * (1 - Math.exp(-dt * 9)), 0);
    } else {
      g.rotation.set(T.MathUtils.clamp(-speed * 0.009, -0.3, 0.3), s.yaw, 0, "YXZ");
      if (rotor.current) rotor.current.rotation.y += dt * 24;
    }
    w.speed = speed;
    w.yaw = s.yaw;
  });
  return (
    <group ref={root} visible={false}>
      {mode === 0 && (
        <>
          <Motor id={peer.car} ride={ride} color={peer.paint} motion={motion} brake={brake} lightsOn={night} />
          {(shape.base || shape.rider) && <Driver id={peer.car} outfit={outfit} rider={shape.rider} />}
        </>
      )}
      {mode === 1 && (
        <group rotation-y={Math.PI}>
          <Person outfit={outfit} act={act} />
        </group>
      )}
      {mode === 2 && (
        <>
          <Airframe cockpit={false} />
          <group ref={rotor} position={[0, 4.15, 0]}>
            <Blades />
          </group>
        </>
      )}
      <group position={[0, mode === 0 ? roof + 1.5 : mode === 1 ? 2.9 : 6.4, 0]}>
        <Html center calculatePosition={bentLabel} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div ref={label} className="peer-tag">
            <i style={{ background: peer.paint }} />
            {peer.name}
          </div>
        </Html>
      </group>
    </group>
  );
}

export function Peers({ room, place, night }: { room: Room; place: () => Place; night: boolean }) {
  const { peers } = usePeers(room);
  // Runs before the car and the camera, so both use this frame's positions.
  useFrame(() => {
    const at = place();
    room.say(at);
    room.step(at.x, at.z);
  }, -1);
  return peers.map((p) => <Avatar key={p.id} peer={p} night={night} />);
}

/** The pause page's list of who else is driving, with a lift to each of them. */
export function Company({ room, join }: { room: Room | null; join: (at: Place) => void }) {
  const { peers, status } = usePeers(room);
  const line = !room
    ? "Multiplayer is switched off on this site."
    : status === "online"
      ? peers.length
        ? "You can see each other on the road and on the map."
        : "Nobody else yet. Open the game with a friend and pick the same city."
      : status === "joining"
        ? "Looking for other drivers…"
        : "The line dropped. Trying again…";
  return (
    <section className="pp" style={{ gridColumn: "1 / -1" }}>
      <h2>Drivers in the city</h2>
      <p className="company-line">
        <i className={status} /> {line}
      </p>
      {!!peers.length && (
        <div className="company">
          {peers.map((p) => (
            <button key={p.id} className="pp-btn small" disabled={!p.track.shown.ready} onClick={() => join({ ...p.track.shown })}>
              <i style={{ background: p.paint }} /> Drive to {p.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
