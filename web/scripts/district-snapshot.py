"""Refresh the architecture pilot from the existing Islamabad research export."""
import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
csv.field_size_limit(32_000_000)


def seed(username):
    value = 2166136261
    for char in username.strip().lower():
        value = ((value ^ ord(char)) * 16777619) & 0xffffffff
    return value


def number(row, key):
    value = row.get(key, "").strip()
    return int(value) if value.isdecimal() else None


def main():
    buckets = [{} for _ in range(10)]
    with (ROOT / "docs/github_users_islamabad_full.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            username = row["Username"].strip()
            if not username or (number(row, "Public_Repositories") or 0) <= 5 or (number(row, "Lifetime_Commits") or 0) <= 10:
                continue
            try:
                repos = json.loads(row.get("Repo_Metadata") or "[]") or []
            except ValueError:
                repos = []
            languages = Counter(r["language"] for r in repos if r.get("language"))
            profile = dict(username=username, commits=number(row, "Lifetime_Commits"),
                           repositories=number(row, "Public_Repositories"), stars=number(row, "Total_Stars"),
                           cohort=row.get("Year_Group") or None,
                           language=languages.most_common(1)[0][0] if languages else None)
            bucket = buckets[seed(username) % 10]
            variant = (seed(username) >> 15) % 3
            previous = bucket.get(variant)
            if previous is None or seed(username) < seed(previous["username"]):
                bucket[variant] = profile
    if any(len(bucket) != 3 for bucket in buckets):
        raise ValueError("Need three distinct developers per family")
    profiles = [bucket[i] for i in range(3) for bucket in buckets]
    (ROOT / "web/src/lib/district/profiles.json").write_text(json.dumps(profiles, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
