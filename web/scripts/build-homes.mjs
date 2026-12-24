/** Picks the homes worth visiting first in each city: people with several projects that have words, topics or stars. */
import fs from "node:fs";
const root = new URL("../public/world/", import.meta.url);
const cities = ["islamabad", "lahore", "karachi"];
/** `--city <name>` rebuilds one city. Repeat it for more. Without it, all three. */
const picked = process.argv.flatMap((arg, i, argv) => (arg === "--city" ? [argv[i + 1]] : []));
if (picked.some((city) => !cities.includes(city))) throw Error("--city must be one of " + cities.join(", "));
for (const city of picked.length ? picked : cities) {
  const real = new Map(
    fs.readFileSync(new URL(city + "/roster.csv", root), "utf8").split("\n").map((l) => l.split(",")[0]).map((n) => [n.toLowerCase(), n]),
  );
  const homes = [];
  for (let i = 0; i < 32; i++) {
    const file = new URL(`${city}/projects-${i}.json`, root);
    if (!fs.existsSync(file)) continue;
    for (const [id, { projects }] of Object.entries(JSON.parse(fs.readFileSync(file, "utf8")))) {
      const score = projects.reduce((s, p) => s + 1 + (p.description ? 1.5 : 0) + Math.min(2, (p.topics?.length ?? 0) / 2) + (p.language ? 0.6 : 0) + Math.log2(1 + (p.stars ?? 0)) * 0.8, 0);
      if (real.has(id) && projects.length) homes.push([real.get(id), projects.length, score]);
    }
  }
  homes.sort((a, b) => b[2] - a[2]);
  fs.writeFileSync(new URL(city + "/homes.json", root), JSON.stringify(homes.slice(0, 80).map(([name, rooms]) => [name, rooms])));
  console.log(city, homes.length, homes.slice(0, 5).map((h) => h.slice(0, 2).join(":")).join(" "));
}
