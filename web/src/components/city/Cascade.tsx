"use client";

import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { page } from "@/ink/language";
import { FALLS, fallsGeometry, fallsMaterial, strandFeet } from "@/ink/land/falls";
import { hash } from "@/lib/city/relief";
import { puffs } from "./puffs";

const SPRAY = 52;
/** Billows of spray that roll out over the pool. Each one starts again when it has faded. */
function spray() {
  const kit = puffs(SPRAY, "#f7f4ec", 1200, 1.75, 0.3), feet = strandFeet(), S = kit.spot.array as Float32Array, L = kit.life.array as Float32Array;
  const start = (i: number, round: number) => {
    const a = hash(i, round * 7 + 3), b = hash(i, round * 11 + 5), far = i % 4 === 0;
    // The last few belong to the thin strands on either side.
    if (i >= 40) { const [x, z] = feet[i % feet.length]!; S.set([x + (a - 0.5) * 4, FALLS.pool - 0.8, z + b * 2, 2.6 + 2.6 * hash(i, round + 17)], i * 4); L[i * 4 + 1] = a; L[i * 4 + 2] = (a - 0.5) * 0.4; return; }
    S.set([FALLS.x - 8 + (a - 0.5) * (far ? 96 : 50), FALLS.pool - 1, FALLS.z + 7 + b * (far ? 24 : 12), (far ? 7 : 12) + 9 * hash(i, round + 17)], i * 4);
    L[i * 4 + 1] = hash(i, round + 29);
    L[i * 4 + 2] = a - 0.5;
  };
  for (let i = 0; i < SPRAY; i++) { start(i, 0); L[i * 4] = i / SPRAY; }
  return { ...kit, start, round: 0 };
}
function roll(kit: ReturnType<typeof spray>, dt: number, camera: T.Camera) {
  const S = kit.spot.array as Float32Array, L = kit.life.array as Float32Array;
  (kit.paint.uniforms.lightFrom!.value as T.Vector3).copy(page.toSun).transformDirection(camera.matrixWorldInverse);
  for (let i = 0; i < SPRAY; i++) {
    const left = L[i * 4]! - dt * (0.17 + 0.09 * hash(i, 2));
    if (left <= 0) { kit.start(i, (kit.round = (kit.round + 1) % 997)); L[i * 4] = 1; continue; }
    L[i * 4] = left;
    S[i * 4]! += L[i * 4 + 2]! * dt * 5;
    S[i * 4 + 1]! += dt * 1.5 * left;
    S[i * 4 + 2]! += dt * (i < 40 ? 3.4 : 0.6);
  }
  kit.spot.needsUpdate = kit.life.needsUpdate = true;
}

/** The roar of the falls. Browsers allow sound only after the first click or key. */
function useRoar() {
  const volume = useRef<GainNode | null>(null);
  useEffect(() => {
    let sound: AudioContext | null = null;
    const start = () => {
      if (sound || typeof AudioContext === "undefined") return;
      try {
        sound = new AudioContext();
        const n = sound.sampleRate * 2, noise = sound.createBuffer(1, n, sound.sampleRate), data = noise.getChannelData(0);
        let a = 0, b = 0, c = 0;
        for (let i = 0; i < n; i++) {
          const w = Math.random() * 2 - 1;
          a = 0.997 * a + w * 0.029;
          b = 0.985 * b + w * 0.032;
          c = 0.95 * c + w * 0.048;
          data[i] = (a + b + c + w * 0.06) * 0.35;
        }
        const source = sound.createBufferSource(), soft = sound.createBiquadFilter(), gain = sound.createGain();
        source.buffer = noise;
        source.loop = true;
        soft.type = "lowpass";
        soft.frequency.value = 920;
        gain.gain.value = 0;
        source.connect(soft).connect(gain).connect(sound.destination);
        source.start();
        volume.current = gain;
      } catch { /* No sound is fine. */ }
    };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      volume.current = null;
      sound?.close().catch(() => {});
    };
  }, []);
  return volume;
}

/** Azure Falls: the water, its spray and its sound. The cliff belongs to the land. */
export function Cascade() {
  const kit = useMemo(() => ({ shape: fallsGeometry(), paint: fallsMaterial(), spray: spray() }), []);
  const mist = useRef<T.Mesh>(null), roar = useRoar();
  useEffect(() => () => [kit.shape, kit.paint, kit.spray.shape, kit.spray.paint].forEach((o) => o.dispose()), [kit]);
  useFrame(({ camera }, delta) => {
    const far = Math.hypot(camera.position.x - FALLS.x, camera.position.z - FALLS.z);
    mist.current!.visible = far < 1500;
    if (far < 1500) roll(kit.spray, Math.min(delta, 0.05), camera);
    if (roar.current) roar.current.gain.value = 0.16 * Math.max(0, 1 - far / 460) ** 2;
  });
  return (
    <>
      <mesh geometry={kit.shape} material={kit.paint} receiveShadow />
      <mesh ref={mist} geometry={kit.spray.shape} material={kit.spray.paint} frustumCulled={false} renderOrder={6} />
    </>
  );
}
