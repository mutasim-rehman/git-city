import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import {
  rainfall,
  windStrength,
  wet,
  seconds,
  daylight,
  sunVector,
} from "./Surfaces";
import { atmosphere } from "@/lib/city/artDirection";
import { inkSliceLook, weatherStateFromClimate } from "./ink/Palette";
export function useClimate(run: boolean) {
  const [hour, set] = useState(17.35),
    [auto, play] = useState(true),
    [sky, change] = useState(0);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const hourParam = q.get("hour");
    if (hourParam !== null && hourParam !== "") {
      const previewHour = Number(hourParam);
      if (Number.isFinite(previewHour)) {
        set(((previewHour % 24) + 24) % 24);
        play(false);
      }
    }
    const weatherParam = q.get("weather");
    if (weatherParam !== null && weatherParam !== "") {
      const previewSky = Number(weatherParam);
      if (Number.isInteger(previewSky) && previewSky >= 0 && previewSky <= 4) {
        change(previewSky);
        cycle(false);
      }
    }
  }, []);
  useEffect(() => {
    if (!auto || !run) return;
    const timer = setInterval(() => set((h) => (h + 0.003) % 24), 500);
    return () => clearInterval(timer);
  }, [auto, run]);
  const [front, mix] = useState({ cloud: 0, rain: 0, mist: 0, snow: 0 });
  const [dynamic, cycle] = useState(true);
  useEffect(() => {
    if (!run || !dynamic) return;
    let index = 0;
    const pattern = [1, 3, 1, 0, 2, 0, 3, 0];
    const timer = setInterval(
      () => change(pattern[index++ % pattern.length]),
      92000,
    );
    return () => clearInterval(timer);
  }, [run, dynamic]);
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(
      () =>
        mix((old) => {
          const approach = (
            value: number,
            target: number,
            rise: number,
            fall = rise,
          ) =>
            Math.abs(target - value) < 0.002
              ? target
              : value + (target - value) * (value < target ? rise : fall);
          const cloud = approach(
            old.cloud,
            [0, 0.58, 0.83, 1, 0.94][sky],
            0.033,
            0.015,
          );
          const rain = approach(
            old.rain,
            sky === 3 && cloud > 0.62 ? 1 : 0,
            0.035,
            0.039,
          );
          const mist = approach(old.mist, sky === 2 ? 1 : 0, 0.018);
          const snow = approach(
            old.snow,
            sky === 4 && cloud > 0.56 ? 1 : 0,
            0.027,
          );
          return cloud === old.cloud &&
            rain === old.rain &&
            mist === old.mist &&
            snow === old.snow
            ? old
            : { cloud, rain, mist, snow };
        }),
      150,
    );
    return () => clearInterval(timer);
  }, [run, sky]);
  const sun = Math.cos(((hour - 12) * Math.PI) / 12);
  const day = T.MathUtils.smoothstep(sun, -0.18, 0.36),
    high = T.MathUtils.smoothstep(sun, 0.14, 0.85);
  return {
    ...front,
    dynamic,
    cycle,
    hour,
    auto,
    play,
    set,
    sky,
    change,
    day,
    high,
    night: sun < -0.045,
    weather: high > 0.55 ? 3 : hour < 12 ? 1 : 0,
  };
}
export type Climate = ReturnType<typeof useClimate>;
export function Almanac({ a }: { a: Climate }) {
  return (
    <div className="almanac">
      <button onClick={() => a.play(!a.auto)}>
        {a.auto ? "Ⅱ" : "▶"}　{String(Math.floor(a.hour)).padStart(2, "0")}∶
        {String(Math.floor((a.hour % 1) * 60)).padStart(2, "0")}
      </button>
      <input
        aria-label="Time of day"
        type="range"
        min="0"
        max="23.99"
        step=".01"
        value={a.hour}
        onChange={(e) => {
          a.play(false);
          a.set(+e.target.value);
        }}
      />
      {["Clear", "Cloud", "Fog", "Rain", "Snow"].map((x, i) => (
        <button
          key={x}
          aria-pressed={a.sky === i}
          onClick={() => {
            a.cycle(false);
            a.change(i);
          }}
        >
          {x}
        </button>
      ))}
      <button aria-pressed={a.dynamic} onClick={() => a.cycle(!a.dynamic)}>
        Auto
      </button>
    </div>
  );
}
export function Air({
  a,
  street,
  inkPreview = false,
  hideVisibleRain = false,
}: {
  a: Climate;
  street: boolean;
  inkPreview?: boolean;
  hideVisibleRain?: boolean;
}) {
  const rain =
    useRef<T.LineSegments<T.BufferGeometry, T.LineBasicMaterial>>(null);
  const points = useMemo(() => {
    const p = [];
    for (let i = 0; i < 2300; i++) {
      const x = Math.random() * 76 - 38,
        y = Math.random() * 52,
        z = Math.random() * 76 - 38;
      p.push(x, y, z, x + 0.07, y - 0.84, z + 0.02);
    }
    return new Float32Array(p);
  }, []);
  const fog = useMemo(() => new T.Color(), []);
  useFrame(({ scene, camera, clock }, dt) => {
    const m = rain.current!;
    seconds.value = clock.elapsedTime;
    rainfall.value = a.rain;
    windStrength.value = a.cloud;
    daylight.value = a.day;
    sunVector.value
      .set(
        570 * Math.sin(((a.hour - 12) * Math.PI) / 12),
        245 + 445 * a.high,
        -280,
      )
      .normalize();
    scene.environmentIntensity = 0.28 + a.day * (0.58 + 0.08 * a.cloud);
    wet.value = T.MathUtils.damp(
      wet.value,
      a.rain + 0.18 * a.snow,
      a.rain > wet.value ? 0.23 : 0.028,
      Math.min(dt, 0.2),
    );
    m.visible = !hideVisibleRain && a.rain + a.snow > 0.01;
    m.material.opacity = a.rain * 0.62 + a.snow * 0.8;
    m.position.copy(camera.position);
    m.position.y -= 26;
    if (m.visible) {
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 2) {
        const snow = (i % 4 === 0 && a.snow > 0) || a.snow > a.rain;
        const y =
          (points[3 * i + 1] +
            52 -
            ((clock.elapsedTime * (snow ? 3.4 : 28)) % 52)) %
          52;
        const x =
          points[3 * i] + Math.sin(clock.elapsedTime + i) * (snow ? 1.5 : 0.06);
        pos.setXYZ(i, x, y, points[3 * i + 2]);
        pos.setXYZ(
          i + 1,
          x + (snow ? 0.06 : 0.16 * a.cloud),
          y - (snow ? 0.085 : 0.84),
          points[3 * i + 2],
        );
      }
      pos.needsUpdate = true;
    }
    if (scene.fog instanceof T.Fog && street) {
      const look = inkPreview
        ? inkSliceLook(a.hour, weatherStateFromClimate(a))
        : atmosphere(a);
      fog.set(look.fog);
      scene.fog.color.lerp(fog, Math.min(1, dt * 3));
      scene.fog.near = T.MathUtils.damp(scene.fog.near, look.fogNear, 3, dt);
      const altitude = inkPreview
        ? 2 * Math.max(0, camera.position.y)
        : Math.max(0, camera.position.y) * (5.5 - 3.0 * a.cloud);
      scene.fog.far = T.MathUtils.damp(
        scene.fog.far,
        look.fogFar + altitude,
        2,
        dt,
      );
    }
  });
  return (
    <lineSegments ref={rain} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <lineBasicMaterial transparent depthWrite={false} color="#E9D4AD" />
    </lineSegments>
  );
}
