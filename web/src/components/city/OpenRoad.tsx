import { echoes } from "./Listening";
import { approachCue, cueAt, tapes } from "@/game/frequency";
import { harbors } from "@/lib/city/relief";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { useRef, useState, useMemo, useEffect } from "react";
import type { PositionedBuilding as Building } from "@/lib/types";
import { distance, type Pad } from "@/game/airspace";
import { type RoadGraph } from "@/game/world/RoadGraph";
import { stops } from "@/game/post";
import { GARAGES, garageExit } from "@/lib/city/garages";
import { Atlas, type LivePlayer } from "./Atlas";
import type { Life } from "./Post";
import "./road.css";
import { address, lookUp, plain, type Place } from "@/game/directions";
import { palace } from "@/lib/city/genesis/chart";
import { HILL, aboutHome, gateOf, residenceAt } from "@/lib/city/genesis/homes";
import { spot, streets } from "@/lib/city/junctions";
const away = (m: number) => (m > 950 ? (m / 1000).toFixed(1) + " km" : Math.round(m) + " m");
/** Genesis Heights on the list of places: the foot of the drive, and the palace at the top. */
function hill(homes: Building[]): Place[] {
  const drive = streets().streets.find((r) => r.id === "founders"),
    top = palace,
    list: Place[] = [];
  if (drive) {
    const [x, , z] = spot(drive, 12);
    list.push({ x, z, name: HILL.name + " · " + HILL.drive });
  }
  if (top) {
    const owned = homes.find((h) => h.home === top.key);
    list.push({ ...(owned ? address(owned) : gateOf(top)), name: top.title + " · " + HILL.name, palace: true });
  }
  return list;
}
export function RoadMap({
  graph,
  l,
  addresses,
  buildings,
  homes,
  pads,
  target,
  route,
  air,
  airGoal,
  otherPlayers = [],
  go,
  warp,
  inspect,
  fly,
}: {
  graph: RoadGraph;
  l: Life;
  addresses: Building[];
  buildings: Building[];
  homes: Building[];
  pads: Pad[];
  target: Place | null;
  route: string[];
  air: boolean;
  airGoal: Pad;
  otherPlayers?: LivePlayer[];
  go: (p: Place | null) => void;
  warp: (p: Place) => void;
  inspect: (b: Building) => void;
  fly: (b: Building) => void;
}) {
  const [browse, setBrowse] = useState(false);
  const [q, query] = useState(""),
    [filter, show] = useState("All"),
    [pick, select] = useState<(Place & { peerId?: string }) | null>(target),
    [activeIdx, setActiveIdx] = useState(0),
    [repos, results] = useState<[string, string][]>([]),
    [error, fail] = useState(false);
  const [names, setNames] = useState<Place[]>([]),
    [message, report] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), [q]);
  async function searchNames() {
    const ac = (active.current = new AbortController());
    report("Searching GitHub…");
    try {
      const res = await fetch(
        "https://api.github.com/search/users?per_page=100&q=" +
          encodeURIComponent(q.trim() + " in:fullname type:user"),
        { signal: ac.signal },
      );
      if (!res.ok) throw Error();
      const data: { items: { login: string }[] } = await res.json();
      const found = data.items.flatMap(({ login }) => {
        const b = lookup.get(login.toLowerCase());
        return b ? [address(b)] : [];
      });
      setNames(found);
      report(
        found.length
          ? "GitHub name matches"
          : "No local addresses in the first 100 results",
      );
    } catch {
      if (!ac.signal.aborted)
        report("GitHub unavailable · Try a local username");
    }
  }
  const city = addresses[0]?.city;
  const lookup = useMemo(
    () => new Map(addresses.map((b) => [b.username.toLowerCase(), b])),
    [addresses],
  );
  const places = useMemo(
    () => [
      ...stops.map((s) => ({ ...s, name: s.name + " · " + s.sign })),
      ...WORLD_DESTINATIONS.map((d) => ({
        x: d.x,
        z: d.z,
        name: d.shortName + " · " + d.district,
      })),
      ...GARAGES.map((g) => ({ ...garageExit(g), name: g.name, garage: g.id })),
      ...harbors.map((h) => ({ ...h.path[16], name: h.name })),
      ...hill(homes),
      ...echoes
        .filter((_, i) => l.echoes & (1 << i))
        .map((e) => ({ ...e, name: "♫ " + e.name })),
      ...pads.map((p) => ({ ...p, pad: p })),
    ],
    [pads, l.echoes, homes],
  );
  const needle = plain(q);
  useEffect(() => {
    results([]);
    fail(false);
    if (!city || q.trim().length < 2 || !["All", "Repos"].includes(filter))
      return;
    const ac = new AbortController(),
      t = setTimeout(
        () =>
          fetch(
            "/api/road-search?city=" + city + "&q=" + encodeURIComponent(q),
            { signal: ac.signal },
          )
            // A server in trouble answers with a message, not with a list.
            .then((r) => (r.ok ? r.json() : Promise.reject(Error("search"))))
            .then(results)
            .catch(() => {
              if (!ac.signal.aborted) fail(true);
            }),
        300,
      );
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q, city, filter]);
  const livePick = useMemo(() => {
    if (!pick?.peerId) return pick;
    const peer = otherPlayers.find((p) => p.id === pick.peerId);
    return peer ? { ...pick, x: peer.x, z: peer.z, name: peer.name } : pick;
  }, [pick, otherPlayers]);
  const hits = useMemo(() => {
    const rows: (Place & { peerId?: string })[] = [];
    if (filter === "All" || filter === "People") {
      for (const p of otherPlayers) {
        if (!needle || plain(p.name).includes(needle))
          rows.push({ x: p.x, z: p.z, name: p.name + " · Live player", peerId: p.id });
      }
    }
    if (filter === "All" || filter === "Places")
      rows.push(...places.filter((s) => plain(s.name).includes(needle)));
    if (filter === "People" || (filter === "All" && needle))
      rows.push(...lookUp(addresses, needle));
    for (const [user, title] of repos) {
      const b = lookup.get(user);
      if (b) rows.push({ ...address(b), name: title + " / @" + b.username });
    }
    return rows;
  }, [filter, needle, addresses, lookup, places, repos, otherPlayers]);
  useEffect(() => {
    setActiveIdx(0);
  }, [q, filter]);
  const b = livePick?.building,
    home = residenceAt(b),
    close = () => l.menu(""),
    startNavigation = (dest: Place) => {
      go(dest);
      close();
    };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select")) return;
      if (el?.closest("[data-map-action]")) return;
      const dest = livePick ?? (browse ? hits[activeIdx] ?? hits[0] ?? names[0] ?? null : null);
      if (!dest) return;
      e.preventDefault();
      e.stopPropagation();
      go(dest);
      l.menu("");
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [livePick, browse, hits, activeIdx, names, go, l]);
  return (
    <div className="roadmap">
      <Atlas
        {...{
          graph,
          l,
          buildings,
          homes,
          otherPlayers,
          pick: livePick,
          select,
          target: air ? airGoal : target,
          route,
          air,
        }}
        places={filter === "All" || filter === "Places" ? places : []}
      />
      <aside className={browse ? "browse" : "compact"}>
        <button
          data-map-action="1"
          className="primary"
          onClick={() => {
            l.openJournal(false);
            setBrowse(!browse);
          }}
        >
          {browse ? "Hide search" : "Search places and people"}
        </button>
        {browse && (
          <>
            <h1>Where to?</h1>
            <input
              autoFocus
              placeholder="Username, building or repository"
              value={q}
              onChange={(e) => {
                query(e.target.value);
                report("");
                setNames([]);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && hits.length) {
                  e.preventDefault();
                  const next = (activeIdx + 1) % hits.length;
                  setActiveIdx(next);
                  select(hits[next]!);
                } else if (e.key === "ArrowUp" && hits.length) {
                  e.preventDefault();
                  const next = (activeIdx - 1 + hits.length) % hits.length;
                  setActiveIdx(next);
                  select(hits[next]!);
                } else if (e.key === "Enter") {
                  const dest = hits[activeIdx] ?? hits[0] ?? names[0] ?? livePick;
                  if (dest) {
                    e.preventDefault();
                    e.stopPropagation();
                    startNavigation(dest);
                  }
                }
              }}
            />
            <nav>
              {["All", "Places", "People", "Repos"].map((f) => (
                <button
                  key={f}
                  data-map-action="1"
                  aria-pressed={filter === f}
                  onClick={() => show(f)}
                >
                  {f}
                </button>
              ))}
            </nav>
            <section key={filter + q}>
              {filter === "People" && needle.length >= 2 && (
                <>
                  <button
                    data-map-action="1"
                    disabled={message.includes("…")}
                    onClick={searchNames}
                  >
                    Search full name on GitHub ↗
                  </button>
                  <small>{message}</small>
                  {names.map((p) => (
                    <button key={p.name} onClick={() => select(p)}>
                      {p.name}
                    </button>
                  ))}
                </>
              )}
              {hits.map((p, i) => (
                <button key={i} aria-pressed={i === activeIdx && !!needle} onClick={() => { setActiveIdx(i); select(p); }}>
                  {p.building?.home ? (
                    <span>
                      {p.name}
                      <small>{p.building.communityName}</small>
                    </span>
                  ) : (
                    p.name
                  )}
                  <small>{away(distance(l.p, p))}</small>
                </button>
              ))}
              {!hits.length && !message && (
                <p>
                  {error
                    ? "Project index unavailable"
                    : filter === "Repos" && needle.length < 2
                      ? "Enter at least two characters"
                      : "No matches"}
                </p>
              )}
            </section>
          </>
        )}
        {!browse && otherPlayers.length > 0 && (
          <div className="live-peers">
            <small>Live players ({otherPlayers.length})</small>
            <div>
              {otherPlayers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => select({ x: p.x, z: p.z, name: p.name, peerId: p.id })}
                >
                  <i style={{ background: p.color }} /> {p.name} · {away(distance(l.p, p))}
                </button>
              ))}
            </div>
          </div>
        )}
        {livePick && (
          <article>
            <small>
              {livePick.peerId
                ? "Live player"
                : b?.communityName ||
                  b?.sectorLabel ||
                  (livePick.pad ? "Helipad" : livePick.garage ? "Garage" : "Waypoint")}
            </small>
            <h2>{livePick.name}</h2>
            {home && <p>{aboutHome(home)}</p>}
            {b && !home && (
              <div>
                {(b.communityMembers ?? [b]).map((m) => (
                  <button
                    key={m.username}
                    onClick={() =>
                      select(address(lookup.get(m.username.toLowerCase())!))
                    }
                  >
                    @{m.username}
                  </button>
                ))}
              </div>
            )}
            <button
              className="primary"
              onClick={() => startNavigation(livePick)}
            >
              Navigate <kbd>Enter</kbd>
            </button>
            {!l.foot && !air && (
              <button
                data-map-action="1"
                onClick={() => {
                  warp(livePick);
                  close();
                }}
              >
                Fast travel
              </button>
            )}
            {b && (
              <button
                data-map-action="1"
                onClick={() => {
                  close();
                  inspect(b);
                }}
              >
                Inspect
              </button>
            )}
            {b && !home && !air && !l.foot && (
              <button
                data-map-action="1"
                onClick={() => {
                  close();
                  fly(b);
                }}
              >
                Kite
              </button>
            )}
          </article>
        )}
        {target && (
          <button
            data-map-action="1"
            onClick={() => {
              go(null);
              select(null);
            }}
          >
            Clear route · {target.name}
          </button>
        )}
        {!air && (
          <>
            <button
              data-map-action="1"
              onClick={() => {
                setBrowse(false);
                l.openJournal(!l.journal);
              }}
            >
              Tapes found: {l.archive.length} of {tapes.length}
            </button>
            {l.journal && (
              <section className="ns-journal">
                <p>
                  Walk near the pass and the piers to find local signals. Each
                  one gives you a recording and 35 stamps.
                </p>
                {echoes.map((e, i) =>
                  l.echoes & (1 << i) ? (
                    <p key={e.name}>
                      <b>♫ {e.name}</b>　{e.story}
                    </p>
                  ) : null,
                )}
                {l.best > 0 && <p>Crown sprint · Best {l.best.toFixed(2)} s</p>}
                {l.archive.map((t) => (
                  <p key={t.title}>
                    <b>{t.title}</b>　{t.voice}
                  </p>
                ))}
                {!l.foot && approachCue(l.index) && (
                  <button
                    data-map-action="1"
                    onClick={() => {
                      warp({
                        ...approachCue(l.index)!,
                        name: "Signal approach",
                      });
                      l.listen();
                    }}
                  >
                    Return to the signal
                  </button>
                )}
                {cueAt(l.index) ? (
                  <button
                    data-map-action="1"
                    className="primary"
                    onClick={() => {
                      go(null);
                      l.listen();
                    }}
                  >
                    Follow 88.4 · {cueAt(l.index)?.point.name}
                  </button>
                ) : (
                  <p>The station is back. Press R for 88.4 FM.</p>
                )}
              </section>
            )}
          </>
        )}
        <nav>
          <button
            data-map-action="1"
            onClick={() => {
              go(null);
              l.switchMode(false);
            }}
          >
            Follow mail
          </button>
          <button
            data-map-action="1"
            onClick={() => {
              go(null);
              l.switchMode(true);
            }}
          >
            Free roam
          </button>
          <button data-map-action="1" onClick={close}>Close</button>
        </nav>
      </aside>
    </div>
  );
}
