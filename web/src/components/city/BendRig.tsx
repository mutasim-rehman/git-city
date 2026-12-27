"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Object3D } from "three";
import { anchorBend, releaseBend } from "./bend";
import { beginPicture, finishCoverage } from "./cull";

/** Bends the drawn city while `on`, easing in and out when that changes. A film pins the bend to a spot of its set. */
export function Bend({ on, pin }: { on: boolean; pin?: Object3D }) {
  const scene = useThree((s) => s.scene);
  const amount = useRef(on ? 1 : 0);
  useFrame((_, dt) => {
    const goal = on ? 1 : 0;
    amount.current +=
      Math.sign(goal - amount.current) * Math.min(Math.abs(goal - amount.current), Math.min(dt, 0.05) * 1.6);
  });
  useEffect(() => {
    // Set for this scene only: the garage and the rooms are drawn straight.
    const before = scene.onBeforeRender,
      after = scene.onAfterRender;
    scene.onBeforeRender = (gl, _scene, camera) => {
      anchorBend(
        camera,
        amount.current * amount.current * (3 - 2 * amount.current),
        () => beginPicture(gl, camera),
        pin,
      );
      finishCoverage(camera);
    };
    scene.onAfterRender = releaseBend;
    return () => {
      scene.onBeforeRender = before;
      scene.onAfterRender = after;
      releaseBend();
    };
  }, [scene, pin]);
  return null;
}
