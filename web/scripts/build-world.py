"""Generate the complete V3 city rosters, relationship manifests and project shards."""
import csv
import argparse
import importlib.util
import json
from collections import defaultdict
from pathlib import Path

spec = importlib.util.spec_from_file_location("evidence", Path(__file__).with_name("connected-city.py"))
evidence = importlib.util.module_from_spec(spec)
spec.loader.exec_module(evidence)
ROOT = evidence.ROOT
PUBLIC = ROOT / "web/public/world"
CITIES = ("islamabad", "lahore", "karachi")
FIELDS = ("Username", "Profile URL", "GitHub ID", "Year_Group", "Public_Repositories", "Lifetime_Commits", "Field")


def read(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return {row["Username"].strip().lower(): row for row in csv.DictReader(stream) if row["Username"].strip()}


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def bucket(uid):
    value = 2166136261
    for char in uid:
        value = ((value ^ ord(char)) * 16777619) & 0xffffffff
    return value % 32


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capacity",type=int,default=4,choices=range(1,13),help="Maximum residents per shared building (1–12)")
    parser.add_argument("--city",action="append",choices=CITIES,help="Rebuild only this city. Repeat for more. Default: all three")
    args=parser.parse_args()
    enriched = read(ROOT / "docs/github_users_islamabad_full.csv")
    profiles = {}
    for uid, row in enriched.items():
        try:
            raw = json.loads(row.get("Repo_Metadata") or "[]") or []
        except ValueError:
            raw = []
        profiles[uid] = {"projects": [
            {k: r.get(k) for k in ("name","description","topics","language","stars","forks","updated_at","homepage")}
            for r in raw if r.get("name") and not r.get("fork")
        ]}
    for city in args.city or CITIES:
        path = PUBLIC / city
        path.mkdir(parents=True, exist_ok=True)
        rows = read(ROOT / f"docs/github_users_{city}_full.csv")
        local = read(ROOT / f"web/public/data/{city}.csv")
        rows.update({u: r for u,r in local.items() if u not in rows})
        with (path / "roster.csv").open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=FIELDS, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(rows[u] for u in sorted(rows))
        people = {u: profiles[u] for u in rows if u in profiles and profiles[u]["projects"]}
        edges = evidence.graph(people)
        # Dense, direct project evidence can occupy a larger house than isolated pairs.
        communities = [group for group in evidence.cluster(people,edges,args.capacity) if len(group)>1]
        links = defaultdict(list)
        cited = defaultdict(set)
        for edge in edges:
            for uid,other,project,peer_project in (
                (edge["a"],edge["b"],*edge["projects"]),
                (edge["b"],edge["a"],*edge["projects"][::-1]),
            ):
                if len(links[uid]) < 8:
                    links[uid].append([other,project,peer_project,edge["topics"],edge["context"]])
                    cited[uid].add(project)
        for group in communities:
            for edge in (e for e in edges if e["a"] in group and e["b"] in group):
                for uid,other,project,peer_project in (
                    (edge["a"],edge["b"],*edge["projects"]),
                    (edge["b"],edge["a"],*edge["projects"][::-1]),
                ):
                    if not any(link[0] == other for link in links[uid]):
                        links[uid].append([other,project,peer_project,edge["topics"],edge["context"]])
                    cited[uid].add(project)
        shards = [{} for _ in range(32)]
        for uid, person in people.items():
            repos = person["projects"]
            selected = [p for i,p in enumerate(repos) if i < 4 or p["name"] in cited[uid]]
            shards[bucket(uid)][uid] = {"projects":selected,"links":links[uid]}
        for index, shard in enumerate(shards):
            write(path / f"projects-{index}.json",shard)
        write(path / "communities.json", {"capacity":args.capacity,"groups":communities})
        print(f"{city}: {len(rows)} developers, {len(communities)} shared buildings, {len(edges)} project links, {len(people)} developers with projects")


if __name__ == "__main__":
    main()
