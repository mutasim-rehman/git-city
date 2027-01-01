import { Steward } from "@/game/racing/server";

// A single long-lived Node process owns the clock and all race mutations.
const scope = globalThis as typeof globalThis & { raceSteward?: Steward };
if (!scope.raceSteward) {
  scope.raceSteward = new Steward();
  setInterval(() => scope.raceSteward!.sweep(Date.now()), 15000).unref();
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 2048
  )
    return new Response(null, { status: 400 });
  try {
    const body = await req.text();
    if (body.length > 2048) return new Response(null, { status: 413 });
    return Response.json(scope.raceSteward!.handle(JSON.parse(body)));
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 },
    );
  }
}
