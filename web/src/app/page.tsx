"use client";
import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useRef, useState } from "react";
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
import "./northstar.css";

const Garage = dynamic(
  () => import("@/components/CarShowroom").then((m) => m.CarShowroom),
  {
    ssr: false,
    loading: () => (
      <div className="ns-copy">
        <small>Preparing the workshop…</small>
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
type Phase = "title" | "license" | "garage" | "departure" | "play";
const storage = "northstar.garage.v1";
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
          <h2>Signal lost</h2>
          <p>
            The 3D scene could not start. Check that WebGL is enabled and
            reload.
          </p>
          <button className="ns-go" onClick={() => location.reload()}>
            Retry ↻
          </button>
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
  const muted = useRef(false);
  const audio = useRef<HTMLAudioElement>(null);
  const prepare = phase !== "title" && inkMode !== "lab";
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
    void import("@/components/CarShowroom").catch(() => {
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
  function enter(id: CarVariant) {
    if (!name.trim() || error) return;
    choose(id);
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({
          car: id,
          city,
          free,
          name: name.trim(),
          biome: "alpine",
        }),
      );
    } catch {}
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
              cityActive={phase === "play"}
              inkMode={inkMode}
              onStream={measure}
              onPrepared={phase === "departure" ? () => set("play") : undefined}
            />
          </div>
        )}
        {phase !== "play" && (
          <div className={"ns-front " + phase}>
            <div className="ns-art" />
            <div className="ns-shade" />
            {phase === "garage" && (
              <>
                <Garage
                  initialCar={car}
                  driver={name}
                  cityLabel={city}
                  inkMode={inkMode}
                  onStart={enter}
                  back={() => set("license")}
                />
              </>
            )}
            {(phase === "title" || phase === "license") && (
              <>
                <div className="ns-mast">
                  <b>✦</b> NORTHSTAR　/　FM 88.4
                </div>
                <div className="ns-copy">
                  {phase === "title" ? (
                    <>
                      <h1>Northstar</h1>
                      <div className="ns-band">The Lost Frequency</div>
                      <p>
                        {returning
                          ? "Welcome back, " +
                            name +
                            ". Your " +
                            city[0].toUpperCase() +
                            city.slice(1) +
                            " save is ready."
                          : "A silent station is broadcasting again. Follow the sound into the mountains."}
                      </p>
                      <button
                        className="ns-go"
                        onClick={() => {
                          if (!muted.current) musicOn(true);
                          if (returning) enter(car);
                          else set("license");
                        }}
                      >
                        {returning ? "Continue" : "Start journey"}　→
                      </button>
                      {returning && (
                        <button
                          className="ns-link"
                          onClick={() => {
                            if (!muted.current) musicOn(true);
                            set("license");
                          }}
                        >
                          Driver & garage
                        </button>
                      )}
                    </>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (name.trim()) set("garage");
                      }}
                    >
                      <small>01　 /　 Driver’s licence</small>
                      <h2>Who’s driving?</h2>
                      <input
                        autoFocus
                        required
                        placeholder="Your name"
                        aria-label="Driver name"
                        value={name}
                        maxLength={24}
                        onChange={(e) => identify(e.target.value)}
                      />
                      <small>Choose your city</small>
                      <div className="ns-options">
                        {cities.map((c) => (
                          <button
                            type="button"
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
                      <div className="ns-options">
                        {["Lost Frequency", "Free roam"].map((m, i) => (
                          <button
                            key={m}
                            type="button"
                            aria-pressed={free === !!i}
                            onClick={() => roam(!!i)}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <button disabled={!name.trim()} className="ns-go">
                        Choose your car　→
                      </button>
                      <button
                        type="button"
                        className="ns-link"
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
                    </form>
                  )}
                </div>
              </>
            )}
            {phase === "departure" && (
              <div className="ns-copy" role="status">
                <small>En route　 /　 {name}</small>
                <h2 style={{ textTransform: "capitalize" }}>{city}</h2>
                <p>
                  {free
                    ? "M opens the atlas. Pick any road to plot a route."
                    : "Listen for the three notes. Drive through the amber arcs to catch the transmission."}
                </p>
                <div className="ns-meter">
                  <i
                    style={
                      stream
                        ? { width: stream + "%", animation: "none" }
                        : undefined
                    }
                  />
                </div>
                <small>
                  {stream === 100
                    ? "Checking the first frames"
                    : stream
                      ? "Streaming nearby blocks · " + stream + "%"
                      : !terrain && !legacy && tiles
                        ? "Generating terrain · " + tiles + " / 36"
                        : status}
                </small>
              </div>
            )}
            {phase !== "garage" && (
              <footer>
                <a href="/music.txt" target="_blank">
                  ♫　Music credits
                </a>
                <button onClick={() => musicOn(!music)}>
                  Music　{music ? "on" : "off"}
                </button>
              </footer>
            )}
            {(error || (slow && phase === "departure")) && (
              <div className="ns-error" role="alert">
                {error || "Still preparing the drive. You can keep waiting."}{" "}
                <button onClick={() => location.reload()}>Retry ↻</button>
              </div>
            )}
          </div>
        )}
      </SceneBoundary>
    </main>
  );
}
