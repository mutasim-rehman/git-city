import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { atmosphere } from "@/lib/city/atmosphere";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import {
  rainfall,
  snowfall,
  clockHour,
  windStrength,
  wet,
  seconds,
  daylight,
  sunVector,
} from "./Surfaces";
export function useClimate(run: boolean) {
  const [hour, set] = useState(17.35),
    [auto, play] = useState(true),
    [sky, change] = useState(0);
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
  const light = useMemo(() => atmosphere(hour, front), [hour, front]);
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
    light,
    day: light.day,
    high: light.high,
    night: light.night,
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
export function Air({ a, street }: { a: Climate; street: boolean }) {
  // Standalone scene renders also pass weather snapshots without a game clock.
  const light = a.light ?? atmosphere(a.hour, a);
  const rain = useRef<T.LineSegments>(null);
  // Both endpoints hold the same immutable seed. Falling and wrapping on
  // the GPU avoids feeding last frame's animated positions back as seeds.
  const points = useMemo(() => {
    const p = new Float32Array(2300 * 6);
    let seed = 7319;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let i = 0; i < p.length; i += 6) {
      p[i] = p[i + 3] = random() * 76;
      p[i + 1] = p[i + 4] = random() * 52;
      p[i + 2] = p[i + 5] = random() * 76;
    }
    return p;
  }, []);
  const uniforms = useMemo(() => ({ rainfall, snowfall, daylight, seconds }), []);
  useFrame(({ scene, camera, clock, gl }, dt) => {
    const m = rain.current!;
    seconds.value = clock.elapsedTime;
    rainfall.value = a.rain;
    snowfall.value = a.snow;
    clockHour.value = a.hour;
    windStrength.value = a.cloud;
    daylight.value = a.day;
    sunVector.value.copy(light.key);
    // Sync shared Project Canvas stylized lighting & atmospheric mood uniforms once per frame
    stylizedUniforms.uShadowTint.value.copy(light.shadowTint);
    stylizedUniforms.uRimColor.value.copy(light.rimColor);
    stylizedUniforms.uHazeMid.value.copy(light.hazeMid);
    stylizedUniforms.uHazeFar.value.copy(light.hazeFar);
    stylizedUniforms.uSunStrength.value = light.day;
    stylizedUniforms.uSunsetFactor.value = light.sunsetFactor;
    stylizedUniforms.uRainMood.value = light.rainMood;
    scene.environmentIntensity = light.reflection;
    if (a.light) gl.toneMappingExposure = street ? light.exposure : 1;
    wet.value = T.MathUtils.damp(
      wet.value,
      a.rain + 0.18 * a.snow,
      a.rain > wet.value ? 0.23 : 0.028,
      Math.min(dt, 0.2),
    );
    m.visible = a.rain + a.snow > 0.01;
    if (scene.fog instanceof T.Fog && street) {
      scene.fog.color.copy(light.horizon);
      scene.fog.near = T.MathUtils.damp(
        scene.fog.near,
        105 - 80 * a.mist - 45 * a.rain,
        3,
        dt,
      );
      scene.fog.far = T.MathUtils.damp(
        scene.fog.far,
        light.visibility + Math.max(0, camera.position.y) * (5.5 - 3.3 * a.cloud),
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
      <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
        vertexShader={`
          uniform float rainfall, snowfall, seconds;
          varying float opacity;
          void main(){
            float end=float(gl_VertexID & 1);
            float snow=step(fract(position.z*7.3),snowfall/max(.001,snowfall+rainfall));
            vec3 size=vec3(76.,52.,76.);
            vec3 drift=vec3(4.6,-28.,.9);
            vec3 motion=mix(drift,vec3(1.,-3.4,.3),snow)*seconds;
            motion.x+=snow*sin(seconds+position.z)*1.5;
            vec3 p=mod(position+motion-cameraPosition,size)-.5*size;
            opacity=smoothstep(2.,5.,length(p))*(1.-smoothstep(23.,38.,length(p)));
            opacity*=mix(.32,.78,snow)*min(1.,rainfall+snowfall);
            p+=end*mix(drift*.031,vec3(.045,-.085,0.),snow);
            gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
          }
        `}
        fragmentShader={`
          uniform float daylight;
          varying float opacity;
          void main(){
            vec3 rainTint = mix(vec3(.53,.66,.68), vec3(.86,.91,.92), daylight);
            gl_FragColor=vec4(rainTint, opacity * 0.85);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </lineSegments>
  );
}
