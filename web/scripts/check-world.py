"""Check full-world occupancy against the actual shipped project evidence."""
import csv
import json
from itertools import combinations
from pathlib import Path

root=Path(__file__).resolve().parents[1]/"public/world"
for city in ("islamabad","lahore","karachi"):
    folder=root/city
    with (folder/"roster.csv").open(encoding="utf-8",newline="") as stream:
        names=[row["Username"].lower() for row in csv.DictReader(stream)]
    assert len(names)==len(set(names)), f"Duplicate resident in {city}"
    manifest=json.loads((folder/"communities.json").read_text(encoding="utf-8"))
    capacity=manifest.get("capacity",4)
    projects={}
    for shard in folder.glob("projects-*.json"):
        projects.update(json.loads(shard.read_text(encoding="utf-8")))
    assigned=set()
    for group in manifest["groups"]:
        assert 2<=len(group)<=capacity, (city,group)
        for uid in group:
            assert uid in names and uid not in assigned, (city,uid)
            assigned.add(uid)
        for a,b in combinations(group,2):
            links=[link for link in projects[a]["links"] if link[0]==b]
            assert links, f"Unsupported roommates {a} and {b}"
            for _,own,peer,topics,terms in links:
                assert own in {r["name"] for r in projects[a]["projects"]}
                assert peer in {r["name"] for r in projects[b]["projects"]}
                assert topics and terms, f"Unexplained link {a} and {b}"
    lots=len(names)-len(assigned)+len(manifest["groups"])
    print(f"{city}: {len(names):,} residents, {lots:,} addresses, {len(manifest['groups'])} evidence-backed shared addresses")
