import {wet} from "./Climate"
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
    name: "Mehr",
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
      const song = Math.floor(k / 128) % 2,
        bar = Math.floor(k / 8),
        j = k % 8,
        root = s.roots[(bar + song) % 4] - song * 3;
      if (k % 128 === 0) track(song);
      if (j === 0 || j === (i === 1 ? 5 : 4)) {
        note(t, root - 12, beat * 5, 0.26);
        for (const n of s.notes.slice(1, 4))
          note(t, root + n, beat * (i === 4 ? 12 : 4), 0.065, "triangle");
      }
      if (i !== 4 && j % (i === 3 ? 2 : 4) === 0)
        note(t, 0, 0.28, 0.3, "sine", true);
      if (i === 3 && j % 2) note(t, 42, 0.06, 0.023, "square");
      if ((i === 4 ? j === 2 : i === 2 || j % 3 !== 0) && bar % 8 !== 7) {
        const n =
          s.notes[
            (s.hook[j % 4] + song + j + Math.floor(bar / 2)) % s.notes.length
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
function landscape(ctx:AudioContext){
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const source=ctx.createBufferSource()
 source.buffer=noise;source.loop=true;source.start()
 const band=(hz:number,q:number)=>{
 const f=ctx.createBiquadFilter(),g=ctx.createGain(),pan=ctx.createStereoPanner()
 f.type="bandpass";f.Q.value=q;f.frequency.value=hz;g.gain.value=0
 source.connect(f).connect(g).connect(pan).connect(ctx.destination)
 return (v:number,x=0)=>{g.gain.setTargetAtTime(v,ctx.currentTime,.48);pan.pan.setTargetAtTime(x,ctx.currentTime,.25)}
 }
 const rain=band(4900,.51),waves=band(590,.72),tire=band(1150,1.6),dock=band(86,9)
 const motor=ctx.createOscillator(),out=ctx.createGain()
 motor.type="triangle";out.gain.value=0;motor.connect(out).connect(ctx.destination);motor.start()
 let next=0
 return (l:Life,air:boolean,water:number)=>{
 const {x,z,yaw,speed}=l.p,t=ctx.currentTime
 const coast=Math.max(0,1-Math.abs(Math.abs(x)-1650)/225)
 const side=Math.sign(x)*Math.cos(yaw)
 const drive=air||l.foot?0:Math.min(1,Math.abs(speed)/46)
 rain(water*.102);waves(coast*(.11+.06*Math.sin(t*1.28)),side*.65)
 dock(x< -880&&z>420?.24+.09*Math.sin(6*t):0,-.52)
 tire(drive*(.043+.11*water))
 motor.frequency.setTargetAtTime(48+drive*96,t,.09);out.gain.setTargetAtTime(air||l.foot?0:.014+.035*drive,t,.13)
 if(t<next)return
 next=t+4+Math.random()*8
 const bird=z< -1300||coast>.4
 if(!bird&&!(x>800&&Math.abs(z)<330))return
 const hz=coast>.4?1130:bird?2410:196
 const pan=ctx.createStereoPanner();pan.pan.value=Math.sin(t);pan.connect(ctx.destination)
 for(let i=0;i<3;i++){
 const a=ctx.createOscillator(),g=ctx.createGain(),start=t+i*.19
 a.frequency.setValueAtTime(hz*[1,1.25,1.5][i],start)
 if(bird)a.frequency.exponentialRampToValueAtTime(hz*.85,start+.135)
 g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(.014,start+.023);g.gain.exponentialRampToValueAtTime(.0001,start+.18)
 a.connect(g).connect(pan);a.start(start);a.stop(start+.2)
 if(i===2)a.onended=()=>pan.disconnect()
 }
 }
}
export function Radio({ l, air }: { l: Life; air: boolean }) {
  const ambience=useRef<ReturnType<typeof landscape>|null>(null)
  useEffect(()=>{ambience.current?.(l,air,wet.value)},[l,air])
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
            (prefs.station === -1 || dial[prefs.station]) &&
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
        ambience.current=landscape(a);start(true);
      }
      if (ctx.current.state === "suspended") void ctx.current.resume();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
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
  const current = dial[station],
    preview = dial[hover] || current;
  if (!open)
    return current && !l.page && !mute && !l.foot ? (
      <small className="frequency">
        ♫　{current.name}　·　{current.titles[song]}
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
              tune(i);
              silence(false);
              track(0);
            }}
          >
            <svg width="38" height="21" viewBox="0 0 38 21" style={{margin:"auto"}} aria-hidden="true">
 <path fill="none" stroke={["#ff8559","#8ccdf7","#d5a048","#ce6dec","#69c4b5"][i]} strokeWidth="2.6" strokeLinecap="round" d={["M5 14H33 M9 18H29 M9 10A10 10 0 0 1 29 10Z","M6 11Q11 -4 16 10T26 10L31 4","M6 18L19 2L32 18L6 18L19 9L32 18","M4 14L11 6L17 14L24 6L30 14L35 6","M3 11Q10 3 18 10T35 10M8 16Q13 12 19 16T30 16"][i]}/></svg><small>{s.fm} FM</small>
            {s.name}
          </button>
        ))}
        <button style={{ left: "16%", top: "30.5%" }} onClick={() => tune(-1)}>
          Off
        </button>
        <div>
          <small>{preview?.genre || "NORTHSTAR FM"}</small>
          <h1>{preview?.name || "Radio off"}</h1>
          {current?.titles[song]}
          <br />
          <input
            aria-label="Volume"
            type="range"
            value={volume}
            onChange={(e) => set(+e.target.value)}
          />
          <br />
          <button onClick={() => silence(!mute)}>
            {mute ? "Unmute" : "Mute"}
          </button>
          <button onClick={() => l.menu("")}>Done</button>
        </div>
      </div>
    </div>
  );
}
