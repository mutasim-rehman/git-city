"use client";
import { useCallback, useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { drawGround, type Ground } from "@/ink/build/works";
import { onAnchor } from "./bend";
import { useCulling } from "./cull";
import { lay, shadeNear, type Tile } from "./lay";

/** Streets, quays, bridges and piers. Drawn once by a helper thread and kept, with everything in them a car can hit. */
export function CityFloor({ space }: { space: Space }) {
  const root = useMemo(() => new T.Group(), []);
  const tiles = useMemo<Tile[]>(() => [], []);
  const gl = useThree((s) => s.gl);
  useCulling(useCallback(() => tiles, [tiles]));

  useEffect(() => onAnchor(({ position: { x, z } }) => shadeNear(tiles, x, z)), [tiles]);

  useEffect(() => {
    let gone = false, worker: Worker | null = null, clear = () => {};
    const show = (made: Ground) => {
      if (gone) return;
      clear();
      clear = lay(made, root, tiles, space, "works");
    };
    const draw = () => {
      worker?.terminate();
      try {
        worker = new Worker(new URL("../../ink/build/floor.worker.ts", import.meta.url));
        worker.onmessage = ({ data }: MessageEvent<Ground>) => { show(data); worker?.terminate(); worker = null; };
        worker.onerror = () => { worker?.terminate(); worker = null; show(drawGround()); };
        worker.postMessage(null);
      } catch {
        show(drawGround());
      }
    };
    draw();
    // Nothing is kept in memory, so a lost graphics context means drawing it again.
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", draw);
    return () => { gone = true; canvas.removeEventListener("webglcontextrestored", draw); worker?.terminate(); clear(); };
  }, [root, tiles, gl, space]);
  return <primitive object={root} />;
}
