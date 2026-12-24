import { drawGround } from "./works";

self.onmessage = () => {
  const made = drawGround();
  const transfer = [...made.flat, ...made.tall, ...made.rails].flatMap((p) => [p.position, p.normal, p.tint, p.pen, p.uv, p.index].map((a) => a.buffer as ArrayBuffer));
  self.postMessage(made, { transfer });
};
