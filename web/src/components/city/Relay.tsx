"use client";
import { pass, nearestPass } from "@/lib/city/relief";
import { useEffectEvent, useCallback, useEffect, useState } from "react";
import { crossings, shores } from "@/lib/city/sound";
import "./relay.css";

// Each approach takes the driver through the places that depend on the relay.
export const jobs: [string, number, number][][] = [
  [],
  [],
  [["Collect the market lanterns", -2, -1]],
  [
    ["Restart the terrace pump", 2, -2],
    ["Open the sluice", -1, -2],
  ],
  [
    ["Guide the fleet in", -3, 2],
    ["Light the eastern pier", 3, 2],
  ],
  [
    ["Tune the roof aerial", -2, 1],
    ["Carry the broadcast", 1, -2],
  ],
  [
    ["Collect the clay", 2, -2],
    ["Fire the west kiln", -2, -2],
    ["Deliver the tiles", -2, 2],
  ],
];
type Pose = { x: number; z: number; yaw: number; speed: number };
export function useRelay(city: string, pose: Pose | null, active: boolean) {
  const key = "lights.v1." + city;
  const [mask, setMask] = useState(() => {
    try {
      return (Number(localStorage.getItem(key)) & 127) | 1;
    } catch {
      return 1;
    }
  });
  const [choice, choose] = useState(() => {
    try {
      return Number(localStorage.getItem(key + ".choice")) || 1;
    } catch {
      return 1;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key + ".choice", String(choice));
    } catch {}
  }, [choice, key]);
  const [log, report] = useState("");
  const [warp, setWarp] = useState<{
    x: number;
    z: number;
    yaw: number;
  } | null>(null);
  const [chart, toggle] = useState(false);
  const [intro, begin] = useState(
    () => !/[?&](destination=|garage=1)/.test(location.search),
  );
  const lit = (i: number) => !!(mask & (1 << i));
  const frontier = shores
    .map((_, i) => i)
    .filter(
      (i) =>
        !lit(i) &&
        crossings.some(([a, b]) => (a === i && lit(b)) || (b === i && lit(a))),
    );
  const target = frontier.includes(choice) ? choice : (frontier[0] ?? 0);
  const restore = useCallback(
    (i: number) => {
      if (mask & (1 << i)) return;
      const next = mask | (1 << i);
      setMask(next);
      try {
        localStorage.setItem(key, String(next));
      } catch {}
      report(
        (next === 127
          ? "All seven lights are on. "
          : shores[i].name + " online. ") + shores[i].voice,
      );
    },
    [mask, key],
  );
  const [week] = useState(() => Math.floor(Date.now() / 604800000));
  const [tour, setTour] = useState<{ start: number; step: number } | null>(
    null,
  );
  const circuit =
    week % 2 ? [1, 5, 2, 0, 4, 6, 3, 0] : [3, 6, 4, 0, 2, 5, 1, 0];
  const [best, setBest] = useState(() => {
    try {
      return localStorage.getItem(key + "." + week);
    } catch {
      return null;
    }
  });
  const [stages, stage] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key + ".jobs") ?? "[]");
      return jobs.map((list, i) =>
        Number.isInteger(saved[i]) && saved[i] >= 0 && saved[i] <= list.length
          ? saved[i]
          : 0,
      );
    } catch {
      return Array(7).fill(0);
    }
  });
  const task = tour ? null : jobs[target][stages[target]];
  const goal = tour ? circuit[tour.step] : target;
  const district = shores[goal];
  const x = district.x + (task?.[1] ?? 0) * district.w,
    z = district.z + (task?.[2] ?? 0) * district.d;
  const [elapsed, setElapsed] = useState(0);
  const sample = useEffectEvent(() => {
    if (tour) setElapsed((performance.now() - tour.start) / 1000);
    if (!active || intro || chart || !pose) return;
    if (Math.hypot(x - pose.x, z - pose.z) > 30) return;
    const i = goal;
    if (task) {
      const next = stages.slice();
      next[i]++;
      stage(next);
      try {
        localStorage.setItem(key + ".jobs", JSON.stringify(next));
      } catch {}
      report(
        jobs[i][next[i]]?.[0] ?? "Signal ready. Reach the central diamond.",
      );
      return;
    }
    if (tour) {
      if (tour.step === circuit.length - 1) {
        const time = ((performance.now() - tour.start) / 1000).toFixed(1);
        setTour(null);
        report("Circuit complete · " + time + " s");
        if (!best || Number(time) < Number(best)) {
          setBest(time);
          try {
            localStorage.setItem(key + "." + week, time);
          } catch {}
        }
      } else setTour({ ...tour, step: tour.step + 1 });
    } else if (frontier.includes(i)) restore(i);
  });
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(sample, 80);
    return () => window.clearInterval(id);
  }, [active]);
  useEffect(() => {
    if (!log) return;
    const t = setTimeout(() => report(""), 6500);
    return () => clearTimeout(t);
  }, [log]);
  function jump(i: number) {
    const s = shores[i];
    setWarp({ x: s.x, z: s.z + 58, yaw: 0 });
    toggle(false);
  }
  function race() {
    jump(0);
    setTour({ start: performance.now(), step: 0 });
  }
  return {
    elapsed,
    x,
    z,
    stages,
    task,
    intro,
    begin,
    chart,
    toggle,
    warp,setWarp,
    jump,
    vista(fraction: number) {
      const i = Math.round((pass.length - 2) * fraction),
        a = pass[i],
        b = pass[i + 1];
      setWarp({ x: a.x, z: a.z, yaw: Math.atan2(a.x - b.x, a.z - b.z) });
      toggle(false);
    },
    lit,
    frontier,
    target: goal,
    choose,
    mask,
    restore,
    log,
    race,
    tour,
    setTour,
    best,
  };
}
type Relay = ReturnType<typeof useRelay>;
export function RelayHUD({
  start, resume,
  r,
  pose,
  city,
  fly,
}: {
  r: Relay;
  pose: Pose | null;
  city: string;
  fly: () => void;
  start: (sandbox:boolean) => void;
  resume: string;
}) {
  const s = shores[r.target],
    n = shores.filter((_, i) => r.lit(i)).length;
  const dx = r.x - (pose?.x ?? 0),
    dz = r.z - (pose?.z ?? 0);
  const onPass = pose ? nearestPass(pose.x, pose.z) : null;
  const climbing =
    onPass &&
    onPass.distance < 14 &&
    onPass.index > 0 &&
    onPass.index < pass.length - 3 &&
    !r.tour;
  const turn = Math.atan2(dx, -dz) + (pose?.yaw ?? 0);
  if (r.intro)
    return (
      <div className="shore intro">
        <small>GIT CITY　 /　{city}　 •　 03</small>
        <h1>
          Northstar
          <br />
          <em>Stories</em>
        </h1>
        <p>
          {n === 1
            ? "The storm shut six districts down. Find Noor at Crown Post and bring the old bakery back to life."
            : n === 7
              ? "The network is back. Race the weekly circuit through all seven districts."
              : n +
                " lights are on. Pick up the signal and reconnect " +
                s.name +
                "."}
        </p>
        <button onClick={() => start(false)}>{resume || "Take the wheel"}　→</button>
        <button className="garage" onClick={() => start(true)}>Git City · Sandbox</button>
        <button
          className="garage"
          onClick={() => location.assign("/?garage=1")}
        >
          Choose car & city
        </button>
      </div>
    );
  return (
    <div className="shore">
      <button className="dispatch" onClick={() => r.toggle(!r.chart)}>
        <small>
          {r.tour
            ? r.elapsed.toFixed(1) +
              " s · Circuit　" +
              (r.tour.step + 1) +
              " / 8"
            : "Districts lit　" + n + " / 7"}
          　＋
        </small>
        <strong>
          {climbing
            ? onPass.index < 56
              ? "Juniper Rise"
              : onPass.index < 104
                ? "Lake Azure"
                : onPass.index < 212
                  ? "Snowcap Pass"
                  : "Cedar Valley"
            : !r.tour && n === 7
              ? "Network restored"
              : s.name}{" "}
          <span style={{ transform: "rotate(" + turn + "rad)" }}>↑</span>
        </strong>
        <div>
          {climbing
            ? "Calder Scenic Drive · " + Math.round(onPass.y + 7) + " m ASL"
            : n === 7 && !r.tour
              ? "Open the weekly circuit"
              : Math.round(Math.hypot(dx, dz)) +
                " m　·　" +
                (r.task?.[0] ?? "Drive under the diamond")}
        </div>
      </button>
      {!r.chart && r.log && <div className="radio">{r.log}</div>}
      {r.chart && (
        <section>
          <small>Signal chart　/　{city}</small>
          <button onClick={() => r.toggle(false)} style={{ float: "right" }}>
            Close
          </button>
          <p>
            Cross a bridge from a lit district. Follow the gold line through
            local stops to the central diamond or hit six kite gates on a flight
            to that shore. Lit districts become fast travel stops.
          </p>
          {shores.map(({ name, color }, i) => (
            <button
              key={i}
              disabled={!!r.tour || (!r.lit(i) && !r.frontier.includes(i))}
              onClick={() => {
                if (r.lit(i)) r.jump(i);
                else {
                  r.choose(i);
                  r.toggle(false);
                }
              }}
            >
              <b style={{ color }}>◆　</b>
              {name}
              <span>
                {r.lit(i)
                  ? "Travel"
                  : r.frontier.includes(i)
                    ? "Track"
                    : "Offline"}
              </span>
            </button>
          ))}
          {!r.tour && (
            <>
              <small>Calder Scenic Drive</small>
              {["North Gate", "Lake Azure", "Snowcap Pass", "Cedar Valley"].map(
                (name, i) => (
                  <button
                    key={name}
                    onClick={() => r.vista([0, 0.206, 0.417, 0.76][i])}
                  >
                    {name}
                    <span>Travel</span>
                  </button>
                ),
              )}
            </>
          )}
          {n === 7 ? (
            <button onClick={() => (r.tour ? r.setTour(null) : r.race())}>
              {r.tour ? "End circuit" : "Race the weekly circuit"}{" "}
              {r.best && " · Best " + r.best + " s"}
            </button>
          ) : (
            <button
              onClick={() => {
                r.toggle(false);
                fly();
              }}
            >
              Fly to {s.name}　↗
            </button>
          )}
          <button
            className="garage"
            onClick={() => location.assign("/?garage=1")}
          >
            Garage & city selection
          </button>
        </section>
      )}
    </div>
  );
}
