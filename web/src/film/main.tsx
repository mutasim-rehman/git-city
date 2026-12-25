import { createRoot } from "react-dom/client";
import { prepareTerrain } from "@/components/city/terrainCache";
import { computeCityLayout } from "@/lib/city/layout";
import { loadWorld } from "@/lib/district/world";
import { Theatre, plenty } from "./Theatre";

/** The way in for the studio: load the city as the game does, then wait for orders. */
async function start() {
  plenty();
  const say = (t: string) => { document.title = "Film: " + t; void fetch("/film/say", { method: "POST", body: t }).catch(() => {}); };
  say("terrain");
  await prepareTerrain((x: number) => void (document.title = "Film: terrain " + x));
  say("city");
  const layout = computeCityLayout(await loadWorld("islamabad", false));
  say("ready");
  createRoot(document.getElementById("root")!).render(<Theatre layout={layout} />);
}
void start().catch((e: unknown) => fetch("/film/say", { method: "POST", body: "FAILED " + String((e as Error)?.stack ?? e) }));
