import { readFile } from "node:fs/promises";
import path from "node:path";

// Only send matching titles to the client, never the city-wide project sheets.
const indexes = new Map<string, Promise<[string, string][]>>();
async function index(city: string) {
  const rows: [string, string][] = [];
  const sheets = await Promise.all(
    Array.from({ length: 32 }, (_, i) =>
      readFile(
        path.join(process.cwd(), "public", "world", city, "projects-" + i + ".json"),
        "utf8",
      ).then((raw) => JSON.parse(raw) as Record<string, { projects: { name: string }[] }>),
    ),
  );
  for (const data of sheets)
    for (const [user, sheet] of Object.entries(data))
      for (const p of sheet.projects) rows.push([user, p.name]);
  return rows;
}
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams,
    city = params.get("city") || "",
    q = params.get("q")?.trim().toLowerCase() || "";
  if (
    !["islamabad", "karachi", "lahore"].includes(city) ||
    q.length < 2 ||
    q.length > 100
  )
    return Response.json([]);
  if (!indexes.has(city))
    indexes.set(
      city,
      index(city).catch((e) => {
        indexes.delete(city);
        throw e;
      }),
    );
  const rows = await indexes.get(city)!;
  return Response.json(
    rows
      .filter(([, name]) => name.toLowerCase().includes(q))
      .sort((a, b) => a[1].length - b[1].length)
      .slice(0, 40),
  );
}
