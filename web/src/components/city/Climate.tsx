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
  skyLow,
  skyHigh,
  sunGlow,
  cloudLit,
  cloudShade,
} from "./Surfaces";
import { sunAt } from "@/ink/chapters";
import { page } from "@/ink/language";

type Front = { cloud: number; rain: number; mist: number; snow: number; hour: number };

/**
 * Weather and hour of day. Continuous values live on a stable mutable object so
 * the 3D tree can read them every frame without React re-rendering the city.
 * Almanac / headlights only subscribe to slower HUD snapshots.
 */
export function useClimate(run: boolean) {
  const live = useRef<Front>({ cloud: 0, rain: 0, mist: 0, snow: 0, hour: 16.2 });
  const [hour, setHour] = useState(16.2);
  const [auto, play] = useState(true);
  const [sky, change] = useState(0);
  const [dynamic, cycle] = useState(true);
  const [hud, setHud] = useState({ night: false, dim: false, day: 0.5, high: 0.5 });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const hourParam = q.get("hour");
    if (hourParam !== null && hourParam !== "") {
      const previewHour = Number(hourParam);
      if (Number.isFinite(previewHour)) {
        const h = ((previewHour % 24) + 24) % 24;
        live.current.hour = h;
        setHour(h);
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
    let ticks = 0;
    const timer = setInterval(() => {
      live.current.hour = (live.current.hour + 0.003) % 24;
      ticks += 1;
      // Almanac clock ~1 Hz; continuous hour still advances on `live` every 500 ms.
      if (ticks >= 2) {
        ticks = 0;
        setHour(live.current.hour);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [auto, run]);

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
    const approach = (
      value: number,
      target: number,
      rise: number,
      fall = rise,
    ) =>
      Math.abs(target - value) < 0.002
        ? target
        : value + (target - value) * (value < target ? rise : fall);
    const timer = setInterval(() => {
      const f = live.current;
      f.cloud = approach(f.cloud, [0, 0.58, 0.83, 1, 0.94][sky]!, 0.033, 0.015);
      f.rain = approach(f.rain, sky === 3 && f.cloud > 0.62 ? 1 : 0, 0.035, 0.039);
      f.mist = approach(f.mist, sky === 2 ? 1 : 0, 0.018);
      f.snow = approach(f.snow, sky === 4 && f.cloud > 0.56 ? 1 : 0, 0.027);
    }, 150);
    return () => clearInterval(timer);
  }, [run, sky]);

  // Headlight / night HUD bits — refresh with the throttled hour, not every weather tick.
  useEffect(() => {
    const h = hour;
    const sun = Math.cos(((h - 12) * Math.PI) / 12);
    const day = T.MathUtils.smoothstep(sun, -0.18, 0.36);
    const high = T.MathUtils.smoothstep(sun, 0.14, 0.85);
    const night = sun < -0.045;
    const dim = night || live.current.rain > 0.3 || live.current.mist > 0.5;
    setHud((old) =>
      old.night === night && old.dim === dim && old.day === day && old.high === high
        ? old
        : { night, dim, day, high },
    );
  }, [hour, sky]);

  const set = (h: number) => {
    live.current.hour = h;
    setHour(h);
  };

  // Stable object identity: 3D systems read live fields in useFrame without re-renders.
  return useMemo(
    () => ({
      get cloud() {
        return live.current.cloud;
      },
      get rain() {
        return live.current.rain;
      },
      get mist() {
        return live.current.mist;
      },
      get snow() {
        return live.current.snow;
      },
      get hour() {
        return live.current.hour;
      },
      /** Throttled hour for Almanac display. */
      displayHour: hour,
      dynamic,
      cycle,
      auto,
      play,
      set,
      sky,
      change,
      day: hud.day,
      high: hud.high,
      night: hud.night,
      dim: hud.dim,
      weather: hud.high > 0.55 ? 3 : hour < 12 ? 1 : 0,
    }),
    [hour, dynamic, cycle, auto, play, sky, hud],
  );
}
export type Climate = ReturnType<typeof useClimate>;
export function Almanac({ a }: { a: Climate }) {
  return (
    <div className="almanac">
      <button onClick={() => a.play(!a.auto)}>
        {a.auto ? "Ⅱ" : "▶"}　{String(Math.floor(a.displayHour)).padStart(2, "0")}∶
        {String(Math.floor((a.displayHour % 1) * 60)).padStart(2, "0")}
      </button>
      <input
        aria-label="Time of day"
        type="range"
        min="0"
        max="23.99"
        step=".01"
        value={a.displayHour}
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
}: {
  a: Climate;
  street: boolean;
}) {
  useFrame(({ scene, camera, clock }, dt) => {
    seconds.value = clock.elapsedTime;
    rainfall.value = a.rain;
    windStrength.value = a.cloud;
    daylight.value = a.day;
    sunAt(a.hour, sunVector.value);
    skyLow.value.copy(page.low);
    skyHigh.value.copy(page.top);
    sunGlow.value.copy(page.cloud);
    cloudLit.value.copy(page.cloud);
    cloudShade.value.copy(page.cloudShade);
    wet.value = T.MathUtils.damp(
      wet.value,
      a.rain + 0.18 * a.snow,
      a.rain > wet.value ? 0.23 : 0.028,
      Math.min(dt, 0.2),
    );
    // From the air the haze only needs the right colour.
    if (scene.fog instanceof T.Fog && street) {
      const near = 130 - 95 * a.mist - 40 * a.rain - 40 * a.snow,
        far = Math.max(560, 4200 - 900 * a.cloud - 1500 * a.rain - 2500 * a.mist - 1500 * a.snow);
      scene.fog.near = T.MathUtils.damp(scene.fog.near, near, 3, dt);
      scene.fog.far = T.MathUtils.damp(scene.fog.far, far + Math.max(0, camera.position.y) * (5.5 - 3.0 * a.cloud), 2, dt);
    }
  });
  return null;
}
