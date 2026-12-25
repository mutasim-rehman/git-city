"use client";
import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CityId } from "@/lib/types";
import type { CityLayoutResult } from "@/lib/city/layout";
import {
  CAR_VARIANTS,
  DEFAULT_CAR_VARIANT,
  type CarVariant,
} from "@/game/content/cars";
import {
  allocateInkSessionToken,
  parseInkMode,
  type InkMode,
} from "@/components/city/ink/Mode";
import "../components/city/road.css";
import "../components/city/post.css";
import "../components/city/relay.css";
import "../components/city/skyline.css";
import { DEFAULT_GARAGE, garageById, garageExit } from "@/lib/city/garages";
import "./northstar.css";
import "./paper.css";

const Garage = dynamic(
  () => import("@/components/GarageScreen").then((m) => m.GarageScreen),
  {
    ssr: false,
    loading: () => (
      <div className="ns-copy">
        <span className="pp-tag">Rolling up the doors…</span>
      </div>
    ),
  },
);
const Flat = dynamic(
  () => import("@/components/FlatScreen").then((m) => m.FlatScreen),
  {
    ssr: false,
    loading: () => (
      <div className="ns-copy">
        <span className="pp-tag">Ringing the bell…</span>
      </div>
    ),
  },
);
const World = dynamic(
  () => import("@/components/CityCanvas").then((m) => m.CityCanvas),
  { ssr: false },
);
const InkLab = dynamic(
  () => import("@/components/city/ink/Lab").then((m) => m.InkLab),
  {
    ssr: false,
    loading: () => (
      <div className="ns-copy">
        <small>Loading Project Ink laboratory…</small>
      </div>
    ),
  },
);
const cities: CityId[] = ["islamabad", "lahore", "karachi"];
type Phase = "title" | "license" | "garage" | "flat" | "departure" | "play";
/** A full-screen page opened on top of the running city. */
type Over = { garage: string; all?: boolean } | { flat: string; project: number | null } | null;
const storage = "northstar.garage.v1";
/** The cover is painted for the hour on the reader's own clock. The server never knows it, so it sends the day. */
const still = () => () => {},
  hourOfCover = () => {
    const h = new Date().getHours();
    return h < 6 || h >= 20 ? "ns-art night" : h >= 17 ? "ns-art dusk" : "ns-art";
  };
const Mast = () => (
  <div className="ns-mast">
    <svg viewBox="0 0 50 50" aria-hidden="true">
      <path d="M14 49 23.6 19h2.8L36 49M18 37h14M20.6 28h8.8M18 37l11.4-9M32 37l-11.4-9M14 49l18-12M36 49 18 37" fill="none" stroke="#17181d" strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M12.5 18.5a12.5 12.5 0 0 1 0-16.5M37.5 18.5a12.5 12.5 0 0 0 0-16.5M6.5 22a19 19 0 0 1 0-23M43.5 22a19 19 0 0 0 0-23" fill="none" stroke="#17181d" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M25 1l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L25 16.2l-6.1 3.4 1.4-6.8-5.1-4.7 6.9-.8Z" fill="#cf4b32" stroke="#17181d" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
    <b>88.4</b>
    <span>FM</span>
    <span>No. 1</span>
  </div>
);
class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="ns-front">
        <div className="ns-art" />
        <div className="ns-shade" />
        <div className="ns-copy" role="alert">
          <div className="ns-wait pp">
            <h2>Signal lost</h2>
            <p>The 3D scene could not start. Check that WebGL is switched on, then reload.</p>
            <button className="pp-btn go" onClick={() => location.reload()}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
export default function Home() {
  const [phase, set] = useState<Phase>("title"),
    [name, identify] = useState(""),
    [returning, remember] = useState(false);
  const [city, select] = useState<CityId>("islamabad"),
    [car, choose] = useState(DEFAULT_CAR_VARIANT);
  const [data, receive] = useState<{
    city: CityId;
    layout: CityLayoutResult;
  } | null>(null);
  const [garage, park] = useState(DEFAULT_GARAGE),
    [over, open] = useState<Over>(null),
    [outing, leave] = useState(0);
  const start = useMemo(() => garageExit(garageById(garage)), [garage]);
  const [status, report] = useState("Opening the city archive"),
    [error, fail] = useState(""),
    [stream, measure] = useState(0);
  const [terrain, ready] = useState(false),
    [tiles, tile] = useState(0);
  const [slow, delay] = useState(false),
    [music, sound] = useState(false),
    [free, roam] = useState(false);
  const [destination, address] = useState<string | null>(null),
    [legacy, old] = useState(false),
    [inkMode, setInkMode] = useState<InkMode>("off");
  const terrainSessionToken = useRef(allocateInkSessionToken());
  const layoutSessionToken = useRef(allocateInkSessionToken());
  const saved = useRef<{ name: string; city: CityId; free: boolean } | null>(
    null,
  );
  const cover = useSyncExternalStore(still, hourOfCover, () => "ns-art");
  const muted = useRef(false);
  const audio = useRef<HTMLAudioElement>(null);
  const prepare = phase !== "title" && phase !== "flat" && inkMode !== "lab";
  const layout =
    (legacy || terrain) && data?.city === city ? data.layout : null;
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const parsedInk = parseInkMode(location.search);
    setInkMode(parsedInk);
    terrainSessionToken.current = allocateInkSessionToken();
    layoutSessionToken.current = allocateInkSessionToken();
    old(q.get("version") === "2");
    address(q.get("destination"));
    roam(q.has("sandbox"));
    if (parsedInk === "lab") return;
    try {
      const v = JSON.parse(localStorage.getItem(storage) || "{}");
      const selected =
        cities.includes(v.city) && !q.has("destination") ? v.city : "islamabad";
      const mode =
        q.has("sandbox") || (!q.has("destination") && v.free === true);
      select(selected);
      roam(mode);
      if (CAR_VARIANTS.includes(v.car)) choose(v.car);
      if (typeof v.garage === "string") park(garageById(v.garage).id);
      if (typeof v.name === "string" && v.name.trim()) {
        saved.current = {
          name: v.name.slice(0, 24),
          city: selected,
          free: mode,
        };
        identify(saved.current.name);
        remember(CAR_VARIANTS.includes(v.car));
      }
    } catch {}
    if (q.has("garage") || q.has("destination") || q.get("version") === "2")
      set("license");
  }, []);
  function musicOn(on: boolean) {
    muted.current = !on;
    sound(on);
    if (!audio.current) return;
    audio.current.volume = 0.32;
    if (on) void audio.current.play().catch(() => sound(false));
    else audio.current.pause();
  }
  useEffect(() => {
    if (phase !== "play") return;
    const a = audio.current!;
    const id = setInterval(() => {
      a.volume = Math.max(0, a.volume - 0.016);
      if (!a.volume) {
        a.pause();
        clearInterval(id);
      }
    }, 70);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (!prepare || legacy || terrain) return;
    let active = true;
    const token = allocateInkSessionToken();
    terrainSessionToken.current = token;
    void import("@/components/city/terrainCache")
      .then((m) => m.prepareTerrain(tile))
      .then(() => {
        if (active && terrainSessionToken.current === token) ready(true);
      })
      .catch(() => {
        if (active && terrainSessionToken.current === token) fail("Could not prepare the terrain.");
      });
    return () => {
      active = false;
      terrainSessionToken.current = allocateInkSessionToken();
    };
  }, [prepare, legacy, terrain]);
  useEffect(() => {
    if (!prepare) return;
    let stale = false,
      layoutTimeout = 0,
      worker: Worker | undefined;
    const token = allocateInkSessionToken();
    layoutSessionToken.current = token;
    fail("");
    measure(0);
    receive(null);
    report("Reading the city roster");
    void import("@/components/GarageScreen").catch(() => {
      if (!stale && layoutSessionToken.current === token) fail("The garage could not open.");
    });
    async function build() {
      const { loadWorld } = await import("@/lib/district/world");
      const lots = await loadWorld(city, legacy);
      if (stale || layoutSessionToken.current !== token) return;
      report("Laying out streets and addresses");
      const result = await new Promise<CityLayoutResult>((resolve, reject) => {
        function fallback() {
          clearTimeout(layoutTimeout);
          if (stale) return;
          worker?.terminate();
          void import("@/lib/city/layout")
            .then((m) => m.computeCityLayout(lots))
            .then(resolve, reject);
        }
        try {
          worker = new Worker(
            new URL("../lib/city/layout.worker.ts", import.meta.url),
          );
          layoutTimeout = window.setTimeout(fallback, 25000);
          worker.onmessage = ({ data }) => {
            clearTimeout(layoutTimeout);
            worker?.terminate();
            resolve(data);
          };
          worker.onerror = fallback;
          worker.onmessageerror = fallback;
          worker.postMessage(lots);
        } catch {
          fallback();
        }
      });
      if (stale || layoutSessionToken.current !== token) return;
      if (!result.buildings.length) throw Error("Empty roster");
      receive({ city, layout: result });
      report("Preparing lighting and physics");
      void import("@/components/CityCanvas").catch(() => {
        if (!stale && layoutSessionToken.current === token) fail("The world module could not load.");
      });
    }
    void build().catch(() => {
      if (!stale && layoutSessionToken.current === token)
        fail(
          "Could not prepare " + city + ". Check your connection and retry.",
        );
    });
    return () => {
      stale = true;
      layoutSessionToken.current = allocateInkSessionToken();
      clearTimeout(layoutTimeout);
      worker?.terminate();
    };
  }, [prepare, city, legacy]);
  useEffect(() => {
    if (phase !== "departure" && phase !== "garage") return;
    const id = setTimeout(() => delay(true), 24000);
    function lost(e: Event) {
      e.preventDefault();
      fail("Graphics connection lost. Reload to reconnect.");
    }
    document.addEventListener("webglcontextlost", lost, true);
    return () => {
      clearTimeout(id);
      delay(false);
      document.removeEventListener("webglcontextlost", lost, true);
    };
  }, [phase]);
  function save(id: CarVariant, from: string) {
    choose(id);
    park(from);
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({
          car: id,
          garage: from,
          city,
          free,
          name: name.trim(),
          biome: "alpine",
        }),
      );
    } catch {}
  }
  /** Out of a garage in the city: the same world, a fresh car. */
  function driveOut(id: CarVariant, from: string) {
    try {
      localStorage.setItem("wear." + id, "0");
    } catch {}
    save(id, from);
    leave((n) => n + 1);
    open(null);
  }
  function enter(id: CarVariant, from = garage) {
    if (!name.trim() || error) return;
    save(id, from);
    const q = new URLSearchParams(location.search);
    q.delete("garage");
    if (free) q.set("sandbox", "1");
    else q.delete("sandbox");
    history.replaceState(null, "", location.pathname + (q.size ? "?" + q : ""));
    set("departure");
  }
  if (inkMode === "lab") {
    return (
      <main className="ns" data-ink-mode="lab">
        <SceneBoundary>
          <InkLab />
        </SceneBoundary>
      </main>
    );
  }
  return (
    <main className="ns" data-ink-mode={inkMode}>
      <SceneBoundary>
        <audio ref={audio} src="/audios/afterhours.mp3" preload="none" loop />
        {(phase === "departure" || phase === "play") && layout && (
          <div className="ns-world">
            <World
              city={city}
              buildings={layout.buildings}
              layoutResult={layout}
              playerName={name.trim()}
              carVariant={car}
              startInStreetMode
              fullHeight
              initialBiome="alpine"
              destinationUsername={city === "islamabad" ? destination : null}
              cityActive={phase === "play" && !over}
              asleep={!!over}
              start={start}
              outing={outing}
              onGarage={(id) => open({ garage: id ?? garage, all: !id })}
              onVisit={(user, project = null) => open({ flat: user, project })}
              inkMode={inkMode}
              onStream={measure}
              onPrepared={phase === "departure" ? () => set("play") : undefined}
            />
          </div>
        )}
        {over && (
          <div className="ns-front over">
            {"garage" in over ? (
              <Garage initialCar={car} initialGarage={over.garage} visiting={!over.all} inkMode={inkMode} onStart={driveOut} back={() => open(null)} />
            ) : (
              <Flat city={city} person={over.flat} project={over.project} back={() => open(null)} />
            )}
          </div>
        )}
        {phase !== "play" && (
          <div className={"ns-front " + phase}>
            <div className={cover} />
            <div className="ns-shade" />
            {phase === "garage" && (
              <>
                <Garage initialCar={car} initialGarage={garage} inkMode={inkMode} onStart={enter} back={() => set(returning ? "title" : "license")} />
              </>
            )}
            {phase === "flat" && <Flat city={city} onCity={select} back={() => set("title")} />}
            {(phase === "title" || phase === "license") && (
              <>
                <Mast />
                <div className="ns-copy">
                  {phase === "title" ? (
                    <>
                      <h1>
                        Northstar
                        <span lang="ur" dir="rtl">
                          قطبی ستارہ
                        </span>
                      </h1>
                      <div className="ns-band">The Lost Frequency</div>
                      <p>
                        {returning
                          ? "Welcome back, " + name + ". The car is where you left it."
                          : "A silent radio station is back on air. Follow the sound into the mountains."}
                      </p>
                      <div className="ns-menu">
                        <button
                          className="pp-btn go"
                          onClick={() => {
                            if (!muted.current) musicOn(true);
                            if (returning) enter(car);
                            else set("license");
                          }}
                        >
                          {returning ? "Continue" : "Start driving"} <small>{returning ? garageById(garage).name : "New driver"}</small>
                        </button>
                        {returning && (
                          <button
                            className="pp-btn"
                            onClick={() => {
                              if (!muted.current) musicOn(true);
                              set("garage");
                            }}
                          >
                            Garages <small>Change car</small>
                          </button>
                        )}
                        <button className="pp-btn" onClick={() => set("flat")}>
                          Visit a house <small>See anyone’s projects</small>
                        </button>
                        {returning && (
                          <button className="pp-btn" onClick={() => set("license")}>
                            Driver <small>Name, city, mode</small>
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <form
                      className="ns-form pp"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (name.trim()) set("garage");
                      }}
                    >
                      <h2>Who’s driving?</h2>
                      <label>
                        Your name
                        <input autoFocus required placeholder="Type a name" value={name} maxLength={24} onChange={(e) => identify(e.target.value)} />
                      </label>
                      <legend>City</legend>
                      <div className="ns-options">
                        {cities.map((c) => (
                          <button
                            type="button"
                            className="pp-btn small"
                            key={c}
                            aria-pressed={c === city}
                            onClick={() => {
                              select(c);
                              address(null);
                            }}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                      <legend>How to play</legend>
                      <div className="ns-options">
                        {["Follow the story", "Free roam"].map((m, i) => (
                          <button key={m} type="button" className="pp-btn small" aria-pressed={free === !!i} onClick={() => roam(!!i)}>
                            {m}
                          </button>
                        ))}
                      </div>
                      <div className="ns-row">
                        <button
                          type="button"
                          className="pp-btn"
                          onClick={() => {
                            const previous = saved.current;
                            if (previous) {
                              identify(previous.name);
                              select(previous.city);
                              roam(previous.free);
                            }
                            fail("");
                            set("title");
                          }}
                        >
                          Back
                        </button>
                        <button disabled={!name.trim()} className="pp-btn go">
                          Pick a garage →
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </>
            )}
            {phase === "departure" && (
              <div className="ns-copy" role="status">
                <div className="ns-wait pp">
                  <span className="pp-tag">On the way, {name}</span>
                  <h2>{city}</h2>
                  <p>
                    {free
                      ? "Press M for the map. Pick any road to plot a route."
                      : "Listen for three notes, then drive through the amber arcs to catch the signal."}
                  </p>
                  <div className="ns-meter">
                    <i style={stream ? { width: stream + "%", animation: "none" } : undefined} />
                  </div>
                  <small>
                    {stream === 100
                      ? "Checking the first frames"
                      : stream
                        ? "Building nearby blocks, " + stream + "%"
                        : !terrain && !legacy && tiles
                          ? "Shaping the hills, " + tiles + " of 36"
                          : status}
                  </small>
                </div>
              </div>
            )}
            {phase !== "garage" && phase !== "flat" && (
              <footer>
                <a className="pp-btn small" href="/music.txt" target="_blank">
                  Music credits
                </a>
                <button className="pp-btn small" onClick={() => musicOn(!music)}>
                  Music {music ? "on" : "off"}
                </button>
              </footer>
            )}
            {(error || (slow && phase === "departure")) && (
              <div className="ns-error pp" role="alert">
                {error || "Still getting the road ready. You can keep waiting."}{" "}
                <button className="pp-btn small" onClick={() => location.reload()}>Try again</button>
              </div>
            )}
          </div>
        )}
      </SceneBoundary>
    </main>
  );
}
