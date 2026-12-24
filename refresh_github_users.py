#!/usr/bin/env python3
"""
Refresh the GitHub data behind one Git City city.

What it does
  1. Reads docs/github_users_<city>_full.csv
  2. Asks GitHub for each account's current numbers and projects
  3. Follows accounts that changed their username, matched by GitHub ID
  4. Works out each developer's Field again from their projects
  5. Saves a backup, then writes the file back
  6. Copies the new numbers into web/public/data/<city>.csv

It never touches the live database.

Usage
  py refresh_github_users.py islamabad --all                refresh everyone (resumes if stopped)
  py refresh_github_users.py islamabad --all --add LOGIN    the same, plus a new developer
  py refresh_github_users.py islamabad --add LOGIN          add one developer now
  py refresh_github_users.py islamabad --only LOGIN LOGIN   refresh just these developers
  py refresh_github_users.py islamabad --all --limit 50     fetch a sample and write nothing
  py refresh_github_users.py islamabad --status             show how far the current run is

Tokens: GITHUB_KEY or GITHUB_KEY_* in .env, one per GitHub account. Each account
allows about 5,000 developers an hour, so more accounts finish sooner.
"""

from __future__ import annotations

import argparse
import csv
import gzip
import http.client
import io
import json
import math
import os
import re
import shutil
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from collections import Counter, deque
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CITIES = ("islamabad", "lahore", "karachi")
GRAPHQL_URL = "https://api.github.com/graphql"
REST_URL = "https://api.github.com"
USER_AGENT = "city-data-refresh"

API_COLUMNS = (
    "Public_Repositories",
    "Lifetime_Commits",
    "Followers",
    "Total_Stars",
    "Repo_Names",
    "Repo_Metadata",
)
BASE_COLUMNS = ("Username", "Profile URL", "GitHub ID", "Year_Group")
FILLED_COLUMNS = (*API_COLUMNS, "Field")  # added to a file that does not have them yet
MIRRORED_COLUMNS = ("Username", "Profile URL", "Public_Repositories", "Lifetime_Commits")
SHORT_COLUMNS = ("Username", "Public_Repositories", "Lifetime_Commits", "Followers", "Total_Stars", "Field")

DETAIL_REPOS = 30   # projects kept in detail, most recently updated first
NAME_PAGES = 50     # at most 5,000 project names per account
RESERVE = 25        # quota points left unused on each token
DONE = ("ok", "renamed", "gone")
LOGIN_RE = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})")
NETWORK_ERRORS = (OSError, http.client.HTTPException)

csv.field_size_limit(1 << 30)


def say(message: str = "") -> None:
    print(message, flush=True)


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def stamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def source_csv(city: str) -> Path:
    return ROOT / "docs" / f"github_users_{city}_full.csv"


def runtime_csv(city: str) -> Path:
    return ROOT / "web" / "public" / "data" / f"{city}.csv"


def work_dir(city: str) -> Path:
    return ROOT / "docs" / "refresh" / city


# ── CSV files ────────────────────────────────────────────────────────────────


class Table:
    """A CSV file, written back with the columns, encoding and line endings it had."""

    def __init__(self, path: Path):
        raw = path.read_bytes()
        self.path = path
        self.bom = raw.startswith(b"\xef\xbb\xbf")
        first_break = raw.find(b"\n")
        self.newline = "\r\n" if first_break > 0 and raw[first_break - 1 : first_break] == b"\r" else "\n"
        self.final_newline = raw.endswith(b"\n")
        reader = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
        self.fields = next(reader)
        self.rows: list[dict] = []
        for number, line in enumerate(reader, start=2):
            if not line:
                continue
            if len(line) != len(self.fields):
                raise ValueError(f"{path.name}: record {number} has {len(line)} columns, expected {len(self.fields)}")
            self.rows.append(dict(zip(self.fields, line)))

    def _emit(self, stream) -> None:
        writer = csv.writer(stream, lineterminator=self.newline)
        writer.writerow(self.fields)
        for row in self.rows:
            writer.writerow([row.get(field, "") for field in self.fields])

    def to_bytes(self) -> bytes:
        out = io.StringIO(newline="")
        self._emit(out)
        text = out.getvalue()
        if not self.final_newline and text.endswith(self.newline):
            text = text[: -len(self.newline)]
        return (b"\xef\xbb\xbf" if self.bom else b"") + text.encode("utf-8")

    def write(self) -> None:
        """Streams to a temporary file beside the original, then swaps it in. Uses little memory."""
        temporary = self.path.with_name(self.path.name + ".tmp")
        with temporary.open("w", encoding="utf-8-sig" if self.bom else "utf-8", newline="") as stream:
            self._emit(stream)
        if not self.final_newline:
            with temporary.open("r+b") as stream:
                stream.seek(0, os.SEEK_END)
                stream.truncate(max(0, stream.tell() - len(self.newline)))
        os.replace(temporary, self.path)


def row_key(row: dict) -> str:
    """GitHub ID identifies an account for life. The username can change."""
    github_id = (row.get("GitHub ID") or "").strip()
    if github_id.isdigit() and github_id != "0":
        return github_id
    return "login:" + (row.get("Username") or "").strip().lower()


def number(value) -> int | None:
    text = str(value if value is not None else "").strip()
    return int(text) if text.isdigit() else None


# ── Field classifier (same rules as classify_user_fields.ipynb) ──────────────

KEYWORDS = {
    "AI/ML": [
        "ai", "ml", "ai engineer", "ml engineer", "machine learning", "deep learning", "neural network", "neural networks",
        "pytorch", "tensorflow", "keras", "scikit-learn", "sklearn", "huggingface",
        "transformers", "llm", "llms", "gpt", "openai", "gemini", "claude", "nlp",
        "natural language processing", "computer vision", "opencv", "yolo", "langchain",
        "fastai", "cnn", "rnn", "lstm", "gan", "reinforcement learning", "diffusion",
        "whisper", "chatgpt", "large language model",
    ],
    "Data Science": [
        "data science", "data analysis", "data analytics", "pandas", "numpy", "matplotlib",
        "seaborn", "scipy", "data visualization", "jupyter", "tableau", "powerbi",
        "analytics", "data mining", "big data", "spark", "hadoop", "pyspark",
        "dashboard", "dashboards", "exploratory data", "eda", "data cleaning", "data pipeline",
        "scrapper", "scraping", "web scraping", "statistics", "regression", "clustering",
        "rstudio", "data warehouse",
    ],
    "Web Developer": [
        "web", "website", "webapps", "web app", "frontend", "front-end", "backend", "back-end",
        "fullstack", "full-stack", "react", "angular", "vue", "svelte", "nextjs", "next.js",
        "nuxtjs", "express", "django", "flask", "laravel", "wordpress", "wp", "html",
        "css", "bootstrap", "tailwind", "sass", "scss", "jquery", "api", "rest api",
        "graphql", "nodejs", "node.js", "deno", "bun", "ui", "ux", "fastapi", "spring boot",
        "asp.net", "dotnet",
    ],
    "Cybersecurity": [
        "cybersecurity", "cyber security", "security", "cryptography", "crypto", "encryption",
        "decryption", "hacking", "ethical hacking", "penetration testing", "pentest",
        "pentesting", "vulnerability", "exploit", "exploits", "malware", "ctf",
        "reverse engineering", "firewall", "network security", "cyber", "infosec", "hash",
        "owasp", "nmap", "metasploit", "wireshark", "auth", "oauth", "jwt", "authentication",
        "authorization", "ssh", "ssl", "tls",
    ],
    "Researcher": [
        "research", "thesis", "paper", "publication", "publications", "scientific",
        "academic", "journal", "conference", "latex", "tex", "dissertation", "simulation",
        "simulations", "algorithm analysis", "numerical analysis", "mathematics", "math",
        "proof", "experiment",
    ],
    "System Design": [
        "system design", "architecture", "microservices", "distributed systems",
        "scalability", "load balancer", "caching", "redis", "rabbitmq", "kafka",
        "docker", "kubernetes", "aws", "gcp", "azure", "devops", "ci/cd",
        "cloud native", "serverless", "terraform", "ansible", "system architecture",
        "high availability",
    ],
    "Mobile Developer": [
        "mobile", "android", "ios", "swiftui", "flutter", "react native", "react-native",
        "kotlin", "swift", "xcode", "gradle", "cocoapods", "apk", "app store", "play store",
        "iphone", "ipad",
    ],
    "Game Developer": [
        "game", "games", "unity", "unreal", "godot", "pygame", "cogl", "phaser", "opengl",
        "webgl", "directx", "game design", "game engine", "rpg", "arcade", "unity3d",
        "unreal engine",
    ],
    "Embedded/IoT": [
        "embedded", "firmware", "driver", "drivers", "arduino", "raspberry pi", "iot",
        "microcontroller", "rtos", "operating system", "kernel", "compiler", "assembler",
        "hardware", "robotics", "verilog", "vhdl", "fpga", "esp32",
    ],
}

LANGUAGE_VOTES = {
    "AI/ML": ["jupyter notebook", "python"],
    "Data Science": ["jupyter notebook", "r", "matlab", "sas", "julia"],
    "Web Developer": ["javascript", "typescript", "html", "css", "php", "ruby", "vue", "svelte"],
    "Cybersecurity": [],
    "Researcher": ["tex", "latex"],
    "System Design": [],
    "Mobile Developer": ["swift", "kotlin", "dart", "objective-c"],
    "Game Developer": ["c#", "c++"],
    "Embedded/IoT": ["c", "c++", "assembly", "verilog", "vhdl", "rust"],
}

# Keywords with punctuation or spaces match anywhere. Plain words must stand alone.
_MATCHERS = {
    category: [
        (word, None if any(ch in word for ch in "+#./- ") else re.compile(r"\b" + re.escape(word) + r"\b"))
        for word in (keyword.lower() for keyword in keywords)
    ]
    for category, keywords in KEYWORDS.items()
}


def count_matches(text_lower: str, category: str) -> int:
    matches = 0
    for word, pattern in _MATCHERS[category]:
        if word in text_lower and (pattern is None or pattern.search(text_lower)):
            matches += 1
    return matches


def classify(row: dict) -> str:
    scores = dict.fromkeys(KEYWORDS, 0)
    repos = []
    raw = row.get("Repo_Metadata", "")
    if isinstance(raw, str) and raw.strip() not in ("", "[]", "N/A"):
        try:
            repos = json.loads(raw)
        except ValueError:
            repos = []
    if repos:
        for repo in repos:
            topics = repo.get("topics") or []
            text = f"{repo.get('name') or ''} {repo.get('description') or ''} {' '.join(topics)}".lower()
            language = (repo.get("language") or "").lower()
            weight = int(repo.get("stars") or 0) + 1
            for category in KEYWORDS:
                language_score = 2 if language and language in LANGUAGE_VOTES[category] else 0
                scores[category] += (count_matches(text, category) + language_score) * weight
    else:
        names = row.get("Repo_Names", "")
        if isinstance(names, str) and names.strip() not in ("", "N/A"):
            for name in names.split("|"):
                for category in KEYWORDS:
                    scores[category] += count_matches(name.lower(), category)
    best = max(scores.values())
    if best == 0:
        languages = [repo.get("language") for repo in repos if repo.get("language")]
        if languages:
            primary = Counter(languages).most_common(1)[0][0].lower()
            for category, wanted in LANGUAGE_VOTES.items():
                if primary in wanted:
                    return category
        return "Others"
    return next(category for category, score in scores.items() if score == best)


# ── GitHub ───────────────────────────────────────────────────────────────────

ORDER = "orderBy: {field: UPDATED_AT, direction: DESC}"
PAGE = "pageInfo { hasNextPage endCursor } nodes { name stargazerCount }"
COMMITS = "defaultBranchRef { target { ... on Commit { history { totalCount } } } }"
REPO = """
      name
      description
      stargazerCount
      forkCount
      issues { totalCount }
      createdAt
      updatedAt
      primaryLanguage { name }
      repositoryTopics(first: 10) { nodes { topic { name } } }
      licenseInfo { spdxId }
      isArchived
      isFork
"""
ACCOUNT = """
fragment Acct on RepositoryOwner {
  __typename
  login
  ... on User {
    databaseId
    createdAt
    followers { totalCount }
    publicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
    detail: repositories(first: @N@, ownerAffiliations: OWNER, isFork: false, @ORDER@) { nodes { @REPO@ } }
    names: repositories(first: 100, ownerAffiliations: OWNER, isFork: false, @ORDER@) { @PAGE@ }
  }
  ... on Organization {
    databaseId
    createdAt
    publicRepos: repositories(privacy: PUBLIC) { totalCount }
    detail: repositories(first: @N@, privacy: PUBLIC, isFork: false, @ORDER@) { nodes { @REPO@ } }
    names: repositories(first: 100, privacy: PUBLIC, isFork: false, @ORDER@) { @PAGE@ }
  }
}
"""
MORE_NAMES = """
query($login: String!, $cursor: String) {
  repositoryOwner(login: $login) {
    ... on User { names: repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, @ORDER@) { @PAGE@ } }
    ... on Organization { names: repositories(first: 100, after: $cursor, privacy: PUBLIC, isFork: false, @ORDER@) { @PAGE@ } }
  }
}
""".replace("@ORDER@", ORDER).replace("@PAGE@", PAGE)


def account_fragment(with_commits: bool) -> str:
    repo = REPO + ("      " + COMMITS if with_commits else "")
    return (
        ACCOUNT.replace("@N@", str(DETAIL_REPOS))
        .replace("@ORDER@", ORDER)
        .replace("@PAGE@", PAGE)
        .replace("@REPO@", repo)
    )


FRAGMENT_FULL = account_fragment(True)
FRAGMENT_LIGHT = account_fragment(False)


def batch_query(logins: list[str], with_commits: bool) -> str:
    asks = " ".join(
        f"a{i}: repositoryOwner(login: {json.dumps(login)}) {{ ...Acct }}" for i, login in enumerate(logins)
    )
    return "query { rateLimit { cost } " + asks + " }" + (FRAGMENT_FULL if with_commits else FRAGMENT_LIGHT)


def commits_query(login: str, repos: list[str]) -> str:
    asks = " ".join(
        f"r{i}: repository(owner: {json.dumps(login)}, name: {json.dumps(name)}) {{ {COMMITS} }}"
        for i, name in enumerate(repos)
    )
    return "query { rateLimit { cost } " + asks + " }"


def repo_to_metadata(node: dict) -> dict:
    """Same keys, in the same order, as update_missing_users.py writes."""
    topics = [
        entry["topic"]["name"]
        for entry in (node.get("repositoryTopics") or {}).get("nodes") or []
        if entry and entry.get("topic")
    ]
    return {
        "name": node.get("name"),
        "language": (node.get("primaryLanguage") or {}).get("name"),
        "stars": node.get("stargazerCount", 0),
        "forks": node.get("forkCount", 0),
        "open_issues": (node.get("issues") or {}).get("totalCount", 0),
        "created_at": node.get("createdAt"),
        "updated_at": node.get("updatedAt"),
        "description": (node.get("description") or "")[:500],
        "topics": topics,
        "license": (node.get("licenseInfo") or {}).get("spdxId"),
        "archived": node.get("isArchived", False),
        "fork": node.get("isFork", False),
    }


def commits_of(node: dict) -> int:
    history = ((node.get("defaultBranchRef") or {}).get("target") or {}).get("history") or {}
    return int(history.get("totalCount") or 0)


def load_token_values() -> list[str]:
    """Unique tokens from .env, in file order, then from the environment."""
    values: list[str] = []

    def add(raw) -> None:
        token = (raw or "").strip().strip('"').strip("'")
        if token and token not in values:
            values.append(token)

    def is_key(name: str) -> bool:
        return name == "GITHUB_KEY" or name.startswith("GITHUB_KEY_")

    env_path = ROOT / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            name, _, value = line.partition("=")
            if is_key(name.strip()):
                add(value)
    for name, value in sorted(os.environ.items()):
        if is_key(name):
            add(value)
    return values


def http(method: str, url: str, token: str, body: dict | None = None, timeout: int = 60):
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "Accept-Encoding": "gzip",
        "User-Agent": USER_AGENT,
    }
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status, reply_headers, raw = response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        status, reply_headers, raw = error.code, error.headers, error.read()
    if (reply_headers.get("Content-Encoding") or "").lower() == "gzip":
        raw = gzip.decompress(raw)
    return status, reply_headers, raw


class Token:
    """One GitHub account's key, with its own quota clock."""

    def __init__(self, value: str, label: str):
        self.value = value
        self.label = label
        self.lock = threading.Lock()
        self.remaining: int | None = None
        self.reset_at = 0.0
        self.core_remaining: int | None = None
        self.core_reset = 0.0
        self.blocked_until = 0.0
        self.dead = False
        self.told_until = 0.0

    def note(self, headers) -> None:
        remaining, reset = headers.get("x-ratelimit-remaining"), headers.get("x-ratelimit-reset")
        if remaining is None or reset is None or not remaining.isdigit() or not reset.isdigit():
            return
        with self.lock:
            if headers.get("x-ratelimit-resource") == "graphql":
                self.remaining, self.reset_at = int(remaining), float(reset)
            elif headers.get("x-ratelimit-resource") == "core":
                self.core_remaining, self.core_reset = int(remaining), float(reset)

    def used_up(self) -> None:
        with self.lock:
            now = time.time()
            self.remaining = 0
            self.blocked_until = max(self.blocked_until, self.reset_at + 3 if self.reset_at > now else now + 60)

    def pause(self, seconds: float) -> None:
        with self.lock:
            self.blocked_until = max(self.blocked_until, time.time() + seconds)

    def wait_ready(self, need: int, stop: threading.Event) -> bool:
        """Blocks until this token may spend `need` points. False means stop."""
        while not stop.is_set():
            with self.lock:
                if self.dead:
                    return False
                now, wait = time.time(), 0.0
                if self.blocked_until > now:
                    wait = self.blocked_until - now
                elif self.remaining is not None and self.remaining < need + RESERVE:
                    if self.reset_at > now:
                        wait = self.reset_at - now + 3
                    else:
                        self.remaining = None  # a new hour began; the next reply gives the real number
                tell = wait > 30 and self.told_until < now
                if tell:
                    self.told_until = now + wait
            if wait <= 0:
                return True
            if tell:
                say(f"  {self.label}: quota used up, waiting {math.ceil(wait / 60)} min for GitHub to reset it")
            stop.wait(min(wait, 5))
        return False


class Reply:
    def __init__(self, data=None, errors=None, problem: str | None = None, wait: float = 0.0, text: str = ""):
        self.data, self.errors, self.problem, self.wait, self.text = data, errors or [], problem, wait, text


def gql(token: Token, query: str, variables: dict | None = None, timeout: int = 75) -> Reply:
    """problem is None, or one of: rate, secondary, timeout, auth, network, rejected."""
    try:
        status, headers, raw = http("POST", GRAPHQL_URL, token.value, {"query": query, "variables": variables or {}}, timeout)
    except NETWORK_ERRORS as error:
        return Reply(problem="network", text=f"{type(error).__name__}: {error}")
    token.note(headers)
    text = raw.decode("utf-8", "replace")
    try:
        body = json.loads(text)
    except ValueError:
        body = None
    message = str(body.get("message") or "") if isinstance(body, dict) else ""
    if status == 401:
        return Reply(problem="auth", text=message or "HTTP 401")
    if status in (403, 429):
        retry_after = headers.get("retry-after") or ""
        if retry_after or "secondary" in message.lower() or "abuse" in message.lower():
            return Reply(problem="secondary", wait=float(retry_after) if retry_after.isdigit() else 60.0, text=message)
        return Reply(problem="rate", text=message)
    if status >= 500:
        return Reply(problem="timeout", text=f"HTTP {status}")
    if status != 200 or not isinstance(body, dict):
        return Reply(problem="network", text=f"HTTP {status}: {text[:200]}")
    errors = body.get("errors") or []
    for error in errors:
        words = str(error.get("message") or "").lower()
        if error.get("type") == "RATE_LIMITED" or "rate limit" in words:
            if "secondary" in words:
                return Reply(problem="secondary", wait=60.0, text=words)
            return Reply(problem="rate", text=words)
    data = body.get("data")
    if data is None:
        words = "; ".join(str(error.get("message")) for error in errors)[:300]
        low = words.lower()
        if any(hint in low for hint in ("timeout", "timed out", "something went wrong", "couldn't respond", "could not respond")):
            return Reply(problem="timeout", text=words)
        return Reply(problem="rejected", text=words or text[:200])
    return Reply(data=data, errors=errors)


def rest(token: Token, path: str, stop: threading.Event | None = None, tries: int = 6):
    """GET a REST path. Returns (status, body). Status 0 means it never answered."""
    for attempt in range(tries):
        if stop is not None and stop.is_set():
            break
        try:
            status, headers, raw = http("GET", REST_URL + path, token.value, timeout=40)
        except NETWORK_ERRORS:
            time.sleep(min(30, 2**attempt))
            continue
        token.note(headers)
        if status in (403, 429):
            retry_after = headers.get("retry-after") or ""
            if headers.get("x-ratelimit-remaining") == "0":
                wait = max(5.0, float(headers.get("x-ratelimit-reset") or 0) - time.time() + 3)
            else:
                wait = float(retry_after) if retry_after.isdigit() else 30.0
            (stop.wait if stop is not None else time.sleep)(min(wait, 3700))
            continue
        if status >= 500:
            time.sleep(min(30, 2**attempt))
            continue
        try:
            return status, json.loads(raw.decode("utf-8", "replace")) if raw else None
        except ValueError:
            return status, None
    return 0, None


def usable_tokens() -> list[Token]:
    tokens = []
    for index, value in enumerate(load_token_values(), start=1):
        token = Token(value, f"key {index}")
        try:
            status, _, raw = http("GET", REST_URL + "/rate_limit", value, timeout=30)
        except NETWORK_ERRORS as error:
            say(f"  {token.label}: cannot reach GitHub ({type(error).__name__}), skipped")
            continue
        if status != 200:
            say(f"  {token.label}: GitHub rejects it (HTTP {status}), skipped")
            continue
        resources = json.loads(raw)["resources"]
        token.remaining, token.reset_at = resources["graphql"]["remaining"], float(resources["graphql"]["reset"])
        token.core_remaining, token.core_reset = resources["core"]["remaining"], float(resources["core"]["reset"])
        tokens.append(token)
    return tokens


# ── One run ──────────────────────────────────────────────────────────────────


class Target:
    __slots__ = ("key", "login", "was", "gid", "added", "created_at", "tries", "light", "looked_up")

    def __init__(self, key: str, login: str, gid: int | None, added: bool = False, created_at: str = ""):
        self.key = key
        self.login = login      # the name we ask GitHub for; changes once a rename is found
        self.was = login        # the name in the file
        self.gid = gid
        self.added = added
        self.created_at = created_at
        self.tries = 0
        self.light = False      # ask without commit counts, then count per project
        self.looked_up = False  # the GitHub ID has already been followed once


class Run:
    def __init__(self, tokens: list[Token], targets: list[Target], sink, log, batch_size: int):
        self.tokens = tokens
        self.sink = sink
        self.log = log
        self.total = len(targets)
        self.todo = deque(targets)
        self.again: deque[list[Target]] = deque()
        self.inflight = 0
        self.lock = threading.Lock()
        self.stop = threading.Event()
        self.fatal = ""
        self.batch_size = batch_size
        self.full_batch = batch_size
        self.streak = 0
        self.cost_per_user = 1.0
        self.points = 0
        self.requests = 0
        self.counts: Counter = Counter()
        self.settled: dict[str, str] = {}
        self.started = time.time()

    # queue ---------------------------------------------------------------

    def take(self):
        """A batch to work on, [] to wait, or None when everything is finished."""
        with self.lock:
            if self.again:
                batch = self.again.popleft()
            elif self.todo:
                size = max(1, min(int(self.batch_size), len(self.todo)))
                batch = [self.todo.popleft() for _ in range(size)]
            else:
                return None if self.inflight == 0 else []
            self.inflight += 1
            return batch

    def requeue(self, batch: list[Target]) -> None:
        if batch:
            with self.lock:
                self.again.append(batch)

    def work(self, token: Token) -> None:
        while not self.stop.is_set():
            batch = self.take()
            if batch is None:
                return
            if not batch:
                time.sleep(0.3)
                continue
            try:
                need = math.ceil(len(batch) * self.cost_per_user) + 1
                if not token.wait_ready(need, self.stop):
                    self.requeue(batch)
                    return
                self.handle(token, batch)
            except Exception as error:  # never lose a batch to a bug
                self.log("internal error: " + traceback.format_exc())
                for target in batch:
                    if target.key not in self.settled:
                        self.fail(target, f"internal error: {error}")
            finally:
                with self.lock:
                    self.inflight -= 1

    # one request ---------------------------------------------------------

    def handle(self, token: Token, batch: list[Target]) -> None:
        light = all(target.light for target in batch)
        reply = gql(token, batch_query([target.login for target in batch], with_commits=not light))
        with self.lock:
            self.requests += 1
        if reply.problem:
            self.trouble(token, batch, reply)
            return
        cost = int((reply.data.get("rateLimit") or {}).get("cost") or 0)
        with self.lock:
            self.points += cost
            self.cost_per_user = 0.9 * self.cost_per_user + 0.1 * (cost / len(batch))
            self.streak += 1
            if self.streak >= 40 and self.batch_size < self.full_batch:
                self.batch_size += 1
                self.streak = 0
        by_alias: dict[str, list[dict]] = {}
        for error in reply.errors:
            path = error.get("path") or []
            if path:
                by_alias.setdefault(str(path[0]), []).append(error)
        for index, target in enumerate(batch):
            account = reply.data.get(f"a{index}")
            errors = by_alias.get(f"a{index}", [])
            why = "; ".join(str(error.get("message")) for error in errors)[:200]
            try:
                if account is None:
                    if errors and any(error.get("type") != "NOT_FOUND" for error in errors):
                        self.retry_one(target, why, light=True)
                    else:
                        self.follow_id(token, target)
                elif errors:
                    self.retry_one(target, why, light=True)
                else:
                    self.finish(token, target, account, light)
            except Exception as error:
                self.log(f"{target.was}: " + traceback.format_exc())
                self.retry_one(target, f"internal error: {error}")

    def trouble(self, token: Token, batch: list[Target], reply: Reply) -> None:
        problem = reply.problem
        if problem == "auth":
            token.dead = True
            say(f"  {token.label}: GitHub now rejects this key. Carrying on without it.")
            self.requeue(batch)
        elif problem == "rate":
            token.used_up()
            self.requeue(batch)
        elif problem == "secondary":
            token.pause(reply.wait)
            self.log(f"{token.label}: asked to slow down for {reply.wait:.0f}s")
            self.requeue(batch)
        elif problem == "rejected":
            self.fatal = f"GitHub rejected the request: {reply.text}"
            self.stop.set()
            self.requeue(batch)
        elif problem == "network":
            for target in batch:
                target.tries += 1
            if batch[0].tries > 6:
                for target in batch:
                    self.fail(target, f"network: {reply.text[:120]}")
            else:
                self.stop.wait(min(20, 2 ** min(batch[0].tries, 4)))
                self.requeue(batch)
        else:  # timeout: the answer was too heavy for GitHub to build
            if len(batch) > 1:
                with self.lock:
                    self.streak = 0
                    if len(batch) >= self.batch_size:
                        self.batch_size = max(2, self.batch_size - 1)
                middle = len(batch) // 2
                self.requeue(batch[:middle])
                self.requeue(batch[middle:])
            else:
                self.retry_one(batch[0], "GitHub timed out on this account", light=True)

    def retry_one(self, target: Target, why: str, light: bool = False) -> None:
        target.tries += 1
        target.light = target.light or light
        if target.tries > 5:
            self.fail(target, why)
        else:
            self.log(f"{target.was}: retry {target.tries} ({why})")
            self.requeue([target])

    # small follow-up questions --------------------------------------------

    def ask(self, token: Token, query: str, variables: dict | None = None, tries: int = 4):
        """Data for a small extra question, or None. Missing parts come back as None."""
        for attempt in range(tries):
            if not token.wait_ready(2, self.stop):
                return None
            reply = gql(token, query, variables)
            with self.lock:
                self.requests += 1
            if reply.problem is None:
                with self.lock:
                    self.points += int((reply.data.get("rateLimit") or {}).get("cost") or 1)
                return reply.data
            if reply.problem == "rate":
                token.used_up()
            elif reply.problem == "secondary":
                token.pause(reply.wait)
            elif reply.problem in ("auth", "rejected"):
                return None
            else:
                self.stop.wait(min(15, 2**attempt))
        return None

    def count_commits(self, token: Token, login: str, repos: list[str]) -> tuple[int, int]:
        """Commit totals asked a few projects at a time. Returns (total, projects not counted)."""
        total = missing = 0
        for start in range(0, len(repos), 6):
            chunk = repos[start : start + 6]
            data = self.ask(token, commits_query(login, chunk), tries=3)
            if data is not None:
                for index in range(len(chunk)):
                    node = data.get(f"r{index}")
                    if node is None:
                        missing += 1
                    else:
                        total += commits_of(node)
                continue
            for name in chunk:
                single = self.ask(token, commits_query(login, [name]), tries=2)
                if single is None or single.get("r0") is None:
                    missing += 1
                else:
                    total += commits_of(single["r0"])
        return total, missing

    def follow_id(self, token: Token, target: Target) -> None:
        """The username is gone or belongs to someone else. Ask GitHub who holds the ID now."""
        if target.gid is None:
            self.emit(target, "gone", note="username not found, and the file has no GitHub ID for it")
            return
        if target.looked_up:
            self.fail(target, f"GitHub ID {target.gid} is now {target.login}, but that account cannot be read")
            return
        status, body = rest(token, f"/user/{target.gid}", self.stop)
        if status in (404, 410, 451):
            self.emit(target, "gone", note="account no longer exists")
        elif status == 200 and isinstance(body, dict) and body.get("login"):
            if body.get("type") not in ("User", "Organization"):
                self.emit(target, "gone", note=f"account is now of type {body.get('type')}")
                return
            target.looked_up = True
            target.login = body["login"]
            self.requeue([target])
        else:
            self.retry_one(target, f"ID lookup answered HTTP {status}")

    def finish(self, token: Token, target: Target, account: dict, light: bool) -> None:
        github_id = account.get("databaseId")
        if target.gid is not None and github_id is not None and int(github_id) != target.gid:
            self.follow_id(token, target)  # this username now belongs to a different account
            return
        login = account["login"]
        notes = []
        detail = [node for node in (account.get("detail") or {}).get("nodes") or [] if node]
        connection = account.get("names") or {}
        listed = [node for node in connection.get("nodes") or [] if node]
        page, pages = connection.get("pageInfo") or {}, 1
        while page.get("hasNextPage") and pages < NAME_PAGES:
            more = self.ask(token, MORE_NAMES, {"login": login, "cursor": page.get("endCursor")})
            connection = ((more or {}).get("repositoryOwner") or {}).get("names")
            if not connection:
                notes.append("project list cut short")
                break
            listed += [node for node in connection.get("nodes") or [] if node]
            page, pages = connection.get("pageInfo") or {}, pages + 1
        if light:
            commits, missing = self.count_commits(token, login, [node["name"] for node in detail if node.get("name")])
            if missing:
                notes.append(f"commits not counted for {missing} project(s)")
        else:
            commits = sum(commits_of(node) for node in detail)
        if account.get("__typename") == "User":
            followers = int((account.get("followers") or {}).get("totalCount") or 0)
        else:
            status, body = rest(token, f"/users/{login}", self.stop)
            followers = int((body or {}).get("followers") or 0) if status == 200 else 0
        record = {
            "login": login,
            "id": github_id,
            "kind": account.get("__typename"),
            "created_at": account.get("createdAt") or target.created_at,
            "Public_Repositories": int((account.get("publicRepos") or {}).get("totalCount") or 0),
            "Lifetime_Commits": commits,
            "Followers": followers,
            "Total_Stars": sum(int(node.get("stargazerCount") or 0) for node in listed),
            "Repo_Names": "|".join(node["name"] for node in listed if node.get("name")),
            "Repo_Metadata": [repo_to_metadata(node) for node in detail[:DETAIL_REPOS]],
        }
        status = "renamed" if login.lower() != target.was.lower() else "ok"
        self.emit(target, status, record, "; ".join(notes))

    # results -------------------------------------------------------------

    def emit(self, target: Target, status: str, data: dict | None = None, note: str = "") -> None:
        record = {"key": target.key, "was": target.was, "status": status, "at": now_iso()}
        if target.added:
            record["added"] = True
        record.update(data or {})
        if note:
            record["note"] = note
        self.sink(record)
        with self.lock:
            previous = self.settled.get(target.key)
            if previous:
                self.counts[previous] -= 1
            self.settled[target.key] = status
            self.counts[status] += 1
            failing = self.counts["failed"]
            if status == "failed" and failing >= 40 and failing > 0.5 * len(self.settled):
                self.fatal = "Most accounts are failing. Stopped so the quota is not wasted. See run.log."
                self.stop.set()
        if status != "ok":
            self.log(f"{target.was}: {status}" + (f" -> {record.get('login')}" if status == "renamed" else "") + (f" ({note})" if note else ""))

    def fail(self, target: Target, why: str) -> None:
        self.emit(target, "failed", note=why)

    def progress(self) -> str:
        with self.lock:
            done = len(self.settled)
            counts = dict(self.counts)
            cost = self.cost_per_user
        elapsed = max(time.time() - self.started, 1)
        rate = done / elapsed
        left = self.total - done
        quota = " / ".join("dead" if token.dead else str(token.remaining) if token.remaining is not None else "?" for token in self.tokens)
        have = sum(token.remaining or 0 for token in self.tokens if not token.dead)
        eta = left / rate / 60 if rate > 0 else 0
        if left * cost > have:
            resets = [token.reset_at - time.time() for token in self.tokens if not token.dead and token.reset_at > time.time()]
            if resets:
                eta = max(eta, min(resets) / 60 + (left - have / max(cost, 0.1)) / max(rate, 0.1) / 60)
        parts = " ".join(f"{name} {counts.get(name, 0):,}" for name in ("ok", "renamed", "gone", "failed"))
        return f"[{done:>6,}/{self.total:,}] {parts} | {rate:.1f}/s | quota left {quota} | about {eta:.0f} min to go"


def run_fetch(tokens: list[Token], targets: list[Target], sink, log, batch_size: int, per_token: int, every: float) -> Run:
    run = Run(tokens, targets, sink, log, batch_size)
    threads = [threading.Thread(target=run.work, args=(token,), daemon=True) for token in tokens for _ in range(per_token)]
    for thread in threads:
        thread.start()
    last = time.time()
    try:
        while any(thread.is_alive() for thread in threads):
            time.sleep(0.5)
            if time.time() - last >= every:
                say(run.progress())
                last = time.time()
    except KeyboardInterrupt:
        say("Stopping after the requests already on their way...")
        run.stop.set()
        for thread in threads:
            thread.join(timeout=90)
    say(run.progress())
    return run


# ── Saved progress ───────────────────────────────────────────────────────────


def load_progress(path: Path) -> dict[str, dict]:
    records: dict[str, dict] = {}
    if not path.exists():
        return records
    with path.open(encoding="utf-8") as stream:
        for line in stream:
            line = line.strip()
            if not line:
                continue
            try:
                record = json.loads(line)
            except ValueError:
                continue  # a line cut off by a crash
            if isinstance(record, dict) and record.get("key"):
                records[record["key"]] = record
    return records


def take_lock(folder: Path):
    """One refresh per city at a time. The system frees the lock when the process ends, however it ends.

    Returns an open file to keep, or None if another refresh holds the lock.
    """
    handle = (folder / "lock").open("a+")
    try:
        if os.name == "nt":
            import msvcrt

            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl

            fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        handle.close()
        return None
    return handle


class Sink:
    """Collects results. With a path, each one is also saved straight away."""

    def __init__(self, path: Path | None = None, records: dict[str, dict] | None = None):
        self.records = records if records is not None else {}
        self.lock = threading.Lock()
        self.stream = path.open("a", encoding="utf-8", newline="\n") if path else None

    def __call__(self, record: dict) -> None:
        with self.lock:
            self.records[record["key"]] = record
            if self.stream:
                self.stream.write(json.dumps(record, ensure_ascii=False) + "\n")
                self.stream.flush()

    def close(self) -> None:
        if self.stream:
            self.stream.close()
            self.stream = None


# ── Writing the results ──────────────────────────────────────────────────────


def totals(rows: list[dict]) -> dict:
    return {
        column: sum(number(row.get(column)) or 0 for row in rows)
        for column in ("Public_Repositories", "Lifetime_Commits", "Followers", "Total_Stars")
    }


def held_names(table: Table, records: dict[str, dict]) -> dict[str, str]:
    """Row keys whose new username has to wait, and who still has that name.

    A username can be listed once. When a developer takes a name that another row
    in the file still has (usually a deleted account), they keep their old name
    here until the owner removes the other row. Their numbers are refreshed as usual.
    """
    current = {row_key(row): (row.get("Username") or "").strip() for row in table.rows}
    wanted = {
        key: record["login"]
        for key, record in records.items()
        if record.get("status") in ("ok", "renamed") and (key in current or record.get("added"))
    }
    held: dict[str, str] = {}
    while True:
        holders: dict[str, list[str]] = {}
        for key in current.keys() | wanted.keys():
            name = wanted[key] if key in wanted and key not in held else current.get(key)
            if name:
                holders.setdefault(name.lower(), []).append(key)
        moved = False
        for name, keys in holders.items():
            if len(keys) < 2:
                continue
            for key in keys:
                # Only a row that is arriving at this name gives way. A row that already has it stays.
                if key not in wanted or key in held or current.get(key, "").lower() == name:
                    continue
                other = next(k for k in keys if k != key)
                gone = " (account gone)" if records.get(other, {}).get("status") == "gone" else ""
                held[key] = f"{current.get(other) or wanted[other]}{gone}"
                moved = True
        if not moved:
            return held


def apply(table: Table, records: dict[str, dict]) -> dict:
    """Puts fetched results into the table. Returns what changed."""
    index = {row_key(row): row for row in table.rows}
    held = held_names(table, records)
    summary = {
        "rows_before": len(table.rows),
        "totals_before": totals(table.rows),
        "refreshed": 0,
        "changed": 0,
        "zeroed": 0,
        "added": [],
        "renamed": [],
        "respelled": [],
        "held": [],
        "gone": [],
        "failed": [],
        "notes": [],
        "field_changes": Counter(),
        "people": [],
    }
    for key, record in records.items():
        status = record.get("status")
        row = index.get(key)
        is_new = False
        if row is None:
            if not record.get("added") or status not in ("ok", "renamed"):
                continue
            if key in held:
                summary["held"].append({"id": record.get("id"), "from": "", "to": record["login"], "listed_for": held[key]})
                continue
            row = dict.fromkeys(table.fields, "")
            row["Year_Group"] = (record.get("created_at") or "")[:7]
            table.rows.append(row)
            index[key] = row
            is_new = True
        if status == "gone":
            summary["gone"].append({"username": row.get("Username"), "id": row.get("GitHub ID"), "note": record.get("note", "")})
            continue
        if status not in ("ok", "renamed"):
            summary["failed"].append({"username": row.get("Username"), "id": row.get("GitHub ID"), "note": record.get("note", "")})
            continue
        before = {column: row.get(column, "") for column in ("Username", *API_COLUMNS, "Field")}
        login = record["login"]
        if key in held:
            # The new name is still listed for someone else. Keep the old name, refresh the numbers.
            summary["held"].append({"id": record.get("id"), "from": before["Username"], "to": login, "listed_for": held[key]})
            login = before["Username"]
        else:
            if is_new:
                summary["added"].append(login)
            elif before["Username"].lower() != login.lower():
                summary["renamed"].append({"id": record.get("id"), "from": before["Username"], "to": login})
            elif before["Username"] != login:
                summary["respelled"].append({"id": record.get("id"), "from": before["Username"], "to": login})
            row["Username"] = login
            row["Profile URL"] = "https://github.com/" + login
        if number(row.get("GitHub ID")) in (None, 0) and record.get("id"):
            row["GitHub ID"] = str(record["id"])
        if not (row.get("Year_Group") or "").strip() and record.get("created_at"):
            row["Year_Group"] = record["created_at"][:7]
        for column in ("Public_Repositories", "Lifetime_Commits", "Followers", "Total_Stars"):
            row[column] = str(int(record[column]))
        row["Repo_Names"] = record["Repo_Names"]
        row["Repo_Metadata"] = json.dumps(record["Repo_Metadata"], ensure_ascii=False)
        row["Field"] = classify(row)
        after = {column: row.get(column, "") for column in ("Username", *API_COLUMNS, "Field")}
        summary["refreshed"] += 1
        if after != before:
            summary["changed"] += 1
        if (number(before["Public_Repositories"]) or 0) > 0 and number(after["Public_Repositories"]) == 0:
            summary["zeroed"] += 1
        if not is_new and before["Field"] != after["Field"]:
            summary["field_changes"][f"{before['Field'] or '(none)'} -> {after['Field']}"] += 1
        if record.get("note"):
            summary["notes"].append({"username": login, "note": record["note"]})
        # Keep only the short columns, so the old project lists can leave memory.
        summary["people"].append(({c: before[c] for c in SHORT_COLUMNS}, {c: after[c] for c in SHORT_COLUMNS}, is_new))
    summary["rows_after"] = len(table.rows)
    summary["totals_after"] = totals(table.rows)
    names = Counter((row.get("Username") or "").strip().lower() for row in table.rows)
    summary["duplicate_usernames"] = sorted(name for name, count in names.items() if count > 1)
    return summary


def mirror_runtime(city: str, table: Table, folder: Path, write: bool) -> str:
    """Copies names and the two headline numbers into web/public/data/<city>.csv, matched by GitHub ID."""
    path = runtime_csv(city)
    if not path.exists():
        return "no web/public/data file for this city"
    runtime = Table(path)
    if not all(column in runtime.fields for column in ("GitHub ID", *MIRRORED_COLUMNS)):
        return f"{path.name} has different columns, left alone"
    by_id = {row_key(row): row for row in table.rows}
    by_name = {(row.get("Username") or "").strip().lower(): row for row in table.rows}
    changed = 0
    for row in runtime.rows:
        has_id = number(row.get("GitHub ID")) not in (None, 0)
        # A row with no GitHub ID here can only be matched on its username.
        fresh = by_id.get(row_key(row)) if has_id else by_name.get((row.get("Username") or "").strip().lower())
        if not fresh or number(fresh.get("Public_Repositories")) is None or number(fresh.get("Lifetime_Commits")) is None:
            continue
        wanted = {column: fresh[column] for column in MIRRORED_COLUMNS}
        if not has_id and number(fresh.get("GitHub ID")) not in (None, 0):
            wanted["GitHub ID"] = fresh["GitHub ID"]
        if any(row.get(column) != value for column, value in wanted.items()):
            row.update(wanted)
            changed += 1
    if changed and write:
        shutil.copy2(path, folder / "backup" / f"{path.stem}.runtime.{stamp()}.csv")
        runtime.write()
    return f"{changed:,} of {len(runtime.rows):,} rows {'updated' if write else 'would change'} in web/public/data/{path.name}"


def describe(summary: dict) -> None:
    say(f"  Developers in file: {summary['rows_before']:,} -> {summary['rows_after']:,}")
    say(f"  Refreshed: {summary['refreshed']:,} ({summary['changed']:,} had something new)")
    say(f"  Added: {len(summary['added'])}  Changed username: {len(summary['renamed'])}  Account gone: {len(summary['gone'])}  Could not read: {len(summary['failed'])}")
    for column, label in (("Public_Repositories", "repositories"), ("Lifetime_Commits", "commits"), ("Followers", "followers"), ("Total_Stars", "stars")):
        say(f"  Total {label}: {summary['totals_before'][column]:,} -> {summary['totals_after'][column]:,}")
    moved = sum(summary["field_changes"].values())
    if moved:
        say(f"  Field changed for {moved:,} developers. Most common: " + ", ".join(f"{name} ({count})" for name, count in summary["field_changes"].most_common(3)))
    if summary["held"]:
        say(f"  Username changes waiting: {len(summary['held'])} (the new name is still listed for another row)")
    if summary["duplicate_usernames"]:
        say(f"  WARNING: usernames listed twice: {', '.join(summary['duplicate_usernames'][:10])}")


def save_report(folder: Path, city: str, summary: dict, written: bool, backup: str, runtime_note: str) -> None:
    report = {key: value for key, value in summary.items() if key != "people"}
    report["field_changes"] = dict(summary["field_changes"].most_common())
    report.update({"city": city, "finished_at": now_iso(), "written": written, "backup": backup, "runtime_file": runtime_note})
    text = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    (folder / "report.json").write_text(text, encoding="utf-8")
    if written:
        # report.json is the last run. Keep a dated copy so a later small run does not replace a full one.
        (folder / f"report.{stamp()}.json").write_text(text, encoding="utf-8")


def clean_login(text: str) -> str:
    login = re.sub(r"^https?://(www\.)?github\.com/", "", text.strip(), flags=re.I)
    login = login.lstrip("@").split("/")[0].split("?")[0].split("#")[0]
    if not LOGIN_RE.fullmatch(login):
        raise SystemExit(f"'{text}' is not a GitHub username or profile link")
    return login


def show_status(city: str, table: Table, folder: Path) -> None:
    records = load_progress(folder / "fetched.jsonl")
    keys = {row_key(row) for row in table.rows}
    counts = Counter(record.get("status") for key, record in records.items() if key in keys or record.get("added"))
    done = sum(counts[status] for status in DONE)
    say(f"{city}: {len(table.rows):,} developers in {table.path.name}")
    lock = take_lock(folder)
    if lock is None:
        say("A refresh is running right now. Do not start another.")
    else:
        lock.close()
    if not records:
        say("No refresh is in progress.")
    else:
        times = sorted(record.get("at", "") for record in records.values())
        say(f"Refresh in progress: {done:,} fetched, {len(table.rows) - min(done, len(table.rows)):,} to go")
        say("  " + ", ".join(f"{status} {count:,}" for status, count in counts.most_common()))
        say(f"  first result {times[0]}, latest {times[-1]}")
        say("The file has not been written yet. Run --all again to finish.")
    report = folder / "report.json"
    if report.exists():
        last = json.loads(report.read_text(encoding="utf-8"))
        say(f"Last finished run: {last.get('finished_at')}, refreshed {last.get('refreshed'):,}, written: {last.get('written')}")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description="Refresh one city's GitHub data from the GitHub API.")
    parser.add_argument("city", choices=CITIES)
    parser.add_argument("--all", action="store_true", help="refresh every developer in the city (resumes if stopped)")
    parser.add_argument("--add", nargs="+", default=[], metavar="LOGIN", help="add developers by username or profile link")
    parser.add_argument("--only", nargs="+", default=[], metavar="LOGIN", help="refresh only these developers")
    parser.add_argument("--status", action="store_true", help="show the progress of the current run and exit")
    parser.add_argument("--limit", type=int, help="with --all: fetch only this many now, and write nothing")
    parser.add_argument("--no-write", action="store_true", help="fetch and report, but leave every file as it is")
    parser.add_argument("--fresh", action="store_true", help="with --all: ignore saved progress and start again")
    parser.add_argument("--batch", type=int, default=10, help="accounts per request (default 10)")
    parser.add_argument("--per-token", type=int, default=2, help="requests in flight per token (default 2; at 3, GitHub asks a token to slow down within minutes)")
    parser.add_argument("--allow-failures", type=int, default=25, help="write even if this many accounts could not be read (default 25)")
    parser.add_argument("--force", action="store_true", help="write even if the results look wrong")
    parser.add_argument("--progress", type=float, default=30, help="seconds between progress lines (default 30)")
    args = parser.parse_args()

    city = args.city
    path = source_csv(city)
    if not path.exists():
        say(f"ERROR: {path} not found")
        return 1
    loaded_state = (path.stat().st_mtime_ns, path.stat().st_size)
    table = Table(path)
    missing_columns = [column for column in BASE_COLUMNS if column not in table.fields]
    if missing_columns:
        say(f"ERROR: {path.name} lacks columns: {', '.join(missing_columns)}")
        return 1
    new_columns = [column for column in FILLED_COLUMNS if column not in table.fields]
    table.fields += new_columns
    folder = work_dir(city)
    (folder / "backup").mkdir(parents=True, exist_ok=True)

    if args.status:
        show_status(city, table, folder)
        return 0
    if not (args.all or args.add or args.only):
        parser.error("choose --all, --add, --only or --status")
    if args.limit is not None and not args.all:
        parser.error("--limit goes with --all")

    # Two refreshes of one city would spend the quota twice and overwrite each other.
    lock = None
    if args.all or not args.no_write:
        lock = take_lock(folder)
        if lock is None:
            say(f"ERROR: a refresh of {city} is already running. Check it with --status, or wait for it to finish.")
            return 1
    if new_columns:
        say(f"Note: {path.name} has no {', '.join(new_columns)} yet. This run adds them.")

    say("Checking GitHub tokens...")
    tokens = usable_tokens()
    if not tokens:
        say("ERROR: no working GitHub token. Put GITHUB_KEY or GITHUB_KEY_ACCOUNT_1.. in .env")
        return 1
    say(f"  {len(tokens)} working, quota left: " + " / ".join(str(token.remaining) for token in tokens))

    log_stream = (folder / "run.log").open("a", encoding="utf-8", newline="\n")
    log_lock = threading.Lock()

    def log(message: str) -> None:
        with log_lock:
            log_stream.write(f"{now_iso()} {message}\n")
            log_stream.flush()

    log(f"--- start: {' '.join(sys.argv[1:])}")
    by_key = {row_key(row): row for row in table.rows}
    by_name = {(row.get("Username") or "").strip().lower(): row for row in table.rows}

    def target_for(row: dict) -> Target:
        return Target(row_key(row), row["Username"].strip(), number(row.get("GitHub ID")) or None)

    # People to add: confirm each account exists before any other work.
    adds: list[Target] = []
    extra: list[Target] = []
    for raw in args.add:
        login = clean_login(raw)
        status, body = rest(tokens[0], f"/users/{login}")
        if status != 200 or not isinstance(body, dict) or not body.get("id"):
            say(f"ERROR: GitHub has no account named '{login}' (HTTP {status}). Nothing was changed.")
            return 1
        key = str(body["id"])
        where = body.get("location") or "not stated"
        if key in by_key:
            say(f"  {body['login']} is already in the file as {by_key[key]['Username']}. It will be refreshed.")
            extra.append(target_for(by_key[key]))
        elif key not in {target.key for target in adds}:
            say(f"  Adding {body['login']} (GitHub ID {key}, joined {str(body.get('created_at'))[:10]}, location on GitHub: {where})")
            adds.append(Target(key, body["login"], int(body["id"]), added=True, created_at=body.get("created_at") or ""))

    progress_path = folder / "fetched.jsonl"
    saved: dict[str, dict] = {}
    carried: set[str] = set()
    if args.all:
        if args.fresh and progress_path.exists():
            os.replace(progress_path, folder / "fetched.discarded.jsonl")
        saved = load_progress(progress_path)
        # Developers added earlier in this run stay in it, even if --add is not repeated now.
        carried = {key for key, record in saved.items() if record.get("added") and key not in by_key}
        for key in sorted(carried - {target.key for target in adds}):
            record = saved[key]
            if record.get("status") not in DONE:
                adds.append(Target(key, record.get("was") or record.get("login") or "", number(key), added=True, created_at=record.get("created_at") or ""))
        if carried:
            say(f"  Keeping {len(carried)} developer(s) added earlier in this run: " + ", ".join(sorted(saved[key].get("login") or saved[key].get("was") or key for key in carried)))
        done_keys = {key for key, record in saved.items() if record.get("status") in DONE}
        if done_keys:
            oldest = min(record.get("at", "") for record in saved.values())
            say(f"  Resuming: {len(done_keys):,} already fetched (since {oldest}). Use --fresh to start again.")
        targets = [target for target in adds if target.key not in done_keys]
        targets += [target_for(row) for row in table.rows if row_key(row) not in done_keys]
        if args.limit is not None:
            targets = targets[: max(args.limit, 0)]
        sink = Sink(progress_path, saved)
    else:
        unknown = [name for name in args.only if clean_login(name).lower() not in by_name]
        if unknown:
            say(f"ERROR: not in {path.name}: {', '.join(unknown)}. Use --add for new developers.")
            return 1
        targets = adds + extra + [target_for(by_name[clean_login(name).lower()]) for name in args.only]
        seen: set[str] = set()
        targets = [target for target in targets if not (target.key in seen or seen.add(target.key))]
        sink = Sink()

    if targets:
        say(f"Fetching {len(targets):,} of {len(table.rows) + len(adds):,} developers with {len(tokens)} token(s)...")
        run = run_fetch(tokens, targets, sink, log, max(1, args.batch), max(1, args.per_token), args.progress)
        failed = [target for target in targets if run.settled.get(target.key) == "failed"]
        if failed and not run.stop.is_set() and not run.fatal:
            say(f"Trying {len(failed):,} unread accounts once more, one at a time...")
            for target in failed:
                target.tries, target.light, target.looked_up = 0, True, False
            retry = run_fetch(tokens, failed, sink, log, 1, 1, args.progress)
            run.points += retry.points
            run.requests += retry.requests
            run.fatal = run.fatal or retry.fatal
            if retry.stop.is_set():
                run.stop.set()
        say(f"  {run.requests:,} requests, {run.points:,} quota points used")
        if run.fatal:
            say(f"ERROR: {run.fatal}")
        stopped = run.stop.is_set()
    else:
        say("Everything is already fetched.")
        stopped = False
    sink.close()

    records = sink.records
    wanted = (set(by_key) | {target.key for target in adds} | carried) if args.all else {target.key for target in targets}
    finished = {key for key in wanted if records.get(key, {}).get("status") in DONE}
    unread = [key for key in wanted if records.get(key, {}).get("status") == "failed"]
    pending = len(wanted) - len(finished) - len(unread)

    summary = apply(table, {key: record for key, record in records.items() if key in wanted})
    say()
    say("Result")
    describe(summary)
    if not args.all:
        for before, after, is_new in summary["people"]:
            if is_new:
                say(f"  + {after['Username']}: {after['Public_Repositories']} repositories, {after['Lifetime_Commits']} commits, {after['Followers']} followers, {after['Total_Stars']} stars, field {after['Field']}")
            else:
                changes = ", ".join(f"{column} {before[column]} -> {after[column]}" for column in SHORT_COLUMNS if before[column] != after[column])
                say(f"  {after['Username']}: {changes or 'no change'}")
    for entry in summary["renamed"][:8]:
        say(f"  renamed: {entry['from']} -> {entry['to']}")
    for entry in summary["held"][:8]:
        say(f"  waiting: {entry['from'] or '(new developer)'} -> {entry['to']}, still listed for {entry['listed_for']}")
    for entry in (summary["gone"] + summary["failed"])[:8]:
        say(f"  not refreshed: {entry['username']} ({entry['note']})")

    reason = ""
    if args.no_write:
        reason = "--no-write was given"
    elif args.limit is not None:
        reason = "this was a sample (--limit)"
    elif stopped or pending:
        reason = f"{pending:,} developers are still to fetch. Run the same command again to continue"
    elif (path.stat().st_mtime_ns, path.stat().st_size) != loaded_state:
        reason = f"{path.name} was changed by something else while this ran. Run the same command again"
    elif len(unread) > args.allow_failures and not args.force:
        reason = f"{len(unread):,} accounts could not be read (limit {args.allow_failures}). Run again, or pass --allow-failures"
    elif summary["refreshed"] == 0:
        reason = "nothing was refreshed"
    elif summary["zeroed"] > max(50, 0.03 * summary["refreshed"]) and not args.force:
        reason = f"{summary['zeroed']:,} developers dropped to zero repositories, which looks wrong. Check, then pass --force"

    if reason:
        say()
        say(f"Not written: {reason}.")
        say("  " + mirror_runtime(city, table, folder, write=False))
        save_report(folder, city, summary, False, "", "")
        log(f"--- end: not written ({reason})")
        return 0 if (args.no_write or args.limit is not None) else 2

    backup = folder / "backup" / f"{path.stem}.{stamp()}.csv"
    shutil.copy2(path, backup)
    table.write()
    runtime_note = mirror_runtime(city, table, folder, write=True)
    if args.all:
        os.replace(progress_path, folder / "last-run.jsonl")
    save_report(folder, city, summary, True, str(backup.relative_to(ROOT)), runtime_note)
    say()
    say(f"Written: {path.relative_to(ROOT)}")
    say(f"  Backup of the old file: {backup.relative_to(ROOT)}")
    say(f"  {runtime_note}")
    say(f"  Details: {(folder / 'report.json').relative_to(ROOT)}")
    log("--- end: written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
