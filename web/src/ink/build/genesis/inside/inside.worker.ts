import { furnished } from "./index";

/** Furnishes homes while you walk up to them. */
self.onmessage = ({ data }: MessageEvent<string>) => {
  const made = furnished(data);
  self.postMessage(made ?? data, made ? { transfer: [made.solid, ...made.leaves.map((l) => l.printed)].flatMap((p) => [p.position, p.normal, p.tint, p.pen, p.uv, p.index, ...(p.cell ? [p.cell] : [])].map((a) => a.buffer as ArrayBuffer)) } : {});
};
