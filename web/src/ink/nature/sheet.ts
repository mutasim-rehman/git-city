import * as T from "three";
import { drawLeaves, SHEET, type Copy } from "./leaves";

const sheet = new T.DataTexture(null, SHEET, SHEET);
sheet.generateMipmaps = false;
sheet.minFilter = T.LinearMipmapLinearFilter;
sheet.magFilter = T.LinearFilter;
sheet.anisotropy = 2;

let ready: Promise<void> | undefined;
function fill(copies: Copy[]) {
  sheet.image = copies[0]!;
  sheet.mipmaps = copies;
  sheet.needsUpdate = true;
}
/** Draws the foliage sheet on a helper thread. Until it is done, plants stay hidden instead of showing blank squares. */
export function prepareLeaves(): Promise<void> {
  return (ready ??= new Promise((done) => {
    let worker: Worker | undefined;
    const here = () => { worker?.terminate(); fill(drawLeaves()); done(); };
    try {
      worker = new Worker(new URL("./leaves.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<Copy[]>) => { worker!.terminate(); fill(data); done(); };
      worker.onerror = here;
      worker.postMessage(null);
    } catch {
      here();
    }
  }));
}
/** The sheet every plant shares. */
export function leafSheet() {
  void prepareLeaves();
  return sheet;
}
