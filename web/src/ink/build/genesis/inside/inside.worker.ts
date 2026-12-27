import { furnished } from "./index";

/** Furnishes homes while you walk up to them. */
self.onmessage = ({ data }: MessageEvent<string>) => {
  const made = furnished(data);
  self.postMessage(
    made ?? data,
    made
      ? {
          transfer: [
            made.faces.buffer as ArrayBuffer,
            ...[made.solid, ...made.leaves.map((l) => l.printed)].flatMap((p) =>
              [p.position, p.normal, p.tint, p.pen, p.uv, p.index].map((a) => a.buffer as ArrayBuffer),
            ),
          ],
        }
      : {},
  );
};
