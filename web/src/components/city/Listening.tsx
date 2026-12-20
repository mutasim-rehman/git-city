import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { pass, harbors } from "@/lib/city/relief";
import { distance } from "@/game/airspace";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Life } from "./Post";

const bend = (x: number, z: number) =>
  pass.reduce((p, q) =>
    distance(p, { x, z }) < distance(q, { x, z }) ? p : q,
  );
// These are listening areas, not physical obstacles. Only a solved site
// gets a permanent map label. The same pitches work by sight and by ear.
export const echoes = [
  {
    ...bend(50, -1750),
    name: "Juniper bells",
    sequence: [1, 3, 2],
    story:
      "The bell keeper rang twice for fog. The third chime was his daughter practising.",
  },
  {
    ...bend(-527, -2210),
    name: "Azure voices",
    sequence: [3, 2, 1, 3],
    story:
      "Behind the roar, a voice counts the seconds between lightning and thunder. For years we thought it was a metronome.",
  },
  {
    ...bend(-1050, -2960),
    name: "Snowcap watch",
    sequence: [2, 1, 3, 2, 3],
    story:
      "At midnight the lookout taps a cup on the rail. Across the valley, a second lookout answers.",
  },
  {
    ...harbors[1].path[16],
    name: "The night ferry",
    sequence: [1, 1, 3, 2],
    story:
      "One short blast for each boat home. The long one is for a name painted over on the quay.",
    y: 0,
  },
  {
    ...harbors[0].path[16],
    name: "Salt wind",
    sequence: [3, 1, 2, 3, 1],
    story:
      "A child tied shells to the mast, turning the last summer wind into the station jingle.",
    y: 0,
  },
];
export function Fireflies({
  index,
  solved,
}: {
  index: number;
  solved: boolean;
}) {
  const ref = useRef<T.InstancedMesh>(null),
    matrix = useMemo(() => new T.Matrix4(), []);
  const site = echoes[index],
    count = solved ? 28 : 15;
  useFrame(({ clock }) => {
    const mesh = ref.current!,
      t = clock.elapsedTime;
    mesh.count = count;
    for (let i = 0; i < count; i++) {
      const s = 0.095 * (1 + 0.75 * Math.sin(i * 13 + t * 3));
      matrix
        .makeScale(s, s, s)
        .setPosition(
          Math.sin(i * 19 + t * 0.44) * (11 + (i % 14)),
          3 + 2.2 * Math.cos(i * 5 + t) + 0.24 * (i % 31),
          Math.cos(i * 33 + t * 0.29) * 24,
        );
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 28]}
      frustumCulled={false}
      position={[site.x, site.y, site.z]}
    >
      <octahedronGeometry />
      <meshBasicMaterial
        color={solved ? "#67ffd7" : "#ffcf54"}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
export function Listening({ l }: { l: Life }) {
  const site = echoes[l.site];
  const [step, progress] = useState(0),
    [playing, light] = useState(0),
    [status, say] = useState("Listen, then play the same notes.");
  const id = useRef(0);
  const [show, perform] = useState(1);
  const solved = !!(l.echoes & (1 << l.site));
  function chime(n: number) {
    window.dispatchEvent(
      new CustomEvent("northstar-note", { detail: { step: n - 1 } }),
    );
  }
  useEffect(() => {
    if (solved) return;
    let i = 0;
    const timer = setInterval(() => {
      if (i >= site.sequence.length) {
        clearInterval(timer);
        light(0);
        return;
      }
      const n = site.sequence[i++];
      chime(n);
      light(n);
      id.current = window.setTimeout(() => light(0), 350);
    }, 640);
    return () => {
      clearInterval(timer);
      clearTimeout(id.current);
    };
  }, [show, site, solved]);
  function play(n: number) {
    if (solved) return;
    chime(n);
    if (n !== site.sequence[step]) {
      progress(0);
      say("Listen for the first note again.");
      light(0);
      perform((x) => x + 1);
    } else if (step + 1 === site.sequence.length) {
      l.solve();
    } else {
      say("Keep going…");
      progress(step + 1);
    }
  }
  const key = useEffectEvent((e: KeyboardEvent) => {
    if (!e.repeat && ["1", "2", "3"].includes(e.key)) play(Number(e.key));
  });
  useEffect(() => {
    const press = (e: KeyboardEvent) => key(e);
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <article className="ns-receiver">
      <small>FIELD RECORDING　/　{solved ? "RESTORED" : "OFF AIR"}</small>
      <h1>{site.name}</h1>
      {solved ? (
        <p>{site.story}</p>
      ) : (
        <>
          <p aria-live="polite">{status}</p>
          <div className="ns-keys">
            {["Low", "Mid", "High"].map((tone, i) => (
              <button
                key={i}
                onClick={() => play(i + 1)}
                aria-pressed={playing === i + 1}
              >
                {i + 1}　{tone}
              </button>
            ))}
          </div>
          <p>{site.sequence.map((n, i) => (i < step ? n : "○")).join("　")}</p>
          <button
            onClick={() => {
              light(0);
              progress(0);
              perform((x) => x + 1);
            }}
          >
            Hear again
          </button>
        </>
      )}
      <button onClick={() => l.menu("")}>Back to the road</button>
    </article>
  );
}
