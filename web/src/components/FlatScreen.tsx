"use client";

/**
 * A developer's house, cut open so you can see every room at once. They live in
 * the big room. Each of their projects has a room of its own.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import type { CityId } from "@/lib/types";
import type { Project } from "@/lib/district/district";
import { hash } from "@/lib/district/architecture";
import { useWorkspace } from "@/components/city/WorldWorkspace";
import { RESIDENCES, residenceOf } from "@/lib/city/genesis";
import { HILL, aboutHome } from "@/lib/city/genesis/homes";
import { plain } from "@/game/directions";
import { THEME_NAMES, themesFor, toneOf, type Theme } from "@/lib/flat";
import { releaseBend } from "@/components/city/bend";
import { Cutaway, type Caption } from "@/components/Cutaway";
import { InkLamp } from "@/ink/Lamp";
import { LENS, LIFT, SWING, plan, wholeView, type Plan } from "@/ink/build/cutaway";
import { Finish } from "@/ink/Finish";
import { InkSky } from "@/ink/Sky";
import { RoomLight } from "@/ink/RoomLight";

const CITIES: CityId[] = ["islamabad", "lahore", "karachi"];
const clamp = T.MathUtils.clamp;
/** Blue hour: dark enough for lamps, light enough to see the roofs. */
const DUSK = { hour: 19.25, cloud: 0.25, rain: 0, mist: 0, snow: 0 };
const count = (n: number, one: string) => n.toLocaleString() + " " + one + (n === 1 ? "" : "s");
/** GitHub's names can be long. A caption keeps the first words. */
const short = (t: string, n = 30) => {
  const words = t.replace(/[-_]+/g, " ").trim();
  if (words.length <= n) return words;
  const whole = words.slice(0, n).replace(/\s+\S*$/, "");
  return (whole.length > n * 0.5 && whole.length < n ? whole : words.slice(0, n - 1).trimEnd()) + "…";
};
/** What the neighbours do with a room nobody has taken. */
const SHARED: [Theme, string][] = [["tea", "Shared kitchen"], ["garden", "Shared garden"], ["art", "Shared studio"], ["study", "Shared library"]];
const month = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : null);

interface Resident { name: string; since: string; repos: number; commits: number; field: string; /** The name on the door of someone who is not on GitHub. */ guest?: string }
/** Someone who is not on GitHub has no projects to look up. */
const NOTHING: ReturnType<typeof useWorkspace> = { key: "", value: { projects: [], links: [] } };
const doorbell = (p: Resident) => p.guest ?? "@" + p.name;
/** The home on Genesis Heights this person lives in, if they do. */
const houseOf = (city: string, name: string) => (city === HILL.city ? residenceOf(name) : undefined);
type Book = { people: Resident[]; homes: string[] };
const books = new Map<string, Promise<Book>>();
/** Everyone who lives in the city, and the homes worth seeing first. */
function openBook(city: string) {
  let b = books.get(city);
  if (!b) {
    const get = (file: string) => fetch(`/world/${city}/${file}`).then((r) => (r.ok ? r : Promise.reject(Error(file))));
    b = Promise.all([get("roster.csv").then((r) => r.text()), get("homes.json").then((r) => r.json())]).then(([csv, homes]) => ({
      homes: (homes as [string, number][]).map((h) => h[0]),
      people: (csv as string).trim().split("\n").slice(1).map((line) => {
        const [name, , , since, repos, commits, field = ""] = line.trim().split(",");
        return { name, since: since.slice(0, 4), repos: +repos || 0, commits: +commits || 0, field } as Resident;
      }).concat(RESIDENCES.filter((r) => r.guest && city === HILL.city).map((r) => ({ name: r.owner, guest: r.guest, since: "", repos: 0, commits: 0, field: "" }))),
    }));
    b.catch(() => books.delete(city));
    books.set(city, b);
  }
  return b;
}
function useBook(city: string) {
  const [book, setBook] = useState<{ city: string; value?: Book }>();
  useEffect(() => {
    let live = true;
    openBook(city).then((value) => live && setBook({ city, value }), () => live && setBook({ city }));
    return () => void (live = false);
  }, [city]);
  return book?.city === city ? book : null;
}

function build(who: Resident, projects: Project[], themes: Theme[]) {
  const seed = hash(who.name) % 9973,
    tone = projects[0] ? toneOf(projects[seed % projects.length]!) : "#c2443c";
  const [kind, shared] = SHARED.find(([k]) => !themes.includes(k)) ?? SHARED[seed % 4]!;
  const made = plan([{ kind: "living", tone, seed, project: null }, ...projects.map((p, i) => ({ kind: themes[i]!, tone: toneOf(p), seed: hash(p.name) % 997, project: i }))], seed, { kind, tone, seed: seed + 5, project: null });
  const captions: Caption[] = made.cells.map((c) => {
    if (c.kind === "living") return { title: who.guest ?? "@" + short(who.name, 20), note: who.since ? "since " + who.since : "at home" };
    const p = c.project === null ? null : projects[c.project]!;
    return p ? { title: short(p.name), note: p.stars ? "★ " + p.stars : "" } : { title: c.kind === "spare" ? "To let" : shared, note: "" };
  });
  return { made, captions, seed };
}

/** The reader's eye: the whole page, or one panel of it. */
function Shot({ made, chosen, angle }: { made: Plan; chosen: number | null; angle: React.RefObject<{ x: number; y: number }> }) {
  const { size } = useThree();
  const eye = useMemo(() => new T.Vector3(), []),
    aim = useMemo(() => new T.Vector3(), []),
    at = useMemo(() => new T.Vector3(0, 6, 0), []);
  const fresh = useRef<Plan | null>(null);
  useFrame(({ camera, clock }, dt) => {
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const slim = size.width < 740,
      room = chosen === null ? null : made.cells.find((c) => c.project === chosen),
      t = angle.current.x + 0.02 * Math.sin(clock.elapsedTime * 0.3),
      lift = angle.current.y,
      half = Math.tan((LENS / 360) * Math.PI),
      // The paper panel covers the left of the screen, so the house has to fit in the rest.
      open = (size.width / size.height) * (slim ? 1 : 0.7);
    if (room) {
      const d = Math.max(5.3 / 2 / half, (room.half * 2 + 0.7) / 2 / (half * open)) + 3.0;
      eye.set(room.x + d * Math.sin(t * 0.8), room.y + 2.5 + 2.6 * lift, 4 + d * Math.cos(t * 0.8));
      // On the ground floor, look a little higher: rooms are better company than paving.
      aim.set(room.x, room.y + (room.y ? 2.25 : 2.95), 3);
    } else {
      const from = wholeView(made, open, t, lift);
      eye.set(from.x, from.y, from.z);
      aim.set(...from.aim);
    }
    const f = fresh.current === made ? 1 - Math.exp(-dt * 4) : 1;
    fresh.current = made;
    camera.position.lerp(eye, f);
    at.lerp(aim, f);
    camera.lookAt(at);
    camera.setViewOffset(size.width, size.height, slim ? 0 : -size.width * 0.14, slim ? size.height * 0.16 : 0, size.width, size.height);
  });
  return null;
}

export function FlatScreen({ city, onCity, person = "", project = null, back }: { city: CityId; onCity?: (c: CityId) => void; person?: string; project?: number | null; back: () => void }) {
  const [name, setName] = useState(person),
    [find, setFind] = useState(""),
    [picked, setPicked] = useState<number | null>(project),
    [drawn, setDrawn] = useState(false);
  const angle = useRef({ x: SWING, y: LIFT }),
    grab = useRef<[number, number] | null>(null);
  const book = useBook(city);
  // With nobody named, start at a different one of the best homes each day.
  const today = Math.floor(new Date().setHours(0, 0, 0, 0) / 864e5);
  const visiting = name || (book?.value ? book.value.homes[today % Math.min(20, book.value.homes.length)] : "");
  const who = useMemo<Resident>(
    () => book?.value?.people.find((p) => p.name.toLowerCase() === visiting.toLowerCase()) ?? { name: visiting, since: "", repos: 0, commits: 0, field: "" },
    [book, visiting],
  );
  const house = houseOf(city, visiting);
  const found = useWorkspace(city, house?.guest ? undefined : visiting || undefined),
    sheet = house?.guest ? NOTHING : found;
  const projects = useMemo(() => sheet?.value.projects.slice(0, 12) ?? [], [sheet]);
  const themes = useMemo(() => themesFor(projects), [projects]);
  const home = useMemo(() => (visiting && sheet && book ? build(who, projects, themes) : null), [who, projects, themes, sheet, book, visiting]);
  const hits = useMemo(() => {
    const q = plain(find);
    if (!q || !book?.value) return [];
    const first: Resident[] = [],
      rest: Resident[] = [],
      hill: Resident[] = [];
    for (const p of book.value.people) {
      const i = plain(p.name).indexOf(q),
        house = houseOf(city, p.name);
      if (house && i < 0 && !plain(HILL.name + house.title).includes(q)) continue;
      if (house) hill.push(p);
      else if (i === 0) first.push(p);
      else if (i > 0 && rest.length < 6) rest.push(p);
    }
    first.sort((a, b) => a.name.length - b.name.length || b.commits - a.commits);
    // The exact name comes first, then the homes on the hill.
    const exact = first.length && plain(first[0]!.name) === q ? first.splice(0, 1) : [];
    return [...exact, ...hill, ...first, ...rest].slice(0, Math.max(6, exact.length + hill.length + 3));
  }, [find, book, city]);
  const card = picked === null ? null : projects[picked];

  useEffect(() => releaseBend(), []);
  const visit = (next: string) => {
    setName(next);
    setPicked(null);
    setFind("");
    angle.current = { x: SWING, y: LIFT };
  };
  const surprise = () => {
    const homes = book?.value?.homes.filter((h) => h !== visiting);
    if (homes?.length) visit(homes[Math.floor(Math.random() * homes.length)]);
  };
  const choose = (p: number | null) => {
    angle.current = { x: p === null ? SWING : 0, y: LIFT };
    setPicked(p);
  };
  const leave = () => (picked === null ? back() : choose(null));
  useEffect(() => {
    function down(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLInputElement;
      if (e.key === "Escape") {
        if (find) setFind("");
        else leave();
      } else if (typing && e.key === "Enter") {
        if (hits[0]) visit(hits[0].name);
      } else if (typing) return void e.stopPropagation();
      else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && projects.length) {
        const s = e.key === "ArrowRight" ? 1 : -1;
        choose(picked === null ? (s > 0 ? 0 : projects.length - 1) : (picked + s + projects.length) % projects.length);
      } else return;
      e.stopPropagation();
      e.preventDefault();
    }
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  });

  return (
    <div className="gr fl">
      <div
        className="gr-stage"
        onPointerDown={(e) => (grab.current = [e.clientX, e.clientY])}
        onPointerMove={(e) => {
          if (!grab.current || !e.buttons) return;
          const a = angle.current;
          a.x = clamp(a.x - (e.clientX - grab.current[0]) * 0.003, -0.55, 0.55);
          a.y = clamp(a.y + (e.clientY - grab.current[1]) * 0.003, -0.12, 0.6);
          grab.current = [e.clientX, e.clientY];
        }}
      >
        <Canvas shadows="percentage" dpr={[1, 1.5]} gl={{ antialias: false }} camera={{ position: [6, 9, 50], near: 1, far: 700, fov: LENS }}>
          <fog attach="fog" args={["#445a80", 95, 430]} />
          <InkSky radius={640} cover={0.2} />
          {home && (
            <>
              <RoomLight air={DUSK} at={[0, home.made.height / 2, 2]} from={[13, home.made.height / 2 + 27, 50]} reach={Math.max(home.made.width / 2 + 4, home.made.height / 2 + 9)} near={6} far={120} />
              <Cutaway plan={home.made} city={city} name={doorbell(who)} seed={home.seed} commits={who.commits} captions={home.captions} chosen={picked} choose={choose} near={picked !== null} />
              <group position={[0, home.made.height + 2.9, 5.0]}>
                <InkLamp slot={0} color="#ffb45a" reach={home.made.width * 0.42} power={1.5} />
              </group>
              <group position={[home.made.width / 2 + 2.3, 4.2, 8.4]}>
                <InkLamp slot={1} color="#ffa64a" reach={13} power={1.7} />
              </group>
              <Shot made={home.made} chosen={picked} angle={angle} />
            </>
          )}
          <Finish tier="high" ready={!!home} onDrawn={() => setDrawn(true)} />
        </Canvas>
      </div>
      {!drawn && <p className="gr-wait">Drawing the house</p>}

      <header className="gr-top">
        <button className="pp-btn small" onClick={leave}>
          ← {picked !== null ? "Whole house" : onCity ? "Main menu" : "Back"}
        </button>
        {onCity && (
          <div className="fl-city" role="group" aria-label="City">
            {CITIES.map((c) => (
              <button
                key={c}
                className="pp-btn small"
                aria-pressed={c === city}
                onClick={() => {
                  if (c === city) return;
                  onCity(c);
                  visit("");
                }}
              >
                {c[0].toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
        )}
      </header>

      <section className="gr-panel pp">
        <div className="fl-find">
          <input aria-label="Find a person" placeholder="Find a GitHub name" value={find} spellCheck={false} autoComplete="off" onChange={(e) => setFind(e.target.value)} />
        </div>
        {!!find.trim() && (
          <div className="fl-hits">
            {hits.map((h) => (
              <button key={h.name} onClick={() => visit(h.name)}>
                {doorbell(h)} <small>{houseOf(city, h.name)?.title ?? count(h.repos, "project")}</small>
              </button>
            ))}
            {!hits.length && <small>{book ? "Nobody by that name lives in this city." : "Opening the address book…"}</small>}
          </div>
        )}
        <button className="pp-btn small" onClick={surprise} disabled={!book?.value}>
          Surprise me
        </button>
        {visiting && (
          <>
            {house && <span className="pp-tag">{HILL.name}</span>}
            <h2 className="fl-name">{house?.guest ?? "@" + visiting}</h2>
            {house && (
              <p>
                <b>{house.title}.</b> {aboutHome(house)}
              </p>
            )}
            <p>
              {house?.guest
                ? "Not on GitHub, so there are no projects to show. Come in and look round."
                : !sheet
                ? "Ringing the bell…"
                : sheet.error
                  ? "The project list did not load. Try again in a moment."
                  : projects.length
                    ? `${count(projects.length, "room")} with a project inside. Click one to walk in.`
                    : who.repos
                      ? `${count(who.repos, "public project")} on GitHub, but we have no details yet. The rooms are still empty.`
                      : "No public projects yet. The rooms are still empty."}
            </p>
            <div className="fl-rooms">
              {projects.map((p, i) => (
                <button key={p.name} aria-pressed={picked === i} onClick={() => choose(picked === i ? null : i)}>
                  <i style={{ background: toneOf(p) }} />
                  <span>{p.name}</span>
                  <small>{THEME_NAMES[themes[i]]}</small>
                </button>
              ))}
            </div>
            {!house?.guest && (
              <a className="pp-btn small" href={"https://github.com/" + encodeURIComponent(visiting)} target="_blank" rel="noreferrer">
                GitHub page ↗
              </a>
            )}
          </>
        )}
        {book && !book.value && <p>The address book did not load. Check your connection and come back.</p>}
      </section>

      {card && (
        <aside className="fl-card pp" key={card.name}>
          <span className="pp-tag" style={{ background: `color-mix(in srgb, ${toneOf(card)} 55%, #fff)` }}>
            {THEME_NAMES[themes[picked!]]}
          </span>
          <h2>{card.name}</h2>
          <p>{card.description || "No description on GitHub yet."}</p>
          <ul className="gr-facts">
            {card.language && (
              <li>
                <b>{card.language}</b>
              </li>
            )}
            <li>
              <b>{card.stars ?? 0}</b> {card.stars === 1 ? "star" : "stars"}
            </li>
            <li>
              <b>{card.forks ?? 0}</b> {card.forks === 1 ? "copy" : "copies"}
            </li>
          </ul>
          {!!card.topics?.length && (
            <div className="fl-tags">
              {card.topics.slice(0, 8).map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          )}
          {card.updated_at && <small>Last worked on in {month(card.updated_at)}</small>}
          <a className="pp-btn small go" href={`https://github.com/${encodeURIComponent(visiting)}/${encodeURIComponent(card.name)}`} target="_blank" rel="noreferrer">
            See the code ↗
          </a>
        </aside>
      )}
    </div>
  );
}
