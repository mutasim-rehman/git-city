import { bundle } from "@/ink/nature/garden";
import { generateTerrain, type Landscape } from "./terrain";

/** Makes the country on a helper thread and hands the finished arrays over without copying them. */
self.onmessage = () => {
  const made = generateTerrain((n) => postMessage(n)), transfer: Transferable[] = [made.heights.buffer];
  for (const { soil, sea } of made.tiles) for (const part of sea ? [soil, sea] : [soil]) for (const a of Object.values(part)) transfer.push((a as Float32Array).buffer);
  for (const p of [...made.works.flat, ...made.works.tall, ...made.works.rails]) for (const a of [p.position, p.normal, p.tint, p.pen, p.uv, p.index]) transfer.push(a.buffer as ArrayBuffer);
  const out: Landscape = { ...made, garden: bundle(made.garden, transfer) };
  postMessage(out, { transfer });
};
