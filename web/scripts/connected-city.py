"""Build the Connected City evidence snapshot from local GitHub research exports."""
import argparse
import csv
import json
import re
from hashlib import blake2s
from collections import Counter, defaultdict
from itertools import combinations
from math import log2
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "web/src/lib/district/connected.json"
csv.field_size_limit(32_000_000)
# These describe whole fields, languages or generic repository types.
BROAD = set("python javascript typescript java cpp csharp html css react reactjs nodejs ai ml frontend backend web web-development machine-learning deep-learning artificial-intelligence github project projects programming tutorial tutorials open-source opensource android ios flutter api app application mobile website data-science html-css-javascript responsive portfolio beginner vscode programming-language css3 html5 hacktoberfest".split())


STACK=set("numpy pandas matplotlib plotly seaborn scikit-learn sklearn tensorflow keras pytorch transformers huggingface flask django fastapi mongodb mongoose mongodb-atlas nextjs next-js tailwindcss tailwind-css css3 express expressjs react-native node-js html-css-javascript bootstrap mysql postgresql docker kubernetes linux windows github-actions git langchain llm llms npm redux firebase typescript-javascript jupyter jupyter-notebook colab streamlit vscode framer-motion vite restful-api rest-api api-rest openai openai-api".split())


def sample_key(uid):
    return blake2s(uid.encode(),digest_size=8).hexdigest()


def metric(value):
    return int(value) if str(value).isdecimal() else None


def extract():
    people = {}
    with (ROOT / "docs/github_users_islamabad_full.csv").open(encoding="utf-8-sig", newline="") as src:
        for row in csv.DictReader(src):
            uid = row["Username"].strip().lower()
            if not uid or (metric(row["Lifetime_Commits"]) or 0) <= 10 or (metric(row["Public_Repositories"]) or 0) <= 5:
                continue
            try:
                repos = json.loads(row["Repo_Metadata"]) or []
            except ValueError:
                repos = []
            projects = []
            for r in repos:
                if not r.get("name") or r.get("fork"):
                    continue
                projects.append({k: r.get(k) for k in ("name", "description", "topics", "language", "stars", "forks", "updated_at")})
            people[uid] = dict(username=row["Username"], commits=metric(row["Lifetime_Commits"]), repositories=metric(row["Public_Repositories"]), projects=projects)
    return people


GENERIC=set("with from that this using uses used project projects tool tools development developer developers basic simple example based built build building application applications system systems service services platform framework implementation official software library libraries package website websites repository solution user users fully code source open real time support created data model models all based multiple features provides provides including management modern efficient files file custom your make allows dataset datasets analysis learning deep machine artificial neural network networks science sample collection designed personal powered advanced first complete some into their them react native node next js html java python".split()) | BROAD | STACK


def concepts(repo):
    text=repo["name"]+" "+(repo["description"] or "")
    text=re.sub(r"([a-z])([A-Z])",r"\1 \2",text)
    return {w for w in re.findall(r"[a-z]{4,}",text.lower()) if w not in GENERIC}


def graph(people):
    # Each posting is a topic pair observed on ONE project. Cross-project tag
    # coincidences and language matches cannot create a developer edge.
    postings = defaultdict(dict)
    terms = {}
    for uid,p in people.items():
        for repo in p["projects"]:
            terms[uid,repo["name"]]=concepts(repo)
            tags = sorted({t.lower() for t in (repo["topics"] or [])} - BROAD)
            for pair in combinations(tags,2):
                postings[pair].setdefault(uid,repo["name"])
    edges = {}
    for pair, owners in sorted(postings.items()):
        if set(pair) <= STACK or not 2 <= len(owners) <= 24:
            continue
        weight = round(log2(len(people)/len(owners)),2)
        for a,b in combinations(sorted(owners),2):
            context=terms[a,owners[a]] & terms[b,owners[b]]
            if not context:
                continue
            strength=round(weight+min(2,len(context))*.5,2)
            if (a,b) not in edges or edges[a,b]["weight"] < strength:
                edges[a,b] = dict(a=a,b=b,weight=strength,context=sorted(context)[:5],topics=pair,projects=[owners[a],owners[b]],kind="project-similarity")
    return sorted(edges.values(),key=lambda e:(-e["weight"],sample_key(e["a"]+"|"+e["b"])))


def add_collaboration(people,edges,path):
    """Supplemental reviewed records list a PR author, a reviewer and the PR URL."""
    if path is None:
        return edges
    import re
    records=defaultdict(set)
    for r in json.loads(path.read_text(encoding="utf-8")):
        a,b=sorted((r["author"].lower(),r["reviewer"].lower()))
        url=r["pull_request"]
        if not re.fullmatch(r"https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/pull/[1-9][0-9]*",url):
            raise ValueError("Expected a GitHub pull-request URL")
        if a in people and b in people and a!=b:
            records[a,b].add(url)
    result={(e["a"],e["b"]):e for e in edges}
    for (a,b),urls in records.items():
        result[a,b]=dict(a=a,b=b,weight=20+log2(1+len(urls)),topics=[],projects=[],
                         kind="reviewed-collaboration",sources=sorted(urls))
    return sorted(result.values(),key=lambda e:(-e["weight"],sample_key(e["a"]+"|"+e["b"])))


def cluster(ids,edges,capacity):
    groups={uid:{uid} for uid in ids}
    owner={uid:uid for uid in ids}
    adjacency={tuple(sorted((e["a"],e["b"]))) for e in edges}
    for e in edges:
        a,b=owner[e["a"]],owner[e["b"]]
        if a==b or len(groups[a])+len(groups[b])>capacity:
            continue
        if all(tuple(sorted((x,y))) in adjacency for x in groups[a] for y in groups[b]):
            groups[a].update(groups.pop(b))
            for uid in groups[a]:
                owner[uid]=a
    return sorted(sorted(g) for g in groups.values())


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--capacity",type=int,default=4)
    parser.add_argument("--resample",action="store_true",help="Start a fresh cohort and address registry")
    parser.add_argument("--reviewed-collaborations",type=Path,help="Reviewed author/reviewer records with source PR URLs")
    args=parser.parse_args()
    if not 1 <= args.capacity <= 12:
        parser.error("capacity must be between 1 and 12")
    people=extract()
    edges=add_collaboration(people,graph(people),args.reviewed_collaborations)
    # Frozen cohort on refresh preserves the atlas addresses. Keep unmatched
    # accounts in the sample so independent practices remain visible.
    previous=json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() and not args.resample else {}
    ids=set(previous.get("people",{})) & people.keys()
    if not ids:
        # Include a few genuinely dense neighbourhoods to exercise the cap.
        dense=sorted((g for g in cluster(people.keys(),edges,8) if len(g)>=4),key=lambda g:sample_key("|".join(g)))
        for group in dense[:5]:
            ids.update(group)
    for edge in edges:
        if len(ids)>=112:
            break
        ids.update((edge["a"],edge["b"]))
    for uid in sorted(people,key=sample_key):
        if len(ids)>=140:
            break
        ids.add(uid)
    edges=[e for e in edges if e["a"] in ids and e["b"] in ids]
    groups=cluster(ids,edges,args.capacity)
    old=previous.get("buildings",[])
    used=set()
    buildings=[]
    for members in sorted(groups,key=lambda g:(-len(g),g)):
        matches=sorted(((len(set(b["members"]) & set(members)),b["id"]) for b in old if b["id"] not in used),key=lambda t:(-t[0],t[1]))
        address=matches[0][1] if matches and matches[0][0] else "isb-"+members[0]
        while address in used or any(b["id"]==address and address!= (matches[0][1] if matches and matches[0][0] else "") for b in old):
            address+="-annex"
        used.add(address)
        buildings.append(dict(id=address,members=members))
    # Retain existing parcels. For new addresses, minimize distance to peers
    # already placed on the same finite street grid.
    before={b["id"]:b for b in old}
    columns=max(previous.get("columns",10),10)
    free=set(range(max(len(buildings),max((b.get("lot",-1)+1 for b in old),default=0))))
    for b in buildings:
        lot=before.get(b["id"],{}).get("lot")
        if lot in free:
            b["lot"]=lot
            free.remove(lot)
    by_person={u:b for b in buildings for u in b["members"]}
    for b in buildings:
        if "lot" in b:
            continue
        peers=[]
        for e in edges:
            a,c=by_person[e["a"]],by_person[e["b"]]
            other=c if a is b else a if c is b else None
            if other is not None and "lot" in other:
                peers.append((other["lot"],e["weight"]))
        def cost(n):
            return sum(w*(abs(n%columns-l%columns)+abs(n//columns-l//columns)) for l,w in peers),n
        b["lot"]=min(free,key=cost)
        free.remove(b["lot"])
    evidence=defaultdict(set)
    for e in edges:
        for uid,name in zip((e["a"],e["b"]),e["projects"]):
            evidence[uid].add(name)
    for uid in ids:
        projects=people[uid]["projects"]
        people[uid]["projects"]=[p for i,p in enumerate(projects) if i<3 or p["name"] in evidence[uid]]
    data=dict(columns=columns,capacity=args.capacity,people={u:people[u] for u in sorted(ids)},edges=edges,buildings=sorted(buildings,key=lambda b:b["id"]))
    history=previous.get("history",[])
    prior={u:b["id"] for b in old for u in b["members"]}
    changes=[dict(developer=u,previous=prior.get(u),current=by_person[u]["id"] if u in by_person else None)
             for u in sorted(set(prior)|ids) if prior.get(u)!=(by_person[u]["id"] if u in by_person else None)]
    if old and changes:
        history=[*history,dict(revision=len(history)+1,capacity=args.capacity,moves=changes)]
    data["history"]=history
    staging=OUTPUT.with_suffix(".json.tmp")
    staging.write_text(json.dumps(data,ensure_ascii=True,separators=(",",":"))+"\n",encoding="utf-8")
    staging.replace(OUTPUT)
    print(f"{len(people)} eligible developers; {len(ids)} sampled; {len(edges)} evidenced edges; occupancy {Counter(map(len,groups))}")

if __name__=="__main__":
    main()
