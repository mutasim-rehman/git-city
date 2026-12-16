"""Verify allocation, provenance and the density controls on the shipped atlas."""
from collections import Counter
from importlib.util import module_from_spec, spec_from_file_location
from itertools import combinations
import json
from pathlib import Path

spec = spec_from_file_location("connected", Path(__file__).with_name("connected-city.py"))
module = module_from_spec(spec)
spec.loader.exec_module(module)
data = json.loads(module.OUTPUT.read_text(encoding="utf-8"))
people = data["people"]
edges = {(e["a"], e["b"]): e for e in data["edges"]}
buildings = data["buildings"]
assigned = [uid for b in buildings for uid in b["members"]]
assert len(assigned) == len(set(assigned)) and set(assigned) == set(people)
assert len({b["id"] for b in buildings}) == len({b["lot"] for b in buildings}) == len(buildings)
for edge in edges.values():
    if edge["kind"] == "reviewed-collaboration":
        assert edge["sources"]
        continue
    assert len(edge["projects"]) == 2 and len(edge["topics"]) == 2 and edge["context"]
    for uid, name in zip((edge["a"], edge["b"]), edge["projects"]):
        repo = next(r for r in people[uid]["projects"] if r["name"] == name)
        assert set(edge["topics"]) <= set(repo["topics"])
        assert set(edge["context"]) <= module.concepts(repo)
for b in buildings:
    assert 1 <= len(b["members"]) <= data["capacity"]
    assert all(tuple(sorted(pair)) in edges for pair in combinations(b["members"], 2))

# A deliberately oversized fully connected test community and one independent.
ids = list("abcdefghijk")
dense = [dict(a=a,b=b) for a,b in combinations(ids[:-1],2)]
for cap in [1,2,4,8,12]:
    groups = module.cluster(ids,dense,cap)
    assert max(map(len,groups)) <= cap and ["k"] in groups
    assert sorted(u for group in groups for u in group) == ids
print(f"Verified {len(people)} developers, {len(buildings)} parcels and {len(edges)} evidenced edges.")
print("Occupancy:", sorted(Counter(len(b["members"]) for b in buildings).items()))
