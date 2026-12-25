"""Sound effects for the trailer. Rebuilds every file in film/out/sound/effects/.

    python -I effects.py                 everything (about a minute), and EFFECTS.md
    python -I effects.py rain engine     only these parts (or single files: thunder_far)
    python -I effects.py --list          parts and files

Two sources are layered: CC0 / public domain recordings (fetched on first use, see
SAMPLES) and sounds computed from physics (drops, engines, metal, moving sources).
Every sound has its own fixed random seed, so a partial build gives the same files.
"""
import os, sys, time, zlib, json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out'
TMP = OUT / 'tmp'
TMP.mkdir(parents=True, exist_ok=True)
for k in ('TEMP', 'TMP', 'NUMBA_CACHE_DIR', 'LIBROSA_CACHE_DIR'):
    os.environ[k] = str(TMP)
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ.setdefault(k, '1')

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly, fftconvolve, oaconvolve, lfilter
from scipy.ndimage import map_coordinates, minimum_filter1d, uniform_filter1d

SR = 48000
C = 343.0
FX = OUT / 'sound' / 'effects'
FSD = OUT / 'samples' / 'fsd50k'
FSD_URL = ('https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/'
           'ccf1acaff12f3f4a4c10052dddafbb6d22152c9b/clips/{0}/{1}.wav')

# Recordings used. Every one is marked CC0 1.0 in the FSD50K clip list (id | folder | title | author).
SAMPLES = {}


def samples(text):
    for line in text.strip().splitlines():
        i, split, title, who = [s.strip() for s in line.split('|')]
        SAMPLES[i] = (split, title, who)


samples("""
9922 | eval | steam_locomotive_close.aif | Heigh-hoo
10425 | dev | rustle.paper_Tear_6.aif | batchku
21189 | eval | Louisiana Rain 1.wav | uberhuberman
43122 | eval | helicopter_over_the_park.aif | Heigh-hoo
46624 | dev | drawing fast lines with pencil on paper.wav | 123jorre456
46629 | dev | quick lines with marker on paper.wav | 123jorre456
48980 | dev | Metal Door Slam_SoundSmith.wav | Lunardrive
56779 | dev | ForestBirdsBeesKustaviErkkiT.wav | ekiekitabaang
60002 | dev | Swoosh 15 Windy | qubodup
60470 | dev | teasounds_click.04.wav | thumpmonk
96078 | eval | ThunderRoll02.wav | higginsdj
104002 | dev | Wood_Knocks_Muffled_1.aif | RutgerMuller
104026 | dev | Tires Squeaking.aif | RutgerMuller
113180 | dev | Aston Exhaust 2.aif | victormalloy
117556 | dev | Schlonk.aif | kougloff
117625 | eval | Tent - int - rain on canvas.wav | soundmary
118243 | dev | Column Gear Select Up (mono).wav | E-Audio
123022 | dev | carstart.wav | j1987
133889 | dev | Large wood door Knocking | aroth4
134772 | dev | CricketFallEveningNov2011.wav | kvgarlic
139972 | dev | Crowd.Yay.Applause.25ppl.Short.wav | jessepash
141440 | dev | rain on a tarp.mp3 | freezound5
152657 | dev | Wheel Spin on Gravel.wav | alexftw123
152661 | dev | Car Acceleration Inside Car.wav | alexftw123
153362 | dev | 020_emergency_gate_closing.wav | Lau7
166717 | dev | Moped driving by | Bradovic
171233 | dev | clock / music-box spring mechanism wind-up | OrbitalChiller
176227 | dev | Clank2.wav | markgia
181071 | dev | helicopter1.wav | dwareing
182571 | dev | Short Crowd Cheer.flac | qubodup
182923 | dev | living room window 11 - 3.2.11.wav | toiletrolltube
187772 | dev | 6th May 2013 distant thunder | csengeri
188032 | eval | Rotating Bicycle Bell | AntumDeluge
192766 | dev | Tall Grass and Seagulls | jemtman
199277 | eval | Applause | KentVideoProduction
203175 | dev | Jacobite Steam Train.wav | BenNevis
235459 | dev | Gong_Hits_slow.wav | jcdecha
241195 | dev | Heavy Rain Short | presidentevil4zombie
241722 | dev | MERCEDES passing fast.wav | addiofbaddi
244947 | dev | People  02.wav | VKProduktion
244976 | eval | Wing Flap (Flag Flapping) 4a | ani_music
244978 | eval | Wing Flap (Flag Flapping) 2a | ani_music
244979 | eval | Wing Flap (Flag Flapping) 1a | ani_music
249931 | dev | pressing a light toggle switch | hintringer
251759 | dev | BOOMING PUNCHY EXPLOSION - close, big SCHOEPS MK41.wav | misosound
255648 | dev | Wine Glass Hit D6 | spectral9
255651 | dev | Wine Glass Hit A5 | spectral9
260122 | dev | Indoor adult murmur, medium group.wav | SpliceSound
267250 | dev | BerlinGameScene.com Crowd Mumble 2 | BerlinGameScene
267251 | dev | BerlinGameScene.com Crowd Mumble 1 | BerlinGameScene
272028 | dev | Ripping Paper | aldenroth2
274085 | dev | rusty creak 1.wav | sforsman
339682 | dev | 3Wheeler Starts | azdipu
340577 | dev | Ratchet_Triple_Click_Slow.wav | mickyman5000
341855 | dev | Cricketsample 1.wav | nervousneal
344573 | eval | City_Ambience_Cars_Night.wav | kmyers1316
348024 | eval | Rain on Canvas 01.wav | mikala_oidua
351416 | dev | SWITCH SWISH(FS).mp3 | tubbers
360702 | dev | Large_crowd_far_away_stereo.wav | eguobyte
364694 | eval | Water Waves | alegemaate
369494 | dev | Rain Hitting Puddle | blewis20
371719 | dev | F8_wind leaves.mp3 | Iamgiorgio
372862 | dev | Cello Section - tremolo - E#3 (trem_F2_v2_1.wav) | Samulis
375519 | dev | Cymbals (susp_hit_softmall_roll2_cresc.wav) | Samulis
375626 | dev | Windchimes (windchimes_asc1.wav) | Samulis
382582 | eval | Heavy rain close up | macdaddyno1
382654 | dev | Paper Fluttering.wav | bbrocer
383732 | eval | Huge Waterfall | deleted_user_7146007
386404 | dev | Tool-case - Big Tool-case close | ldezem
389170 | eval | Fabric Flap.wav | akennedybrewer
390287 | eval | 060516 lake biwa.mp3 | pflanigan
392635 | dev | birds.wav | romabelenya
395042 | dev | Turn crank_Old_Metal_Machine_Loop.wav | AslakHostaker
396488 | eval | Cars driving on a wet road (3).MP3 | macdaddyno1
397952 | eval | Thunder Clap And Rumble | Kinoton
400866 | dev | metallic thumps.wav | eardeer
400997 | dev | Deep Thumps.wav | eardeer
405705 | dev | found matress hit.wav | apinasaundi
405756 | dev | sizzle1-water-into-hot-pan.wav | davidh4976
406065 | dev | Waterfall (Whangarei Falls, New Zealand).mp3 | laughatlantic
406197 | dev | door metal big heavy close kinda slam thud echo offmic.wav | kyles
406273 | dev | hit - wooden 01.wav | Anthousai
406717 | dev | Tea Cups Clinking_medium.wav | tlcolbe
406718 | dev | Tea Cups Clinking_loud.wav | tlcolbe
417913 | eval | Roasting_frying_meat_cooking_sizzling.wav | Dawnton
427085 | dev | Forest Birds singing | Maxyspb
433584 | eval | Car Starting and Accelerating | jacklmurr27
434024 | eval | Bird, Robin Isolated | JohnsonBrandEditing
""")

# ---------------------------------------------------------------- basics

USED = set()              # recordings read while the current sound is made


def fetch(ids):
    import urllib.request
    from concurrent.futures import ThreadPoolExecutor
    FSD.mkdir(parents=True, exist_ok=True)

    def one(i):
        p = FSD / f'{i}.wav'
        if p.exists():
            return
        req = urllib.request.Request(FSD_URL.format(SAMPLES[i][0], i),
                                     headers={'User-Agent': 'Mozilla/5.0 (generic fetch)'})
        for attempt in range(4):
            try:
                data = urllib.request.urlopen(req, timeout=60).read()
                break
            except OSError:
                if attempt == 3:
                    raise
                time.sleep(1 + attempt)
        q = p.with_suffix('.part')
        q.write_bytes(data)
        q.replace(p)
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(one, ids))


def warp(x, pos):
    """Read x at fractional sample positions (cubic)."""
    return map_coordinates(x, [pos], order=3, mode='constant').astype(np.float32)


def src(i, t0=0.0, dur=None, hp=None, lp=None, rate=1.0, norm=True):
    """A mono piece of a recording at 48 kHz. rate < 1 plays it slower and deeper."""
    i = str(i)
    if i not in SAMPLES:
        raise KeyError(f'{i} is not in the licence list')
    USED.add(i)
    if not (FSD / f'{i}.wav').exists():
        fetch([i])
    n0 = int(t0 * 44100)
    with sf.SoundFile(str(FSD / f'{i}.wav')) as f:
        assert f.samplerate == 44100
        f.seek(min(n0, f.frames))
        x = f.read(-1 if dur is None else int((dur * rate + 0.05) * 44100), dtype='float32', always_2d=True).mean(1)
    x = x - x.mean()
    if rate == 1.0:
        x = resample_poly(x, 160, 147).astype(np.float32)
    else:
        y = resample_poly(x, 160, 147).astype(np.float32)
        x = warp(y, np.arange(int(len(y) / rate)) * rate)
    if dur is not None:
        x = fit(x, dur)
    if hp:
        x = HP(x, hp)
    if lp:
        x = LP(x, lp)
    if dur is not None:                                  # never end a piece on a cliff
        m = min(N(.004), len(x))
        x[len(x) - m:] *= np.linspace(1, 0, m, dtype=np.float32)
    if norm:
        x = x / (np.abs(x).max() + 1e-9)
    return x


def N(t):
    return int(round(t * SR))


def T(dur):
    return np.arange(N(dur)) / SR


def fit(x, dur):
    n = N(dur)
    if len(x) >= n:
        return x[:n]
    pad = [(0, n - len(x))] + [(0, 0)] * (x.ndim - 1)
    return np.pad(x, pad)


def _f(x, sos):
    return sosfilt(sos, x, axis=0).astype(np.float32)


def HP(x, f, o=2):
    return _f(x, butter(o, f, 'high', fs=SR, output='sos'))


def LP(x, f, o=2):
    return _f(x, butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'))


def BP(x, a, b, o=2):
    return _f(x, butter(o, [a, min(b, SR * .49)], 'band', fs=SR, output='sos'))


def bell(x, f, db, q=1.0):
    A, w = 10 ** (db / 40), 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    a0 = 1 + al / A
    return lfilter(np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]) / a0,
                   np.array([1, -2 * np.cos(w) / a0, (1 - al / A) / a0]), x, axis=0).astype(np.float32)


def dB(d):
    return 10 ** (d / 20)


def rms(x):
    return float(np.sqrt(np.mean(np.square(x, dtype=np.float64))) + 1e-12)


def lev(x, d):
    """Set the loudness (rms) of a layer in dBFS."""
    return x * (dB(d) / rms(x))


def pk(x, d=0.0):
    return x * (dB(d) / (np.abs(x).max() + 1e-9))


def env(dur, *pts, smooth=0.0):
    """Line through (time, value) points; values in linear gain."""
    p = np.array(pts, float)
    e = np.interp(T(dur), p[:, 0], p[:, 1]).astype(np.float32)
    if smooth:
        e = uniform_filter1d(e, max(1, N(smooth)), mode='nearest')
    return e


def mul(x, e):
    n = min(len(x), len(e))
    return x[:n] * (e[:n, None] if x.ndim == 2 else e[:n])


def fades(x, a=0.005, b=0.02):
    x = x.copy()
    na, nb = min(N(a), len(x)), min(N(b), len(x))
    ra = np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    rb = np.cos(np.linspace(0, np.pi / 2, nb)) ** 2
    x[:na] *= ra[:, None] if x.ndim == 2 else ra
    x[len(x) - nb:] *= rb[:, None] if x.ndim == 2 else rb
    return x


def put(bus, x, t, g=1.0):
    """Add x into bus at time t (seconds)."""
    n = int(round(t * SR))
    if n < 0:
        x, n = x[-n:], 0
    m = min(len(x), len(bus) - n)
    if m > 0:
        bus[n:n + m] += (x[:m] if x.ndim == bus.ndim else x[:m, None]) * g
    return bus


def bus(dur):
    return np.zeros((N(dur), 2), np.float32)


def tame(x, cut_db):
    """Take at most `cut_db` off the very tallest peaks. Everything below stays as it was."""
    return limit(x / (np.abs(x).max() + 1e-9), 0, dB(-cut_db))


def shift(x, dt):
    """Move a sound in time without wrapping round."""
    k = int(round(dt * SR))
    y = np.zeros_like(x)
    if k >= 0:
        y[k:] = x[:len(x) - k]
    else:
        y[:k] = x[-k:]
    return y


def limit(x, drive_db=0.0, ceil=0.7, look=0.003, rel=0.08):
    """Soft look-ahead limiter: takes the very tallest peaks down so beds are not thin."""
    x = x * dB(drive_db)
    p = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    g = np.minimum(1, ceil / (p + 1e-9))
    g = minimum_filter1d(g, N(look) * 2 + 1)
    g = uniform_filter1d(g, N(look) * 2 + 1, mode='nearest')
    slow = uniform_filter1d(minimum_filter1d(g, N(rel)), N(rel), mode='nearest')
    g = np.minimum(g, .5 * g + .5 * slow).astype(np.float32)
    return x * (g[:, None] if x.ndim == 2 else g)


# ---------------------------------------------------------------- space

def noise(n, rng):
    return rng.standard_normal(n).astype(np.float32)


def slow_noise(dur, rate, rng, lo=0.0, hi=1.0):
    """Smooth random curve that changes about `rate` times a second."""
    k = max(4, int(dur * rate) + 4)
    pts = rng.random(k)
    pos = np.linspace(1, k - 2, N(dur))
    y = map_coordinates(pts, [pos], order=3)
    return (lo + (hi - lo) * np.clip(y, 0, 1)).astype(np.float32)


ROOMS = {
    # name: (rt60 at low, mid, high; first reflections as (ms, gain); start of tail ms; low cut of the room)
    'terrace': ((.5, .4, .25), ((7, .35), (13, .25), (23, .18)), 18, 120),
    'street': ((1.1, .9, .45), ((11, .30), (19, .28), (31, .22), (47, .17), (73, .12)), 35, 90),
    'garage': ((1.0, .85, .5), ((4, .55), (7, .5), (11, .42), (16, .36), (22, .28)), 12, 60),
    'yard': ((.7, .55, .3), ((9, .28), (17, .2), (29, .14)), 25, 100),
    'forest': ((1.5, 1.3, .5), ((21, .16), (37, .16), (58, .13), (83, .1)), 40, 150),
    'hall': ((3.6, 2.8, 1.3), ((17, .3), (29, .26), (43, .22), (61, .2), (88, .15)), 30, 35),
    'temple': ((5.5, 4.2, 2.0), ((23, .25), (41, .22), (67, .2), (97, .16)), 45, 30),
    'plate': ((2.2, 2.6, 2.0), ((3, .3), (8, .3)), 5, 300),
    'valley': ((3.0, 2.4, .5), (), 250, 90),
    'desk': ((.25, .22, .15), ((2, .3), (5, .22), (9, .12)), 6, 150),
}
_irs = {}


def ir(name):
    """Room made of first reflections and a decaying tail that loses its highs first."""
    if name in _irs:
        return _irs[name]
    rng = np.random.default_rng(zlib.crc32(name.encode()))
    (lo, mi, hi), er, start, cut = ROOMS[name]
    n = N(max(lo, mi) * 1.1 + start / 1000)
    t = np.arange(n) / SR
    out = np.zeros((n, 2), np.float32)
    for ch in range(2):
        w = noise(n, rng)
        dens = np.clip((t - start / 1000) / .06, 0, 1) ** .5
        tail = (LP(w, 400) * 1.6 * 10 ** (-3 * t / lo) + BP(w, 400, 3000) * 10 ** (-3 * t / mi)
                + HP(w, 3000) * .55 * 10 ** (-3 * t / hi))
        out[:, ch] = tail * dens * (t > start / 1000)
        out[:, ch] *= .9 / np.sqrt((out[:, ch] ** 2).sum() + 1e-9)
        for ms, g in er:
            k = N(ms * (1 + .13 * (ch - .5) * rng.uniform(.5, 1.5)) / 1000)
            tap = noise(N(.0012), rng) * np.hanning(N(.0012))
            tap = tap / np.sqrt((tap ** 2).sum()) * g * rng.choice([-1, 1])
            out[k:k + len(tap), ch] += tap
    _irs[name] = HP(out, cut)
    return _irs[name]


def rev(x, room, wet=.3, dry=1.0, tail=0.0):
    """x (mono or stereo) in a room. Output is stereo, longer by `tail` seconds."""
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    h = ir(room)
    n = len(x) + N(tail)
    y = np.stack([fftconvolve(x[:, c], h[:, c])[:n] for c in range(2)], 1)
    y = np.pad(y, ((0, max(0, n - len(y))), (0, 0)))
    y *= wet
    y[:len(x)] += x * dry
    return y.astype(np.float32)


def air(x, dist):
    """What distance takes away: highs (air) and a little body (ground)."""
    if dist > 3:
        x = LP(x, 19000 / (1 + (dist / 60) ** .8), 1)
    if dist > 80:
        x = LP(x, 9000 / (1 + (dist / 160) ** .8), 1)
    return x


def ortf(az):
    """Left and right gains and delays (s) of two cardioid microphones 17 cm apart, +-55 degrees."""
    a = np.radians(az)
    gl = .5 + .5 * np.cos(a + np.radians(55))
    gr = .5 + .5 * np.cos(a - np.radians(55))
    d = .085 * np.sin(a) / C
    return gl, gr, d, -d          # az > 0 is right: left ear later


def place(x, az=0, dist=0.0, spread=0.0, rng=None):
    """A mono sound at an angle (degrees, right is positive) and a distance (m)."""
    x = air(x, dist)
    gl, gr, dl, dr = ortf(az)
    idx = np.arange(len(x), dtype=np.float64)
    out = np.stack([warp(x, idx - (dl + 3e-4) * SR) * gl, warp(x, idx - (dr + 3e-4) * SR) * gr], 1)
    return out


def wide(i, t0, t1, dur, rng, hp=None, lp=None, rate=1.0, mid=.35):
    """A steady recording as a wide bed: two far-apart moments left and right, a third in the middle.
    Pieces are chained with long equal-power fades, so there is no loop to notice."""
    def chain():
        y = np.zeros(N(dur) + N(1), np.float32)
        length = (t1 - t0) / rate
        seg = min(length * .8, 5.0)
        xf = min(.9, seg * .3)
        p = 0.0
        while p < dur + .5:
            a = rng.uniform(t0, max(t0 + 1e-3, t1 - seg * rate - .06))
            s = src(i, a, seg, rate=rate, norm=False)
            s = fades(s, xf if p else .001, xf)
            put(y, s, p)
            p += seg - xf
        return y[:N(dur)]
    l, r, m = chain(), chain(), chain()
    x = np.stack([l + mid * m, r + mid * m], 1)
    if hp:
        x = HP(x, hp)
    if lp:
        x = LP(x, lp)
    return lev(x, -20)


def turb(dur, rng, f0=250.0, slope=1.2, gust=.6, rate=.7, bright=0.0, whistle=0.0):
    """Wind from turbulence: noise in octave bands, each band breathing with the same gusts but
    quicker and stronger the higher it is, as in measured wind. Not one filtered hiss."""
    n = N(dur)
    g = slow_noise(dur, rate, rng) ** 1.6
    edge = [30, 60, 120, 240, 480, 960, 1920, 3840, 7680, 15000]
    out = np.zeros((n, 2), np.float32)
    common = noise(n, rng)
    for k, (a, b) in enumerate(zip(edge[:-1], edge[1:])):
        fc = np.sqrt(a * b)
        amp = (1 + (fc / f0) ** 2) ** (-slope / 2) * dB(bright * max(0, np.log2(fc / 1000)))
        fine = slow_noise(dur, 1.5 * 2 ** (k * .55), rng, .35, 1.0)
        e = (1 - gust) + gust * g ** (.6 + .28 * k) * 1.8
        for ch in range(2):
            w = common * .5 + noise(n, rng) * .87
            out[:, ch] += BP(w, a, b) * (amp * e * fine)
    if whistle:                              # air over an edge: tone that wanders with the gust
        for q in range(2):
            f = (330 + 210 * q) * (.8 + .5 * g) * (1 + .03 * slow_noise(dur, 6, rng, -1, 1))
            ph = 2 * np.pi * np.cumsum(f) / SR + 2.2 * LP(noise(n, rng), 25) * 12
            tone = np.sin(ph) * g ** 3 * whistle * .25
            out += np.stack([tone * (.9 - .5 * q), tone * (.4 + .5 * q)], 1).astype(np.float32)
    return lev(out, -20)


def fly(x, path, dur, t_src=0.0, ref=2.0, ground=.55, soften=1.0, base=.17):
    """A sound source that really moves. path(t) gives metres (x right, y ahead, z up).
    Travel time gives the Doppler shift and the time difference between two cardioid
    microphones; distance gives level and dullness; the road gives a second, later copy."""
    n = N(dur)
    t = np.arange(0, n + 32, 32) / SR                    # the geometry is smooth: solve every 32nd sample
    full = lambda v: np.interp(np.arange(n), np.arange(len(t)) * 32, v)
    out = np.zeros((n, 2), np.float32)
    line = lambda s, p: np.interp(p, np.arange(len(s)), s, 0, 0)          # good enough for dull or reflected sound
    dull = [LP(x, 5200, 1), LP(LP(x, 1700, 1), 2500, 1)]
    for ch, sx in ((0, -1), (1, 1)):
        for img in (1, -1):
            if img < 0 and not ground:
                continue
            te = t - .01
            for _ in range(7):                       # solve: heard time = sent time + distance / c
                X, Y, Z = path(te)
                Z = Z if img > 0 else -Z - 2 * 1.3
                r = np.sqrt((X - sx * base / 2) ** 2 + Y ** 2 + Z ** 2)
                te = t - r / C
            pos = full(te + t_src) * SR
            az = np.arctan2(X, Y)
            card = .5 + .5 * np.cos(az - sx * np.radians(55)) * np.sqrt((X ** 2 + Y ** 2) / (r ** 2))
            w = np.clip(np.log(np.maximum(r, 1) / 6) / np.log(25), 0, 1) * soften
            a, c = full(np.clip(1 - 2 * w, 0, 1)), full(np.clip(2 * w - 1, 0, 1))
            y = (warp(x, pos) if img > 0 else line(x, pos)) * a + line(dull[0], pos) * (1 - a - c) + line(dull[1], pos) * c
            g = full(ref / np.maximum(r, .5) * card * (1 if img > 0 else ground))
            out[:, ch] += (y * g).astype(np.float32)
    return out


# ---------------------------------------------------------------- small physics

def modes(dur, freqs, t60, amps, rng, hit=.0004, detune=.0):
    """A struck object: decaying partials, started by a short soft contact."""
    t = T(dur)
    y = np.zeros(len(t), np.float32)
    for f, d, a in zip(freqs, t60, amps):
        f = f * (1 + detune * rng.standard_normal())
        y += (a * np.sin(2 * np.pi * f * t + rng.uniform(0, .6)) * 10 ** (-3 * t / d)).astype(np.float32)
    return y * np.clip(t / hit, 0, 1).astype(np.float32)


def thump(dur, f0, f1, tau_f, t60, rng, body=.0):
    """A heavy thing landing: a low note that sinks as it dies."""
    t = T(dur)
    f = f1 + (f0 - f1) * np.exp(-t / tau_f)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 10 ** (-3 * t / t60) * np.clip(t / .003, 0, 1)
    return (y + body * np.tanh(2.5 * y) * .3).astype(np.float32)


def drops(dur, per_s, kind, rng, near=1.0, kernels=40):
    """Rain as single drops. Each kernel is one drop: contact click, then the ring of the
    small air bubble it traps (water, Minnaert) or the thud of the cloth it hits.
    Every drop gets its own distance, so level follows 1/r, and its own place left to right."""
    n = N(dur)
    out = np.zeros((n, 2), np.float32)
    count = int(per_s * dur)
    which = rng.integers(0, kernels, count)
    when = rng.integers(0, n, count)
    r = near * np.sqrt(1 + rng.random(count) * 60)          # even over the ground
    size = rng.gamma(3.0, .33, count)
    amp = size ** 1.5 / r * rng.choice([1, -1], count)
    amp = np.clip(amp, -np.quantile(np.abs(amp), .985), np.quantile(np.abs(amp), .985))   # no freak drop on the microphone
    pan = rng.uniform(-1, 1, count)
    for k in range(kernels):
        m = N(.05 if kind != 'cloth' else .09)
        t = np.arange(m) / SR
        click = noise(m, rng) * np.exp(-t / rng.uniform(.00012, .0005))
        if kind == 'stone':
            f = rng.uniform(1800, 8500)
            y = HP(click, 900) + .25 * np.sin(2 * np.pi * f * t) * np.exp(-t / rng.uniform(.0006, .002))
        elif kind == 'puddle':
            f = rng.lognormal(np.log(3300), .45)
            late = rng.uniform(.002, .012)
            tt = np.clip(t - late, 0, None)
            ring = np.sin(2 * np.pi * f * (tt + 4 * tt ** 2)) * np.exp(-tt * f * .055) * (t > late)
            y = .5 * HP(click, 1500) + ring * rng.uniform(.3, 1)
        else:                                               # tight cloth: dull drum, short
            y = LP(click, rng.uniform(1500, 4500)) * 1.4
            base = rng.uniform(140, 330)
            for ratio in (1, 1.59, 2.14, 2.65):
                y += .30 / ratio * np.sin(2 * np.pi * base * ratio * t + 1) * np.exp(-t / rng.uniform(.006, .017))
        y = y / np.sqrt((y ** 2).sum())
        s = which == k
        for ch, side in ((0, -1), (1, 1)):
            imp = np.zeros(n, np.float32)
            g = np.sqrt(.5 + .45 * side * pan[s])
            np.add.at(imp, np.clip(when[s] + (side * pan[s] * 9).astype(int), 0, n - 1), amp[s] * g)
            out[:, ch] += oaconvolve(imp, y.astype(np.float32))[:n].astype(np.float32)
    return lev(out, -20)


# ---------------------------------------------------------------- the car

class Car:
    """One old six-cylinder. A real exhaust recording is cut into engine cycles (six firings);
    the cycles are then laid out again at any engine speed, each one taken from a moment
    when the real engine turned at nearly that speed and was pulling or coasting."""
    REC = '113180'
    # firing note of the recording, read from its spectrogram: (s, Hz)
    GUESS = [(0, 60), (.7, 100), (1.7, 163), (2.6, 105), (3.3, 62), (4.1, 47), (5.0, 80), (5.75, 124),
             (6.3, 84), (7.3, 130), (8.3, 66), (8.95, 24)]
    PULL = [(.05, 1.65), (3.9, 5.7), (6.4, 7.25)]
    COAST = [(1.8, 3.8), (7.4, 8.7)]
    _done = None

    def __new__(cls):
        if cls._done is None:
            cls._done = super().__new__(cls)
            cls._done.setup()
        return cls._done

    def setup(self):
        x = src(self.REC, norm=False)
        self.x = pk(HP(x, 24))
        n, hop, zp = 4096, 480, 32768
        w = np.hanning(n)
        g = np.array(self.GUESS)
        tt = np.arange(0, 8.95, hop / SR)
        fr = []
        for t in tt:
            i = int(t * SR) - n // 2
            s = self.x[max(i, 0):i + n]
            s = np.pad(s, (n - len(s), 0)) if i < 0 else np.pad(s, (0, n - len(s)))
            P = np.abs(np.fft.rfft(s * w, zp))
            f0 = np.interp(t, g[:, 0], g[:, 1])
            best = np.arange(f0 * .88, f0 * 1.12, .25)
            score = sum(a * P[np.round(best * h * zp / SR).astype(int)] / (P[:3000].max() + 1e-9)
                        for h, a in ((1, 1), (2, .6), (.5, .3), (1.5, .4)))
            fr.append(best[np.argmax(score - .15 * np.abs(best / f0 - 1) / .12)])
        fr = uniform_filter1d(np.median(np.stack([np.roll(fr, k) for k in range(-3, 4)]), 0), 9, mode='nearest')
        self.tt, self.fr = tt, fr
        ts = np.arange(int(8.9 * SR)) / SR
        self.f = np.interp(ts, tt, fr)
        self.cyc = np.cumsum(self.f / 6) / SR               # engine cycles since the start
        self.idx = np.arange(len(self.cyc), dtype=float)
        self.low = LP(self.x, 420)
        self.loud = np.sqrt(uniform_filter1d(self.x[:len(ts)] ** 2, N(.12))) + 1e-4

    def play(self, f, load, rng, even=.85):
        """f: firing frequency (Hz) per sample, load: 1 pulling, 0 coasting."""
        n = len(f)
        ph = np.cumsum(f / 6) / SR
        out = np.zeros(n + N(.4), np.float32)
        guide = np.zeros_like(out)
        pools = {}
        for name, spans in (('pull', self.PULL), ('coast', self.COAST)):
            c = [k for a, b in spans for k in range(int(self.cyc[N(a)]) + 2, int(self.cyc[N(b)]) - 1)]
            at = np.interp(c, self.cyc, self.idx)
            pools[name] = (np.array(c), self.f[at.astype(int)])
        last = []
        for k in range(0, int(ph[-1]) + 2):
            a = int(np.searchsorted(ph, k - 1))
            b = int(np.searchsorted(ph, k + 1))
            if b - a < 64:
                continue
            p = ph[a:b] - k
            mid = min(n - 1, (a + b) // 2)
            cs, cf = pools['pull' if load[mid] > .45 else 'coast']
            order = np.argsort(np.abs(np.log(cf / f[mid])))[:7]
            order = [o for o in order if (cs[o], load[mid] > .45) not in last[-4:]] or list(order)
            o = order[rng.integers(0, min(4, len(order)))]
            last.append((cs[o], load[mid] > .45))
            win = np.where(np.abs(p) < 1, .5 + .5 * np.cos(np.pi * p), 0)
            best, bs = 0.0, -1e9
            ref = guide[a:b:6]
            if k and np.abs(ref).max() > 0:                  # slide the piece until its beats fall on ours
                pos0 = np.interp(p[::6] + cs[o], self.cyc, self.idx)
                step = 6 * SR / cf[o]
                for sh in np.linspace(-1 / 12, 1 / 12, 17):
                    q = np.clip(pos0 + sh * step, 0, len(self.low) - 1).astype(int)
                    c = float(np.dot(self.low[q] * win[::6], ref))
                    if c > bs:
                        bs, best = c, sh
            pos = np.interp(p + cs[o] + best, self.cyc, self.idx)
            lvl = self.loud[int(np.clip(pos[len(pos) // 2], 0, len(self.loud) - 1))]
            g = win * (.16 / lvl) ** even
            i0 = int(pos.min()) - 8
            piece = warp(self.x[max(i0, 0):int(pos.max()) + 8], pos - max(i0, 0))
            out[a:b] += piece * g
            guide[a:b] += self.low[pos.astype(int)] * g
        return out[:n]

    @staticmethod
    def pulses(f, load, rng):
        """The same engine from physics: a pressure pulse per firing, each cylinder a little
        different, every firing a little different, through pipe and silencer resonances."""
        n = len(f)
        ph = np.cumsum(f) / SR
        k = np.arange(1, int(ph[-1]))
        at = np.interp(k, ph, np.arange(n))
        cyl = np.array([1, .86, 1.08, .93, 1.05, .82])
        late = np.array([0, .012, -.01, .018, -.006, .008])
        T0 = SR / f[at.astype(int)]
        at = at + (late[k % 6] + rng.normal(0, .010, len(k))) * T0
        amp = cyl[k % 6] * (1 + rng.normal(0, .10, len(k))) * (.35 + .65 * load[at.astype(int).clip(0, n - 1)])
        imp = np.zeros(n + 2, np.float32)
        i = np.clip(at.astype(int), 0, n - 1)
        fr = at - i
        np.add.at(imp, i, amp * (1 - fr))
        np.add.at(imp, i + 1, amp * fr)
        t = np.arange(N(.03)) / SR
        pulse = (1 - np.exp(-t / .0004)) * np.exp(-t / .0028) - .35 * np.exp(-((t - .009) / .003) ** 2)
        y = fftconvolve(imp, pulse)[:n]
        gate = fftconvolve(imp, np.exp(-t / .004))[:n]
        y = y + gate * noise(n, rng) * .10
        z = np.zeros(n, np.float32)
        for fc, q, a in ((58, 2.5, 1.0), (112, 3, .9), (205, 4, .6), (330, 4, .42), (540, 5, .28), (880, 5, .16), (1500, 4, .09)):
            z += a * BP(y, fc * (1 - .5 / q), fc * (1 + .5 / q), 1)
        return pk(np.tanh(z / (np.abs(z).max() + 1e-9) * 1.6))

    def drive(self, f, load, rng, body=.3):
        """Recording and physics together."""
        USED.add(self.REC)
        a = lev(self.play(f, load, rng), -18)
        b = lev(LP(self.pulses(f, load, rng), 1200), -18)
        return a + b * body


def curve(dur, *pts, wobble=0.0, rng=None, smooth=.06):
    e = env(dur, *pts, smooth=smooth).astype(np.float64)
    if wobble:
        e = e * (1 + wobble * slow_noise(dur, 5, rng, -1, 1))
    return e


# ---------------------------------------------------------------- the sounds

SOUNDS = {}


def sound(part, *names):
    def deco(fn):
        for v, name in enumerate(names):
            SOUNDS[name] = (part, fn, v)
        return fn
    return deco


def crickets(dur, rng, who):
    """Single crickets, each at its own spot, own pitch and own pulse of chirping."""
    out = bus(dur)
    for az, dist, rate, gap, g, kind in who:
        t = rng.uniform(.1, .6)
        one = [src('341855', .48, .34, hp=2500, rate=rate)] if kind else \
              [src('134772', a, .62, hp=2800, lp=13000, rate=rate) for a in (0.0, 1.45, 3.0)]
        while t < dur - .1:
            c = fades(one[rng.integers(len(one))], .01, .05)
            put(out, place(c, az, dist), t, g * rng.uniform(.75, 1))
            t += gap * rng.uniform(.88, 1.15) + (rng.uniform(.6, 1.6) if rng.random() < .12 else 0)
    return out


@sound('night', 'dusk_terrace')
def dusk_terrace(rng, v):
    d = 10.0
    wind = lev(turb(d, rng, f0=170, slope=1.8, gust=.8, rate=.35, whistle=.25), -27)
    real = lev(mul(wide('182923', .2, 4.2, d, rng, hp=45, lp=1800, rate=.8), slow_noise(d, .4, rng, .4, 1)), -28)
    leaves = lev(mul(wide('371719', 1, 13, d, rng, hp=500, lp=9000), slow_noise(d, .5, rng, .15, 1) ** 1.5), -43)
    city = lev(wide('344573', 7, 22, d, rng, hp=70, lp=800), -36)
    hum = lev(wide('360702', .5, 11, d, rng, hp=200, lp=900), -42)
    cr = crickets(d, rng, [(-48, 5, 1.0, .72, .5, 0), (38, 9, 1.09, .95, .5, 1), (75, 22, .9, .62, .22, 0)])
    cr = rev(cr, 'terrace', .25)
    return tame(wind + real + leaves + city + hum + cr * dB(-14), 3), 0.0


@sound('objects', 'telescope_turn')
def telescope_turn(rng, v):
    d = 1.3
    out = bus(d)
    turn = env(d, (0, 0), (.08, .5), (.35, 1), (.75, .9), (.98, .25), (1.03, 0), smooth=.05)
    gear = src('395042', .60, d, rate=.72, hp=70, lp=5000)
    out = put(out, place(mul(lev(gear, -24), turn), -12), 0)
    teeth = src('171233', .1, d, rate=.55, hp=200, lp=6500)
    out = put(out, place(mul(lev(teeth, -33), turn), 10), 0)
    mesh = .55 + .45 * np.sin(2 * np.pi * 23 * T(d) + 3 * slow_noise(d, 5, rng))        # teeth of the big gear meeting
    grind = lev((BP(noise(N(d), rng), 70, 700) * mesh * slow_noise(d, 30, rng, .4, 1)).astype(np.float32), -27)
    out = put(out, place(mul(grind, turn), 0), 0)
    creak = src('274085', .55, .62, rate=.62, hp=150, lp=4200)
    out = put(out, place(mul(pk(LP(creak, 2600), -23), env(.62, (0, 0), (.1, .7), (.35, 1), (.55, .3), (.62, 0))), 14), .28)
    tube = np.zeros(N(d), np.float32)                                  # the long brass tube answers softly
    for f, q in ((163, 30), (297, 34), (451, 40), (742, 40), (1180, 50)):
        tube += BP(out.mean(1), f * (1 - .5 / q), f * (1 + .5 / q), 1) * 2.2
    out += np.stack([tube, np.roll(tube, 40)], 1) * .8
    click = modes(.25, (612, 1130, 1874, 2950, 4310), (.10, .12, .07, .05, .03), (.5, .5, .4, .25, .2), rng)
    put(out, place(pk(click, -6), 6), 1.0)
    put(out, place(thump(.2, 170, 95, .02, .12, rng), 4), 1.0, .42)
    put(out, place(pk(src('340577', .125, .1, rate=.8, hp=200), -4), 6), .996)
    put(out, place(pk(src('118243', .455, .2, rate=.75, hp=50, lp=3500), -4), 4), .998)
    return rev(out, 'desk', .3, tail=.0), 1.0


def glass(dur, f, t60, rng):
    """A thin glass: two close tones per partial, because no glass is perfectly round."""
    ratio = (1, 2.32, 4.25, 6.63, 9.38)
    fr, d, a = [], [], []
    for r, amp in zip(ratio, (1, .5, .26, .13, .06)):
        if f * r > 17000:
            break
        for s in (1, 1 + rng.uniform(.0006, .0022)):
            fr.append(f * r * s)
            d.append(t60 / r ** .75)
            a.append(amp * rng.uniform(.6, 1))
    return pk(modes(dur, fr, d, a, rng, hit=.0008))


@sound('objects', 'star_glint_1', 'star_glint_2')
def star_glint(rng, v):
    d = 2.6
    out = bus(d)
    d6 = lambda k: src('255648', 0, 2.2, hp=500, rate=k * 1174.66 / 1175.0)      # real wine glass on D
    a5 = lambda k: src('255651', 0, 1.9, hp=500, rate=k * 880 / 885.0)          # real wine glass on A
    s = .12 if v == 0 else .62
    if v == 0:
        plan = [(0, 2, 'd', 0, .8), (.045, 3, 'a', -30, .45), (.12, 4, 'd', 35, .3), (.21, 4, 'a', -55, .16), (.34, 8, 'd', 60, .1), (.52, 6, 'a', -20, .08)]
    else:
        plan = [(0, 2, 'a', 5, .7), (.02, 1, 'd', -10, .5), (.09, 4, 'd', 40, .35), (.17, 3, 'a', -45, .22), (.3, 8, 'a', 20, .1)]
        for k in range(16):                                               # glints gather before it
            t = s * (k / 16) ** .7
            f = rng.choice([2349.3, 3520, 4698.6, 7040, 9397.3])
            put(out, place(glass(.5, f, .5, rng), rng.uniform(-75, 75)), t, .015 + .07 * (t / s) ** 2)
    for dt, k, n, az, g in plan:
        put(out, place((d6 if n == 'd' else a5)(k), az), s + dt, g)
        put(out, place(glass(2.0, (1174.66 if n == 'd' else 880) * k, 2.4 / k ** .5, rng), -az), s + dt + .003, g * .35)
    for k in range(26):                                                   # dust of light falling away
        t = s + .03 + rng.exponential(.38)
        f = rng.choice([4698.6, 7040, 9397.3, 14080, 5873, 10560])
        put(out, place(glass(.5, f * rng.uniform(.998, 1.002), .45, rng), rng.uniform(-80, 80)), t, .05 * np.exp(-(t - s) * 1.6) * rng.uniform(.3, 1))
    ch = src('375626', .9, 2.0, hp=4500)
    put(out, place(mul(ch, env(2.0, (0, 0), (.1, 1), (2, 0))), 25), s, .07)
    return fades(rev(out, 'plate', .42, tail=0), .01, .5), s


def lamp_on(size, rng, hum_s, seed_cut):
    """One lamp: contact, body, and the filament and housing answering with a short hum."""
    d = hum_s + .5
    y = np.zeros(N(d), np.float32)
    put(y, thump(d, 105 / size, 46 / size, .03, .34 * size, rng, .5), .004, .75)
    f = 540 / size
    put(y, modes(.6, [f * r for r in (1, 1.47, 2.09, 2.83, 3.9, 5.6)], (.20, .24, .16, .1, .08, .05), (.5, .4, .34, .2, .16, .1), rng, detune=.03), .002, .30 + .14 * (size > 1.4))
    t = T(d)
    h = 50.0                                                               # mains: 100 Hz and its overtones
    hum = sum(a * np.sin(2 * np.pi * h * k * t + rng.uniform(0, 6)) for k, a in ((2, 1), (4, .8), (6, .75), (8, .35), (10, .5), (14, .25), (18, .16), (22, .1)))
    buzz = noise(len(t), rng) * np.clip(np.sin(2 * np.pi * 50 * t) ** 8, 0, 1)
    hum = hum + BP(buzz.astype(np.float32), 1500, 6000) * .5
    e = np.clip((t - .03) / .05, 0, 1) * np.exp(-np.clip(t - .06, 0, None) / hum_s * 2.6)
    y += (hum * e * .085).astype(np.float32)
    ping = modes(.25, (3300 / size ** .5, 5100 / size ** .5, 7900 / size ** .5), (.12, .08, .05), (.4, .3, .2), rng, detune=.05)
    put(y, ping, .035, .05)
    return y


@sound('objects', 'lamps_on')
def lamps_on(rng, v):
    d = 1.0
    out = bus(d)
    put(out, place(pk(src('118243', .055, .2, rate=.8, hp=60, lp=5000)), -6), .05, .5)
    put(out, place(pk(src('249931', .70, .12, hp=300)), -6), .055, .22)
    for t, az, s in ((.14, -28, 1.0), (.163, 30, 1.07)):
        put(out, place(lamp_on(s, rng, .5, 0), az), t, .8)
        put(out, place(pk(src('117556', .62, .3, rate=.78 / s, hp=60, lp=3800)), az), t - .035, .5)
        put(out, place(pk(src('386404', .03, .4, rate=.62 / s, hp=40, lp=1500)), az), t, .5)
    return rev(out, 'garage', .16), .14


def onset(x, at=.35):
    """Position (s) where a recording first reaches a share of its peak."""
    e = np.abs(x)
    return float(np.argmax(e > at * e.max())) / SR


@sound('lamps', *[f'big_lamp_{k}' for k in range(1, 10)])
def big_lamp(rng, v):
    d = 1.9
    out = bus(d)
    hits = [('400866', .0, 1.5, .62), ('400997', .15, 1.2, .8), ('406197', .28, 1.6, .70), ('400866', 1.55, 1.5, .55), ('153362', .09, .42, .5),
            ('400866', 3.35, 1.5, .68), ('48980', .05, 1.1, .6), ('400997', 9.8, 1.3, .7), ('400866', 7.05, 1.4, .58)]
    i, a, ln, r = hits[v]
    t0 = .06
    x = src(i, a, ln / r, rate=r, hp=32)
    x = x[max(0, N(onset(x)) - N(.004)):]
    x = LP(fades(x, .001, .15), 5200, 1)
    put(out, place(pk(x), [-14, 10, -4, 16, 0, -10, 8, -16, 4][v]), t0 - .004, .8)
    sw = src(['118243', '386404'][v % 2], [.455, .03][v % 2], .25, rate=.6 + .03 * v, hp=70, lp=4500)
    put(out, place(pk(sw), 3), t0 - .035, .3)
    size = 1.75 * (1 + .035 * ((v * 4) % 9 - 4))
    put(out, place(lamp_on(size, rng, .75 + .05 * (v % 4), 0), 0), t0, .8)
    return fades(rev(out, 'street', .30), .003, .5), t0


# ---- car

def wheels(dur, rng, wet=True):
    """Tyre sound of a wet road: hiss of the water film, single thrown drops, and the rumble of the tread."""
    a = src('396488', 1.0, min(dur, 9.5), hp=700, lp=12000)
    a = np.pad(a, (0, max(0, N(dur) - len(a))), mode='reflect')[:N(dur)] if len(a) < N(dur) else a[:N(dur)]
    spray = drops(dur, 5200 if wet else 300, 'stone', rng, near=.8, kernels=24)[:, 0]
    film = turb(dur, rng, f0=3200, slope=1.1, gust=.25, rate=6)[:, 0]
    y = lev(a, -20) * .8 + lev(HP(spray, 1500), -20) * (.9 if wet else .15) + lev(HP(film, 350), -20) * .8
    roar = lev(BP(noise(N(dur), rng), 60, 420) * slow_noise(dur, 14, rng, .5, 1), -20)
    if wet:
        y = bell(bell(y, 900, -5, .9), 5200, 6, .6)
    return (y * (1 if wet else .4) + roar * .6).astype(np.float32)


@sound('engine', 'engine_start')
def engine_start(rng, v):
    d = 3.7
    out = bus(d)
    catch = .98
    crank = src('123022', 2.84 - .90, 1.0, hp=55, lp=6000)                # a real old starter, compressions and all
    crank = mul(crank, env(1.0, (0, 0), (.02, 1), (.86, 1), (.98, 0)))
    crank2 = mul(src('433584', 1.20, .95, hp=30, lp=3000), env(.95, (0, 0), (.02, .5), (.7, .8), (.9, 0)))
    put(out, place(lev(HP(crank, 90), -21), -8), catch - .90)
    put(out, place(lev(crank2, -25), 6), catch - .88)
    n = 2.95
    f = curve(n, (0, 20), (.08, 52), (.24, 98), (.42, 82), (.62, 74), (.74, 92), (1.02, 186), (1.14, 190), (1.45, 120), (1.85, 62), (2.2, 44), (n, 41), wobble=.02, rng=rng)
    load = env(n, (0, 1), (.3, 1), (.4, 0), (.62, 0), (.68, 1), (1.13, 1), (1.2, 0), (2.1, 0), (2.2, .6), (n, .6))
    e = Car().drive(f, load, rng, .35)
    g = env(n, (0, 0), (.03, .7), (.12, 1.25), (.35, .75), (.62, .5), (.95, 1.7), (1.14, 1.75), (1.35, .8), (1.9, .42), (2.3, .36), (n, .36), smooth=.03)
    e = mul(bell(e, 95, 3, .8), g)
    put(out, place(e, 0), catch - .05, 1.5)
    out = rev(out, 'garage', .32)
    return tame(fades(out, .005, .25), 3), catch


@sound('engine', 'pull_away')
def pull_away(rng, v):
    d = 3.2
    f = curve(d + .1, (0, 44), (.12, 60), (.34, 122), (.46, 108), (.62, 84), (.9, 96), (2.4, 176), (d, 196), wobble=.012, rng=rng)
    load = env(d + .1, (0, 1), (d, 1))
    e = Car().drive(f, load, rng, .4)
    e = mul(bell(e, 90, 3, .8), env(d + .1, (0, .3), (.1, .5), (.33, 1.1), (.5, .9), (.7, 1.1), (1.5, 1.7), (d, 2.5)))
    w = mul(wheels(d + .1, rng), env(d + .1, (0, 0), (.5, .03), (.8, .3), (1.6, .75), (d, 1.1)))
    go = .42
    x0 = lambda t: 1.0 + 1.9 * np.clip(t - go, 0, None) ** 2                          # 0 to 38 km/h in the clip
    path = lambda dy, h: (lambda t: (x0(t) * .82 - 1.5, 2.0 + x0(t) * .62 + dy, 0 * t + h))
    dry = fly(e, path(0, -1.0), d, ref=2.4) + fly(w, path(.5, -1.15), d, ref=2.4) * 1.0
    ch = src('104026', .32, .5, rate=.63, hp=400, lp=7000)                  # tyre chirp, slowed until it is a heavy car
    ch = mul(ch, env(.5, (0, 0), (.02, 1), (.12, .75), (.2, .95), (.34, .25), (.5, 0)))
    grit = mul(pk(src('152657', 1.0, .5, hp=300, lp=7000)), env(.5, (0, 0), (.03, 1), (.5, 0)))
    skid = fly(pk(ch) * .30 + grit * .22, lambda t: path(.4, -1.2)(t + go), .75, ref=2.4)
    put(dry, skid, go + .03)
    inside = env(d, (0, 1), (.7, 1), (1.5, .12), (d, 0))
    out = mul(rev(dry, 'garage', .5, 0), inside) + mul(rev(dry, 'street', .3, 0), 1.1 - inside) + dry
    return tame(fades(out, .06, .3), 3), go + .03


@sound('engine', 'slide_bend')
def slide_bend(rng, v):
    """A hairpin taken sideways: in from the right, close past the ear, away to the left, and the tyres cry all the way."""
    d, at = 2.5, .48
    L = d + .8
    grid = np.linspace(-2, 5, 7001)
    way = lambda *pts: uniform_filter1d(uniform_filter1d(np.interp(grid, *zip(*pts)), 260, mode='nearest'), 260, mode='nearest')
    xs = way((-2, 52), (at - .35, 10.5), (at, 1.0), (at + .35, -5.5), (at + .9, -9.5), (at + 1.6, -13), (5, -40))
    ys = way((-2, -6), (at - .35, 1.4), (at, 2.7), (at + .35, 4.6), (at + .9, 10.5), (at + 1.6, 22), (5, 90))
    path = lambda up: (lambda t: (np.interp(t, grid, xs), np.interp(t, grid, ys), 0 * t + up))
    # the revs jump when the rear wheels let go, and settle when they grip again
    f = curve(L, (0, 156), (at - .1, 168), (at + .15, 212), (at + .55, 234), (at + .95, 214), (at + 1.3, 186), (L, 232), wobble=.016, rng=rng)
    e = bell(Car().drive(f, np.ones(N(L), np.float32), rng, .5), 100, 3, .8)
    dry = fly(e, path(-1.0), d, ref=2.4) + fly(wheels(L, rng, wet=False), path(-1.15), d, ref=2.4) * .7
    long = 1.75
    cry = src('104026', .08, long, rate=.62, hp=380, lp=7500)              # a real squeal, slowed to the weight of this car
    cry = np.pad(cry, (0, max(0, N(long) - len(cry))))[:N(long)]
    cry = mul(cry, env(long, (0, 0), (.05, .75), (.25, 1), (.75, .9), (1.2, .55), (1.5, .2), (long, 0)))
    grit = mul(np.pad(pk(src('152657', .9, 1.2, hp=250, lp=6500)), (0, N(long)))[:N(long)], env(long, (0, 0), (.1, .7), (.6, 1), (1.1, .4), (long, 0)))
    go = at - .22
    put(dry, fly(pk(cry) * .95 + grit * .30, lambda t: path(-1.2)(t + go), long, ref=2.4), go)
    dust = mul(lev(turb(d, rng, f0=420, slope=1.3, gust=.4, rate=4), -24), env(d, (0, 0), (at, .1), (at + .3, 1), (at + .9, .5), (d, .1), smooth=.08))
    return tame(fades(rev(dry, 'valley', .22) + dust * .8, .06, .45), 3), at


@sound('pass', 'pass_wet_1', 'pass_wet_2')
def pass_wet(rng, v):
    d, at, speed, side = (2.7, 1.05, 25.0, 1.5) if v == 0 else (2.7, .5, 21.0, 2.3)
    L = d + .8
    f = curve(L, (0, 146), (L, 168 if v == 0 else 178), wobble=.006, rng=rng)
    e = bell(Car().drive(f, np.ones(N(L), np.float32), rng, .45), 100, 3, .8)
    w = wheels(L, rng)
    trail = lev(HP(turb(L, rng, f0=4200, slope=.9, gust=.35, rate=5)[:, 0], 900), -20) + lev(HP(drops(L, 7000, 'puddle', rng, .8, 24)[:, 1], 1200), -18)

    def path(back, h):
        def p(t):
            s = speed * (t - at) - back
            if v == 0:
                return s, side + 0 * t, h + 0 * t
            return s * .93 + .6, 1.6 + np.sqrt(side ** 2 + (s * .36) ** 2) - .6, h + 0 * t         # leaves into the depth
        return p
    kw = dict(dur=d, ref=1.5, t_src=.45)
    dry = fly(e, path(2.2, -.95), **kw) * 1.05                         # exhaust at the back
    dry += fly(w, path(-1.2, -1.2), **kw) * .7 + fly(np.roll(w, 7001), path(1.5, -1.2), **kw) * .8
    for b, g in ((3.0, .6), (5.5, .55), (9.0, .45), (14.0, .33)):       # water hangs behind the car
        dry += fly(np.roll(trail, int(b * 4000)), path(b, -.9), **kw) * g
    push = thump(.35, 60, 26, .08, .3, rng) * np.hanning(N(.35)) ** .5             # the push of air as it goes by
    put(dry, place(push.astype(np.float32), 0), at - .1, .22 if v == 0 else .08)
    real = src('241722', 4.23 - at - .02, d, hp=80)                    # a real car at the same moment, underneath
    real2 = np.stack([mul(real, env(d, (0, 1), (at, .7), (at + .5, .12), (d, .1))), mul(real, env(d, (0, .1), (at - .4, .15), (at, .75), (d, 1)))], 1)
    dry += lev(real2, -25)
    out = rev(dry, 'street', .22)
    return tame(fades(out, .12, .45), 2), at


@sound('pass', 'pass_forest')
def pass_forest(rng, v):
    d, at, speed, road = 2.2, .95, 31.0, 5.0
    L = d + .8
    f = curve(L, (0, 178), (L, 196), wobble=.006, rng=rng)
    e = bell(Car().drive(f, np.ones(N(L), np.float32), rng, .4), 100, 3, .8)
    w = wheels(L, rng, wet=False)
    kw = dict(dur=d, ref=2.4, t_src=.45, ground=.35)
    P = lambda b: (lambda t: (speed * (t - at) - b, road + 0 * t, -1 + 0 * t))
    dry = fly(e, P(2.0), **kw) * 1.1 + fly(w, P(0.), **kw) * 1.1
    # trunks between road and ear: when the line of sight crosses one, the highs vanish and the level dips
    t = T(d)
    row = 1.9                                                            # metres from the ear to the trees
    sight = (speed * (t - at) - 1) * row / road
    shade = np.zeros(len(t), np.float32)
    xs = np.cumsum(rng.uniform(.85, 1.55, 60)) - 34
    for c in xs:
        r = rng.uniform(.17, .33)
        shade = np.maximum(shade, 1 / (1 + np.exp(np.clip((np.abs(sight - c) - r) / .045, -30, 30))))
    shade = shade[:, None].astype(np.float32)
    dull = LP(dry, 420, 2) * .75
    out = dry * (1 - shade) + dull * shade
    for c in xs[(np.abs(xs) < 9)]:                                         # each trunk throws the sound back once
        tt = at + c / speed
        a, b = N(max(0, tt - .03)), N(min(d, tt + .03))
        if b - a > 200:
            s = HP(dry[a:b, ::-1], 700) * np.hanning(b - a)[:, None]
            put(out, s.astype(np.float32), a / SR + 2 * np.hypot(c, row) / C + .004, .28)
    lv = src('371719', 5, d, hp=900, lp=9000)
    gust = env(d, (0, .1), (at, .3), (at + .25, 1), (d, .3), smooth=.1)
    out += place(mul(lev(lv, -31), gust), 15)
    return tame(fades(rev(out, 'forest', .35), .12, .4), 3), at


@sound('engine', 'cabin_fast')
def cabin_fast(rng, v):
    d = 3.2
    shift = 1.55
    a = 8.62 - shift                                                      # real cabin, real gear change
    x = src('152661', a, d, hp=38, lp=9000)
    cab = np.stack([x, warp(x, np.arange(len(x)) - 11.3)], 1)
    f = curve(d, (0, 152), (shift - .02, 178), (shift + .12, 158), (shift + .42, 118), (d, 136), wobble=.006, rng=rng, smooth=.05)
    load = env(d, (0, 1), (shift - .02, 1), (shift, 0), (shift + .36, 0), (shift + .42, 1), (d, 1))
    e = Car().drive(f, load, rng, .5)
    e = mul(e, env(d, (0, 1), (shift - .01, 1.12), (shift + .06, .34), (shift + .34, .3), (shift + .44, 1.15), (d, 1.1), smooth=.02))
    e = bell(bell(LP(e, 2300), 78, 5, 1.2), 145, 3, 1.4)                 # cabin booms at its own lengths
    out = lev(cab, -21) * .8 + np.stack([e, warp(e, np.arange(len(e)) - 17.)], 1) * dB(3)
    wind = turb(d, rng, f0=420, slope=1.15, gust=.4, rate=2.2, bright=.5)
    road = lev(BP(noise(N(d), rng), 28, 160) * slow_noise(d, 11, rng, .3, 1), -24)
    out += lev(wind, -26) + road[:, None]
    lever = pk(src('118243', .03, .35, rate=.85, hp=60, lp=3500)) * .5
    put(out, place(lever, -25), shift + .07, .30)
    put(out, place(pk(src('118243', .455, .22, rate=.8, hp=50, lp=3000)), -25), shift + .27, .28)
    return tame(fades(rev(out, 'desk', .2), .03, .15), 5), shift


@sound('engine', 'engine_off')
def engine_off(rng, v):
    d = 5.2
    off = .9
    n = 1.55
    f = curve(n, (0, 42), (off - .02, 41), (off + .14, 34), (off + .34, 19), (off + .5, 9), (n, 6), wobble=.02, rng=rng, smooth=.04)
    e = Car().drive(f, env(n, (0, .6), (off, .6), (off + .02, 0), (n, 0)), rng, .4)
    e = mul(e, env(n, (0, .8), (off, .8), (off + .1, .62), (off + .34, .4), (off + .47, .12), (off + .55, 0), (n, 0)))
    out = bus(d)
    put(out, place(bell(e, 90, 3, .8), 0), 0, 1.0)
    # the engine rocks once on its mounts, a last breath from the exhaust
    put(out, place(pk(src('386404', .03, .45, rate=.5, hp=30, lp=500)), 8), off + .40, .20)
    put(out, place(mul(lev(HP(turb(.5, rng, f0=900)[:, 0], 250), -20), env(.5, (0, 0), (.05, 1), (.5, 0))), -20), off + .42, .13)
    t, gap = off + .72, .17
    k = 0
    while t < d - .25:                                                    # exhaust pipe shrinking: ticks that slow down
        b = rng.choice([2150, 2780, 3420, 1730]) * rng.uniform(.97, 1.03)
        tick = modes(.16, [b, b * 1.52, b * 2.31, b * 3.4, b * .41], (.055, .04, .03, .02, .05), (.6, .6, .45, .3, .25), rng, hit=.00012)
        real = pk(src('60470', 0, .12, rate=rng.uniform(.55, .8), hp=600))
        az = rng.choice([-14, 9, 20])
        g = rng.uniform(.35, 1) * (1 if k % 3 else 1.25)
        put(out, place(pk(tick) * .7 + fit(real, .16) * .3, az), t, .24 * g)
        if rng.random() < .25:
            put(out, place(pk(tick), az), t + rng.uniform(.03, .06), .10 * g)
        t += gap * rng.uniform(.6, 1.45)
        gap *= 1.11
        k += 1
    wind = lev(turb(d, rng, f0=260, slope=1.35, gust=.8, rate=.5), -20) + .7 * lev(wide('182923', .2, 4.2, d, rng, hp=50, lp=2500), -20)
    grass = lev(mul(wide('371719', 1, 13, d, rng, hp=700, lp=9000), slow_noise(d, .8, rng, .1, 1)), -20)
    out = rev(out, 'yard', .12)
    out += (wind * dB(-15) + grass * dB(-29)) * env(d, (0, .5), (off + .3, .7), (2.6, 1), (d, 1))[:, None]
    return tame(fades(out, .06, .7), 3), off


# ---- rain and thunder

@sound('rain', 'rain_street')
def rain_street(rng, v):
    d = 12.2
    far = lev(wide('21189', .2, 9.8, d, rng, hp=140), -20) * .55 + lev(wide('382582', .2, 9.8, d, rng, hp=110), -20) * .75
    wash = lev(wide('241195', .2, 7.4, d, rng, hp=70, lp=2500), -20) * .4
    stone = drops(d, 2600, 'stone', rng, near=1.0) * .5
    pud = drops(d, 900, 'puddle', rng, near=.9) * .5
    close = drops(d, 16, 'puddle', rng, near=.45) * .20 + drops(d, 26, 'stone', rng, near=.5) * .16
    gutter = lev(BP(src('369494', 1, d, norm=False), 300, 6000), -20)
    swell = slow_noise(d, .5, rng, .82, 1.1)[:, None]
    out = (far * .8 + wash + stone * 1.1 + pud * 1.2) * swell + rev(close * 1.9, 'street', .15) + place(gutter, 58, 5) * .10
    return tame(fades(out, .25, .35), 9), 0.0


@sound('rain', 'rain_cloth')
def rain_cloth(rng, v):
    d = 12.2
    tarp = lev(wide('141440', .3, 21, d, rng, hp=90, mid=.2), -20)
    canvas = lev(wide('348024', .1, 7.0, d, rng, hp=90), -20)
    tent = lev(wide('117625', 9, 21, d, rng, hp=80), -20)
    near = drops(d, 150, 'cloth', rng, near=.7) * .85 + drops(d, 22, 'cloth', rng, near=.45) * .55
    many = drops(d, 900, 'cloth', rng, near=1.2) * .5
    far = lev(wide('21189', .2, 9.8, d, rng, hp=200, lp=7000), -20)
    out = tarp * .75 + canvas * .25 + tent * .20 + near * 1.25 + many + far * .16
    for k in range(9):                                                     # water running off the edge
        t = rng.uniform(.3, d - .8)
        for j in range(rng.integers(2, 5)):
            put(out, place(pk(drops(.12, 60, 'puddle', rng, .5, 3)[:, 0]), rng.uniform(-60, 60)), t + .07 * j, .12)
    return tame(fades(out, .25, .35), 7), 0.0


@sound('rain', 'thunder_far')
def thunder_far(rng, v):
    d = 6.0
    a = src('96078', 4.35, d, hp=22, lp=1500)
    b = src('187772', 8.6, d, hp=22, lp=900, rate=.85)
    c = src('397952', .3, d, hp=20, lp=260, rate=.7)
    e = env(d, (0, .25), (.5, .7), (.95, 1.15), (1.7, .6), (2.5, .95), (3.4, .5), (4.4, .32), (d, .05), smooth=.2)
    l = lev(a, -20) + lev(shift(b, .044), -20) * .5 + lev(c, -20) * .9
    r = lev(shift(a, .027), -20) * .8 + lev(b, -20) * .7 + lev(shift(c, .015), -20) * .9
    out = mul(np.stack([l, r], 1), e)
    out = rev(out, 'valley', .5)
    return tame(fades(LP(out, 1300, 1), .15, 1.3), 2), .9


# ---- places

@sound('market', 'market_night')
def market_night(rng, v):
    d = 10.3
    far = lev(wide('360702', .3, 11, d, rng, hp=160, lp=5000), -20)
    out = far * .10
    # many talkers at once from several places; the nearer half is played backwards, so no word survives
    for k in range(9):
        i, a, b = [('267251', .8, 9.8), ('267250', .7, 5.4), ('244947', .5, 16), ('260122', .5, 20)][k % 4]
        seg = min(b - a, d)
        x = src(i, a + rng.uniform(0, max(0, b - a - seg)), seg, hp=170, lp=5200, rate=rng.uniform(.95, 1.05))
        x = np.tile(fades(x, .4, .4), 3)
        x = np.roll(x, rng.integers(0, len(x)))[:N(d)]
        if k % 2:
            x = x[::-1].copy()
        x = place(lev(limit(x, 6, .5), -20), [-70, 55, -25, 80, 10, -50, 35, -85, 65][k], 9 + 3 * k)
        out += x * mul(np.ones(N(d), np.float32), slow_noise(d, .5, rng, .08, 1.1))[:, None] * .40
    out = rev(out, 'street', .30)
    fry = src('417913', 2, 9.0, hp=1100)                                   # a pan on the fire, then water or batter hits it
    put(out, rev(place(mul(lev(fry, -31), env(9.0, (0, 0), (1.0, .5), (1.6, .6), (3.5, 1), (7.5, .7), (9, 0))), -42, 4), 'street', .12), .6)
    splash = src('405756', 1.72, 3.4, hp=350)
    put(out, rev(place(mul(pk(splash), env(3.4, (0, 0), (.01, 1), (1.4, .6), (3.4, 0))), -42, 4), 'street', .15), 1.75, .42)
    for t, i, a, az, g in ((1.35, '406717', .40, 30, .45), (3.95, '406718', 1.04, 22, .42), (4.12, '406717', 1.43, 26, .4), (5.6, '406718', 1.92, -15, .3),
                           (7.9, '406717', .40, 40, .42), (8.25, '406718', 1.04, 44, .3)):
        put(out, rev(place(pk(src(i, a, .4, hp=450)), az, 3), 'street', .2, tail=.3), t, g)
    # three-wheeler: real one, idling, driven past behind the stalls
    put_n = 7.5
    r = src('339682', 13.0, put_n, hp=85, lp=6000)
    r2 = src('166717', 9.0, 3.0, hp=80, lp=5000)
    r = limit(lev(r, -18), 0, .5)
    rick = fly(np.concatenate([r, np.zeros(N(.5), np.float32)]), lambda t: (-6.2 * (t - 4.1), 7.5 + 0 * t, -.5 + 0 * t), 7.0, ref=5, t_src=.2)
    put(out, rev(mul(rick, env(7.0, (0, 0), (1.2, 1), (5.6, 1), (7, 0))), 'street', .3), 2.4, .62)
    for t, a, g in ((6.35, .02, .34),):
        put(out, rev(place(pk(src('188032', a, 1.4, hp=1200, lp=14000, rate=.88)), 62, 9), 'street', .28, tail=.3), t, g)
    return tame(fades(out, .3, .4), 5), 6.35


@sound('hills', 'dawn_hills')
def dawn_hills(rng, v):
    d = 8.3
    wind = lev(turb(d, rng, f0=300, slope=1.5, gust=.7, rate=.4), -20) * .22
    trees = lev(mul(wide('371719', 1, 13, d, rng, hp=450, lp=11000), slow_noise(d, .5, rng, .1, 1) ** 1.4), -20) * .13
    grass = lev(mul(wide('192766', 9.5, 16.5, d, rng, hp=1800, lp=12000), slow_noise(d, .9, rng, .1, 1) ** 1.5), -20) * .10
    bed = lev(wide('427085', 1, 23, d, rng, hp=1300), -20) * .16
    out = wind + trees + grass + rev(bed, 'forest', .7) * 1.3
    near = src('434024', 1.0, 5.6, hp=1500)
    put(out, rev(place(near, 38, 14), 'forest', .35, tail=.6), 1.9, .34)
    far = src('56779', .6, 6.8, hp=2400)
    put(out, rev(place(lev(far, -20), -55, 45), 'forest', .8, .7), .6, .5)
    mid = src('392635', 9.0, 4.0, hp=1900)
    put(out, rev(place(lev(mid, -20), -20, 25), 'forest', .6), 3.9, .34)
    return tame(fades(bell(out, 950, -6, .8), .4, .5), 4), 0.0


@sound('hills', 'waterfall_lake')
def waterfall_lake(rng, v):
    d = 10.3
    big = lev(wide('383732', .5, 25, d, rng, hp=45, lp=3200), -20)
    fall = lev(wide('406065', 1, 15.5, d, rng, hp=120, lp=5200), -20)
    fall = np.stack([fall[:, 0] * .75 + fall[:, 1] * .1, fall[:, 1] * 1.05], 1)       # a little to the right
    breathe = slow_noise(d, .9, rng, .8, 1.1)[:, None]
    f = rev((big * .8 + fall * .45) * breathe, 'valley', .35, .8)
    deep = lev(LP(turb(d, rng, f0=60, slope=2.2, gust=.4, rate=1.5), 140), -20) * .4
    shore = src('364694', 2.0, d, hp=160)
    shore2 = src('364694', 10.5, d, hp=160)
    s = np.stack([lev(limit(shore, 0, .5), -20), lev(limit(shore2, 0, .5), -20)], 1)
    s = s + s[:, ::-1] * .3
    lake = lev(wide('390287', 7, 22, d, rng, hp=200), -20)
    out = f * .5 + deep * .5 + s * .62 + lake * .22
    return tame(fades(out, .35, .45), 4), 0.0


@sound('hills', 'palace_water')
def palace_water(rng, v):
    """The camera leaves the fountains, glides over the lip of the great falls, and ends far out, where the whole wall of water can be heard."""
    d, lip = 4.4, 1.1
    jets = lev(drops(d, 1500, 'puddle', rng, near=1.2), -20)
    basin = src('364694', 2.0, d, hp=260)
    basin2 = src('364694', 10.5, d, hp=260)
    near = (jets + np.stack([lev(limit(basin, 0, .5), -23), lev(limit(basin2, 0, .5), -23)], 1)) * env(d, (0, 1), (.45, .85), (lip, .3), (1.6, .07), (d, .03), smooth=.1)[:, None]
    big = lev(wide('383732', 1.5, 24, d, rng, hp=45, lp=3600), -20)
    fall = lev(wide('406065', 1, 12.5, d, rng, hp=140, lp=7500), -20)
    wall = (big * .8 + fall * .6) * env(d, (0, .10), (.5, .26), (lip, 1), (1.45, .8), (2.1, .4), (d, .26), smooth=.14)[:, None]
    deep = lev(LP(turb(d, rng, f0=60, slope=2.2, gust=.4, rate=1.5), 140), -20) * env(d, (0, .1), (lip, .7), (2.1, .3), (d, .2), smooth=.14)[:, None]
    far = env(d, (0, .15), (lip, .3), (2.1, .6), (d, .6), smooth=.1)[:, None]
    dry = near * .5 + wall * 1.35 + deep * .7
    out = dry * (1 - .35 * far) + (rev(dry, 'valley', .6, 0) * far)[:N(d)]
    return tame(fades(out, .03, .8), 3), lip


@sound('hills', 'train_far')
def train_far(rng, v):
    d = 6.6
    dry = np.zeros(N(d), np.float32)
    at = [.52, 1.08, 1.68, 2.27, 2.86, 3.42, 4.0, 5.1, 6.18, 6.72, 7.25, 7.77]   # single chuffs in the real recording
    t, gap = .08, .335
    k = 0
    chuffs = []
    while t < d - .2:
        c = src('203175', at[k % len(at)] - .055, .34, hp=70, lp=5200)
        c = mul(c, env(.34, (0, 0), (.035, 1), (.10, .8), (.2, .28), (.34, 0)))
        body = BP(noise(N(.3), rng), 85, 420) * np.exp(-T(.3) / .055)
        c = pk(c) + .8 * fit(pk(body), .34)
        beat = (1.0, .74, .9, .7)[k % 4]                                   # four to a turn of the wheels, never equal
        put(dry, c, t, .5 * beat)
        put(dry, thump(.25, 95, 60, .03, .2, rng), t + .01, .20 * beat)
        chuffs.append(t)
        t += gap * rng.uniform(.985, 1.015)
        gap *= .985
        k += 1
    rail = np.zeros(N(d), np.float32)                                      # wheels over the joints of the bridge
    for b in np.arange(.2, d, .62):
        for q in (0, .085, .29, .375):
            put(rail, pk(src('176227', .30, .12, rate=.45, hp=100, lp=1500)) * .5 + fit(thump(.12, 160, 110, .02, .1, rng), .12), b + q, .10)
    rumble = lev(BP(noise(N(d), rng), 40, 220) * slow_noise(d, 8, rng, .4, 1), -36)
    loco = LP(dry, 3400, 1) + LP(rail, 1500, 1) + rumble
    out = place(loco, -22, 90)
    # whistle: a real locomotive, starts at exactly 1.0 s, and the mountains answer
    wl = 1.45
    head = src('9922', 4.62, .30, hp=250)
    body = src('9922', 6.6, wl, hp=250)
    w = np.concatenate([np.zeros(0, np.float32), body])
    w = mul(w, env(wl, (0, 0), (.02, .7), (.10, 1), (wl - .16, .95), (wl, 0)))
    bend = np.arange(len(w)) - 0.0
    scoop = np.cumsum(1 - .055 * np.exp(-T(wl) / .045) - .03 * np.clip((T(wl) - wl + .16) / .16, 0, 1) ** 2)
    w = warp(w, scoop[:len(bend)])
    w = LP(lev(w, -17), 4500, 5)
    put(out, place(w, -22, 60), 1.0, 1.35)
    out = rev(out, 'valley', .22)
    for delay, az, g, cut in ((1.72, 55, .50, 1700), (2.55, -70, .28, 1200), (3.5, 25, .16, 900)):
        e = LP(rev(LP(w, cut), 'valley', .8, .55, tail=1.6), cut * 1.2, 1)
        e = e * np.array([ortf(az)[0], ortf(az)[1]], np.float32)
        put(out, e, 1.0 + delay, g * 1.35)
        ch = LP(rev(LP(dry, cut * .6), 'valley', .8, .4), cut)
        put(out, ch * np.array([ortf(az)[0], ortf(az)[1]], np.float32), delay * .62, g * .5)
    air_ = lev(turb(d, rng, f0=240, slope=1.6, gust=.5, rate=.5), -39)
    return tame(fades(out + air_, .05, .8), 3), 1.0


# ---- kites and rotors

@sound('kites', 'kite_rush_1', 'kite_rush_2')
def kite_rush(rng, v):
    d, at = 2.3, (.95, 1.3)[v]
    L = d + .8
    cloth = np.zeros(N(L), np.float32)
    t, beat = 0.02, (13.0, 10.0)[v]
    flaps = [src('244976', .04, .3, hp=60, rate=1.15), src('244978', .06, .3, hp=60, rate=1.05), src('244979', .06, .34, hp=60), src('389170', .1, .36, hp=60)]
    while t < L - .3:                                                       # paper and cloth beating in the wind, never even
        f = fades(flaps[rng.integers(4)], .004, .08)
        g = rng.uniform(.4, 1)
        put(cloth, f, t, g * .6)
        s = src('382654', rng.uniform(14.3, 16.8), .07, hp=350)
        put(cloth, mul(s, env(.07, (0, 0), (.003, 1), (.02, .35), (.07, 0))), t + .035, g)
        t += rng.lognormal(0, .28) / beat
    crackle = src('382654', (14.2, 6.6)[v], 3.0, hp=250)
    crackle = np.pad(crackle, (0, N(L) - len(crackle)), mode='reflect') if len(crackle) < N(L) else crackle[:N(L)]
    cloth = lev(cloth, -17) + lev(crackle, -20) * .22
    tt = T(L)                                                               # the string sings: vortex tone that follows the wind
    g = slow_noise(L, 4, rng, .85, 1.12)
    f0 = (196, 147)[v]
    ph = 2 * np.pi * np.cumsum(f0 * g) / SR
    rough = 1 + .5 * LP(noise(len(tt), rng), 40) * 14
    string = sum(np.sin(ph * k + rng.uniform(0, 6)) / k ** 1.25 for k in range(1, 9)) * np.clip(rough, .2, 2) * slow_noise(L, 7, rng, .3, 1)
    string = lev(string.astype(np.float32), -20)
    rush = lev(turb(L, rng, f0=700, slope=1.0, gust=.5, rate=5)[:, 0], -20)
    sp, side = (17., 1.2), 1.1
    path = lambda s0, y, z: (lambda t: (sp[0] * (t - at) * (1 if v == 0 else -1) + s0, y + 0 * t, z + 1.2 * np.sin(5 * (t - at))))
    kw = dict(dur=d, ref=1.8, t_src=.4, ground=0)
    out = fly(cloth, path(0, side, .8), **kw) + fly(np.roll(cloth, 30011), path(2.6, 2.2, 1.6), **kw) * .7
    out += fly(string, path(-2, 1.4, .3), **kw) * .6 + fly(rush, path(-.5, 1.2, .4), **kw) * .34
    # the paper gate: a skin that bursts, then shreds rattling behind
    rip = src('272028', .35, .55, hp=120)
    rip = mul(rip, env(.55, (0, 0), (.004, 1), (.05, .7), (.16, .35), (.55, 0)))
    skin = modes(.3, (148, 236, 318, 402), (.12, .10, .08, .06), (1, .7, .5, .4), rng, hit=.001)
    snap = HP(noise(N(.09), rng), 700) * np.exp(-T(.09) / .009)
    put(out, place(pk(rip) * .55 + fit(skin, .55) * .32 + fit(pk(snap), .55) * .4, 0), at, 1.5)
    rattle = src('10425', 2.5, .7, hp=500)
    put(out, place(mul(pk(rattle), env(.7, (0, 0), (.08, .8), (.7, 0))), 30 if v == 0 else -30), at + .05, .28)
    return tame(fades(rev(out, 'yard', .2), .15, .35), 5), at


@sound('rotor', 'rotor_pass')
def rotor_pass(rng, v):
    d, at, speed, h = 4.3, 1.9, 38.0, 13.0
    L = d + 1.0
    # real machine hovering overhead: steady, so the flight path can be ours
    x = src('181071', 4.0, L, hp=28)
    y = src('43122', 9.0, L, hp=30)
    blade = 13.4                                                          # blade passes a second
    k = np.arange(1, int(L * blade))
    slap = np.zeros(N(L), np.float32)
    t = np.arange(N(.05)) / SR
    p = -np.exp(-((t - .008) / .0016) ** 2) + .7 * np.exp(-((t - .0125) / .003) ** 2)
    for q in k:
        put(slap, (p * rng.uniform(.8, 1.1)).astype(np.float32), q / blade + rng.normal(0, .0006), 1)
    wash = turb(L, rng, f0=500, slope=1.1, gust=.2, rate=4)[:, 0]
    ph = (T(L) * blade) % 1
    wash = wash * (.25 + 1.0 * np.exp(-((ph - .3) / .16) ** 2))
    whine = sum(a * np.sin(2 * np.pi * f * T(L) + 1.5 * np.cumsum(LP(noise(N(L), rng), 8)) * .02) for f, a in ((1860, 1), (3725, .5), (5210, .35)))
    path = lambda t: (speed * (t - at) * .9, speed * (t - at) * -.42 + 1.5, h + 0 * t)
    kw = dict(dur=d, ref=11.0, t_src=.6, ground=.5)
    body = lev(x, -20) * 1.0 + lev(y, -20) * .5 + lev(bell(slap, 60, 5, .8), -20) * .75 + lev(wash.astype(np.float32), -20) * .42
    out = fly(body, path, **kw) + fly(lev(whine.astype(np.float32), -20), path, **kw) * .05
    down = lev(HP(turb(d, rng, f0=800, slope=.9, gust=.5, rate=6), 200), -20)        # downwash on the ground just after
    out += down * env(d, (0, 0), (at - .1, .05), (at + .35, .4), (at + 1.2, .1), (d, 0), smooth=.1)[:, None] * .7
    return tame(fades(rev(out, 'valley', .12), .2, .7), 5), at


@sound('rotor', 'rotor_inside')
def rotor_inside(rng, v):
    d = 3.3
    x = np.stack([src('181071', 9.0, d, hp=26), src('181071', 14.0, d, hp=26)], 1)
    inside = LP(x, 1500, 1)
    blade = 13.4
    t = T(d)
    beat = np.zeros(N(d), np.float32)
    for k in range(int(d * blade) + 1):
        put(beat, thump(.075, 46, 30, .02, .09, rng) * np.hanning(N(.075)) ** .4, k / blade + rng.normal(0, .0008), rng.uniform(.85, 1.1))
    ph = (t * blade) % 1
    cabin = turb(d, rng, f0=330, slope=1.25, gust=.2, rate=3) * (.55 + .6 * np.exp(-((ph - .25) / .17) ** 2))[:, None]
    gear = sum(a * np.sin(2 * np.pi * f * t + .8 * np.sin(2 * np.pi * blade / 4 * t + q)) for q, (f, a) in enumerate(((612, .8), (1224, .45), (1838, .5), (2790, .22), (4110, .14))))
    gear = gear * (1 + .25 * np.sin(2 * np.pi * blade * t)) + BP(noise(len(t), rng), 550, 700) * .8
    rattle = src('117556', 1.0, d, hp=900, lp=6000)
    out = lev(HP(inside, 45), -20) * .9 + lev(cabin, -20) * .8 + (lev(beat, -20) * .5 + lev(gear.astype(np.float32), -20) * .11)[:, None]
    out[:, 1] += lev(rattle, -20) * .06
    return tame(fades(rev(out, 'desk', .2), .05, .2), 5), 0.0


# ---- play

@sound('play', 'bat_and_cheer')
def bat_and_cheer(rng, v):
    d, at = 3.0, .15
    out = bus(d)
    crack = modes(.22, (438, 1015, 1690, 2480, 3320, 4600), (.045, .055, .040, .030, .022, .015), (.8, 1, .75, .5, .32, .2), rng, hit=.00025)
    put(out, place(pk(crack), 0), at, .5)
    put(out, place(pk(src('406273', 0, .3, hp=120, rate=1.12)), 0), at, .55)
    put(out, place(pk(src('104002', .755, .25, hp=90, rate=1.3)), 0), at - .004, .30)
    put(out, place(thump(.12, 210, 130, .02, .07, rng), 0), at, .28)
    out = rev(out, 'yard', .16)
    for t, az, g in ((.235, 60, .10), (.41, -65, .055)):                        # the houses round the field
        put(out, place(LP(pk(crack), 2600), az), at + t, g)
    yay = src('139972', .05, 2.5, hp=200, lp=8500, rate=.93)
    yay2 = src('182571', .55, 2.5, hp=200, lp=8000)
    clap = src('199277', 3.2, 2.5, hp=300, lp=9000)
    rise = env(2.5, (0, 0), (.12, .35), (.38, 1), (1.4, .9), (2.5, .25), smooth=.05)
    crowd = place(mul(lev(yay, -20), rise), -28, 16) + place(mul(lev(yay2, -20), rise), 34, 20) * .8 + place(mul(lev(clap, -22), env(2.5, (0, 0), (.6, .3), (1.1, 1), (2.5, .5))), 10, 18) * .7
    put(out, rev(crowd, 'yard', .35), .46, .62)
    amb = lev(turb(d, rng, f0=220, slope=1.6), -46)
    return limit(fades(out + amb, .01, .45), 1, .75), at


@sound('play', 'pen_stroke_1', 'pen_stroke_2', 'pen_stroke_3')
def pen_stroke(rng, v):
    ln = (.42, .75, .28)[v]
    d = ln + .22
    t = T(ln)
    s = t / ln
    speed = np.sin(np.pi * s ** (.75, 1.1, .6)[v]) ** .6 * (1 + .1 * slow_noise(ln, 9, rng, -1, 1))
    pos = np.cumsum(speed) / SR * (.26, .22, .34)[v]                       # metres of paper
    # steel nib on heavy paper: it catches on fibres, so many tiny plucks; faster hand, denser and brighter
    fib = np.interp(pos, np.arange(0, 1, .00004), np.convolve(noise(25000, rng), [.25, .5, .25], 'same'))
    fib = np.maximum(np.diff(fib, prepend=fib[0]), 0) ** 3.2
    pl = fftconvolve(fib, modes(.012, (1850, 3150, 4700, 7300), (.006, .005, .004, .003), (.8, 1, .7, .4), rng, hit=.00005))[:len(t)]
    scratch = lev(pl.astype(np.float32), -20)
    grain = lev(BP(noise(len(t), rng), 900, 7500) * (speed * (.5 + .5 * slow_noise(ln, 60, rng))).astype(np.float32), -20)
    table = lev(BP(noise(len(t), rng), 120, 420) * speed.astype(np.float32) * slow_noise(ln, 30, rng, .3, 1), -20)
    a, b = [(.50, .42), (12.2, .8), (4.82, .3)][v]
    real = src('46624', a, ln, hp=250, lp=12000)
    mark = src('46629', (.17, .98, 2.05)[v], min(ln, .4), hp=200)
    mark = warp(mark, np.linspace(0, len(mark) - 1, len(t)))
    line = scratch * .95 + grain * .13 + table * .20 + lev(real, -20) * .85 + lev(mark, -20) * .22
    line = mul(line, (speed * .9 + .1).astype(np.float32))
    out = np.zeros((N(d), 2), np.float32)
    x = np.linspace(-32, 34, 9)
    for k in range(8):                                                       # the nib travels left to right
        c = np.clip(1 - np.abs(s * 7 - k), 0, 1).astype(np.float32)
        put(out, place(line * c, (x[k] + x[k + 1]) / 2), .035)
    tap = modes(.08, (260, 610, 1450, 3900), (.035, .03, .02, .012), (.6, .6, .7, .5), rng, hit=.0002)
    put(out, place(pk(tap), -32), .03, .10)
    put(out, place(pk(HP(tap, 900)), 34), .035 + ln - .01, .035)
    return fades(rev(out, 'desk', .22), .004, .08), .03


# ---- cuts

@sound('cuts', 'swoosh_1', 'swoosh_2', 'swoosh_3', 'swoosh_4')
def swoosh(rng, v):
    d = (.75, 1.0, 1.25, 1.35)[v]
    pkt = (.52, .74, .95, 1.02)[v]
    out = bus(d)
    e = env(d, (0, 0), (pkt * .45, .10), (pkt * .8, .5), (pkt, 1), (pkt + (d - pkt) * .4, .28), (d, 0), smooth=.03) ** 1.25
    a = turb(d, rng, f0=(300, 190, 420, 150)[v], slope=(1.5, 1.7, 1.35, 1.9)[v], gust=.2, rate=6)
    # dark air: a hollow that opens towards the peak and closes after it
    shut, open_ = LP(a, 260), LP(a, 2400, 1)
    out += lev(shut * (1 - e[:, None]) + open_ * e[:, None], -20) * e[:, None] * 1.6
    i, t0, r = [('351416', 2.2, .62), ('389170', .02, .42), ('60002', 0, .30), ('351416', 5.45, .40)][v]
    x = src(i, t0, d, rate=r, hp=45, lp=(1500, 2600, 2200, 800)[v])
    x = fades(x, .03, .05)
    x = fades(shift(x, pkt - int(np.argmax(uniform_filter1d(np.abs(x), N(.04)))) / SR), .03, .05)
    x = mul(x, env(d, (0, 0), (pkt * .5, .5), (pkt, 1), (d, 0)))
    sweep = np.linspace(-55, 55, 7) * (1 if v % 2 == 0 else -1)
    s = np.linspace(0, 6, N(d))
    for k in range(7):
        put(out, place(lev(x, (-25, -20, -20, -25)[v]) * np.clip(1 - np.abs(s - k), 0, 1).astype(np.float32), sweep[k]), 0, .9)
    f = np.interp(T(d), (0, pkt, d), ((38, 66, 40), (34, 54, 33), (40, 74, 44), (30, 48, 28))[v])
    out += (np.sin(2 * np.pi * np.cumsum(f) / SR) * e ** 1.3 * (.10, .12, .07, .15)[v]).astype(np.float32)[:, None]
    return fades(rev(out, 'temple', .10), .02, .12), pkt


@sound('cuts', 'sub_drop_1', 'sub_drop_2')
def sub_drop(rng, v):
    d = (2.6, 3.6)[v]
    t = T(d)
    f = (29 + 55 * np.exp(-t / .42)) if v == 0 else (26 + 37 * np.exp(-t / .95))
    ph = 2 * np.pi * np.cumsum(f) / SR
    a = np.clip(t / (.012, .06)[v], 0, 1) * np.exp(-t / (.75, 1.25)[v])
    y = np.sin(ph) + .16 * np.sin(2 * ph + .4) * np.exp(-t / .5) + .07 * np.sin(3 * ph) * np.exp(-t / .3)
    y = np.tanh(y * 1.15) * a
    skin = pk(src('405705', .03, .6, rate=.55, hp=28, lp=300))                # a real soft hit gives it a front edge
    y = y.astype(np.float32)
    out = np.stack([y, y], 1)
    put(out, place(skin, 0), .0, (.42, .15)[v])
    thun = src('397952', .55, d, rate=.5, hp=25, lp=140)
    out += mul(np.stack([thun, np.roll(thun, 1900)], 1), (a * .22).astype(np.float32))
    return fades(LP(out, 900), .002, .5), .02 if v == 0 else .06


@sound('cuts', 'impact_1', 'impact_2')
def impact(rng, v):
    d, at = (5.6, 6.6)[v], .04
    out = bus(d)
    put(out, place(thump(1.8, (92, 70)[v], (38, 30)[v], .09, (1.5, 2.0)[v], rng, .4), 0), at, .85)
    drum = src('405705', .03, .9, rate=(.62, .45)[v], hp=28, lp=900)
    put(out, place(drum, 0), at - .004, .6)
    ex = src('251759', .08, 2.4, rate=(.55, .42)[v], hp=35, lp=(2600, 1700)[v])
    ex = mul(ex, env(2.4, (0, 0), (.012, .8), (.09, 1), (.5, .4), (2.4, 0)))
    put(out, np.stack([ex, warp(ex, np.arange(len(ex)) * .985)], 1), at, .5)
    if v == 0:
        door = src('406197', .27, 1.8, rate=.5, hp=40, lp=1500)
        put(out, place(mul(door, env(1.8, (0, 1), (.4, .5), (1.8, 0))), 12), at, .35)
    else:
        gong = fades(src('235459', 7.52, 4.6, rate=.8, hp=35, lp=1400), .001, 1.8)
        put(out, place(gong, -10), at, .20)
        logs = src('133889', .30, .5, rate=.5, hp=35, lp=900)
        put(out, place(fades(logs, .001, .25), 14), at, .35)
    out = rev(out, 'temple', (.36, .5)[v])
    return tame(fades(out, .003, 1.2), 2), at


@sound('cuts', 'riser_short', 'riser_long')
def riser(rng, v):
    d = (2.5, 5.0)[v]
    s = T(d) / d
    up = (s ** 2.6).astype(np.float32)
    # real cymbal roll that grows; real cellos trembling, bent slowly upwards; wind that opens
    cym = src('375519', .2, 3.7, hp=250)
    m = len(cym)
    cy = np.stack([warp(cym, np.linspace(0, m - 1, N(d))), warp(np.roll(cym, 0), np.clip(np.linspace(0, m - 1, N(d)) - 900, 0, None))], 1)
    raw = src('372862', .4, 5.6, hp=90, norm=False)
    out = lev(cy * up[:, None], -20) * .75
    for semis, az, g in ((-7, -45, .8), (0, 40, .7), (-12, 0, .8), (5, -15, .35)):       # D and A around the recording's F
        rate0 = 2 ** ((semis + (-3 if semis != 5 else -1)) / 12)
        glide = rate0 * 2 ** (np.interp(s, (0, .55, 1), (0, .6, 3.2)) / 12)
        pos = np.cumsum(glide)
        pos = np.abs((pos + rng.integers(0, 9000)) % (2 * (len(raw) - 9)) - (len(raw) - 9))
        c = warp(raw, pos)
        out += place(lev(LP(c, 5200) * up ** .8, -20), az) * g * .55
    w = turb(d, rng, f0=500, slope=1.1, gust=.45, rate=2.5)
    wind = LP(w, 380) * (1 - up[:, None]) + LP(w, 6500, 1) * up[:, None]
    out += lev(wind * up[:, None], -20) * .8
    leaves = src('371719', 2, d, hp=1200)
    out += lev(place(leaves * up ** 1.5, 20), -20) * .2
    f = np.interp(s, (0, 1), (36, 73.4))
    trem = 1 + .35 * np.sin(2 * np.pi * np.cumsum(np.interp(s, (0, 1), (4, 13))) / SR)
    out += (np.sin(2 * np.pi * np.cumsum(f) / SR) * trem * up * .12).astype(np.float32)[:, None]
    out = rev(out, 'hall', .25)
    return fades(tame(out, 2), .05, .006), d


# what happens, and what it is made of: R mostly recordings, B mostly built from physics, M both in equal parts
NOTES = {
    'dusk_terrace': ('M', 'steady bed; three crickets, left, right and far right'),
    'telescope_turn': ('M', 'the closing click; the turn starts at 0.05'),
    'star_glint_1': ('M', 'the glint, notes D and A'),
    'star_glint_2': ('M', 'the glint, after small sparks that gather from 0.0'),
    'lamps_on': ('M', 'left lamp; switch at 0.05, right lamp at 0.16'),
    'engine_start': ('M', 'the engine catches; starter from 0.08, top of the rev at 2.1, idle from 3.1'),
    'pull_away': ('M', 'tyre chirp; the engine takes the load just before it'),
    'slide_bend': ('M', 'nearest to the ear, right to left; the tyres cry from 0.26 to 1.8'),
    'pass_wet_1': ('M', 'nearest to the ear (1.5 m, 90 km/h), left to right'),
    'pass_wet_2': ('M', 'nearest to the ear, then away into the distance on the right'),
    'pass_forest': ('M', 'nearest to the ear (5 m, 110 km/h), left to right'),
    'cabin_fast': ('M', 'gear change begins; the pull is back at 1.97'),
    'engine_off': ('M', 'ignition off; engine still at 1.4, ticks from 1.6'),
    'rain_street': ('M', 'steady bed'),
    'rain_cloth': ('M', 'steady bed'),
    'thunder_far': ('R', 'first swell; second swell at 2.5'),
    'market_night': ('R', 'bicycle bell; pan hisses at 1.75, cups at 1.35, 3.95, 5.6, 7.9, three-wheeler nearest at 6.5'),
    'dawn_hills': ('R', 'steady bed; nearest bird from 1.9'),
    'waterfall_lake': ('R', 'steady bed; small waves about every 1.5 s'),
    'palace_water': ('M', 'over the lip of the falls; fountains before it, the whole wall of water after it'),
    'train_far': ('M', 'whistle starts; answers at 2.72, 3.55 and 4.5'),
    'kite_rush_1': ('M', 'through the paper gate, left to right'),
    'kite_rush_2': ('M', 'through the paper gate, right to left'),
    'rotor_pass': ('M', 'overhead, left to right'),
    'rotor_inside': ('M', 'steady bed'),
    'bat_and_cheer': ('M', 'bat meets ball; the crowd answers from 0.5'),
    'pen_stroke_1': ('M', 'nib touches the paper; line of 0.42 s'),
    'pen_stroke_2': ('M', 'nib touches the paper; line of 0.75 s'),
    'pen_stroke_3': ('M', 'nib touches the paper; line of 0.28 s'),
    'swoosh_1': ('M', 'peak'), 'swoosh_2': ('M', 'peak'), 'swoosh_3': ('M', 'peak'), 'swoosh_4': ('M', 'peak, the darkest'),
    'sub_drop_1': ('B', 'starts at once, 84 down to 29 Hz'),
    'sub_drop_2': ('B', 'swells in, 63 down to 26 Hz, longer'),
    'impact_1': ('M', 'hit'), 'impact_2': ('M', 'hit, lower and longer, with a gong inside'),
    'riser_short': ('M', 'ends abruptly: put the cut here'), 'riser_long': ('M', 'ends abruptly: put the cut here'),
}
NOTES.update({f'big_lamp_{k}': ('M', 'clunk, then the hum') for k in range(1, 10)})


def table(info):
    kind = {'R': 'recordings', 'B': 'built', 'M': 'both'}
    out = ['# Sound effects', '',
           'Every file is in `film/out/sound/effects/`: WAV, 48 kHz, 24 bit, stereo, highest peak at -3 dBFS.', '',
           'Rebuild with `python -I film/sound/effects.py` (about a minute). It fetches missing recordings itself.',
           'Add a part or a file name to build less, for example `effects.py rain thunder_far`. `--list` shows the names.',
           'The seeds are fixed, so the result is always the same.', '',
           '## Files', '',
           '- **Sync** is the moment (in seconds) to put on the picture. Each file has a little air around it.',
           '- **Loudness** is the average over the whole file. **Loudest** is the strongest 0.4 seconds. Both in LUFS.',
           '- All files peak at the same level, not at the same loudness. Set the balance in the mix.', '',
           '| File | Length (s) | Sync (s) | What happens at the sync point, and other moments | Loudness | Loudest | Made from |',
           '|---|---|---|---|---|---|---|']
    for n in SOUNDS:
        i, (k, what) = info[n], NOTES[n]
        s = '-' if what.startswith('steady') else f"{i['sync']:.2f}"
        out.append(f"| {n}.wav | {i['length']:.2f} | {s} | {what} | {i['lufs']:.1f} | {i['max']:.1f} | {kind[k]} |")
    used = {}
    for n in SOUNDS:
        for u in info[n]['used']:
            used.setdefault(u, []).append(n)
    out += ['', '## Recordings and licences', '',
            'All recordings come from one place: **FSD50K**, an open research collection of sounds from Freesound.', '',
            '- Collection: https://zenodo.org/records/4060432 (DOI 10.5281/zenodo.4060432)',
            '- Files were fetched one by one from this copy, no account needed: https://huggingface.co/datasets/Fhrozen/FSD50k',
            '- The collection lists a licence for every clip (`metadata/dev_clips_info_FSD50K.json` and `eval_clips_info_FSD50K.json`).',
            '  Only clips marked **CC0 1.0** (http://creativecommons.org/publicdomain/zero/1.0/) are used. CC0 asks for no credit.',
            '- Clips whose notes say they were cut from someone else\'s video were left out.',
            '- Not required, but kind: the author of the two crowd clips 267250 and 267251 asks for the credit "BerlinGameScene.com".', '',
            'Address of a file: `' + FSD_URL.format('<folder>', '<id>') + '`', '',
            '| Id | Folder | Title | Author | Licence | Used in |', '|---|---|---|---|---|---|']
    for u in sorted(used, key=int):
        sp, title, who = SAMPLES[u]
        names = ', '.join(used[u]) if len(used[u]) < 6 else ', '.join(used[u][:4]) + f' and {len(used[u]) - 4} more'
        out.append(f'| {u} | {sp} | {title} | {who} | CC0 1.0 | {names} |')
    (HERE / 'EFFECTS.md').write_text('\n'.join(out) + '\n', encoding='utf8', newline='\n')


# ---------------------------------------------------------------- output

def finish(x):
    x = np.asarray(x, np.float32)
    x = sosfiltfilt(butter(1, 16, 'high', fs=SR, output='sos'), x, axis=0).astype(np.float32)
    x = fades(x, .0015, .004)
    over = max(np.abs(resample_poly(x[:, c], 4, 1)).max() for c in (0, 1))       # peaks between samples count too
    return x * (dB(-3) / over)


def loudness(x):
    """ITU BS.1770 loudness (LUFS) without gating, and the loudest 0.4 s."""
    k = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    k = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], k, axis=0)
    p = (k ** 2).sum(1)
    w = uniform_filter1d(p, min(len(p), N(.4)))
    return -.691 + 10 * np.log10(p.mean() + 1e-12), -.691 + 10 * np.log10(w.max() + 1e-12)


def main(argv):
    parts = {}
    for name, (part, _, _) in SOUNDS.items():
        parts.setdefault(part, []).append(name)
    if '--list' in argv:
        for p, names in parts.items():
            print(f'{p:8s}', ' '.join(names))
        return
    want = [n for n in SOUNDS if not argv or n in argv or SOUNDS[n][0] in argv]
    unknown = [a for a in argv if a not in SOUNDS and a not in parts]
    if unknown:
        sys.exit(f'not known: {unknown}; try --list')
    FX.mkdir(parents=True, exist_ok=True)
    fetch(SAMPLES)
    log = TMP / 'effects.json'
    info = json.loads(log.read_text()) if log.exists() else {}
    t0 = time.time()
    for name in want:
        t1 = time.time()
        _, fn, v = SOUNDS[name]
        USED.clear()
        x, sync = fn(np.random.default_rng(zlib.crc32(name.encode())), v)
        x = finish(x)
        sf.write(str(FX / f'{name}.wav'), x, SR, subtype='PCM_24')
        lu, mx = loudness(x)
        info[name] = dict(length=len(x) / SR, sync=sync, lufs=lu, max=mx, used=sorted(USED, key=int))
        print(f'{name:16s} {len(x)/SR:5.2f} s  sync {sync:4.2f}  {lu:6.1f} LUFS  max {mx:6.1f}  ({time.time()-t1:.1f} s)', flush=True)
    log.write_text(json.dumps(info, indent=1))
    if all('used' in info.get(n, {}) for n in SOUNDS):
        table(info)
    print(f'{len(want)} files in {time.time()-t0:.0f} s')


if __name__ == '__main__':
    main(sys.argv[1:])
