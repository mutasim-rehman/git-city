import { visit } from "@/game/world/visit";
import { echoes, Listening } from "./Listening";
import { catchSignal, count, cueAt, tapes } from "@/game/frequency";
import {
  inputCode,
  actions,
  bindings,
  bind,
  label,
} from "@/game/input/bindings";
import { useState, useRef, useEffect, useEffectEvent } from "react";
import {
  coats,
  unlock,
  stops,
  job,
  readPost,
  deliver,
  nearest,
  route,
  type Profile,
} from "@/game/post";
import { distance, ground, onCar, type Point } from "@/game/airspace";
import { shapeOf } from "@/game/content/rides";
import { gapTo, pool, type Found } from "@/game/world/motorpool";
import { typing, release } from "@/game/input/FreeLook";

import type { Walker } from "./PostScene";
import "./post.css";
type Pose = Point & { speed: number; yaw: number };
/** The car the player came in, and how to change it for another. */
export interface Wheels {
  size: readonly number[];
  /** It is not the player's own. */
  borrowed: boolean;
  enter: (car: Found, from: Point & { yaw: number }) => void;
  own: () => Found | null;
}
export function usePost(
  city: string,
  pose: Pose | null,
  enabled: boolean,
  ship: boolean,
  diverted: boolean,
  sandbox: boolean,
  setSandbox: (free: boolean) => void,
  canStand?: (x: number, z: number) => boolean,
  wheels?: Wheels,
) {
  const [profile, set] = useState(() => readPost(city)),
    [page, panel] = useState(""),
    [foot, walk] = useState<Walker | null>(null),
    [first, view] = useState(false),
    [riding, ride] = useState(false),
    [pin, mark] = useState(-1),
    [notice, say] = useState(""),
    [tracked, track] = useState(!sandbox);
  const key = "northstar.fm.trail." + city;
  const [found, discover] = useState(() => {
    try {
      return Number(localStorage.getItem(key + ".echoes")) & 31;
    } catch {
      return 0;
    }
  });
  function solve() {
    if (site < 0 || found & (1 << site)) return;
    const mask = found | (1 << site);
    discover(mask);
    save({ ...profile, credits: profile.credits + 35 });
    try {
      localStorage.setItem(key + ".echoes", String(mask));
    } catch {}
  }
  const [index, advance] = useState(() => {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isInteger(n) && n >= 0 && n <= count ? n : 0;
    } catch {
      return 0;
    }
  });
  const [listening, listen] = useState(() => {
    try {
      const mode = localStorage.getItem(key + ".mode");
      if (mode) return mode === "radio";
    } catch {}
    return !profile.carrying && profile.done === 0;
  });
  function tune(on: boolean) {
    listen(on);
    try {
      localStorage.setItem(key + ".mode", on ? "radio" : "mail");
    } catch {}
  }
  const cue = listening && !sandbox && !diverted ? cueAt(index) : null;
  const last = useRef<Point | null>(null);
  const [voice, message] = useState("");
  const [journal, openJournal] = useState(false);
  const [best, record] = useState(() => {
    try {
      return Number(localStorage.getItem(key + ".best")) || 0;
    } catch {
      return 0;
    }
  });
  const start = useRef(0);
  useEffect(() => {
    if (!voice) return;
    const id = setTimeout(() => message(""), 7400);
    return () => clearTimeout(id);
  }, [voice]);
  useEffect(() => {
    const previous = last.current;
    last.current = null;
    if (!enabled || page || foot || !pose || ship || !cue) return;
    last.current = { x: pose.x, z: pose.z };
    if (!previous || !catchSignal(cue.point, previous, pose, pose.speed))
      return;
    const complete = cue.step === cue.tape.path.length - 1;
    const next = index + 1;
    if (!cue.step) start.current = performance.now();
    if (complete) {
      const elapsed = (performance.now() - start.current) / 1000;
      if (cue.i === 0 && start.current && (!best || elapsed < best)) {
        record(elapsed);
        try {
          localStorage.setItem(key + ".best", String(elapsed));
        } catch {}
      }
      message(cue.tape.voice);
    }
    advance(next);
    try {
      localStorage.setItem(key, String(next));
    } catch {}
    window.dispatchEvent(
      new CustomEvent("northstar-note", {
        detail: { step: cue.step, complete, final: next === count },
      }),
    );
  }, [enabled, page, foot, pose, ship, cue, index, key, best]);
  function mode(free: boolean) {
    setSandbox(free);
    const url = new URL(location.href);
    if (free) url.searchParams.set("sandbox", "1");
    else url.searchParams.delete("sandbox");
    history.replaceState(history.state, "", url);
    try {
      const saved = JSON.parse(
        localStorage.getItem("northstar.garage.v1") || "null",
      );
      if (saved)
        localStorage.setItem(
          "northstar.garage.v1",
          JSON.stringify({ ...saved, free }),
        );
    } catch {}
  }
  function switchMode(free: boolean) {
    if (!free) tune(false);
    mode(free);
    mark(-1);
    track(!free);
    menu("");
  }
  const [park, setPark] = useState<Point & { yaw: number; size?: readonly number[] }>({ x: 0, z: 0, yaw: 0 });
  const [seconds, setSeconds] = useState(0);
  const time = useRef(0),
    timer = useRef(0);
  const [day, roll] = useState(() => Math.floor(Date.now() / 86400000));
  useEffect(() => {
    const id = setInterval(
      () => roll(Math.floor(Date.now() / 86400000)),
      30000,
    );
    return () => clearInterval(id);
  }, []);
  const j = job(profile, day),
    target = pin >= 0 ? pin : tracked && !j.finished ? j.goal : -1;
  const p = pose ?? { x: 0, z: -200, speed: 0, yaw: 0 },
    site = ship ? -1 : echoes.findIndex((a) => distance(p, a) < 80),
    at = nearest(p),
    bus = route(seconds);
  let arrival = 0;
  if (foot && at >= 0 && at < 4 && !riding) {
    while (arrival < 96) {
      const b = route(seconds + arrival);
      if (b.open && b.at === at && (b.side > 0 || at === 3)) break;
      arrival++;
    }
  }
  const byCar = !visit.active && distance(park, p) < 8.6,
    canBus = bus.open && distance(bus, p) < (bus.at === 3 ? 19 : 12);
  /** Another vehicle that stands closer than the one you came in. */
  function within(): Found | null {
    if (visit.active || !foot || riding || !wheels) return null;
    const found = pool.near(p.x, p.z);
    return found && (!byCar || found.gap < gapTo(park, park.size ?? wheels.size, p.x, p.z)) ? found : null;
  }
  const other = within();
  function change(car: Found) {
    wheels!.enter(car, foot ? park : p);
    walk(null);
    view(false);
    toast(car.label + ". " + shapeOf(car.ride, "cm1").spec.character);
  }
  function save(next: Profile) {
    set(next);
    try {
      localStorage.setItem("post1." + city, JSON.stringify(next));
    } catch {}
  }
  function toast(message: string) {
    say(message);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 3200);
  }
  function menu(name: string) {
    release();
    if (name !== "map") openJournal(false);
    panel(name);
  }
  function toggle(returnTrip = false) {
    if (riding) return;
    if (foot) {
      const car = returnTrip ? null : within();
      if (car) {
        if (car.busy) toast("Stand in front of it. It stops for you.");
        else change(car);
      } else if (byCar || returnTrip) {
        walk(null);
        view(false);
      } else
        toast(
          "Return to your parked car · " + Math.round(distance(park, p)) + " m",
        );
      return;
    }
    if (Math.abs(p.speed) > 2) {
      toast("Stop the car first");
      return;
    }
    const size = wheels?.size ?? [2, 4.8];
    setPark({ x: p.x, z: p.z, yaw: p.yaw, size });
    // Exit toward the counter regardless of the vehicle's heading.
    const stop = stops.find(
      (s) => Math.abs(s.z - p.z) <= 5 && Math.abs(s.x - p.x) <= 15,
    );
    if (stop) {
      const x = stop.x - 2.9;
      const z = stop.z + (p.z < stop.z ? -1.8 : 1.8);
      if (!onCar({ ...p, size }, x, z) && distance(p, { x, z }) < 8.6) {
        walk({
          x,
          z,
          y: ground(x, z),
          yaw: Math.atan2(x - stop.x, z - stop.z),
          speed: 0,
        });
        return;
      }
    }
    // Validate exit candidates on both sides before walking (INK-08)
    const beside = size[0]! + 1.55, candidates = [beside, -beside, beside - 0.7, 0.7 - beside, beside + 0.8, -beside - 0.8];
    for (const offset of candidates) {
      const cx = p.x + Math.cos(p.yaw) * offset,
        cz = p.z - Math.sin(p.yaw) * offset;
      if (!canStand || canStand(cx, cz)) {
        walk({ x: cx, z: cz, y: ground(cx, cz), yaw: p.yaw, speed: 0 });
        return;
      }
    }
    const x = p.x + Math.cos(p.yaw) * beside,
      z = p.z - Math.sin(p.yaw) * beside;
    walk({ x, z, y: ground(x, z), yaw: p.yaw, speed: 0 });
  }
  function talk() {
    if (riding) return;
    if (!foot) return toast("Stop and press F to talk on foot");
    if (at < 0 && site >= 0) return menu("listen");
    if (at < 0)
      return toast(
        target >= 0 && !cue
          ? "Walk to the gold ring · " + stops[target].person
          : "Find a post counter on M",
      );
    if (sandbox)
      return toast(stops[at].person + " · Press M and choose Follow mail");
    if (at !== j.goal || j.finished) {
      toast(
        stops[at].person +
          " · " +
          (at <= profile.done
            ? "We're open. Thanks for stopping by!"
            : "Still waiting on the post."),
      );
      return;
    }
    menu("letter");
  }
  function accept() {
    tune(false);
    const next = deliver(profile, day);
    save(next);
    mark(-1);
    track(true);
    menu("");
    toast(
      profile.carrying
        ? "+ " +
            (next.credits - profile.credits) +
            " stamps · " +
            stops[at].name +
            " opened · E for next story"
        : "F drive · M map · To " + stops[j.to].name,
    );
  }
  function board() {
    if (!foot) return toast("Press F to walk to a shuttle stop");
    if (!canBus && !riding)
      return toast("Wait beside a Line 01 stop · Crown to Meridian");
    say("");
    if (!bus.open) {
      toast("Doors open at the next stop");
      return;
    }
    if (riding) {
      Object.assign(foot, { x: 9 * bus.side, z: bus.z + 2, y: 0 });
      ride(false);
    } else ride(true);
  }
  const handleKey = useEffectEvent((e: KeyboardEvent) => {
    if (!enabled && !page) return;
    if (page && inputCode(e) === "Escape") {
      menu("");
      return;
    }
    if (e.repeat || typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (inputCode(e) === "Escape" || inputCode(e) === "KeyP") {
      menu(page ? "" : "pause");
      return;
    }
    if (
      (inputCode(e) === "KeyR" || (!ship && inputCode(e) === "KeyQ")) &&
      (!page || page === "radio")
    ) {
      menu(page ? "" : "radio");
      return;
    }
    if (inputCode(e) === "Tab" || inputCode(e) === "KeyM") {
      e.preventDefault();
      menu(page === "map" ? "" : "map");
      return;
    }
    if (page) {
      if (page === "letter" && inputCode(e) === "KeyE") accept();
      return;
    }
    if (ship) return;
    if (inputCode(e) === "KeyT" && site >= 0 && foot && !riding) menu("listen");
    if (foot && ["KeyH", "KeyK"].includes(inputCode(e)))
      toast("Return to the car first · P for free return");
    if (inputCode(e) === "KeyF") toggle();
    if (inputCode(e) === "KeyE") {
      if (foot) talk();
      else window.dispatchEvent(new Event("northstar-horn"));
    }
    if (inputCode(e) === "KeyB") board();
    if (inputCode(e) === "KeyV" && foot) view((v) => !v);
  });
  const pauseOnBlur = useEffectEvent(() => {
    if (enabled && !page) menu("pause");
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => handleKey(e);
    const blur = () => pauseOnBlur();
    window.addEventListener("keydown", down);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("blur", blur);
    };
  }, []);
  return {
    echoes: found,
    site,
    solve,
    sandbox,
    switchMode,
    cue,
    index,
    voice,
    best,
    journal,
    openJournal,
    listen: () => {
      mode(false);
      tune(true);
      mark(-1);
      track(true);
      menu("");
      openJournal(false);
    },
    archive: tapes.slice(0, cueAt(index)?.i ?? tapes.length),
    foot,
    first,
    riding,
    p,
    profile,
    save,
    menu,
    page,
    j,
    at,
    accept,
    notice,
    target,
    time,
    setSeconds,
    park,
    byCar,
    other,
    borrowed: !!wheels?.borrowed,
    home() {
      const car = wheels?.own();
      if (car) change(car);
    },
    arrival,
    canBus,
    bus,
    toggle,
    talk,
    board,
    choose: (i: number) => {
      tune(false);
      mark(i);
      track(i !== -2);
      menu("");
    },
  };
}
export type Life = ReturnType<typeof usePost>;
export function PostHUD({
  l,
  navigating,
  ship,
  garages,
  flats,
  company,
}: {
  /** Open the garage list, or the page for visiting someone's flat. */
  garages?: () => void;
  flats?: () => void;
  /** Who else is driving in the city. */
  company?: React.ReactNode;
  l: Life;
  navigating: boolean;
  ship: boolean;
}) {
  const [, refresh] = useState(0);
  const { p, j, page, profile, bus } = l,
    s = stops[l.target],
    here = stops[l.at],
    to = stops[j.to];
  if (page === "map" || page === "radio") return null;
  return (
    <div className="post">
      {!ship && !page && (
        <>
          {l.cue ? (
            <button className="post-card" onClick={() => l.menu("map")}>
              <small>
                88.4 FM, tape {l.cue.i + 1} of {tapes.length}
              </small>
              <strong>
                {l.cue.tape.title} <span>{l.cue.step + 1}/{l.cue.tape.path.length}</span>
              </strong>
              {l.cue.point.name} · {Math.round(distance(p, l.cue.point))} m
            </button>
          ) : (
            !navigating && (
              <button className="post-card" onClick={() => l.menu("map")}>
                <small>
                  {l.sandbox
                    ? "Free roam"
                    : "Mail round, " + profile.done + " done"}
                </small>
                <strong>
                  {s ? s.name : "Go anywhere"}{" "}
                  {s && (
                    <span
                      style={{
                        display: "inline-block",
                        transform:
                          "rotate(" +
                          (Math.atan2(s.x - p.x, p.z - s.z) + p.yaw) +
                          "rad)",
                      }}
                    >
                      ↑
                    </span>
                  )}
                </strong>
                {s
                  ? Math.round(distance(p, s)) +
                    " m　" +
                    (!l.sandbox && l.target === j.goal
                      ? (profile.carrying ? "Deliver to " : "Meet ") + s.person
                      : "Waypoint")
                  : "Press M for the map"}
              </button>
            )
          )}
          {l.site >= 0 && !l.riding && !l.voice && (
            <button
              className="ns-voice"
              onClick={() => (l.foot ? l.menu("listen") : l.toggle())}
            >
              <small>
                {l.echoes & (1 << l.site) ? "Recorded" : "Local signal"}
              </small>
              　{echoes[l.site].name} ·{" "}
              {l.foot ? "T　Listen" : label("KeyF") + "　Step out"}
            </button>
          )}
          {l.voice && (
            <div className="ns-voice">
              <small>Mina, 88.4 FM</small>
              <br />
              {l.voice}
            </div>
          )}
          <div className="post-help">
            {l.notice ||
              (l.cue && !l.foot
                ? l.index === 0
                  ? label("KeyW") + "　Drive through the amber arc"
                  : distance(p, l.cue.point) > 350
                    ? label("KeyM") +
                      "　Map · Field tapes · Return to the signal"
                    : "Follow the amber arcs　·　" +
                      label("Space") +
                      " brake　·　" +
                      label("KeyM") +
                      " map"
                : null) ||
              (l.riding ? (
                "Line 01　·　" +
                (bus.open
                  ? stops[bus.at].name + "　 B to exit"
                  : "Next " + stops[bus.next].name + " · " + bus.seconds + " s")
              ) : l.foot ? (
                <>
                  {!here && s && !l.cue && (
                    <span>WASD · Reach {s.person}’s gold ring　</span>
                  )}
                  {here && (
                    <button onClick={l.talk}>
                      {label("KeyE")}　Talk to {here.person}
                    </button>
                  )}
                  {l.arrival > 0 && !l.canBus && (
                    <span className="soon">
                      Bus · {l.arrival}s
                    </span>
                  )}
                  {l.canBus && <button onClick={l.board}>B　Board 01</button>}
                  {(l.other || l.byCar) && (
                    <button onClick={() => l.toggle()}>
                      {label("KeyF")}　Drive{l.other ? "　" + l.other.label : ""}
                    </button>
                  )}
                  {!here &&
                    !l.canBus &&
                    !l.byCar &&
                    !l.other &&
                    label("ShiftLeft") +
                      " run · " +
                      label("Space") +
                      " jump · " +
                      label("KeyV") +
                      " view"}
                </>
              ) : (
                <button onClick={() => l.toggle()}>
                  {Math.abs(p.speed) > 2
                    ? `${label("Space")} brake · ${label("KeyA")}/${label("KeyD")} steer · ${label("KeyM")} map`
                    : s && distance(p, s) < 16
                      ? label("KeyF") +
                        " step out · " +
                        label("KeyE") +
                        " talk to " +
                        s.person
                      : label("KeyW") +
                        " drive · " +
                        label("KeyA") +
                        "/" +
                        label("KeyD") +
                        " steer · " +
                        label("Space") +
                        " brake · " +
                        label("KeyF") +
                        " walk · P pause"}
                </button>
              ))}
          </div>
        </>
      )}
      {page && (
        <div className="post-cover">
          {page === "listen" && l.site >= 0 ? (
            <Listening l={l} />
          ) : page === "letter" && here ? (
            <article>
              <span className="pp-tag">
                Letter {profile.done + 1}, {here.name}
              </span>
              <h1>{here.person}</h1>
              <p>
                {profile.carrying
                  ? j.daily
                    ? "Just in time for today's collection. Thank you!"
                    : [
                        "You brought me a ticket! All nine shutters are up. Tomorrow we start the daily round.",
                        "That little brass key! I kept the oven ready. Stay for a loaf before you head on.",
                        "I know this handwriting. My sister always draws a little sun by the baking time.",
                        "The negatives survived! Come back after I hang the prints.",
                        "Look at that face. We used to take the flower boat across every Friday.",
                        "Violets from the river. I know the perfect song for this.",
                        "I can hear the old ferry bell underneath her voice. This goes in the film.",
                        "I can make that frame. Take a poster while the ink is still wet.",
                        "I'll put these along the pier. Everyone on the evening ferry will see them.",
                      ][l.at]
                  : j.daily
                    ? "The morning mail goes to " +
                      to.name +
                      ". Will you take it?"
                    : here.note}
              </p>
              <button onClick={l.accept}>
                {label("KeyE")}　
                {profile.carrying
                  ? profile.done === 0
                    ? "Give Sana the bakery key"
                    : "Hand over the letter"
                  : "Carry to " + to.name}
              </button>
              <button onClick={() => l.menu("")}>Later</button>
            </article>
          ) : (
            <div className="pause">
              <section className="pp pause-menu">
                <h1>Paused</h1>
                <button className="pp-btn go" onClick={() => l.menu("")}>
                  Resume <kbd>P</kbd>
                </button>
                <button className="pp-btn" onClick={() => l.menu("map")}>
                  Map <kbd>{label("KeyM")}</kbd>
                </button>
                {garages && (
                  <button className="pp-btn" onClick={garages}>
                    Garages
                  </button>
                )}
                {flats && (
                  <button className="pp-btn" onClick={flats}>
                    Visit a house
                  </button>
                )}
                <button className="pp-btn" onClick={() => l.switchMode(!l.sandbox)}>
                  {l.sandbox ? "Follow the mail round" : "Switch to free roam"}
                </button>
                {l.foot && !l.riding && !l.byCar && (
                  <button
                    className="pp-btn"
                    onClick={() => {
                      l.toggle(true);
                      l.menu("");
                    }}
                  >
                    Bring my car here
                  </button>
                )}
                {l.borrowed && (
                  <button
                    className="pp-btn"
                    onClick={() => {
                      l.home();
                      l.menu("");
                    }}
                  >
                    Back to my own car
                  </button>
                )}
                <button className="pp-btn" onClick={() => location.assign("/")}>
                  Main menu
                </button>
              </section>
              <section className="pp">
                <h2>
                  {j.finished
                    ? "All done. New mail tomorrow."
                    : profile.carrying
                      ? "Letter on board for " + to.name
                      : "Letter waiting at " + stops[j.from].name}
                </h2>
                <div className="pause-score">
                  <div>
                    <b>{profile.credits}</b> stamps
                  </div>
                  <div>
                    <b>{profile.done}</b> letters delivered
                  </div>
                  <div>
                    <b>{l.archive.length}/7</b> tapes found
                  </div>
                  <div>
                    <b>{echoes.filter((_, i) => l.echoes & (1 << i)).length}/5</b> recordings
                  </div>
                </div>
              </section>
              <section className="pp">
                <h2>Your driver</h2>
                <div className="pause-coats">
                  {coats.map((color, i) => (
                    <button
                      key={i}
                      className="coat"
                      disabled={profile.done < unlock[i]}
                      aria-pressed={profile.coat === i}
                      title={profile.done < unlock[i] ? "Unlocks after " + unlock[i] + " letters" : "Jacket"}
                      style={{ background: color }}
                      onClick={() => l.save({ ...profile, coat: i })}
                    >
                      {profile.done < unlock[i] ? unlock[i] : ""}
                    </button>
                  ))}
                  <button className="pp-btn small" onClick={() => l.save({ ...profile, skin: (profile.skin + 1) % 3 })}>
                    Skin tone
                  </button>
                  <button className="pp-btn small" onClick={() => l.save({ ...profile, hat: !profile.hat })}>
                    Cap {profile.hat ? "on" : "off"}
                  </button>
                </div>
              </section>
              {company}
              <section className="pp" style={{ gridColumn: "1 / -1" }}>
                <h2>Keys</h2>
                <div className="pause-keys">
                  {(
                    [
                      [label("KeyW") + " " + label("KeyS"), "Go, reverse"],
                      [label("KeyA") + " " + label("KeyD"), "Steer"],
                      [label("Space"), "Brake"],
                      [label("KeyF"), "Get out, or drive any car you stand beside"],
                      [label("KeyE"), "Horn or talk"],
                      [label("KeyV"), "Change view, or sit inside the car"],
                      ["G", "Open a garage door"],
                      ["Z", "See who lives here"],
                      ["Y", "Repair, when stopped"],
                      ["C", "Look behind"],
                      ["J", "Lights"],
                      ["Q", "Radio"],
                      ["O", "Hide the screen text"],
                      ["H", "Helicopter"],
                      ["K", "Kite"],
                      ["B", "Bus"],
                    ] as const
                  ).map(([key, what]) => (
                    <span key={what}>
                      <kbd>{key}</kbd> {what}
                    </span>
                  ))}
                </div>
                <details>
                  <summary>Change the driving keys</summary>
                  <div>
                    {actions.map((action, i) => (
                      <label key={action}>
                        {action}
                        <select
                          value={bindings[i]}
                          onChange={(e) => {
                            bind(i, e.target.value);
                            refresh((v) => v + 1);
                          }}
                        >
                          {bindings.map((c) => (
                            <option key={c} value={c}>
                              {c.replace("Key", "")}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                </details>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
