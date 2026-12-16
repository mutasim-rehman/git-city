"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import {
  capacity,
  district,
  edges,
  ownerIndex,
  residents,
} from "@/lib/district/district";
import { families } from "@/lib/district/architecture";
import "./district.css";
const Scene = dynamic(() => import("./DistrictScene"), {
  ssr: false,
  loading: () => <p className="atlas-loading">Opening the Islamabad atlas…</p>,
});
const first = Math.max(
  0,
  district.findIndex((b) => b.members.length >= 3),
);
export default function DistrictExplorer({
  initial,
}: {
  initial: string | null;
}) {
  const initialIndex = initial ? ownerIndex.get(initial) : undefined;
  const [selected, select] = useState(initialIndex ?? first),
    [close, setClose] = useState(initialIndex !== undefined),
    [uid, setUid] = useState<string | null>(
      initialIndex === undefined ? null : initial,
    ),
    [project, setProject] = useState<number | null>(null);
  const [network, setNetwork] = useState(false),
    [query, setQuery] = useState(""),
    [revision, reset] = useState(0),
    [panel, setPanel] = useState(initialIndex !== undefined);
  const b = district[selected],
    person = uid ? residents[uid] : null,
    repo = project !== null ? person?.projects[project] : null;
  const workspace = b.workspaces.find((w) => w.uid === uid);
  function visit(
    index: number,
    id: string | null = null,
    p: number | null = null,
  ) {
    select(index);
    setUid(id);
    setProject(p);
    setClose(true);
    setPanel(true);
    setQuery("");
    reset((r) => r + 1);
  }
  function overview() {
    setClose(false);
    setPanel(false);
    setUid(null);
    setProject(null);
    reset((r) => r + 1);
  }
  const term = query.trim().replace(/^@/, "").toLowerCase();
  const results = term
    ? Object.entries(residents)
        .flatMap(([id, r]) => {
          if (id.includes(term))
            return [{ id, label: r.username, p: null as number | null }];
          return r.projects.flatMap((p, i) =>
            p.name.toLowerCase().includes(term)
              ? [{ id, label: r.username + "/" + p.name, p: i }]
              : [],
          );
        })
        .slice(0, 12)
    : [];
  const related = edges
    .filter((e) => b.members.includes(e.a) !== b.members.includes(e.b))
    .slice(0, 5);
  return (
    <main className="atlas">
      <header className="atlas-header">
        <Link href="/" className="atlas-brand">
          <i aria-hidden="true">◈</i> Git City
        </Link>
        <span className="atlas-divider">/</span>
        <span className="atlas-region">Pakistan</span>
        <div className="atlas-search">
          <input
            aria-label="Find developer or repository"
            placeholder="Find a developer or repository…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
              if (e.key === "Enter" && results[0])
                visit(
                  ownerIndex.get(results[0].id)!,
                  results[0].id,
                  results[0].p,
                );
            }}
          />
          {term && (
            <div className="atlas-results">
              {results.length ? (
                results.map((r) => (
                  <button
                    key={r.label}
                    onClick={() => visit(ownerIndex.get(r.id)!, r.id, r.p)}
                  >
                    {r.label}
                  </button>
                ))
              ) : (
                <p>No matching address</p>
              )}
            </div>
          )}
        </div>
      </header>
      <section
        className={"atlas-world" + (panel ? " inspecting" : "")}
        aria-label="Islamabad community city"
      >
        <div className="atlas-canvas">
          <Scene
            selected={selected}
            focus={close ? selected : null}
            uid={uid}
            project={project}
            revision={revision}
            network={network}
            select={(i) => visit(i)}
            open={(id, p) => visit(selected, id, p)}
          />
        </div>
        {!panel && (
          <div className="atlas-title">
            <small>Pakistan developer atlas</small>
            <h1>
              Islamabad<span>.</span>
            </h1>
            <p>
              Margalla foothills <span> / </span> {district.length} addresses ·{" "}
              {Object.keys(residents).length} developers
            </p>
          </div>
        )}
        <div className="atlas-controls">
          <button onClick={overview}>City view</button>
          <button onClick={() => visit(selected)}>Explore buildings</button>
          <button aria-pressed={network} onClick={() => setNetwork((v) => !v)}>
            Project links {network ? "on" : "off"}
          </button>
        </div>
        {network && !panel && (
          <p className="atlas-key">
            Dashed lines · inferred project similarity to {b.name}
          </p>
        )}
        {panel && (
          <aside className="atlas-dossier">
            <div className="atlas-dossier-head">
              <small>
                {b.street} Avenue · Parcel {b.lot + 1}
              </small>
              <button aria-label="Close building" onClick={overview}>
                ×
              </button>
            </div>
            <label htmlFor="address">Building directory</label>
            <select
              id="address"
              value={selected}
              onChange={(e) => visit(Number(e.target.value))}
            >
              {district.map((g, i) => (
                <option key={g.id} value={i}>
                  {g.lot + 1} · {g.name}
                </option>
              ))}
            </select>
            <small>
              {b.tier} · {families[b.family][1]}
            </small>
            <h2>{b.name}</h2>
            <p className="atlas-totals">
              {b.members.length}{" "}
              {b.members.length === 1 ? "resident" : "residents"} ·{" "}
              {b.repositories.toLocaleString()} public repositories
            </p>
            <Link
              className="atlas-drive"
              href={`/?destination=${encodeURIComponent(uid ?? b.members[0])}`}
            >
              Drive to this address →
            </Link>
            <h3>Floor directory</h3>
            {b.workspaces.map((w) => (
              <button
                className="atlas-row"
                key={w.uid}
                aria-pressed={w.uid === uid}
                onClick={() => visit(selected, w.uid)}
              >
                <b>
                  {w.start === w.end
                    ? "F" + w.start
                    : "F" + w.start + "–" + w.end}
                </b>
                <span>@{residents[w.uid].username}</span>
              </button>
            ))}
            {person && (
              <section className="atlas-section">
                <small>Workspace · Floor {workspace?.start}</small>
                <h3>{person.username}’s project windows</h3>
                {person.projects.length ? (
                  <select
                    aria-label="Repository window"
                    value={project ?? ""}
                    onChange={(e) =>
                      setProject(
                        e.target.value === "" ? null : Number(e.target.value),
                      )
                    }
                  >
                    <option value="">Select a project</option>
                    {person.projects.map((p, i) => (
                      <option key={p.name} value={i}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p>No project metadata in this snapshot.</p>
                )}
                {repo && (
                  <article>
                    <h4>{repo.name}</h4>
                    <p>{repo.description || "Description unavailable."}</p>
                    <p>
                      {repo.language || "Language unavailable"} · ★{" "}
                      {repo.stars ?? "—"} · {repo.forks ?? "—"} forks
                    </p>
                    {repo.topics?.length ? (
                      <p>{repo.topics.join(" · ")}</p>
                    ) : null}
                    {repo.updated_at && (
                      <p>Updated {repo.updated_at.slice(0, 10)}</p>
                    )}
                    <a
                      href={`https://github.com/${encodeURIComponent(person.username)}/${encodeURIComponent(repo.name)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open repository ↗
                    </a>
                  </article>
                )}
              </section>
            )}
            <details key={b.id}>
              <summary>Why these residents share an address</summary>
              {b.links.length ? (
                b.links.map((e) => (
                  <p key={e.a + e.b}>
                    {e.kind === "reviewed-collaboration" ? (
                      <>
                        <b>
                          @{e.a} and @{e.b}
                        </b>
                        <br />
                        {e.sources?.map((url) => (
                          <a key={url} href={url}>
                            Reviewed pull request ↗
                          </a>
                        ))}
                      </>
                    ) : (
                      <>
                        <b>
                          {e.a}/{e.projects[0]} ↔ {e.b}/{e.projects[1]}
                        </b>
                        <br />
                        {e.topics.join(" · ")}
                        <br />
                        Shared project terms: {e.context?.join(", ")}. Inferred
                        similarity.
                      </>
                    )}
                  </p>
                ))
              ) : (
                <p>
                  Independent address. The grouping requires evidence for every
                  pair of residents and allows up to {capacity} residents.
                </p>
              )}
            </details>
            {related.length > 0 && (
              <details>
                <summary>Nearby project interests</summary>
                {related.map((e) => {
                  const id = b.members.includes(e.a) ? e.b : e.a;
                  return (
                    <button
                      className="atlas-row"
                      key={e.a + e.b}
                      onClick={() => visit(ownerIndex.get(id)!, id)}
                    >
                      @{id} · {e.topics.join(" / ")}
                    </button>
                  );
                })}
              </details>
            )}
          </aside>
        )}
      </section>
      <footer>
        <span>Islamabad · Community map</span>
        <span>Drag to orbit / Scroll to zoom</span>
      </footer>
    </main>
  );
}
