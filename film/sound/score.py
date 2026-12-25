"""Northstar trailer: the score, 30.000 s, built from code.

    python score.py            builds score.wav and seven stems (fetches missing samples first)

Musical idea. Raga Yaman on D (D E F# G# A B C#), 96 beats a minute.
The star motif is C# E F#, then a leap up to C#: the note right below home, the star out of reach.
The climax breaks off on C# E, and the title chord gives the missing F#.
Only the last note of the film makes the same leap and lands on D.
"""
import json, os, sys, time, urllib.parse, urllib.request, zlib
for _k in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_k, "1")
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
import soundfile as sf
from scipy.signal import oaconvolve, resample_poly
from scipy.fft import next_fast_len
from scipy.ndimage import maximum_filter1d, uniform_filter1d

# ---------------------------------------------------------------- the edit
# name, position in the music (beats), time in the film (seconds).
# Move a time and the music around it stretches to fit; every hit stays on its cue.
CUES = [
    ("observatory", 0, 0.000), ("garage", 8, 5.000), ("city", 12, 7.500), ("dawn", 20, 12.500),
    ("forest", 28, 17.500), ("climax", 32, 20.000), ("stop", 39, 24.375), ("title", 40, 25.000),
    ("name", 44, 27.500), ("home", 46, 28.750), ("end", 48, 30.000)]
CB = np.array([c[1] for c in CUES], float); CT = np.array([c[2] for c in CUES], float)
def sec(b): return float(np.interp(b, CB, CT))

SR = 48000
END = CUES[-1][2]
N = int(round(END * SR))
SEED = 1961
HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
OUT = HERE + "/../out/sound/score/"
SAMPLES = HERE + "/../out/samples/"
TMP = HERE + "/../out/tmp/score/"
STEMS = ["drone", "plucks", "strings", "brass", "drums", "voices_or_air", "hits_and_risers"]
TARGET_LUFS, CEILING_DBTP = -16.0, -2.3

# ---------------------------------------------------------------- samples (all CC0, see SOURCES.md)
PACKS = {"vsco2": "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/",
         "vcsl": "https://raw.githubusercontent.com/sgossner/VCSL/master/"}
NOTE = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}
def lab(s, up=12): return NOTE[s[:-1].upper()] + 12 * (int(s[-1]) + 1) + up   # these packs label middle C as C3

def bank(fmt, notes, layers, up=12): return {lab(n, up): [fmt.format(n=n, v=v) for v in layers] for n in notes.split()}
V = "vsco2/Strings/"
B_ = "vsco2/Brass/"
C_ = "vcsl/Chordophones/"
M_ = "vcsl/Membranophones/Struck Membranophones/"
I_ = "vcsl/Idiophones/Struck Idiophones/"
SUS = {
 "vln": bank(V+"Violin Section/susVib/VlnEns_susVib_{n}_{v}.wav", "G2 A2 B2 D3 F#3 A3 C4 E4 G4 B4 D5", ["v1", "v2"]),
 "vla": bank(V+"Viola Section/susvib/ViolaEns_susvib_{n}_{v}_1.wav", "E2 G2 B2 D3 F3 A3 C4 E4 G4", ["v1", "v2"]),
 "vc": bank(V+"Cello Section/susvib/susvib_{n}_{v}_1.wav", "C1 E1 G1 B1 D2 F2 A2 C3 E3 G3 B3 D4", ["v1", "v3"]),
 "cb": bank(V+"Solo Contrabass/SusVib/BKCtbss_SusVib_{n}_{v}_rr1.wav", "F#0 G0 A#0 C1 D1 E1 F#1 G#1 A1", ["v1", "v3"]),
 "trem": bank(V+"Violin Section/Trem/VlnEns_Trem_{n}_{v}.wav", "D3 A3 C4 E4 G4 B4 D5", ["v1", "v2"]),
 "vlatrem": bank(V+"Viola Section/trem/Violas_trem_{n}_{v}_rr1.wav", "D3 F3 A3 C4 E4", ["v1", "v2"]),
 "hn": {**bank(B_+"F Horn/sus/MOHorn_sus_{n}_{v}_1.wav", "G1 A#1 F2 A2", ["v2", "v3"]),
        **bank(B_+"F Horn/sus/MOHorn_sus_{n}_{v}_1.wav", "D2 C3", ["v2", "v4"]),
        **bank(B_+"F Horn/sus/MOHorn_sus_{n}_{v}_1.wav", "D4 F4", ["v1", "v1"])},
 "tbn": bank(B_+"Tenor Trombone/sus/tenortbn_sus_{n}_{v}_1.wav", "F1 A#1 D2 F2 C3 C#3 D#3 F3", ["v2", "v3"]),
 "tuba": bank(B_+"Tuba/sus/Tuba3_sus_{n}_{v}_rr1_Mid.wav", "A#0 D#1 F1 A#1 D2 F2", ["v2", "v3"]),
 "tpt": bank(B_+"Trumpet/sus/Sum_SHTrumpet_sus_{n}_{v}_rr1.wav", "A2 C3 D#3 G3 A#3 D4 F4", ["v1", "v3"]),
 "flute": bank("vsco2/Woodwinds/Flute/susvib/LDFlute_susvib_{n}_v1_1.wav", "E3 A3 C4 E4 A4 C5", [""]),
 "bow": bank(I_+"Vibraphone/Bowed/Vibes_bowed_{n}_rr1_Main.wav", "E3 D4 A4 E5", [""]),
}
RR4 = ["v1_{r}1", "v1_{r}2", "v2_{r}1", "v2_{r}2"]
SPIC = {
 "vln": bank(V+"Violin Section/Spic/VlnEns_Spic_{n}_{v}.wav", "A2 B2 D3 F#3 A3 C4 E4 G4", [s.format(r="rr") for s in RR4]),
 "vla": bank(V+"Viola Section/spic/Violas_spic_{n}_{v}.wav", "E2 G2 B2 D3 F3 A3 C4 E4", [s.format(r="rr") for s in RR4]),
 "vc": bank(V+"Cello Section/spic/spic_{n}_{v}.wav", "C1 E1 G1 B1 D2 F2 A2 C3 E3 G3", [s.format(r="RR") for s in RR4]),
 "cb": bank(V+"Solo Contrabass/Spic/BKCtbss_Spic_{n}_{v}.wav", "F#0 G0 A#0 D1 E1", ["v1_rr1", "v1_rr2", "v3_rr1", "v3_rr2"]),
}
PLUCK = {
 "tranh": bank(C_+"Zithers/Dan Tranh/Normal/{n}_{v}_1.wav", "F#2 G#2 B3 D#3 F#3 G#3 C#4 D#4 F#4 G#4", ["mf", "f"]),
 "strum": {**bank(C_+"Composite Chordophones/Strumstick/Finger/Strumstick_Finger_Str2_Main_{n}_{v}_rr1.wav", "A2 B2 C#3 D3", ["vl2", "vl3"]),
           **bank(C_+"Composite Chordophones/Strumstick/Finger/Strumstick_Finger_Str3_Main_{n}_{v}_rr1.wav", "E3 F#3 A3 B3 C#4 E4", ["vl2", "vl3"])},
 "harp": bank(C_+"Composite Chordophones/Concert Harp/KSHarp_{n}_{v}1.wav", "D2 A2 E3 G3 B3 D4 F4 A4 C5 E5 G5 B5 D6 F6", ["mf", "f"], up=0),
 "piano": bank(C_+"Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_{n}_{v}_rr1_Player.wav", "C0 D#0 C1 D#1", ["v3", "v4"]),
 "glock": bank(I_+"Glockenspiel/glock_soft_{n}_{v}.wav", "C5", ["02"]),
}
T_ = M_+"Legacy Toms/"
G_ = "vsco2/VSCO 1 Percussion/drums/other/ethnic/giant/"
HIT = {   # each list is ordered soft to loud, entries of one level are round robins
 "tomlo": [T_+"tenor_lower/tenor_%s.wav" % s for s in ("f_rr1", "f_rr2", "ff_rr1", "ff_rr2", "ff_rr3", "fff_rr1", "fff_rr2", "fff_rr3", "fff_rr4")],
 "tomhi": [T_+"tenor_higher/tenorH_%s.wav" % s for s in ("f_rr1", "f_rr2", "f_rr3", "ff_rr1", "ff_rr2", "ff_rr3", "fff_rr1", "fff_rr2", "fff_rr4")],
 "giant": [G_+"mallet/EthnicLargeMallet_hit_%s.wav" % s for s in ("mf_1", "f_1", "ff_1", "ff_2")],
 "bd": [M_+"Bass Drum 2/bassdrum_hit_%s.wav" % s for s in ("mf1", "mf2", "f", "ff")],
 "slap": [M_+"Darbuka/Darbuka_2_hit_%s.wav" % s for s in ("vl1_rr1", "vl1_rr2", "vl2_rr1", "vl2_rr2")],
 "tek": [M_+"Darbuka/Darbuka_3_hit_%s.wav" % s for s in ("vl1_rr1", "vl1_rr2", "vl2_rr1", "vl2_rr2")],
 "conga": [M_+"Conga/Conga_HitFM_%s_Sum.wav" % s for s in ("v1_rr1", "v1_rr2", "v2_rr1", "v2_rr2")],
 "rope": [M_+"Snare Drum, Rope Tension/Low/RopeSnare_low_ns_Main_%s.wav" % s for s in ("vl2_rr1", "vl2_rr2", "vl3_rr1", "vl3_rr2")],
 "frame": [M_+"Frame Drum/HDrumL_Hit%s_Sum.wav" % s for s in ("Muted_v2_rr1", "Muted_v2_rr2", "Muted_v3_rr1", "Muted_v3_rr2")],
 "timp3": [M_+"Timpani 1/Hit/Timpani3_Hit_%s_Sum.wav" % s for s in ("v3_rr1", "v3_rr2", "v4_rr1", "v4_rr2")],
 "timp5": [M_+"Timpani 1/Hit/Timpani5_Hit_%s_Sum.wav" % s for s in ("v3_rr1", "v3_rr2", "v4_rr1", "v4_rr2")],
 "shk": [I_+"Shaker, Small/Mid_Shaker%s.wav" % s for s in ("HighFaster_Up_rr1", "HighFaster_Up_rr2", "LowFaster_Up_rr1", "LowFaster_Up_rr2")],
}
ONE = {
 "crash": I_+"Clash Cymbals 1/cymbal_crash1_ff3.wav", "crash2": I_+"Clash Cymbals 1/cymbal_crash1_ff2.wav",
 "crash3": "vsco2/VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_fff_loose.wav",
 "gong": I_+"Gong 1/gong_fff.wav", "gongp": I_+"Gong 1/gong_mf.wav",
 "cresc2": I_+"Suspended Cymbal 2/susCymb2_cresc_2.5s2.wav", "cresc15": I_+"Suspended Cymbal 1/susCymb1_cresc_1.5s.wav",
 "cresc4": I_+"Suspended Cymbal 1/susCymb1_cresc_4s.wav", "sizzle": I_+"Suspended Cymbal 1/susCymb1_hit_mp1.wav",
}
TIMP = {"timp3": 37.35, "timp5": 42.1}      # measured, the packs give no names

def all_files():
    fs = set(ONE.values())
    for g in (SUS, SPIC, PLUCK):
        for b in g.values():
            for v in b.values(): fs.update(v)
    for v in HIT.values(): fs.update(v)
    return sorted(fs)

def fetch():
    def one(f):
        dst = SAMPLES + f
        if os.path.exists(dst) and os.path.getsize(dst) > 1000: return 0
        pack, path = f.split("/", 1)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        for _ in range(4):
            try:
                rq = urllib.request.Request(PACKS[pack] + urllib.parse.quote(path), headers={"User-Agent": "sample-fetch/1.0"})
                data = urllib.request.urlopen(rq, timeout=60).read()
                with open(dst + ".part", "wb") as h: h.write(data)
                os.replace(dst + ".part", dst); return 1
            except OSError as e: err = e
        raise RuntimeError(f"cannot fetch {f}: {err}")
    with ThreadPoolExecutor(4) as ex: n = sum(ex.map(one, all_files()))
    if n: print("fetched", n, "samples")

# ---------------------------------------------------------------- small tools
def db(x): return 10 ** (x / 20)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def cosfade(n): return 0.5 - 0.5 * np.cos(np.pi * (np.arange(n) + .5) / max(n, 1))
def curve(x, tab, ease=False):
    xs, ys = zip(*tab); return np.interp(x, xs, ys)

def shape(x, pts, nmax=None):
    """Zero phase tone control. pts = [(Hz, dB), ...], straight lines on a log frequency axis."""
    n = len(x); m = next_fast_len(n + 8192, real=True)
    X = np.fft.rfft(x, m, axis=0); f = np.fft.rfftfreq(m, 1 / SR)
    g = db(np.interp(np.log2(np.maximum(f, 5)), [np.log2(p[0]) for p in pts], [p[1] for p in pts]))
    return np.fft.irfft(X * (g[:, None] if x.ndim == 2 else g), m, axis=0)[:n].astype(np.float32)

class Bus:
    """A dry bus and a hall send, both longer than the film so nothing is cut early."""
    def __init__(s, name):
        s.rng = np.random.default_rng(SEED + zlib.crc32(name.encode()) % 9999)
        s.L = N + 2 * SR; s.dry = np.zeros((s.L, 2), np.float32); s.wet = np.zeros((s.L, 2), np.float32)
    def add(s, x, t, g=1., pan=0., width=1., send=.3, dry=1.):
        i = int(round(t * SR)); x = x if x.ndim == 2 else np.repeat(x[:, None], 2, 1)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, s.L - i)]
        if not len(x): return
        m = (x[:, 0] + x[:, 1]) * .5; d = (x[:, 0] - x[:, 1]) * .5 * width
        a = (pan + 1) * np.pi / 4; gl, gr = np.cos(a) * 1.4142 * g, np.sin(a) * 1.4142 * g
        y = np.stack([(m + d) * gl, (m - d) * gr], 1).astype(np.float32)
        s.dry[i:i+len(y)] += y * dry; s.wet[i:i+len(y)] += y * send

# ---------------------------------------------------------------- reading a recording
class Smp: pass
_cache = {}
def nsdf_pitch(x, sr, guess):
    n = len(x); x = x - x.mean(); ac = np.fft.irfft(np.abs(np.fft.rfft(x, 2 * n)) ** 2)[:n]
    c = np.cumsum(x * x); m = c[-1] - np.concatenate([[0], c[:-1]]) + c[::-1]; a = 2 * ac / np.maximum(m, 1e-12)
    p0 = sr / hz(guess); lo, hi = int(p0 * .955), int(p0 * 1.047) + 2
    if hi + 1 >= n: return guess
    p = lo + int(np.argmax(a[lo:hi]))
    if a[p] < .5 or p in (lo, hi - 1): return guess
    q = p + (a[p-1] - a[p+1]) / (2 * (a[p-1] - 2 * a[p] + a[p+1]) + 1e-12)
    return 69 + 12 * np.log2(sr / q / 440)

def load(f, midi=None, secs=7.0):
    if f in _cache: return _cache[f]
    with sf.SoundFile(SAMPLES + f) as h:
        s = Smp(); s.sr = h.samplerate; x = h.read(int(secs * s.sr), dtype="float32", always_2d=True)
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    if "/Tuba/" in f: x = np.repeat(x[:, :1], 2, 1)                  # its two channels fight each other in mono
    x = x - x.mean(0); s.x = x
    e = np.abs(x).max(1); h1 = max(1, int(.001 * s.sr)); env = e[:len(e)//h1*h1].reshape(-1, h1).max(1)
    pk = env[:1500].max(); s.pk = float(e.max())
    s.on = float(np.argmax(env > .08 * pk)) * .001; s.hit = float(np.argmax(env > .5 * pk)) * .001
    p = np.sqrt(uniform_filter1d(np.add.reduceat((x ** 2).mean(1), np.arange(0, len(x), h1))[:-1] / h1, 60) + 1e-14)
    s.rms = float(np.median(p[min(500, len(p)//3):min(2500, len(p))])); s.speak = float(np.argmax(p > .6 * s.rms)) * .001
    s.midi = midi
    if midi:
        i = int((s.on + .25) * s.sr); L = int(.2 * s.sr)
        if i + L < len(x): s.midi = float(np.median([nsdf_pitch(x[j:j+L].mean(1), s.sr, midi) for j in (i, min(i + L, len(x)-L))]))
        s.midi = midi if abs(s.midi - midi) > .6 else s.midi
    if len(_cache) > 170: _cache.pop(next(iter(_cache)))
    _cache[f] = s; return s

def read(s, start, n, semis):
    """n samples at 48 kHz from second `start`, shifted by `semis` (number or array). Cubic interpolation."""
    r = 2. ** (np.asarray(semis, float) / 12) * s.sr / SR
    pos = start * s.sr + (np.arange(n) * r if r.ndim == 0 else np.concatenate([[0], np.cumsum(r)[:-1]]))
    k = pos.astype(np.int64); ok = int(np.searchsorted(k, len(s.x) - 3)); k = k[:ok]; u = (pos[:ok] - k).astype(np.float32)[:, None]
    k = np.maximum(k, 1); a, b, c, d = s.x[k-1], s.x[k], s.x[k+1], s.x[k+2]
    y = b + .5 * u * (c - a + u * (2*a - 5*b + 4*c - d + u * (3*(b - c) + d - a)))
    out = np.zeros((n, 2), np.float32); out[:ok] = y
    if ok < n and ok > 600: out[ok-480:ok] *= (1 - cosfade(480))[:, None]
    return out

def nearest(b, m, k=0):
    ks = sorted(b, key=lambda q: (abs(q - m), q)); return ks[min(k, len(ks) - 1)]

RANGE = 26.
def dyn_gain(d): return db((np.asarray(d) - 1) * RANGE)

def sustain(bus, inst, m, b0, b1, dyn, g=1., pan=0., att=.09, rel=.18, players=2, spread=.25, width=.8, send=.35,
            slide=0., marc=False, late=0., detune=5., tone=None, bend=None):
    """One long note by a section. dyn = [(beat, 0..1), ...]: loudness and colour move together, two recorded layers cross over."""
    bk = SUS[inst]; rng = bus.rng; t0, t1 = sec(b0) + late, sec(b1)
    for p in range(players):
        jit = rng.uniform(0, .006) if p == 0 else rng.uniform(.006, .022)
        src = nearest(bk, m, p % 2 if abs(nearest(bk, m, 1) - m) <= 3 else 0)
        a = att * rng.uniform(.9, 1.2); r = rel * rng.uniform(.85, 1.25)
        n = int((t1 - t0 + r) * SR); tt = np.arange(n) / SR
        ds = curve(tt + t0, [(sec(q), v) for q, v in dyn]); xf = np.clip((ds - .38) / .42, 0, 1); xf = xf * xf * (3 - 2 * xf)
        cents = rng.normal(0, detune) / 100 + .03 * np.interp(tt, np.arange(0, 12, .7), rng.normal(0, 1, 18))
        pit = m + cents
        if slide: pit = pit - slide * np.exp(-tt / .045)
        if bend is not None: pit = pit + curve(tt + t0, [(sec(q), v) for q, v in bend])
        y = np.zeros((n, 2), np.float32); layers = bk[src]
        for li, f in enumerate(layers):
            w = np.ones(n) if len(set(layers)) == 1 else (np.cos(xf * np.pi / 2) if li == 0 else np.sin(xf * np.pi / 2))
            if len(set(layers)) == 1 and li: break
            if w.max() < .02: continue
            s = load(f, src); pre = (s.hit if marc else s.speak) + (0 if marc else rng.uniform(0, .12) * (p > 0))
            st = max(0, pre - (0.03 if marc else a * .6)); 
            y += read(s, st, n, pit - s.midi) * (w[:, None] / s.rms).astype(np.float32)
        e = np.ones(n); na = min(int((.012 if marc else a) * SR), n // 2); nr = min(int(r * SR), n - na)
        e[:na] = cosfade(na); e[n-nr:] *= (1 - cosfade(nr)) ** 1.5
        y *= (e * dyn_gain(ds))[:, None].astype(np.float32)
        lead = .024 if marc else a * .35
        bus.add(y, t0 + jit - lead, g * .1 / players ** .5, float(np.clip(pan + (p - (players - 1) / 2) * spread, -1, 1)), width, send)

def spic(bus, inst, m, b, v, g=1., pan=0., send=.22, width=.8, length=.32, layers=2):
    """A short bow stroke: alternating bows, two velocity layers, a second desk a hair behind."""
    bk = SPIC[inst]; rng = bus.rng
    for p in range(layers):
        src = nearest(bk, m, p); fs = bk[src]; rr = (bus.__dict__.setdefault("rr", 0)) % 2; bus.rr += 1
        x = np.clip((v - .3) / .5, 0, 1)
        for li, w in ((0, np.cos(x * np.pi / 2)), (2, np.sin(x * np.pi / 2))):
            if w < .05: continue
            s = load(fs[li + rr], src, 1.6); n = int((length * rng.uniform(.9, 1.15) + .1) * SR)
            st = max(0, min(s.hit, .07) - .035)
            y = read(s, st, n, m + rng.normal(0, .035) - s.midi); nr = int(.12 * SR); y[-nr:] *= (1 - cosfade(nr))[:, None]
            y[:96] *= cosfade(96)[:, None]
            jit = rng.uniform(-.002, .004) if p == 0 else rng.uniform(.004, .014)
            bus.add(y, sec(b) + jit - .028, g * w * dyn_gain(v) / s.pk * .5 * rng.uniform(.9, 1.1) * (1 if p == 0 else .7), pan + (.0 if p == 0 else -.22 * np.sign(pan + .01)), width, send)

_rr = {}
def drum(bus, kind, b, v, semis=0., g=1., pan=0., send=.2, width=.6, length=None, glide=None, offset=0., hp=None):
    """One stroke. v picks the recording (soft to loud), round robins turn, the attack peak sits on the beat."""
    fs = HIT[kind]; k = len(fs); c = int(np.clip(v, 0, .999) * k); _rr[kind] = _rr.get(kind, 0) + 1
    f = fs[int(np.clip(c - 1 + _rr[kind] % 3, 0, k - 1))]; s = load(f, None, 6.); rng = bus.rng
    n = int((length or 1.6) * SR); p = semis + rng.normal(0, .12)
    if glide: tt = np.arange(n) / SR; p = p + glide[0] * np.exp(-tt / glide[1])
    st = max(0, s.hit - .004); y = read(s, st, n, p); nr = int(min(.25, n / SR * .6) * SR); y[-nr:] *= (1 - cosfade(nr))[:, None]
    y[:48] *= cosfade(48)[:, None]
    if hp: y = shape(y, [(hp / 2, -30), (hp, 0), (20000, 0)])
    bus.add(y, sec(b) + offset - (s.hit - st) / 2 ** (semis / 12), g * dyn_gain(v) / s.pk, pan, width, send)

def oneshot(bus, name, b, g=1., semis=0., pan=0., send=.2, width=1., length=6., peak=False, reverse=False, eq=None, fade=.4, fadein=0.):
    s = load(ONE[name], None, 16.); n = int(length * SR)
    if peak:                                                         # a crescendo: its summit sits on the beat
        e = uniform_filter1d(np.abs(s.x).max(1), int(.05 * s.sr)); top = float(np.argmax(e > .93 * e.max())) / s.sr
        pre = min(top, peak); y = read(s, top - pre, n, semis); t = sec(b) - pre
    else:
        st = max(0, s.hit - .004); y = read(s, st, n, semis); t = sec(b) - (s.hit - st)
    if reverse: y = y[::-1].copy(); t = sec(b) - length
    if fadein: k = int(fadein * SR); y[:k] *= cosfade(k)[:, None]
    k = int(fade * SR); y[-k:] *= (1 - cosfade(k))[:, None]
    if eq: y = shape(y, eq)
    bus.add(y, t, g / s.pk, pan, width, send)

# ---------------------------------------------------------------- instruments written as physics
def nn(s): return NOTE[s[:-1]] + 12 * (int(s[-1]) + 1)               # standard names here: C4 is middle C

def ring_down(f, tau, ph, n):
    """exp(-t/tau) sin(2 pi f t + ph) by block recurrence: exact to the last overtone and quick."""
    z = complex(-1 / tau, 2 * np.pi * f) / SR; k = n // 512 + 1
    return np.outer(np.exp(z * 512 * np.arange(k) + 1j * ph), np.exp(z * np.arange(512))).imag.ravel()[:n]

_made = {}
def tanpura(bus, m, t, v, g=1., pan=0., dur=5.5):
    """A long string over a curved bridge: the buzz sweeps down through the overtones as the note dies."""
    take = bus.__dict__.setdefault("take", 0) % 2; bus.take += 1; key = ("tan", round(m), take, dur)   # two takes per string, played in turn
    if key in _made: bus.add(_made[key], t, g * v * .06, pan, 1., .5); return
    rng = bus.rng; n = int(dur * SR); f0 = hz(m); y = np.zeros((n, 2)); tc = np.arange(0, n + 256, 256) / SR
    top = int(min(5200 / f0, 46))
    for k in range(1, top + 1):
        f = f0 * k * np.sqrt(1 + 4e-5 * k * k); tau = 2.6 / (1 + (f / 1500) ** .9)
        at = .10 + 1.5 * np.exp(-k / 11.)                              # when the sweep passes this overtone
        q = min(n, int(8 * tau * SR))                                  # dead overtones cost no time
        env = .30 + 1.0 * np.exp(-((tc - at) / (.16 + .5 * at)) ** 2)
        amp = (abs(np.sin(np.pi * k * .29)) + .15) / k ** .62 * np.exp(-(f / 2900) ** 2)
        ph = rng.uniform(0, 6.28); beat = 1 + .25 * np.sin(2 * np.pi * rng.uniform(.3, 1.1) * tc + ph)
        y[:q] += (ring_down(f, tau, ph, q) * np.interp(np.arange(q), tc * SR, env * amp * beat))[:, None] * rng.uniform(.75, 1.25, 2)
    na = int(.012 * SR); y[:na] *= cosfade(na)[:, None]; y[-SR//2:] *= (1 - cosfade(SR//2))[:, None]
    _made[key] = y; bus.add(y, t, g * v * .06, pan, 1., .5)

BOX = [(196, 5, 3.), (392, 4, 4.), (740, 3.5, 4.), (1480, 3, 3.), (2700, 2, 2.)]
def santoor(bus, m, t, v, g=1., pan=0., send=.45, ring=1.):
    """Struck steel courses of three strings on a wooden box, layered with a recorded zither."""
    rng = bus.rng; f0 = hz(m); dur = min(4.5, 3.2 * ring + .6); n = int(dur * SR); y = np.zeros((n, 2)); bright = 1500 + 3600 * v
    for c, det in enumerate((0., 1.6, -2.1)):
        fs = f0 * 2 ** ((det + rng.normal(0, .3)) / 1200)
        for k in range(1, 40):
            f = fs * k * np.sqrt(1 + 2.2e-4 * k * k)
            if f > 13500: break
            tau = ring * 1.15 / (1 + (f / 2100) ** 1.15) * (440 / f0) ** .25
            amp = abs(np.sin(np.pi * k * .13)) * np.exp(-f / bright) * db(sum(gg / (1 + ((f / fc - fc / f) * q) ** 2) for fc, gg, q in BOX))
            q = min(n, int(8 * tau * SR)); ph = rng.uniform(0, 6.28); q1 = int(q * .42)
            z = .28 * ring_down(f, tau * 1.7, ph, q); z[:q1] += .72 * ring_down(f, tau * .42, ph, q1)
            y[:q] += (z * amp)[:, None] * rng.uniform(.6, 1.4, 2)
    k = int(.05 * SR); nz = rng.normal(0, 1, k) * np.exp(-np.arange(k) / SR / .004)
    y[:k] += (shape(nz.astype(np.float32), [(200, -20), (900, 0), (3200, 0), (7000, -24)]) * .35 * v)[:, None]
    na = int(.0012 * SR); y[:na] *= cosfade(na)[:, None]; y[-SR//4:] *= (1 - cosfade(SR//4))[:, None]
    y /= np.abs(y[:SR//2]).max() + 1e-9
    G = g * dyn_gain(v)
    bus.add(y, t, G * .55, pan, 1., send)
    pluck(bus, "tranh", m, t, v * .9, g * .55, pan * .6, send, 3.5 * ring, eq=[(60, -12), (250, 0), (4000, 0), (9000, -8)])

def pluck(bus, kind, m, t, v, g=1., pan=0., send=.35, length=3., eq=None, bend=0., mute=None):
    bk = PLUCK[kind]; src = nearest(bk, m); fs = bk[src]; f = fs[0] if v < .62 or len(fs) == 1 else fs[-1]; s = load(f, src, 6.)
    n = int(length * SR); tt = np.arange(n) / SR; p = m - s.midi + bus.rng.normal(0, .015) + bend * np.exp(-tt / .05)
    st = max(0, s.hit - .006); y = read(s, st, n, p); y[:64] *= cosfade(64)[:, None]
    if mute: y *= np.exp(-tt / mute)[:, None].astype(np.float32)
    nr = int(length * .35 * SR); y[-nr:] *= (1 - cosfade(nr))[:, None]
    if eq: y = shape(y, eq)
    bus.add(y, t - (s.hit - st), g * dyn_gain(v) / s.pk * .8, pan, .9, send)

def rubab(bus, m, b, v, g=1., pan=0., bend=0.):
    """Short, woody, skin-topped pluck: a recorded steel lute, damped, its top end taken off, low body added."""
    pluck(bus, "strum", m, sec(b) + bus.rng.uniform(-.003, .006), v, g, pan, .22, .9, bend=bend, mute=.21,
          eq=[(70, -6), (160, 3), (320, 5), (900, 0), (2600, 1), (5000, -7), (9000, -20)])

def choir(bus, m, b0, b1, dyn, g=1., pan=0., vowel="ah", voices=6):
    """Breath-heavy distant voices, kept under the orchestra."""
    rng = bus.rng; FM = {"ah": [(720, 0, 110), (1180, -5, 130), (2750, -17, 200), (3500, -22, 250)],
                         "oo": [(330, 0, 80), (750, -13, 110), (2500, -32, 220)]}[vowel]
    t0, t1 = sec(b0), sec(b1); n = int((t1 - t0 + .9) * SR); tt = np.arange(n, dtype=np.float64) / SR; f0 = hz(m)
    ds = curve(tt + t0, [(sec(q), v) for q, v in dyn]); e = np.ones(n); k = int(.35 * SR); e[:k] = cosfade(k); k = int(.9 * SR); e[-k:] *= (1 - cosfade(k)) ** 1.5
    for i in range(voices):
        cents = rng.normal(0, 9) - 55 * np.exp(-tt / rng.uniform(.06, .16)) + (6 + 12 * np.clip(tt / 1.2, 0, 1)) * np.sin(2 * np.pi * rng.uniform(4.7, 5.9) * tt + rng.uniform(0, 6)) \
            + 6 * np.interp(tt, np.arange(0, 9, .25), rng.normal(0, 1, 36))
        ph = np.cumsum(2 * np.pi * f0 * 2 ** (cents / 1200) / SR); y = np.zeros(n); sc = rng.uniform(.93, 1.08)
        for h in range(1, int(4200 / f0) + 1):
            f = f0 * h; a = sum(db(gg) / (1 + ((f - fc * sc) / bw) ** 2) for fc, gg, bw in FM) / h ** .55
            y += np.sin(h * ph + rng.uniform(0, 6)) * a
        nz = shape(rng.normal(0, 1, n).astype(np.float32), [(300, -30), (900, -6), (2500, 0), (6000, -10), (12000, -26)])
        y = (y / 1.6 + nz * .10) * e * dyn_gain(ds)
        bus.add(y.astype(np.float32), t0 - .06 + rng.uniform(0, .05), g * .05 / voices ** .5, float(np.clip(pan + rng.uniform(-.8, .8), -1, 1)), 1., .9, .35)

def bansuri(bus, line, g=1., pan=.15):
    """A wooden flute that slides between notes. line = [(beat, end, note, loudness, slide in semitones), ...]"""
    for b0, b1, m, v, sl in line:
        t0, t1 = sec(b0), sec(b1); n = int((t1 - t0 + .16) * SR); tt = np.arange(n) / SR
        s = load(SUS["flute"][nearest(SUS["flute"], m)][0], nearest(SUS["flute"], m))
        p = m - s.midi + sl * np.exp(-(tt / .085) ** 1.6) + .04 * np.sin(2 * np.pi * 1.1 * tt)
        y = read(s, max(0, s.speak - .02), n, p) / s.rms
        e = cosfade(int(.07 * SR)); env = np.ones(n); env[:len(e)] = e; k = int(.16 * SR); env[-k:] *= 1 - cosfade(k)
        env *= .8 + .2 * np.sin(np.pi * np.clip(tt / (t1 - t0), 0, 1)); f0 = hz(m)
        nz = shape(bus.rng.normal(0, 1, n).astype(np.float32), [(f0 * .5, -30), (f0, -4), (f0 * 2.1, 0), (5200, -4), (11000, -20)])
        y = shape(y * env[:, None].astype(np.float32), [(200, -6), (500, 1), (2500, 0), (4500, -5), (9000, -10)])
        y += (nz * env * (.16 + .5 * np.exp(-tt / .05)))[:, None].astype(np.float32) * .55
        bus.add(y, t0 - .02, g * .1 * dyn_gain(v), pan, .5, .75)

def noise_sweep(rng, dur, f0, f1, q=1.2, up=2.2):
    """Filtered noise whose centre glides from f0 to f1, built from overlapping grains. Two different sides."""
    n = int(dur * SR); out = np.zeros((n + 8192, 2)); w = np.hanning(4096); fr = np.fft.rfftfreq(4096, 1 / SR)
    for i in range(0, n, 1024):
        u = (i / n) ** 1.3; fc = f0 * (f1 / f0) ** u; H = np.exp(-(np.log2(np.maximum(fr, 10) / fc) * q) ** 2)
        for c in (0, 1): out[i:i+4096, c] += np.fft.irfft(np.fft.rfft(rng.normal(0, 1, 4096)) * H) * w * u ** up
    out = out[:n]; return (out / np.abs(out).max()).astype(np.float32)

def boom(dur, f0, f1, drop, tau, drive=1.6):
    n = int(dur * SR); tt = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-tt / drop); y = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-tt / tau)
    k = int(.003 * SR); y[:k] *= cosfade(k); k = int(.3 * SR); y[-k:] *= 1 - cosfade(k); return (np.tanh(y * drive) / np.tanh(drive)).astype(np.float32)

# ---------------------------------------------------------------- the notes
# Star motif: (beat inside the phrase, length, note, loudness)
MOTIF = [(0, .5, "C#5", .56), (.5, .5, "E5", .60), (1, 2, "F#5", .74), (3, 1.5, "C#6", .86), (4.5, .5, "B5", .60), (5, 2, "G#5", .64)]
# Melody of the dawn and of the climax, in film beats
DAWN = [(19, 19.5, "C#5"), (19.5, 20, "E5"), (20, 22, "F#5"), (22, 23.5, "C#6"), (23.5, 24, "B5"), (24, 25.5, "G#5"), (25.5, 26, "A5"), (26, 28, "F#5")]
PEAK = [(31, 31.5, "C#5"), (31.5, 32, "E5"), (32, 34, "F#5"), (34, 35.5, "C#6"), (35.5, 36, "B5"), (36, 37, "G#5"), (37, 37.5, "B5"), (37.5, 38, "C#6"), (38, 39, "E6")]
STOP = 38.96
# Harmony: start, end, bass, chord
CHORDS = [(8, 12, "D2", "D3 A3 E4 G#4"), (12, 16, "B1", "B2 F#3 C#4 D4"), (16, 18, "F#1", "C#3 F#3 A3 E4"), (18, 19, "G#1", "B2 E3 G#3 B3"), (19, 20, "C#2", "A2 E3 A3 C#4"),
          (20, 22, "D2", "A3 C#4 E4 F#4"), (22, 24, "C#2", "A3 C#4 E4 A4"), (24, 26, "B1", "G#3 B3 E4 G#4"), (26, 28, "A1", "A3 C#4 E4 F#4"),
          (28, 30, "F#1", "F#3 A3 C#4 E4"), (30, 31, "G#1", "E3 G#3 B3 E4"), (31, 32, "A1", "E3 A3 C#4 E4"),
          (32, 34, "B1", "F#3 B3 C#4 D4"), (34, 36, "C#2", "E3 A3 C#4 E4"), (36, 37, "E2", "G#3 B3 E4 G#4"), (37, 38, "G#1", "B3 E4 G#4 B4"), (38, STOP, "A1", "A3 C#4 E4 A4")]
def chord_at(b): return next((c for c in CHORDS if c[0] <= b < c[1]), CHORDS[-1])

def stem_drone(bus):
    cyc = ["A2", "D3", "D3", "D2"]; b = .05; i = 0                      # the tanpura breathes across the bar line on purpose
    while b < 47:
        lvl = curve(b, [(0, .75), (2, 1.), (7.9, 1.1), (8, .5), (19, .25), (20, .6), (27, .5), (28, .3), (32, .15), (43, .15), (43.5, .8), (46, .8), (47, .4)])
        t = sec(b) + bus.rng.uniform(-.02, .02)
        if not (38.0 < b < 43.2) and b < 45.8: tanpura(bus, nn(cyc[i % 4]) + (.02 if i % 4 == 2 else 0), t, lvl * (1.1 if i % 4 == 3 else .85), 1., [-.35, .3, -.12, .05][i % 4])
        i += 1; b += [.92, .92, 1.0, 1.3][i % 4]
    tanpura(bus, nn("D2"), sec(46) + .004, .95, 1., 0., 4.); tanpura(bus, nn("D3"), sec(46) + .03, .8, 1., .1, 4.)
    # low synth: a plain sine with a little second harmonic under the basses
    f = np.full(bus.L, hz(nn("D1"))); a = np.zeros(bus.L); tt = np.arange(bus.L) / SR
    fold = lambda s: nn(s) - 12 if nn(s) - 12 >= 29 else nn(s)
    for b0, b1, r, _ in CHORDS: f[int(sec(b0) * SR):int(sec(b1) * SR)] = hz(fold(r))
    a = curve(tt, [(sec(q), v) for q, v in [(0, 0), (4, .0), (7.8, .28), (7.95, .0), (8.4, .22), (12, .42), (19, .62), (19.9, .4), (20, .42), (24, .36), (27.8, .34), (28, .5), (32, .8), (38.9, .9), (39, 0), (39.98, 0), (40, 0), (40.8, .55), (43, .22), (44, 0), (48, 0)]])
    f = uniform_filter1d(f, int(.03 * SR)); a = uniform_filter1d(a, int(.02 * SR)); ph = np.cumsum(2 * np.pi * f / SR)
    pulse = np.ones(bus.L)                                              # engine idle: the sub leans on the eighths of bar 3 to 5
    for q in np.arange(8, 20, .5): i = int(sec(q) * SR); L = int((sec(q + .5) - sec(q)) * SR); pulse[i:i+L] = .35 + .65 * np.exp(-np.arange(L) / SR / .13) * cosfade(L * 2)[:L] ** .1
    y = (np.sin(ph) + .22 * np.sin(2 * ph) + .06 * np.sin(3 * ph)) * a * uniform_filter1d(pulse, 240)
    bus.add(y.astype(np.float32), 0, .20, 0, 0, .0)

def stem_plucks(bus):
    for o, L, s, v in MOTIF:
        b = 1 + o; santoor(bus, nn(s), sec(b), v, 1.15, -.08, .5, 1.5 if L > 1 else 1.1)
        pluck(bus, "harp", nn(s) - 12, sec(b) + .008, v * .72, .35, .12, .6, 4.)
        if s == "C#6":                                                  # a bouncing hammer after the star note
            for j, (dt, q) in enumerate([(.36, .50), (.52, .53), (.655, .56), (.77, .52), (.865, .47), (.945, .41), (1.015, .34)]): santoor(bus, nn(s), sec(b) + dt, q - .08, 1., .1 * (-1) ** j, .5, .7)
    # rubab under the city: the motif turned into a rhythm
    A = [(0, "D3"), (.75, "D3"), (1.5, "C#3"), (1.75, "E3"), (2, "F#3"), (2.75, "A3"), (3.5, "G#3")]
    for bar, trans in ((8, 0), (12, 0), (16, 0)):
        for o, s in A:
            m = nn(s); r = chord_at(bar + o)
            if bar == 12 and s == "D3": m = nn("B2")
            if bar == 16 and s == "D3": m = nn("C#3")
            if bar == 8 and o < .5: continue
            v = curve(bar + o, [(8, .56), (12, .72), (20, .86)]); rubab(bus, m, bar + o, v, .95, -.32, -1. if s == "F#3" else 0)
            rubab(bus, m + 12, bar + o + .008, v - .12, .5, -.1)
    for q in np.arange(16, 19.9, .25):                                  # santoor sixteenths, rain on tin
        c = [nn(x) for x in chord_at(q)[3].split()]; k = int(round(q * 4)); santoor(bus, c[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] + 24, sec(q) + bus.rng.normal(0, .004), .40 + .12 * (k % 4 == 0) + .02 * (q - 16), .7, .45, .4, .5)
    # dawn: a harp opens the sky, then falling water
    up = "D3 A3 C#4 E4 F#4 A4 C#5 E5 F#5 A5 C#6 E6".split()
    for i, s in enumerate(up): pluck(bus, "harp", nn(s), sec(20) - .30 + .30 * (i / 11) ** .9, .60 + .016 * i, .55, -.4 + .07 * i, .6, 4.)
    for b0, r, c in (((21, "", "A4 E5"), (22, "C#3", "A4 E5"), (23, "", "C#5 A5"), (24, "B2", "E4 B4"), (25, "", "G#4 E5"), (26, "A2", "E4 C#5"), (27, "", "A4 E5"))):
        if r: pluck(bus, "harp", nn(r), sec(b0), .74, .6, -.25, .5, 4.5)
        for i, s in enumerate(c.split()): pluck(bus, "harp", nn(s), sec(b0 + (.25 if r else 0) + i * .25), .56, .5, .25, .55, 3.5)
    fall = "C#7 B6 G#6 F#6 E6 C#6 B5 G#5 E6 C#6 B5 A5 F#5 E5 C#5 B4".split()
    for i, s in enumerate(fall):
        q = 24 + i * .25; santoor(bus, nn(s), sec(q) + bus.rng.normal(0, .006), .50 + .10 * np.sin(np.pi * i / 15) + .05 * (i % 4 == 0), .6, .55 - .06 * i, .7, .8)
    # forest and climax: rubab and santoor drive with the strings
    for q in np.arange(28, STOP, .25):
        k = int(round(q * 4)); c = [nn(x) for x in chord_at(q)[3].split()]; acc = k % 8 in (0, 3, 6)
        if q >= 30 or acc or k % 2 == 0: rubab(bus, c[[0, 1, 0, 2, 1, 0, 3, 1][k % 8]], q, (.60 if acc else .46) + .03 * (q - 28), .8, -.35)
        if q >= 32: santoor(bus, c[[0, 2, 1, 3, 2, 3, 1, 2][k % 8]] + 24, sec(q) + bus.rng.normal(0, .004), (.62 if acc else .50) + .015 * (q - 32), .75, .5, .35, .5)
    for i, s in enumerate("A2 D3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6".split()): pluck(bus, "harp", nn(s), sec(40) + .012 * i, .92, .7, -.4 + .08 * i, .5, 5.)
    pluck(bus, "glock", nn("C#7"), sec(42), .5, .22, .3, 1.2, 3.); pluck(bus, "glock", nn("F#6"), sec(41), .5, .16, -.3, 1.2, 3.)
    # the maker's name: the same phrase, and at last the leap lands on D
    for o, s, v, rg in ((0, "C#5", .74, 1.3), (.5, "E5", .72, 1.3), (1, "F#5", .78, 1.5), (2, "D6", .84, 1.35)):
        santoor(bus, nn(s), sec(44 + o), v, 1.15, -.08, .5, rg); pluck(bus, "harp", nn(s) - 12, sec(44 + o) + .008, v * .74, .4, .12, .6, 3.4)
    pluck(bus, "harp", nn("D3"), sec(46) + .02, .60, .5, 0, .6, 3.4)

def line(bus, inst, mel, oct_, dyn, stop=None, **kw):
    prev = None
    for b0, b1, s in mel:
        m = nn(s) + oct_; sl = 0 if prev is None else float(np.clip(m - prev, -1.2, 1.2)) * .8
        last = b1 in (39, 28); sustain(bus, inst, m, b0, STOP if b1 == 39 else b1, dyn, slide=sl, rel=.07 if b1 == 39 else (.5 if last else .11), att=.05 if b1 - b0 < 1 else .085, **kw); prev = m

FIG = [[0, 1, 0, 2, 0, 1, 3, 1], [0, 2, 1, 0, 3, 1, 2, 0], [0, 1, 0, 3, 2, 1, 0, 2]]
def ostinato(bus, b0, b1, v0, v1, dens=.25):
    for q in np.arange(b0, b1 - .01, dens):
        k = int(round(q * 4)); _, _, bs, c = chord_at(q); c = [nn(x) for x in c.split()]; acc = k % 16 in (0, 3, 6, 10, 12) if q < 28 else k % 8 in (0, 3, 6)
        v = curve(q, [(b0, v0), (b1, v1)]) + (.13 if acc else -.05); low = nn(bs) if nn(bs) >= 33 else nn(bs) + 12
        spic(bus, "vc", low + 12 if k % 2 or not acc else low, q, v, 1.0, .28, length=.24)
        if acc or k % 2 == 0: spic(bus, "cb", low if low < 41 else low - 12, q, v, .9, .4, length=.26, layers=1)
        fig = FIG[[0, 0, 1, 0, 2, 0, 1, 2][k // 8 % 8]]; x = c[fig[k % 8]]; spic(bus, "vla", x if x > 51 else x + 12, q, v - .02, .8, -.1 if q < 28 else .1)
        if q >= 16 and not (k % 16 in (7, 15) and q < 28): spic(bus, "vln", c[fig[(k + 3) % 8]] + 12, q, v - .04, .75, -.45)

def stem_strings(bus):
    # night: basses and cellos wake under the motif, a high cluster tightens into the headlights
    sw = [(3, .15), (5, .32), (7, .50), (7.9, .95)]
    sustain(bus, "vc", nn("D2"), 3.5, 7.9, sw, .8, .3, .9, .05, 2); sustain(bus, "vc", nn("A2"), 4, 7.9, sw, .6, .15, .9, .05, 2); sustain(bus, "cb", nn("D1"), 3.5, 7.9, sw, .8, .3, .8, .05, 1)
    tr = [(5.8, .10), (7, .38), (7.9, 1.)]
    for s, p in (("G#4", -.5), ("C#5", -.25), ("E5", -.6)): sustain(bus, "trem", nn(s), 5.8, 7.92, tr, .55, p, .5, .04, 2)
    sustain(bus, "vlatrem", nn("D4"), 5.8, 7.92, tr, .55, .1, .5, .04, 2)
    # headlights
    for inst, s, p in (("cb", "D1", .35), ("cb", "D2", .35), ("vc", "D2", .28), ("vc", "D3", .2), ("vc", "A2", .25), ("vla", "A3", -.05), ("vla", "D4", -.1)):
        sustain(bus, inst, nn(s), 8, 8.35, [(8, .98), (8.35, .6)], .95, p, rel=.3, marc=True)
    ostinato(bus, 8.5, 20, .40, .80)
    pad = [(12, .30), (14, .52), (15.8, .44), (16, .46), (19.9, .80)]
    for b0, b1, bs, c in CHORDS[1:5]:
        c = c.split(); sustain(bus, "vla", nn(c[2]), b0, b1, pad, .55, 0., .12, .15); sustain(bus, "vla", nn(c[3]), b0, b1, pad, .5, -.12, .12, .15); sustain(bus, "vc", nn(c[1]), b0, b1, pad, .55, .25, .12, .15)
    # a high answer over the city: the star, far off
    for b0, b1, s in ((13, 14, "F#5"), (14, 16, "C#6"), (17, 18, "E5"), (18, 19, "B5")): sustain(bus, "vln", nn(s), b0, b1, [(13, .38), (15, .55), (16, .4), (17, .5), (19, .68)], .55, -.45, .16, .3)
    # dawn: one long breath
    d = [(19, .66), (20, .72), (21, .70), (22, .84), (23, .80), (24, .74), (25.5, .70), (26, .68), (27, .60), (28, .42)]
    line(bus, "vln", DAWN, 0, d, g=1.45, pan=-.45, players=3, send=.5); line(bus, "vln", DAWN[2:], 12, [(b, v - .16) for b, v in d], g=.55, pan=-.6, players=2, send=.6)
    line(bus, "vla", DAWN, -12, [(b, v - .04) for b, v in d], g=.8, pan=.0, send=.5)
    lowd = [(20, .62), (22, .70), (24, .62), (26, .58), (28, .40)]
    for b0, b1, bs, c in CHORDS[5:9]:
        c = c.split(); e = b1 + .08
        sustain(bus, "cb", nn(bs) - 12 if nn(bs) > 37 else nn(bs), b0, e, lowd, .9, .4, .12, .25); sustain(bus, "vc", nn(bs), b0, e, lowd, .85, .3, .12, .25)
        sustain(bus, "vla", nn(c[0]), b0, e, [(b, v - .08) for b, v in lowd], .65, .1, .14, .3); sustain(bus, "vln", nn(c[2]), b0, e, [(b, v - .10) for b, v in lowd], .6, -.7, .14, .3)
    for b0, b1, s in ((20, 21, "A3"), (21, 22, "C#4"), (22, 23, "E4"), (23, 24, "C#4"), (24, 25, "E4"), (25, 26, "B3"), (26, 27, "C#4"), (27, 28, "A3")):   # cellos sing against it
        sustain(bus, "vc", nn(s), b0, b1 + .1, [(b, v + .02) for b, v in lowd], .75, .35, .11, .16, slide=.5)
    # forest: the drive returns
    ostinato(bus, 28, STOP, .52, .92)
    bd = [(28, .36), (30, .58), (31.9, .86), (32, .84), (35.9, .86), (36, .82), (38.9, 1.)]
    for b0, b1, bs, c in CHORDS[9:]:
        c = c.split(); e = b1 if b1 != STOP else STOP; rl = .07 if b1 == STOP else .12; low = nn(bs) if nn(bs) >= 30 else nn(bs) + 12
        sustain(bus, "cb", low if low < 40 else low - 12, b0, e, bd, .95, .4, .06, rl); sustain(bus, "vc", low + 12 if low < 34 else low, b0, e, bd, .85, .3, .06, rl)
        for j, x in enumerate(c[1:]): sustain(bus, "vlatrem" if j < 2 else "trem", nn(x) if j < 2 else nn(x) + 12, b0, e, [(b, v - .07) for b, v in bd], .48, [.1, -.1, -.55][j], .06, rl)
    pk = [(31, .74), (32, .92), (33.5, .88), (34, .98), (35.5, .92), (36, .90), (38, .98), (38.9, 1.)]
    line(bus, "vln", PEAK, 0, pk, g=1.8, pan=-.45, players=3, send=.4); line(bus, "vln", PEAK[2:8], 12, [(b, v - .1) for b, v in pk], g=.6, pan=-.6, send=.45)
    line(bus, "vla", PEAK, -12, pk, g=.95, pan=.05, players=2, send=.4); line(bus, "vc", PEAK, -12, pk, g=.8, pan=.3, players=2, send=.35)
    # title: the chord, then only its halo, with the C sharp left hanging for the last leap
    td = [(40, 1.), (40.6, .93), (41.5, .82), (42.5, .62), (43.5, .36), (44, .2)]
    for inst, s, p, g in (("cb", "D1", .4, 1.), ("cb", "D2", .4, .9), ("vc", "D2", .32, 1.), ("vc", "A2", .25, .9), ("vc", "F#3", .25, .7), ("vla", "D3", .05, .8), ("vla", "A3", .0, .8), ("vla", "F#4", -.1, .8),
                          ("vln", "A4", -.6, .8), ("vln", "D5", -.4, .85), ("vln", "F#5", -.5, 1.05), ("vln", "A5", -.35, .85), ("vln", "F#6", -.55, .75)):
        sustain(bus, inst, nn(s), 40, 43.6 if s not in ("F#5", "A4") else 44.4, td, g * 1.1, p, rel=.9, marc=True, players=3 if inst == "vln" else 2, send=.5)
    sustain(bus, "vln", nn("C#5"), 41.9, 45.6, [(42, .2), (43, .42), (44, .32), (45.5, .1)], .7, -.4, .5, .8, 3, send=.7); sustain(bus, "vla", nn("E4"), 41.9, 45.2, [(42, .2), (43, .40), (44, .28), (45.2, .1)], .6, .1, .5, .8, send=.7)
    for s, p, g in (("D3", .25, .8), ("A3", .1, .6)): sustain(bus, "vc", nn(s), 45.95, 47.1, [(46, .30), (47, .16)], g, p, .35, .8, send=.8)

def stem_brass(bus):
    for inst, s, p, g in (("tuba", "D2", .15, 1.), ("tbn", "D2", .4, .9), ("tbn", "A2", .5, .8), ("tbn", "D3", .35, .7), ("hn", "D3", -.3, .8), ("hn", "A3", -.2, .7)):
        sustain(bus, inst, nn(s), 8, 8.5, [(8, .97), (8.5, .4)], g, p, rel=.35, marc=True)
    # city: low swells like lorries passing
    for b0, b1, a, b_ in ((12, 14.6, "B2", "F#3"), (16, 18, "F#2", "C#3"), (18, 19, "G#2", "B2"), (19, 19.95, "A2", "E3")):
        dy = [(b0, .22), (b0 + (b1 - b0) * .7, .66 if b0 < 18 else .8), (b1, .38 if b0 < 18 else .84)]
        sustain(bus, "tbn", nn(a), b0, b1, dy, .8, .4, .2, .2); sustain(bus, "hn", nn(b_), b0, b1, dy, .8, -.3, .2, .2); 
        if nn(a) - 12 >= 32: sustain(bus, "tuba", nn(a) - 12, b0, b1, dy, .7, .15, .2, .2)
    # dawn: horns carry the tune an octave below the violins
    d = [(19, .46), (20, .60), (21, .58), (22, .78), (23, .70), (24, .62), (26, .56), (28, .34)]
    line(bus, "hn", DAWN, -12, d, g=1.15, pan=-.28, players=2, send=.6)
    for b0, b1, a, b_ in ((20, 22, "D3", "A3"), (22, 24, "C#3", "A3"), (24, 26, "B2", "G#3"), (26, 28, "A2", "C#3")):
        dy = [(b0, .34), (b0 + 1, .48), (b1, .34)]; sustain(bus, "tbn", nn(a), b0, b1, dy, .6, .4, .22, .3, send=.5); sustain(bus, "hn", nn(b_), b0, b1, dy, .55, -.1, .22, .3, send=.5)
    # forest: a pedal that climbs
    bd = [(28, .30), (30, .52), (31.9, .90), (32, .86), (35.9, .88), (36, .84), (38.9, 1.)]
    for b0, b1, bs, c in CHORDS[9:]:
        c = c.split(); e = b1; rl = .07 if b1 == STOP else .1; low = nn(bs) if nn(bs) >= 33 else nn(bs) + 12; mc = b0 >= 32
        sustain(bus, "tuba", low if low < 45 else low - 12, b0, e, bd, .95, .15, .06, rl, marc=mc)
        sustain(bus, "tbn", low + 12 if low < 41 else low, b0, e, bd, .85, .42, .06, rl, marc=mc); sustain(bus, "tbn", nn(c[0]), b0, e, bd, .75, .5, .06, rl, marc=mc)
        if b0 >= 32: sustain(bus, "hn", nn(c[1]), b0, e, bd, .7, -.1, .06, rl); sustain(bus, "hn", nn(c[2]), b0, e, bd, .7, -.35, .06, rl)
    pk = [(31, .66), (32, .90), (33.5, .84), (34, .97), (35.5, .90), (36, .86), (38, .97), (38.9, 1.)]
    line(bus, "hn", PEAK, -12, pk, g=1.3, pan=-.3, players=3, send=.35); line(bus, "tpt", PEAK[2:], -12, [(b, v - .06) for b, v in pk], g=1.15, pan=.22, players=2, send=.4)
    td = [(40, 1.), (40.5, .92), (41.5, .74), (42.5, .50), (43.4, .30)]
    for inst, s, p, g in (("tuba", "D2", .15, 1.1), ("tuba", "A1", .1, .7), ("tbn", "D2", .4, 1.), ("tbn", "D3", .45, .9), ("tbn", "A2", .5, .9), ("tbn", "F#3", .38, .7), ("hn", "A3", -.4, .9), ("hn", "D4", -.25, .9), ("hn", "F#4", -.3, 1.15),
                          ("tpt", "A4", .2, .6), ("tpt", "D5", .3, .55), ("tpt", "F#5", .1, .5)):
        sustain(bus, inst, nn(s), 40, 42.6 if inst in ("tuba", "tpt") else 43.2, td, g, p, rel=.8, marc=True, players=2, send=.5)

def taiko(bus, b, v, g=1., deep=0.):
    """Three players on big skins, a bass drum under them. The first one is exactly on the beat."""
    drum(bus, "tomlo", b, v, -5 + deep, .95 * g, -.18, .3); drum(bus, "tomhi", b, v, -7 + deep, .7 * g, .3, .34, offset=bus.rng.uniform(.003, .011)); drum(bus, "giant", b, v, -3 + deep, .6 * g, -.45, .34, offset=bus.rng.uniform(.004, .014))
    if v > .6: drum(bus, "bd", b, v, -2.4, .8 * g, 0, .22, .3, 2.)

def dhol(bus, b, what, v, g=1., pan=.35):
    if what in "DB": drum(bus, "conga", b, v, -2, .8 * g, pan - .1, .2, .5, .5, glide=(3.5, .035)); drum(bus, "tomhi", b, v - .1, -2, .5 * g, pan - .1, .2, .5, .45, glide=(3., .04))
    if what in "DT": drum(bus, "slap", b, v, -1.5, .55 * g, pan + .08, .22, .5, .3, hp=260, offset=.002); drum(bus, "rope", b, v - .05, 4, .5 * g, pan + .08, .22, .5, .22, hp=380, offset=.001)
    if what == "t": drum(bus, "tek", b, v - .12, -1, .42 * g, pan + .1, .2, .5, .2, hp=400)

def stem_drums(bus):
    taiko(bus, 8, .99, 1.1, -1); drum(bus, "timp3", 8, .95, nn("D2") - TIMP["timp3"], .8, .1, .35, 1., 3.); drum(bus, "rope", 8, .95, 2, .5, -.05, .3, .8, .3, hp=300)
    for q in np.arange(9, 12, .5): drum(bus, "frame", q, .55 + .06 * (q - 9), -2, .42, .1, .25)
    for q, v in ((10, .62), (11, .66), (11.5, .60), (11.75, .72)): taiko(bus, q, v, .7)
    for bar in (12, 16):
        for o, v in ((0, .92), (.75, .72), (1.5, .80), (2.5, .74), (3, .84), (3.5, .70)): taiko(bus, bar + o, v + (bar == 16) * .05, .85)
        for q in np.arange(0, 4, .25): drum(bus, "frame", bar + q, (.62 if q % 1 == 0 else .46) + .04 * (bar == 16), 0, .34, -.3, .22); drum(bus, "shk", bar + q + (.02 if (q * 4) % 2 else 0), .72 if q % 1 == .5 else .5, 0, .16, .5, .15, length=.25)
    chaal = [(0, "D", .86), (.54, "T", .60), (1, "T", .70), (1.54, "T", .58), (2, "T", .72), (2.54, "B", .80), (3, "D", .84), (3.54, "T", .62)]
    for bar, lv, g in ((14, -.12, .7), (16, 0, .85)):
        for o, w, v in chaal:
            if bar + o < (16 if bar == 14 else 19.4): dhol(bus, bar + o, w, v + lv, g)
    for q, v in ((17.75, .5), (18.75, .5)): dhol(bus, q, "t", v + .1)
    for i, q in enumerate(np.arange(19, 19.99, .125)): dhol(bus, q, "T" if i % 2 == 0 else "t", .60 + .035 * i, .8); 
    for i, q in enumerate(np.arange(19, 19.99, .25)): taiko(bus, q, .66 + .07 * i, .8)
    taiko(bus, 20, .86, .7, -1); drum(bus, "timp3", 20, .8, nn("D2") - TIMP["timp3"], .6, .1, .45, 1., 3.5)
    # forest
    for q, v in ((28, .88), (29.5, .62), (30, .76), (30.75, .66), (31, .80), (31.25, .72), (31.5, .84), (31.75, .90)): taiko(bus, q, v, .9)
    for o, w, v in chaal: dhol(bus, 28 + o, w, v - .08 + .02 * o, .85)
    for i, q in enumerate(np.arange(31.5, 31.99, .125)): dhol(bus, q, "T", .66 + .07 * i, .8)
    for i, q in enumerate(np.arange(30, 31.99, .125)): drum(bus, "rope", q, .30 + .035 * i, -3, .5, -.2, .35, .9, .35)
    for q in np.arange(28, 32, .25): drum(bus, "frame", q, (.60 if q % 1 == 0 else .46) + .05 * (q - 28), 0, .38, -.3, .22)
    # climax
    for bar in (32, 36):
        for o, v in ((0, .99), (.75, .80), (1.5, .88), (2, .93), (2.75, .80), (3.25, .78), (3.5, .88)):
            if bar + o < 37.9: taiko(bus, bar + o, v, 1.)
        for o, w, v in chaal:
            if bar + o < 38: dhol(bus, bar + o, w, v + .08, 1.)
        for q in np.arange(0, 4, .25):
            if bar + q < 38.9: drum(bus, "frame", bar + q, .66 if q % 1 == 0 else .52, 0, .4, -.35, .2); drum(bus, "shk", bar + q, .8 if q % 1 == .5 else .6, 0, .2, .55, .15, length=.25)
    for q, k, m in ((32, "timp3", "B1"), (34, "timp3", "C#2"), (36, "timp5", "E2"), (37, "timp3", "G#1"), (38, "timp3", "A1")): drum(bus, k, q, .95, nn(m) - TIMP[k], .75, .1, .3, 1., 1.2 if q < 38 else .55)
    for i, q in enumerate(np.arange(37, 38.95, .25)): taiko(bus, q, .78 + .028 * i, .75) if q not in (37, 37.5) else None
    for i, q in enumerate(np.arange(37, 38.95, .125)): drum(bus, "rope", q, .42 + .036 * i, -3, .6, -.2, .3, .9, .3); dhol(bus, q, "T" if i % 2 == 0 else "t", .62 + .022 * i, .75)
    # title
    taiko(bus, 40, .99, 1.35, -1.5); drum(bus, "timp3", 40, .99, nn("D2") - TIMP["timp3"], 1.1, .1, .5, 1., 4.); drum(bus, "bd", 40, .99, -2.4, 1.2, 0, .4, .4, 4.); drum(bus, "bd", 40, .8, -3.5, .6, .1, .4, .4, 4., offset=.009)
    dhol(bus, 40, "D", .95, .8)

def stem_voices_or_air(bus):
    n = int(8.2 * SR * .625 + SR); tt = np.arange(n) / SR                # night air over the observatory
    air = np.stack([shape(bus.rng.normal(0, 1, n).astype(np.float32), [(60, -30), (180, -8), (420, 0), (1400, -12), (6000, -30)]) for _ in (0, 1)], 1)
    air *= (.6 + .4 * np.interp(tt, np.arange(0, 12, .8), bus.rng.uniform(0, 1, 15)))[:, None] * curve(tt, [(0, 0), (.5, 1), (4.2, 1.), (4.98, 1.4), (5.02, 0), (7, 0)])[:, None]
    bus.add(air.astype(np.float32), 0, .055, 0, 1., .3)
    for s, b0, b1, g, p in (("C#6", 3.6, 7.6, .8, .3), ("F#5", 1.6, 5.5, .35, -.3), ("C#6", 13.8, 16, .4, .4), ("C#6", 21.8, 24, .5, .4), ("F#6", 40.2, 43.6, .9, -.3), ("A5", 40.2, 43.6, .7, .3), ("C#6", 41.6, 45.7, .9, .25), ("A5", 46, 47.2, .4, -.25), ("D5", 46, 47.2, .5, .2)):
        sustain(bus, "bow", nn(s), b0, b1, [(b0, .34), (b0 + (b1 - b0) * .55, .62), (b1, .3)], g, p, .5, .8, 1, send=1.)
    # bansuri: one breath in the city, the answer to the strings at the lake, a last breath at the very end
    bansuri(bus, [(15, 15.5, nn("A5"), .62, 0), (15.5, 17, nn("G#5"), .70, 1.)], .8, .3)
    bansuri(bus, [(21, 21.5, nn("A5"), .66, 0), (21.5, 22.3, nn("G#5"), .70, 1.), (24.5, 25, nn("E5"), .66, 0), (25, 25.25, nn("F#5"), .68, -1.8), (25.25, 26.5, nn("B5"), .80, -2.5), (26.5, 26.75, nn("C#6"), .74, -1.6), (26.75, 27, nn("B5"), .70, .8), (27, 28.1, nn("G#5"), .72, 1.4)], 1., .3)
    bd = [(20, .5), (22, .64), (24, .54), (28, .3)]
    for b0, b1, _, c in CHORDS[5:9]:
        for x in c.split()[1:3]: choir(bus, nn(x), b0, b1, bd, .55, 0, "oo", 5)
    bd = [(28, .3), (31.9, .75), (32, .80), (36, .82), (38.9, 1.)]
    for b0, b1, _, c in CHORDS[9:]:
        for x in c.split()[1:]: choir(bus, nn(x), b0, b1 - (.35 if b1 == STOP else .0), bd, .6, 0, "ah", 5)
    td = [(40, .95), (41.5, .86), (43, .56), (44.5, .2)]
    for s in ("D4", "F#4", "A4", "D5", "F#5"): choir(bus, nn(s), 40, 43.8, td, .9, 0, "ah", 7)
    for s in ("C#4", "E4"): choir(bus, nn(s), 42, 45.4, [(42, .2), (43.2, .56), (45.4, .2)], .7, 0, "oo", 5)

def stem_hits_and_risers(bus):
    R = bus.rng; EQC = [(40, -30), (250, -12), (700, 0), (9000, 0), (16000, -4)]
    def riser(b0, b1, g, f0=180, f1=5200):
        t0, t1 = sec(b0), sec(b1); x = noise_sweep(R, t1 - t0, f0, f1); k = int(.012 * SR); x[-k:] *= (1 - cosfade(k))[:, None]; bus.add(x, t0, g, 0, 1., .25)
    # 5.0 headlights
    oneshot(bus, "cresc2", 7.93, .20, 0, -.2, .3, peak=1.9, length=1.98, fade=.03, eq=EQC, fadein=.4); riser(5, 7.93, .06)
    bus.add(boom(2.2, 95, hz(nn("D1")), .05, .62), sec(8), .50, 0, 0, .10); bus.add(boom(1., 180, hz(nn('D2')), .03, .3), sec(8), .34, 0, 0, .15); pluck(bus, "piano", nn("D1"), sec(8), .95, .55, 0, .35, 4.); pluck(bus, "piano", nn("D2"), sec(8), .95, .35, 0, .35, 4.)
    oneshot(bus, "crash", 8, .30, -2, .25, .35, length=2.6, eq=EQC, fade=1.6); oneshot(bus, "gongp", 8, .28, 1, -.1, .3, length=4., fade=2.)
    # 12.5 the land opens
    oneshot(bus, "cresc15", 20, .22, 1, .2, .4, peak=1.0, length=5., eq=EQC, fade=3., fadein=.3); riser(17.5, 19.96, .05); bus.add(boom(1.6, 70, hz(nn("D1")), .05, .45), sec(20), .30, 0, 0, .1)
    # 20.0 the climax
    oneshot(bus, "cresc4", 31.96, .30, 0, -.15, .35, peak=2.4, length=2.44, fade=.04, eq=EQC, fadein=.6); riser(28.5, 31.95, .10, 150, 6500)
    n = int((sec(31.95) - sec(29)) * SR); tt = np.arange(n) / SR; u = tt / tt[-1]              # strings-like glide up an octave, three voices
    x = sum(np.sin(np.cumsum(2 * np.pi * hz(nn(s)) * 2 ** (u ** 1.6) / SR) + 2.2 * np.sin(np.cumsum(2 * np.pi * hz(nn(s)) * 2 ** (u ** 1.6) * 1.003 / SR))) for s in ("C#3", "E3", "G#3")) * u ** 2.4
    x[-600:] *= 1 - cosfade(600); bus.add(shape(x.astype(np.float32), [(100, -20), (400, 0), (1800, -4), (6000, -24)]), sec(29), .030, 0, 0, .5)
    bus.add(boom(1.8, 90, hz(nn("B0") + 12), .05, .5), sec(32), .50, 0, 0, .1); oneshot(bus, "crash2", 32, .36, -1, -.3, .3, length=3.2, eq=EQC, fade=2.); pluck(bus, "piano", nn("B1"), sec(32), .95, .4, 0, .3, 3.)
    oneshot(bus, "crash", 34, .20, 1, .35, .3, length=2.2, eq=EQC, fade=1.6); oneshot(bus, "crash3", 36, .28, 0, -.3, .3, length=1.8, eq=EQC, fade=1.)
    bus.add(boom(1.2, 80, hz(nn("E1")), .05, .4), sec(36), .36, 0, 0, .1)
    oneshot(bus, "cresc2", STOP, .30, 1, .1, .3, peak=1.6, length=1.63, fade=.03, eq=EQC, fadein=.5); riser(36, STOP, .10, 200, 7500)
    # 25.0 the title
    bus.add(boom(3.2, 110, hz(nn("D1")), .055, .62, 2.6), sec(40), .62, 0, 0, .14); bus.add(boom(2.4, 220, hz(nn("D2")), .03, .6), sec(40), .46, 0, 0, .2)
    pluck(bus, "piano", nn("D1"), sec(40), .99, .75, 0, .45, 5.); pluck(bus, "piano", nn("D2"), sec(40), .99, .5, .1, .45, 5.); pluck(bus, "piano", nn("A1"), sec(40), .95, .4, -.1, .45, 5.)
    oneshot(bus, "crash", 40, .72, -1, .4, .5, length=5., eq=EQC, fade=3.6); oneshot(bus, "crash3", 40, .66, 0, -.4, .5, length=5., eq=EQC, fade=3.6); oneshot(bus, "gong", 40, .55, 1.1, 0, .4, length=5., fade=3.4)
    oneshot(bus, "sizzle", 42, .05, 2, .3, .6, length=4., eq=EQC, fade=3.)

# ---------------------------------------------------------------- hall and buses
def hall(seed=7):
    """Early reflections from a shoebox stage, then a dense tail that loses its top as it dies."""
    rng = np.random.default_rng(seed); n = int(3.4 * SR); tt = np.arange(n) / SR; fr = np.fft.rfftfreq(n, 1 / SR); irs = []
    bands = [(0, 90, 2.0), (90, 250, 2.35), (250, 700, 2.3), (700, 1800, 2.05), (1800, 4000, 1.6), (4000, 8000, 1.05), (8000, 24000, .62)]
    for c in range(4):
        tail = np.zeros(n)
        for lo, hi, t60 in bands:
            X = np.fft.rfft(rng.normal(0, 1, n)); X[(fr < lo) | (fr >= hi)] = 0; tail += np.fft.irfft(X, n) * 10 ** (-3 * tt / t60)
        tail *= np.clip((tt - .022) / .055, 0, 1) ** 1.2; tail /= np.sqrt((tail ** 2).sum()); er = np.zeros(n)
        for d in np.sort(rng.uniform(.011, .085, 16)): er[int(d * SR)] += rng.choice([-1, 1]) * (.02 / (d + .008)) ** .9 * rng.uniform(.6, 1.1)
        X = np.fft.rfft(er); er = np.fft.irfft(X / (1 + (fr / 5200) ** 2), n); er /= np.sqrt((er ** 2).sum())
        ir = np.fft.rfft(.88 * tail + .47 * er); ir *= 1 / np.sqrt(1 + (90 / np.maximum(fr, 1)) ** 4); irs.append((np.fft.irfft(ir, n) * (.72 if c in (1, 2) else 1.)).astype(np.float32))
    return irs                                                            # LL, RL, LR, RR

TONE = {  # gentle bus tone, dB
 "drone": [(25, -12), (38, 0), (200, 0), (320, -2), (3000, 1), (9000, -4)], "plucks": [(80, -10), (160, 0), (3000, 0), (8000, 2), (16000, 1)],
 "strings": [(28, -18), (45, 0), (250, 0), (380, -1.5), (1200, 0), (3200, 1), (8000, 5), (14000, 6)], "brass": [(35, -18), (60, 0), (220, 1), (420, -1), (1500, 0), (4500, 2), (12000, 1)],
 "drums": [(25, -14), (42, 0), (70, 2), (240, -2), (420, -2.5), (2000, 2), (6000, 5), (14000, 6)], "voices_or_air": [(120, -18), (260, 0), (3000, 0), (9000, 1)],
 "hits_and_risers": [(22, -14), (34, 0), (150, 0), (300, -2), (5000, 0), (12000, 0)]}
# mix automation per stem, dB over beats
RIDE = {
 "drone": [(0, 0), (7.9, 2), (8, 3), (20, 3), (32, 1), (40, 0), (44, -2)],
 "plucks": [(0, 0), (7.9, 0), (8, 5), (12, 3), (19.8, 2), (20, -3), (24, -5), (27.9, -3.5), (28.1, 3), (39.9, 3), (40, -3), (43.8, -3), (44, -1)],
 "strings": [(0, 0), (4, 3), (7.9, 7), (7.95, 5), (8.4, 5), (8.6, 7), (11, 6), (13, 4), (20, 4), (22, 5), (26, 6.5), (27.9, 6), (28.5, 6), (30, 5), (32, 1), (39, 1), (42.5, 1), (44, -4), (45.9, -4), (46, 1)],
 "brass": [(0, 2), (7.9, 6), (8.5, 6), (12, 5), (20, 5), (28, 4), (32, 2), (40, 3), (44, 2)],
 "drums": [(0, 4), (8, 2), (8.6, 8), (12, 6), (20, 5), (28, 5), (28.5, 8), (30, 7), (32, 6), (39, 6), (40, 5)],
 "voices_or_air": [(0, 2), (8, 0), (9, 3), (20, 3), (24, 0), (27.5, 0), (28.3, 8), (38.9, 14), (39.9, 14), (40, 7), (43, 4), (44, -1)],
 "hits_and_risers": [(0, 3), (7.9, 6), (7.95, 1), (12, 1), (20, 0), (31.9, 0), (31.97, 3), (39.9, 2), (40, 0), (40.25, -2), (41, -4), (42, -5), (44, -12)]}
WET = {"drone": .9, "plucks": 1., "strings": 1., "brass": 1., "drums": .9, "voices_or_air": 1., "hits_and_risers": .9}
DRIVE = {"strings": .5, "brass": .5, "drums": .8, "hits_and_risers": .4, "plucks": .3}
# the whole piece breathes: dB over beats
ARC = [(0, -1), (7.5, 0), (7.93, -1), (7.97, 2.6), (8.4, 2), (9, 1.5), (11.6, 1.5), (12, .5), (20, 0), (27.9, 0), (28, .5), (28.7, 2.4), (30.5, 1), (31.9, -2.2), (31.95, -3.2),
       (31.97, -.6), (32.4, -1), (33, -2.4), (36, -2), (38.9, -1.2), (39.04, -1.3), (39.5, -9), (39.93, -14), (39.96, 0), (40, 1.5), (40.6, 1.3), (42, 1.6), (44, 0), (46.5, 0), (47, -2.5), (47.5, -8), (47.85, -17), (48, -26)]

def render(name):
    t = time.time(); bus = Bus(name); globals()["stem_" + name](bus); a, b, c, d = hall()
    # the hall is linear, so a stem is its dry signal plus its own room
    L, R = bus.wet[:, 0], bus.wet[:, 1]; w = np.stack([oaconvolve(L, a) + oaconvolve(R, b), oaconvolve(L, c) + oaconvolve(R, d)], 1)[:N]
    if name == "plucks":                                                  # sympathetic strings tuned to the raga
        r = np.random.default_rng(3); n = int(2.6 * SR); tt = np.arange(n) / SR
        ir = sum(np.sin(2 * np.pi * hz(nn(s)) * tt + r.uniform(0, 6)) * np.exp(-tt / r.uniform(.5, .9)) for s in "D3 A3 D4 E4 F#4 A4 C#5 D5 E5 F#5 A5 C#6 D6".split()); ir *= np.clip(tt / .02, 0, 1); ir /= np.sqrt((ir ** 2).sum())
        w += np.stack([oaconvolve(L, ir * 1.), oaconvolve(R, ir * 1.)], 1)[:N] * .16
    x = bus.dry[:N] + w.astype(np.float32) * WET[name]; x = shape(x, TONE[name])
    m = x.mean(1); s = (x[:, 0] - x[:, 1]) * .5; s = shape(s, [(60, -60), (90, -30), (150, -3), (220, 0), (24000, 0)]); x = np.stack([m + s, m - s], 1)   # low end in the middle
    k = DRIVE.get(name)
    if k:                                                                 # soft saturation, then slow glue
        p = np.percentile(np.abs(x), 99.8) + 1e-9; u = x / p * k; x = np.tanh(u) * p / k
        lv = np.sqrt(uniform_filter1d((x ** 2).mean(1), int(.12 * SR)) + 1e-12); th = np.percentile(lv, 85); gr = np.minimum(1, (th / np.maximum(lv, 1e-9)) ** .22); x = x * uniform_filter1d(gr, int(.06 * SR))[:, None]
    os.makedirs(TMP, exist_ok=True); np.save(TMP + name + ".npy", x.astype(np.float32)); return name, round(time.time() - t, 1)

def loudness(x):
    """Integrated loudness, ITU-R BS.1770-4."""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0); p = (y ** 2).sum(1); w, h = int(.4 * SR), int(.1 * SR); c = np.concatenate([[0], np.cumsum(p)])
    z = np.array([(c[i+w] - c[i]) / w for i in range(0, len(p) - w + 1, h)]); L = -.691 + 10 * np.log10(z + 1e-15); a = z[L > -70]; g = -.691 + 10 * np.log10(a.mean()) - 10
    return -.691 + 10 * np.log10(z[(L > -70) & (L > g)].mean()), L
def true_peak_env(x): return np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:len(x) * 4].reshape(-1, 4).max(1)

def master():
    tt = np.arange(N) / SR; ride = lambda tab: db(curve(tt, [(sec(b), v) for b, v in tab]))
    st = {n: np.load(TMP + n + ".npy") * ride(RIDE[n])[:, None] for n in STEMS}
    arc = ride(ARC); k = int(.18 * SR); arc[-k:] *= 1 - cosfade(k); arc[:240] *= cosfade(240)
    mix = sum(st.values()) * arc[:, None]; g = db(TARGET_LUFS - loudness(mix)[0]); lim = None
    for _ in range(4):                                                    # limiter: one gain curve, applied to every stem alike, so the stems still add up
        e = true_peak_env(mix * g); need = np.minimum(1, db(CEILING_DBTP) / np.maximum(e, 1e-9)); la = 192                      # looks 4 ms ahead, works in steps of 16 samples
        h = -maximum_filter1d(-need, 2 * la + 33); d = np.exp(-16 / (.09 * SR)); o = []; cur = 1.
        for q in h.reshape(-1, 16).min(1).tolist(): cur = min(q, 1 - (1 - cur) * d); o.append(cur)
        lim = uniform_filter1d(np.repeat(o, 16), la); g *= db(TARGET_LUFS - loudness(mix * g * lim[:, None])[0])
    if os.environ.get("SHOW_LIMITER"): print("limiter per half second, dB:", *[round(-20 * np.log10(lim[i:i+SR//2].min()), 1) for i in range(0, N, SR//2)])
    e = true_peak_env(mix * (g * lim)[:, None]).max(); g *= min(1, db(CEILING_DBTP + .15) / e); G = (arc * g * lim)[:, None]
    os.makedirs(OUT, exist_ok=True); total = np.zeros((N, 2))
    for n in STEMS: y = np.round(st[n] * G * 8388607) / 8388608; total += y; sf.write(OUT + n + ".wav", y, SR, subtype="PCM_24")
    sf.write(OUT + "score.wav", total, SR, subtype="PCM_24")
    print(f"{loudness(total)[0]:.2f} LUFS, true peak {20*np.log10(true_peak_env(total).max()):.2f} dBTP, limiter at most {-20*np.log10(lim.min()):.1f} dB at {lim.argmin()/SR:.2f} s, {N/SR:.3f} s")

def main():
    t = time.time(); fetch(); names = [n for n in STEMS if not sys.argv[1:] or n in sys.argv[1:]]
    order = sorted(names, key=lambda n: ["strings", "brass", "voices_or_air", "plucks", "drums", "hits_and_risers", "drone"].index(n))
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(render, order): print(*r)
    master(); print("done in", round(time.time() - t, 1), "s")

if __name__ == "__main__": main()
