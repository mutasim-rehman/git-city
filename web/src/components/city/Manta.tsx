"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import type { Run } from "@/game/skyline";
import { birds } from "@/ink/basant";

/** The simurgh, the festival's great kite. Three gates in a row bring its two young to your side. */
export function MantaFlight({ run }: { run: Run }) {
  const show = useMemo(() => birds(), []);
  useEffect(() => () => show.dispose(), [show]);
  useFrame((_, delta) => show.update(run, delta));
  return <primitive object={show.group} />;
}
