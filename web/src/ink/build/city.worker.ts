import { build, parts, type Order } from "./city";

self.onmessage = ({ data }: MessageEvent<Order>) => {
  for (const cell of data.cells) {
    const made = build(cell, data.detail);
    self.postMessage(made, { transfer: parts(made) });
  }
  self.postMessage(null);
};
