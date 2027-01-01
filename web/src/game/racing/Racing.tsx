"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  CAR_VARIANTS,
  DIAL,
  getGameCarConfig,
  type CarVariant,
} from "../content/cars";
import type { Snapshot } from "./server";
import { levels, tracks, spawn, type Point, type Course } from "./tracks";
import "./racing.css";
import { RaceFeed } from "./feed";

type Pose = Point & { yaw: number };
export type EventDrive = {
  feed: RaceFeed;
  warp: Pose;
  code: string;
  car: CarVariant;
  locked: boolean;
  gate: Point | null;
  line: Point[];
  rules: Snapshot["rules"];
};
type Props = {
  city: string;
  name: string;
  car: CarVariant;
  pose: RefObject<Pose & { speed: number }>;
  drive: (v: EventDrive | null) => void;
  close: () => void;
};
const clock = (ms: number) =>
  Math.floor(ms / 60000) +
  ":" +
  ((ms % 60000) / 1000).toFixed(2).padStart(5, "0");
function MapLine({ t, next }: { t: Course; next: number }) {
  const xs = t.gates.map((g) => g.x),
    zs = t.gates.map((g) => g.z),
    x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    h = Math.max(...zs) - z,
    k = Math.max(w, h) / 60;
  const line = t.gates.map((g) => g.x + "," + g.z).join(" "),
    q = t.gates[next];
  return (
    <svg
      aria-label="Race route"
      viewBox={[x - k * 4, z - k * 4, w + k * 8, h + k * 8].join(" ")}
    >
      <polyline
        points={line}
        fill="none"
        stroke="#62dada"
        strokeWidth={k}
        strokeLinejoin="round"
      />
      <circle cx={q.x} cy={q.z} r={2 * k} fill="#ffc461" />
      <circle
        cx={t.gates.at(-1)!.x}
        cy={t.gates.at(-1)!.z}
        r={k}
        fill="white"
      />
    </svg>
  );
}
export default function Racing({ city, name, car, pose, drive, close }: Props) {
  const recorded = useRef("");
  const [result, setResult] = useState("");
  const [race, setRace] = useState<Snapshot>(),
    [input, setInput] = useState(""),
    [error, fail] = useState(""),
    [now, tick] = useState(0);
  const [feed] = useState(() => new RaceFeed());
  const session = useRef({
      key: "",
      code: "",
      revision: 0,
      start: 0,
      offset: 0,
    }),
    busy = useRef(false),
    alive = useRef(true),
    audio = useRef<AudioContext | null>(null);
  const storage = "racing:" + city;
  const me = race?.players.find((p) => p.id === race.me);
  const running = !!race?.start && !race.end && !me?.finish && !me?.dnf;
  const left = race ? Math.ceil((race.start - now) / 1000) : 0;
  const locked = !running || left > 0;
  const queue = useRef<{ action: string; data: object }[]>([]);
  function send(action: string, data = {}) {
    if (
      !audio.current &&
      ["join", "create"].includes(action) &&
      window.AudioContext
    )
      audio.current = new AudioContext();
    if (
      ["create", "join"].includes(action) &&
      (busy.current || queue.current.length || session.current.key)
    )
      return;
    queue.current.push({ action, data });
  }
  useEffect(() => {
    alive.current = true;
    const s = session.current;
    try {
      const saved = sessionStorage.getItem(storage);
      if (saved) Object.assign(s, JSON.parse(saved));
    } catch {
      /* Private browsing may disable storage. */
    }
    const remember = () => {
      try {
        if (!s.key) sessionStorage.removeItem(storage);
        else
          sessionStorage.setItem(
            storage,
            JSON.stringify({ key: s.key, code: s.code }),
          );
      } catch {
        /* The live session still works in memory. */
      }
    };
    let timer: ReturnType<typeof setTimeout>;
    const abort = new AbortController();
    async function poll() {
      if (!alive.current) return;
      const command = queue.current.shift();
      if (!command && !s.key) {
        timer = setTimeout(poll, 100);
        return;
      }
      const action = command?.action ?? (s.start ? "pose" : "poll");
      const before = Date.now();
      busy.current = true;
      try {
        const res = await fetch("/api/racing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city,
            name,
            car,
            action,
            key: s.key,
            code: s.code,
            revision: s.revision,
            p: pose.current,
            ...command?.data,
          }),
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(4000)]),
        });
        const json = await res.json();
        if (abort.signal.aborted) return;
        if (!res.ok) {
          if (/expired/i.test(json.error)) {
            s.key = "";
            s.start = 0;
            remember();
            setRace(undefined);
            drive(null);
          }
          fail(json.error);
        } else if (!json) {
          s.key = "";
          remember();
          drive(null);
          close();
          return;
        } else {
          const r: Snapshot = json.state,
            d = r.players.find((p) => p.id === r.me)!;
          const changed = s.key !== json.key;
          s.key = json.key;
          s.code = r.code;
          s.start = r.end || d.finish || d.dnf ? 0 : r.start;
          s.revision = d.revision;
          s.offset = r.now - (before + Date.now()) / 2;
          if (changed) remember();
          tick(Date.now() + s.offset);
          feed.update(r);
          setRace(r);
          if (command) fail("");
          else fail((old) => (old.startsWith("Reconnecting") ? "" : old));
        }
      } catch {
        if (!abort.signal.aborted) fail("Reconnecting…");
      } finally {
        busy.current = false;
      }
      if (!abort.signal.aborted)
        timer = setTimeout(
          poll,
          queue.current.length ? 0 : s.start ? 150 : 550,
        );
    }
    void poll();
    const timerUI = setInterval(() => {
      if (s.start) tick(Date.now() + s.offset);
    }, 75);
    return () => {
      alive.current = false;
      abort.abort();
      clearTimeout(timer);
      clearInterval(timerUI);
      void audio.current?.close();
    };
  }, [city, name, car, storage, pose, drive, close, feed]);
  const grid = useRef<{ id: string; warp: Pose } | null>(null);
  const last = useRef("");
  useEffect(() => {
    if (!race || !me || !race.start) {
      if (grid.current) {
        grid.current = null;
        drive(null);
      }
      return;
    }
    const t = tracks[race.rules.track],
      id = [race.code, race.round, me.revision].join("/");
    if (grid.current?.id !== id)
      grid.current = { id, warp: spawn(t, me.passed, me.slot) };
    const token = [id, locked, me.passed, running].join("/");
    if (last.current === token) return;
    last.current = token;
    drive({
      feed,
      warp: grid.current.warp,
      car: race.rules.equal
        ? race.players.find((v) => v.slot === 0)!.car
        : me.car,
      code: race.code,
      locked,
      line: t.gates.slice(me.passed % (t.gates.length - 1)),
      gate: running ? t.gates[(me.passed % (t.gates.length - 1)) + 1] : null,
      rules: race.rules,
    });
  }, [race, me, drive, locked, running, feed]);
  useEffect(() => {
    const ctx = audio.current;
    if (!ctx || !running || left > 3 || left < 0) return;
    const tone = ctx.createOscillator(),
      gain = ctx.createGain();
    tone.frequency.value = left ? 480 : 960;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 0.24);
  }, [running, left]);
  useEffect(() => {
    if (!race?.end || !me || recorded.current === me.id + race.start) return;
    recorded.current = me.id + race.start;
    const track =
      storage +
      ":" +
      race.rules.track +
      ":" +
      (race.rules.circuit ? race.rules.laps : 0);
    const personal = track + ":" + name;
    try {
      const old = JSON.parse(localStorage.getItem(personal) || "{}");
      const winner = race.players[0];
      const record = Math.min(
        Number(localStorage.getItem(track)) || Infinity,
        winner.finish || Infinity,
      );
      if (Number.isFinite(record)) localStorage.setItem(track, String(record));
      const best = Math.min(old.best || Infinity, me.finish || Infinity);
      const stats =
        old.round === me.id + race.start
          ? old
          : {
              round: me.id + race.start,
              best,
              races: (old.races || 0) + 1,
              wins:
                (old.wins || 0) + Number(winner.id === me.id && !!me.finish),
            };
      localStorage.setItem(personal, JSON.stringify(stats));
      setResult(
        "Local record " +
          (Number.isFinite(record) ? clock(record) : "-") +
          " / PB " +
          (Number.isFinite(best) ? clock(best) : "-") +
          " / " +
          stats.wins +
          " wins / " +
          stats.races +
          " races",
      );
    } catch {
      setResult("Local records unavailable");
    }
  }, [race, me, name, storage]);
  if (!race || !me)
    return (
      <div className="gcRace sheet">
        <section>
          <small>GITCITY / MOTOR CLUB</small>
          <h1>Street racing</h1>
          <button className="gold" onClick={() => send("create")}>
            Create race
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send("join", { code: input });
            }}
          >
            <input
              autoFocus
              aria-label="Race code"
              placeholder="00000"
              inputMode="numeric"
              pattern="[1-9][0-9]{4}"
              required
              maxLength={5}
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
            />
            <button>Join race</button>
          </form>
          <p role="alert">{error}</p>
          <button onClick={close}>Back to city</button>
        </section>
      </div>
    );
  const r = race.rules,
    t = tracks[r.track],
    n = t.gates.length - 1,
    laps = r.circuit ? r.laps : 1,
    idx = (me.passed % n) + 1,
    host = race.host === me.id;
  const rules = (patch: Partial<typeof r>) => send("rules", { patch });
  const leave = <button onClick={() => send("leave")}>Return to city</button>;
  const board = (
    <ol>
      {race.players.map((v, i) => (
        <li key={v.id}>
          <b>
            {i + 1}　{v.name}
            {race.host === v.id ? " ★" : ""}
          </b>{" "}
          {race.start
            ? v.dnf
              ? "DNF"
              : v.finish
                ? clock(v.finish)
                : v.passed + "/" + n * laps
            : getGameCarConfig(
                r.equal
                  ? race.players.find((p) => p.id === race.host)!.car
                  : v.car,
              ).label +
              " · " +
              (race.now - v.seen > 5000
                ? "Offline"
                : v.ready
                  ? "Ready"
                  : "Waiting")}
        </li>
      ))}
    </ol>
  );
  if (running) {
    const p = pose.current,
      q = t.gates[idx];
    return (
      <div className="gcRace raceLive">
        <aside>
          <small>
            {t.name}　/　LAP {1 + Math.floor(me.passed / n)} OF {laps}
          </small>
          <h2>
            P{race.players.indexOf(me) + 1} / {race.players.length} &nbsp;　
            {clock(Math.max(0, now - race.start))}
          </h2>
          Gate {idx}/{n}　·　{Math.round(Math.abs(p.speed) * DIAL)} km/h
          <br />
          Lap {clock(Math.max(0, now - me.lapStart))}　 Best{" "}
          {me.best ? clock(me.best) : "—"}
          <br />
          <button onClick={() => send("reset")}>Reset</button>
          {leave}
        </aside>
        <aside>{board}</aside>
        <strong key={left > 0 ? left : 0}>
          {left > 0
            ? left
            : now - race.start < 900
              ? "GO"
              : error ||
                (me.miss ? (
                  "Missed gate · Reset"
                ) : me.wrong ? (
                  "Wrong way"
                ) : (
                  <span
                    style={{
                      transform:
                        "rotate(" +
                        (Math.atan2(q.x - p.x, p.z - q.z) + p.yaw) +
                        "rad)",
                    }}
                  >
                    ↑
                  </span>
                ))}
        </strong>
      </div>
    );
  }
  return (
    <div className="gcRace sheet">
      <section>
        <small>
          {race.start ? "CLASSIFICATION" : "STARTING LIST"}　/　
          {race.players.length} OF {r.max}
        </small>
        <h1>
          {race.end
            ? "Podium"
            : race.start
              ? me.dnf
                ? "DNF"
                : "Finished"
              : race.code}
        </h1>
        {!race.start && (
          <>
            <button
              onClick={() =>
                navigator.clipboard.writeText(race.code).then(
                  () => fail("Code copied"),
                  () => fail("Copy code " + race.code),
                )
              }
            >
              Copy code
            </button>
            <fieldset disabled={!host}>
              <select
                aria-label="Track"
                value={r.track}
                onChange={(e) =>
                  rules({ track: +e.target.value, circuit: false })
                }
              >
                {tracks.map((v, i) => (
                  <option key={i} value={i}>
                    {levels[v.level]} / {v.name}
                  </option>
                ))}
              </select>
              <MapLine t={t} next={0} />
              <small>
                {Math.round(t.length * laps)} m　·　~
                {Math.ceil((t.length * laps) / 19)} sec　·　Sprint
                {t.closed ? " / Circuit" : ""}
              </small>
              <div>
                {t.closed && (
                  <label>
                    Format{" "}
                    <select
                      value={r.circuit ? r.laps : 0}
                      onChange={(e) =>
                        rules({
                          circuit: !!+e.target.value,
                          laps: +e.target.value || 1,
                        })
                      }
                    >
                      <option value="0">Sprint</option>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <option value={i} key={i}>
                          Circuit × {i}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Grid{" "}
                  <select
                    value={r.max}
                    onChange={(e) => rules({ max: +e.target.value })}
                  >
                    {Array.from({ length: 11 }, (_, i) => (
                      <option key={i}>{i + 2}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Time{" "}
                  <select
                    value={r.hour}
                    onChange={(e) => rules({ hour: +e.target.value })}
                  >
                    {[8, 16, 22].map((h) => (
                      <option value={h} key={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {(["traffic", "contact", "equal", "rain"] as const).map(
                (k, i) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={r[k]}
                      onChange={() => rules({ [k]: !r[k] })}
                    />
                    {["Traffic", "Collisions", "Same car", "Rain"][i]}
                  </label>
                ),
              )}
            </fieldset>
            <select
              aria-label="Vehicle"
              disabled={r.equal && !host}
              value={
                r.equal
                  ? race.players.find((v) => v.id === race.host)!.car
                  : me.car
              }
              onChange={(e) => send("car", { car: e.target.value })}
            >
              {CAR_VARIANTS.map((c) => (
                <option value={c} key={c}>
                  {getGameCarConfig(c).label}
                </option>
              ))}
            </select>
            <button className="gold" onClick={() => send("ready")}>
              {me.ready ? "Unready" : "Ready"}
            </button>
          </>
        )}
        {race.end > 0 && (
          <div className="gcPodium">
            {race.players
              .filter((v) => v.finish)
              .slice(0, 3)
              .map((v, i) => (
                <div key={v.id}>
                  <b>#{i + 1}</b>
                  {v.name}
                  <small>{clock(v.finish)}</small>
                </div>
              ))}
          </div>
        )}
        {board}
        {race.end > 0 && <small>{result}</small>}
        <p role="status">{error}</p>
        {host &&
          (!race.start ? (
            <>
              <button className="gold" onClick={() => send("start")}>
                Start race
              </button>
              <button onClick={() => send("cancel")}>Cancel race</button>
            </>
          ) : (
            race.end > 0 && (
              <button className="gold" onClick={() => send("rematch")}>
                Rematch
              </button>
            )
          ))}
        {leave}
      </section>
    </div>
  );
}
