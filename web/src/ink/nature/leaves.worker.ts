import { drawLeaves } from "./leaves";

self.onmessage = () => {
  const copies = drawLeaves();
  self.postMessage(copies, { transfer: copies.map((c) => c.data.buffer as ArrayBuffer) });
};
