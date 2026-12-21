import { count } from "@/game/frequency";
import { rainfall, wet, windStrength } from "./Surfaces";
import { zoneRoleAt } from "@/lib/city/landUse";
import { citySchedule } from "@/lib/city/schedule";
import { useEffect, useRef, useState } from "react";
import type { Life } from "./Post";
import { distance } from "@/game/airspace";
const dial = [
  {
    name: "Afterglow",
    fm: "87.6",
    genre: "Synthwave",
    titles: ["Lights on the pass", "Exit 14"],
    tempo: 104,
    wave: "sawtooth",
    roots: [0, -4, -2, -5],
    notes: [0, 3, 7, 10, 14],
    hook: [4, 2, 3, 1],
  },
  {
    name: "Blue Hour",
    fm: "91.3",
    genre: "Night jazz",
    titles: ["Corner booth", "Closing tab"],
    tempo: 82,
    wave: "triangle",
    roots: [0, 5, 2, -5],
    notes: [0, 3, 7, 10, 14, 17],
    hook: [1, 3, 5, 4],
  },
  {
    name: "Mehr FM",
    fm: "96.1",
    genre: "Plucked folk",
    titles: ["Paper kites", "Indus morning"],
    tempo: 118,
    wave: "triangle",
    roots: [0, 0, -5, 0],
    notes: [0, 2, 4, 7, 9, 12],
    hook: [0, 1, 2, 4],
  },
  {
    name: "Flux",
    fm: "101.8",
    genre: "House",
    titles: ["Platform three", "Loop line"],
    tempo: 126,
    wave: "square",
    roots: [0, -2, 3, -5],
    notes: [0, 3, 5, 7, 10],
    hook: [0, 3, 0, 4],
  },
  {
    name: "Cirrus",
    fm: "107.2",
    genre: "Ambient",
    titles: ["Azure drift", "Above the firs"],
    tempo: 62,
    wave: "sine",
    roots: [0, 5, -3, 2],
    notes: [0, 4, 7, 11, 14],
    hook: [2, 3, 1, 4],
  },
] as const;
// Per-station bus lets tails fade while a new ident starts.
function broadcast(
  ctx: AudioContext,
  out: AudioNode,
  i: number,
  track: (n: number) => void,
) {
  const s = dial[i],
    bus = ctx.createGain(),
    beat = 30 / s.tempo;
  bus.connect(out);
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.55);
  function note(
    t: number,
    key: number,
    length: number,
    level: number,
    wave: OscillatorType = "sine",
    kick = false,
  ) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = 220 * 2 ** (key / 12);
    if (kick) {
      osc.frequency.setValueAtTime(142, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    }
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(level, t + (i === 4 ? 0.32 : 0.012));
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(bus);
    osc.start(t);
    osc.stop(t + length + 0.03);
  }
  let step = -4,
    next = ctx.currentTime + 0.04;
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
    while (next < ctx.currentTime + 0.22) {
      const k = step++,
        t = next;
      next += beat;
      if (k < 0) {
        note(t, s.notes[s.hook[k + 4]]! + 12, 0.65, 0.14, "triangle");
        continue;
      }
      // Two 64-bar scores per station. Eight eighth notes per bar.
      const song = Math.floor(k / 512) % 2,
        measure = Math.floor(k / 8) % 64,
        chorus =
          (measure >= 16 && measure < 32) || (measure >= 44 && measure < 60),
        breakDown = measure >= 32 && measure < 40,
        drums = measure >= 4 && measure < 60 && !breakDown,
        bar = Math.floor(k / 8),
        j = k % 8,
        root =
          s.roots[song ? [2, 0, 3, 1][bar % 4] : bar % 4] -
          song * 3 +
          (chorus ? 5 : breakDown ? -5 : 0);
      if (k % 512 === 0) track(song);
      if (measure === 63) {
        if (!j)
          for (const interval of [0, 7, 12])
            note(t, interval - song * 3, beat * 7, 0.065, "triangle");
        continue;
      }
      if (chorus && j % 2 === 1)
        note(
          t,
          root + 12 + s.notes[(measure + j + i) % s.notes.length],
          beat * 1.5,
          0.044,
          "sine",
        );
      if (drums && (j === 2 || j === 6) && i !== 4)
        note(t, root + 24, beat * 0.33, 0.04, "triangle");
      if (song && j === 6) note(t, root - 5, beat * 1.8, 0.11, "sine");
      if (j === 0 || j === (i === 1 ? 5 : 4)) {
        note(t, root - 12, beat * 5, 0.26);
        for (const n of s.notes.slice(1, 4))
          note(t, root + n, beat * (i === 4 ? 12 : 4), 0.065, "triangle");
      }
      if (drums && i !== 4 && j % (i === 3 ? 2 : 4) === 0)
        note(t, 0, 0.28, 0.3, "sine", true);
      if (drums && i === 3 && j % 2) note(t, 42, 0.06, 0.023, "square");
      if (
        measure >= 4 &&
        !breakDown &&
        (i === 4 ? j === 2 : i === 2 || j % 3 !== 0) &&
        bar % 8 !== 7
      ) {
        const n =
          s.notes[
            (s.hook[song ? 3 - (j % 4) : j % 4] +
              song +
              (song ? 7 - j : j) +
              Math.floor(measure / 2)) %
              s.notes.length
          ];
        note(
          t + (i === 1 && j % 2 ? 0.09 : 0),
          root + n + 12,
          i === 4 ? 3 : i === 2 ? 0.37 : 0.65,
          i === 0 || i === 3 ? 0.038 : 0.12,
          s.wave,
        );
      }
    }
  }
  schedule();
  const timer = setInterval(schedule, 75);
  return () => {
    clearInterval(timer);
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => bus.disconnect(), 850);
  };
}
// One looping noise source feeds independently filtered surfaces.
function landscape(ctx: AudioContext) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.start();
  const band = (hz: number, q: number) => {
    const f = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      pan = ctx.createStereoPanner();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.value = hz;
    g.gain.value = 0;
    source.connect(f).connect(g).connect(pan).connect(ctx.destination);
    return (v: number, x = 0) => {
      g.gain.setTargetAtTime(v, ctx.currentTime, 0.48);
      pan.pan.setTargetAtTime(x, ctx.currentTime, 0.25);
    };
  };
  const falls = band(1350, 0.42),
    rumble = band(138, 0.6),
    gust = band(420, 0.9),
    rain = band(4900, 0.51),
    waves = band(590, 0.72),
    tire = band(1150, 1.6),
    dock = band(86, 9),
    marketMurmur = band(740, 1.4),
    cityTraffic = band(230, 0.85);
  const motor = ctx.createOscillator(),
    out = ctx.createGain();
  motor.type = "triangle";
  out.gain.value = 0;
  motor.connect(out).connect(ctx.destination);
  motor.start();
  // Short noise bursts share the existing buffer and release their nodes on completion.
  function burst(
    t: number,
    hz: number,
    volume: number,
    duration: number,
    side: number,
  ) {
    const clip = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    clip.buffer = noise;
    clip.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = hz;
    pan.pan.value = side;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + duration * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    clip.connect(filter).connect(gain).connect(pan).connect(ctx.destination);
    clip.start(t, Math.random() * 2);
    clip.stop(t + duration);
    clip.onended = () => pan.disconnect();
  }
  let next = 0,
    storm = 0,
    step = 0,
    zonePulse = 0,
    footSide = 1;
  return (l: Life, air: boolean, water: number, hour = 13) => {
    const { x, z, yaw, speed } = l.p,
      t = ctx.currentTime;
    const zone = zoneRoleAt(x, z);
    const sched = citySchedule(hour, rainfall.value, 0);
    const coast = Math.max(0, 1 - Math.abs(Math.abs(x) - 1650) / 225);
    const side = Math.sign(x) * Math.cos(yaw);
    const drive = air || l.foot ? 0 : Math.min(1, Math.abs(speed) / 46);
    const dx = -898 - x,
      dz = -2474 - z,
      dist = Math.hypot(dx, dz);
    const level = Math.max(0, 1 - dist / 665) ** 2,
      panorama = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, dist);
    falls(level * 0.55, panorama);
    rumble(level * 0.79, panorama);
    gust(
      (0.025 + 0.12 * windStrength.value + 0.05 * drive) *
        (0.8 + 0.2 * Math.sin(t * 0.7)),
      0.25 * Math.sin(0.29 * t),
    );
    rain(rainfall.value * 0.102);
    waves(coast * (0.11 + 0.06 * Math.sin(t * 1.28)), side * 0.65);
    dock(x < -880 && z > 420 ? 0.24 + 0.09 * Math.sin(6 * t) : 0, -0.52);
    // Spatial neighborhood soundscapes modulated by daily schedule & weather
    const isMarket = zone === "bazaar" || zone === "dining" || zone === "commercial";
    const marketLevel =
      !air && isMarket
        ? (zone === "dining" ? 0.055 * (0.3 + sched.dining + sched.nightlife * 0.7) : 0.048 * (0.25 + sched.commercial)) *
          (1 - rainfall.value * 0.55)
        : 0;
    marketMurmur(marketLevel, 0.3 * Math.sin(t * 0.42));
    const urbanHum =
      !air && zone !== "rural" && zone !== "park"
        ? 0.032 * sched.trafficDensity * (zone === "highway" ? 1.2 : 0.8)
        : 0;
    cityTraffic(urbanHum, -0.2 * Math.cos(t * 0.31));
    // Contextual zone accents: daytime construction clanks, mountain railway steam chug, distant hospital tone
    if (!air && t > zonePulse) {
      if (zone === "construction" && sched.construction > 0.2) {
        zonePulse = t + 2.4 + Math.random() * 2.8;
        burst(t, 640, 0.12 * sched.construction, 0.14, (Math.random() - 0.5) * 0.8);
        burst(t + 0.22, 420, 0.09 * sched.construction, 0.18, (Math.random() - 0.5) * 0.8);
      } else if (zone === "railway") {
        zonePulse = t + 1.15;
        burst(t, 2800, 0.055, 0.24, Math.sin(t * 0.5) * 0.4);
      } else if (zone === "rural" && hour >= 19.5 && rainfall.value < 0.25) {
        // Gentle evening countryside crickets
        zonePulse = t + 2.2 + Math.random() * 2.5;
        const osc = ctx.createOscillator(),
          g = ctx.createGain(),
          pan = ctx.createStereoPanner();
        osc.frequency.value = 3950 + Math.random() * 350;
        pan.pan.value = (Math.random() - 0.5) * 1.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.006, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(g).connect(pan).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
        osc.onended = () => pan.disconnect();
      }
    }
    const road=l.physics.surface;
    const loose=road==="gravel"||road==="dirt"||road==="grass"||road==="sand";
    tire(drive*(.043+.11*water+(loose ? .055:0)+Math.min(.1,l.physics.slip*.018)));
    if(drive>.08 && loose && t>step){
      step=t+.08;
      burst(t,road==="gravel"?2080:760,.14*drive,.14,Math.sin(t*13)*.38);
    }
    motor.frequency.setTargetAtTime(
      32 + l.physics.rpm * .029,
      t,
      0.06,
    );
    out.gain.setTargetAtTime(
      air || l.foot ? 0 : 0.014 + 0.035 * drive,
      t,
      0.13,
    );
    if (rainfall.value > 0.58 && t > storm) {
      storm = t + 24 + Math.random() * 30;
      const heading = Math.random() - 0.5;
      burst(t, 185, 0.93, 2.5, heading);
      burst(t + 0.39, 95, 1.25, 4.3, heading + 0.18);
    }
    if (l.foot && !l.page && !l.riding && Math.abs(speed) > 1.1 && t > step) {
      step = t + Math.max(0.22, 1.68 / Math.abs(speed));
      footSide *= -1;
      burst(t, 355, 0.34, 0.16, footSide * 0.19);
      burst(
        t + 0.034,
        z < -1300 ? 2900 : 1670,
        0.07 + water * 0.078,
        0.18,
        footSide * 0.19,
      );
    }
    if (t < next) return;
    next = t + 4 + Math.random() * 8;
    const bird = z < -1300 || coast > 0.4;
    if (!bird && !(x > 800 && Math.abs(z) < 330)) return;
    const hz = coast > 0.4 ? 1130 : bird ? 2410 : 196;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.sin(t);
    pan.connect(ctx.destination);
    for (let i = 0; i < 3; i++) {
      const a = ctx.createOscillator(),
        g = ctx.createGain(),
        start = t + i * 0.19;
      a.frequency.setValueAtTime(hz * [1, 1.25, 1.5][i], start);
      if (bird)
        a.frequency.exponentialRampToValueAtTime(hz * 0.85, start + 0.135);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.014, start + 0.023);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      a.connect(g).connect(pan);
      a.start(start);
      a.stop(start + 0.2);
      if (i === 2) a.onended = () => pan.disconnect();
    }
  };
}
export function Radio({ l, air, hour = 13 }: { l: Life; air: boolean; hour?: number }) {
  const ambience = useRef<ReturnType<typeof landscape> | null>(null);
  useEffect(() => {
    ambience.current?.(l, air, wet.value, hour);
  }, [l, air, hour]);
  const open = l.page === "radio",
    ctx = useRef<AudioContext | null>(null),
    master = useRef<BiquadFilterNode | null>(null),
    gain = useRef<GainNode | null>(null);
  const [station, tune] = useState(-1),
    [volume, set] = useState(45),
    [mute, silence] = useState(false),
    [song, track] = useState(0),
    [ready, start] = useState(false),
    [hover, highlight] = useState(-1);
  useEffect(() => {
    const unlock = () => {
      if (!ctx.current) {
        try {
          const prefs = JSON.parse(
            localStorage.getItem("northstar.fm") || "null",
          );
          if (
            prefs &&
            (prefs.station === -1 ||
              dial[prefs.station] ||
              (prefs.station === 5 && l.index === count)) &&
            Number.isFinite(prefs.volume)
          ) {
            tune(prefs.station);
            set(Math.max(0, Math.min(100, prefs.volume)));
            silence(prefs.mute);
          }
        } catch {}
        const a = (ctx.current = new AudioContext()),
          f = (master.current = a.createBiquadFilter()),
          g = (gain.current = a.createGain());
        g.gain.value = 0;
        f.connect(g).connect(a.destination);
        ambience.current = landscape(a);
        start(true);
      }
      if (ctx.current.state === "suspended") void ctx.current.resume();
    };
    const note = (event: Event) => {
      unlock();
      const { step, complete, final } = (event as CustomEvent).detail;
      const a = ctx.current!;
      const base = [293.66, 440, 587.33, 659.25, 880, 987.77][step % 6];
      for (const [i, hz] of (complete
        ? [base, 440, 587.33, 880]
        : [base]
      ).entries()) {
        const o = a.createOscillator(),
          g = a.createGain(),
          t = a.currentTime + i * 0.14;
        o.type = "sine";
        o.frequency.value = hz;
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.085, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.62);
        o.connect(g).connect(a.destination);
        o.start(t);
        o.stop(t + 1.65);
      }
      if (final) tune(5);
    };
    window.addEventListener("northstar-note", note);
    const horn = () => {
      unlock();
      const a = ctx.current!;
      for (const hz of [340, 425]) {
        const osc = a.createOscillator(),
          env = a.createGain();
        osc.type = "triangle";
        osc.frequency.value = hz;
        env.gain.value = 0.095;
        env.gain.setTargetAtTime(0, a.currentTime + 0.24, 0.04);
        osc.connect(env).connect(a.destination);
        osc.start();
        osc.stop(a.currentTime + 0.55);
      }
    };
    const crash = (e: Event) => {
      const a = ctx.current;
      if (!a) return;
      const o = a.createOscillator(),
        env = a.createGain(),
        t = a.currentTime;
      const detail=(e as CustomEvent).detail;
      const {speed,material}=typeof detail==="number"?{speed:detail,material:"stone"}:detail;
      o.type = material==="wood"?"triangle":material==="steel"?"square":"sawtooth";
      o.frequency.value = material==="glass"?1840:material==="wood"?285:material==="steel"?470:material==="plastic"?610:112;
      o.frequency.exponentialRampToValueAtTime(27, t + 0.22);
      env.gain.value = Math.min(0.18, speed / (material==="steel"?155:120));
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      o.connect(env).connect(a.destination);
      o.start();
      o.stop(t + 0.3);
    };
    window.addEventListener("northstar-impact", crash);
    window.addEventListener("northstar-horn", horn);
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("northstar-note", note);
      window.removeEventListener("northstar-horn", horn);
      window.removeEventListener("northstar-impact", crash);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      void ctx.current?.close();
      ctx.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        "northstar.fm",
        JSON.stringify({ station, volume, mute }),
      );
    } catch {}
  }, [ready, station, volume, mute]);
  useEffect(() => {
    if (ready && dial[station])
      return broadcast(ctx.current!, master.current!, station, track);
  }, [ready, station]);
  const away = l.foot ? distance(l.p, l.park) : 0;
  useEffect(() => {
    if (!ready) return;
    const t = ctx.current!.currentTime;
    master.current!.frequency.setTargetAtTime(
      l.foot ? 640 : air ? 3400 : 5400,
      t,
      0.15,
    );
    gain.current!.gain.setTargetAtTime(
      mute ? 0 : (volume / 100) * (l.foot ? 0.36 / (1 + away * 0.2) : 1),
      t,
      0.15,
    );
  }, [ready, volume, mute, away, l.foot, air]);
  const unlocked = l.index === count;
  useEffect(() => {
    if (!ready || station !== 5 || !unlocked) return;
    const recording = new Audio("/audios/afterhours.mp3");
    recording.loop = true;
    const source = ctx.current!.createMediaElementSource(recording);
    source.connect(master.current!);
    void recording.play().catch(() => tune(-1));
    return () => {
      recording.pause();
      source.disconnect();
    };
  }, [ready, station, unlocked]);
  const current =
      station === 5
        ? {
            name: "Northstar",
            genre: "88.4 FM",
            titles: ["Dreams Become Real"],
          }
        : dial[station],
    preview = dial[hover] || current;
  if (!open)
    return current && !l.page && !mute && !l.foot ? (
      <small
        className="frequency"
        style={air ? { top: 18, bottom: "auto", right: "35%" } : undefined}
      >
        ♫　{current.name}　·　{current.titles[song] ?? current.titles[0]}
      </small>
    ) : null;
  return (
    <div className="airwaves" onClick={() => l.menu("")}>
      <div className="wheel" onClick={(e) => e.stopPropagation()}>
        {dial.map((s, i) => (
          <button
            key={i}
            aria-pressed={i === station}
            style={{
              left: 50 + 39 * Math.sin((i * Math.PI) / 3) + "%",
              top: 50 - 39 * Math.cos((i * Math.PI) / 3) + "%",
            }}
            onMouseEnter={() => highlight(i)}
            onMouseLeave={() => highlight(-1)}
            onClick={() => {
              if (i === station) {
                silence(false);
                return;
              }
              tune(i);
              silence(false);
              track(0);
            }}
          >
            <svg
              width="38"
              height="21"
              viewBox="0 0 38 21"
              style={{ margin: "auto" }}
              aria-hidden="true"
            >
              <path
                fill="none"
                stroke={
                  ["#ff8559", "#8ccdf7", "#d5a048", "#ce6dec", "#69c4b5"][i]
                }
                strokeWidth="2.6"
                strokeLinecap="round"
                d={
                  [
                    "M5 14H33 M9 18H29 M9 10A10 10 0 0 1 29 10Z",
                    "M6 11Q11 -4 16 10T26 10L31 4",
                    "M6 18L19 2L32 18L6 18L19 9L32 18",
                    "M4 14L11 6L17 14L24 6L30 14L35 6",
                    "M3 11Q10 3 18 10T35 10M8 16Q13 12 19 16T30 16",
                  ][i]
                }
              />
            </svg>
            <small>{s.fm} FM</small>
            {s.name}
          </button>
        ))}
        <button
          style={{ left: "16%", top: "30.5%" }}
          onClick={() => {
            if (unlocked) {
              tune(5);
              track(0);
              silence(false);
            }
          }}
          disabled={!unlocked}
        >
          {unlocked ? "88.4 FM" : "88.4 🔒"}
        </button>
        <div>
          <small>{preview?.genre || "NORTHSTAR FM"}</small>
          <h1>{preview?.name || "Radio off"}</h1>
          {current && (
            <>
              {current.titles[song] ?? current.titles[0]}
              <br />
              <small>
                {station === 5
                  ? "Kevin MacLeod · CC BY 4.0"
                  : "Northstar Ensemble · Original score"}
              </small>
            </>
          )}
          <br />
          <input
            aria-label="Volume"
            type="range"
            value={volume}
            onChange={(e) => set(+e.target.value)}
          />
          <br />
          <button onClick={() => tune(-1)}>Off</button>
          <button onClick={() => silence(!mute)}>
            {mute ? "Unmute" : "Mute"}
          </button>
          <button onClick={() => l.menu("")}>Done</button>
        </div>
      </div>
    </div>
  );
}
