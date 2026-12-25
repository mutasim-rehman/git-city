"""The finishing room: turns takes, score and effects into the finished film. How to use it: film/FINISHING.md

  python film/finish.py proof                      small fast film to judge the rhythm
  python film/finish.py master [--clean] [--4k]    the finished film
  python film/finish.py mix                        the sound alone
  python film/finish.py thumbs                     three pictures for the video page
  python film/finish.py card [--still a.jpg ...]   the text cards on still pictures
  python film/finish.py all                        all of the above and the check, in one folder
  python film/finish.py testtakes [--4k]           takes made from stills, to try the tools
Options: --cut other.json   --into v07 (add to a folder that exists)
"""
import argparse, glob, json, math, os, shutil, subprocess, sys, time
import numpy as np

FILM = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
OUT, TAKES, STILLS = FILM + "/out", FILM + "/out/takes", FILM + "/out/stills"
TMP = OUT + "/tmp"
os.makedirs(TMP, exist_ok=True)
os.environ["TEMP"] = os.environ["TMP"] = TMP  # nothing goes to drive C:
import cv2, av
import soundfile as sf
from scipy import ndimage, signal

RATE = 48000
TITLE, ARTIST = "Northstar", "Mutasim ur Rehman"
CREAM = (0xF4, 0xE8, 0xCF)
QUIET = getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0) | getattr(subprocess, "CREATE_NO_WINDOW", 0)
CARD_LINES = ("EVERY CITY HAS A STORY.", "EVERY ROAD LEADS SOMEWHERE.", "THE WORLD IS YOURS TO DISCOVER.")


def find_ffmpeg():
    if os.environ.get("FILM_FFMPEG"): return os.environ["FILM_FFMPEG"]
    if shutil.which("ffmpeg"): return "ffmpeg"
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()
FFMPEG = find_ffmpeg()


class Stop(Exception):
    """A plain sentence for the person at the desk."""


def ffmpeg(*args):
    p = subprocess.run([FFMPEG, "-hide_banner", "-nostdin", "-y", *map(str, args)], capture_output=True, text=True, encoding="utf8", errors="replace", creationflags=QUIET)
    if p.returncode: raise Stop("ffmpeg failed: " + p.stderr[-1500:])
    return p.stderr


# ---------------------------------------------------------------- the cut list

def load_cut(path, strict=True):
    """Reads the cut list and names everything that is wrong with it at once."""
    with open(path, encoding="utf8") as f: cut = json.load(f)
    bad, at = [], 0
    if cut["fps"] != 30: bad.append("fps must be 30")
    for i, s in enumerate(cut["shots"]):
        if s["start"] != at: bad.append(f"shot {i + 1} ({s['take']}) starts at {s['start']}, the shot before it ends at {at}")
        if s["frames"] < 1: bad.append(f"shot {i + 1} ({s['take']}) has no frames")
        s.setdefault("from", 0); s.setdefault("in", 0); s.setdefault("out", 0)
        at = s["start"] + s["frames"]
    if at != cut["frames"]: bad.append(f"the shots end at {at}, the film has {cut['frames']} frames")
    for c in cut.setdefault("cards", []):
        c.setdefault("x", 0.5); c.setdefault("y", 0.8); c.setdefault("size", 44)
        if c["start"] < 0 or c["start"] + c["frames"] > cut["frames"]: bad.append(f"card '{c['text']}' runs outside the film")
        if c["frames"] < 40: bad.append(f"card '{c['text']}' is on for {c['frames']} frames, it needs 40 or more")
        try: Card(c, 1080, cut["picture"])
        except Stop as e: bad.append(str(e))
    if len(cut["cards"]) > cut.get("most_cards", 3): bad.append("more cards than the cut list allows")
    for t in cut.setdefault("thumbs", []): t.setdefault("x", 0.5); t.setdefault("bars", False)
    sound = cut.setdefault("sound", {}); sound.setdefault("score", None); sound.setdefault("effects", [])
    for e in sound["effects"]:
        for k, v in dict(gain=0, pan=0, to=None, out=0.2, duck=0, **{"from": 0, "in": 0.01}).items(): e.setdefault(k, v)
        if not 0 <= e["at"] < cut["frames"] / 30: bad.append(f"effect {e['file']} at {e['at']} s is outside the film")
    if bad and strict: raise Stop("The cut list has mistakes:\n  " + "\n  ".join(bad))
    return cut


def take_path(name, big=False): return f"{TAKES}/{name}{'-4k' if big else ''}.mkv"


def take_length(path):
    with av.open(path) as c: return sum(1 for p in c.demux(video=0) if p.size)


# ---------------------------------------------------------------- colour

def to_linear(v): return np.where(v <= 0.04045, v / 12.92, ((np.maximum(v, 0) + 0.055) / 1.055) ** 2.4)
def to_screen(v): return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - 0.055)


def yuv_to_rgb(y, u, v):
    """Ten bits, video range, bt709 to 0..1."""
    y = (y.astype(np.float32) - 64) / 876; u = (u.astype(np.float32) - 512) / 896; v = (v.astype(np.float32) - 512) / 896
    return np.stack([y + 1.5748 * v, y - 0.187324 * u - 0.468124 * v, y + 1.8556 * u], -1)


def rgb_to_yuv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return [np.clip(np.rint(p), 4, 1019).astype(np.uint16) for p in (64 + 876 * y, 512 + 896 * (b - y) / 1.8556, 512 + 896 * (r - y) / 1.5748)]


def blue_noise(n=64, sigma=1.5):
    """Void and cluster: a tile where near neighbours never look alike. The eye does not see it, and it breaks up steps."""
    d = np.minimum(np.arange(n), n - np.arange(n)); g = np.exp(-(d[:, None] ** 2 + d[None] ** 2) / (2 * sigma * sigma))
    rng = np.random.default_rng(7); on = np.zeros((n, n), bool); on.flat[rng.choice(n * n, n * n // 10, replace=False)] = True
    field = np.real(np.fft.ifft2(np.fft.fft2(on) * np.fft.fft2(g)))
    move = lambda i: np.roll(g, (i // n, i % n), (0, 1))
    while True:
        a = int(np.argmax(np.where(on, field, -1e9))); on.flat[a] = False; field -= move(a)
        b = int(np.argmin(np.where(on, 1e9, field))); on.flat[b] = True; field += move(b)
        if a == b: break
    rank = np.zeros((n, n), int); left, back = on.copy(), field.copy()
    for k in range(int(on.sum()) - 1, -1, -1):
        a = int(np.argmax(np.where(left, back, -1e9))); left.flat[a] = False; back -= move(a); rank.flat[a] = k
    for k in range(int(on.sum()), n * n):
        b = int(np.argmin(np.where(on, 1e9, field))); on.flat[b] = True; field += move(b); rank.flat[b] = k
    return rank


class Eight:
    """Ten bits 4:4:4 to eight bits 4:2:0, placed between pure black bars. The mean of every area stays exact."""
    def __init__(self, w, h, pw, ph):
        rank = blue_noise(); self.w, self.h, self.pw, self.ph, self.top = w, h, pw, ph, (h - ph) // 2
        self.left = (w - pw) // 2
        wide = lambda lev: np.tile((rank * lev // rank.size).astype(np.uint16), (ph // 64 + 2, pw // 64 + 2))
        self.fine, self.coarse = wide(4), wide(32)
        self.frame = np.empty((h * 3 // 2, w), np.uint8)

    def __call__(self, n, y, u, v):
        # The noise tile moves to a new place in every frame, so no pattern stands on the glass.
        dx, dy = int(n * 0.7548776662 * 64) % 64, int(n * 0.5698402910 * 64) % 64
        w, h, pw, ph, top, left, f = self.w, self.h, self.pw, self.ph, self.top, self.left, self.frame
        f[:h] = 16; f[h:] = 128
        f[top:top + ph, left:left + pw] = np.clip((y + self.fine[dy:dy + ph, dx:dx + pw]) >> 2, 1, 254)
        half = f[h:].reshape(2, h // 2, w // 2)
        for k, c in enumerate((u, v)):
            c = c[0::2] + c[1::2]  # rows in pairs; columns 1 2 1 around every second pixel, where H.264 expects the colour
            left_side = np.concatenate([c[:, :1], c[:, 1:-1:2]], 1)
            s = left_side + 2 * c[:, 0::2] + c[:, 1::2]
            m = self.coarse[17 * k:, 31 * k:]
            half[k, top // 2:(top + ph) // 2, left // 2:(left + pw) // 2] = np.clip((s + m[dy:dy + ph // 2, dx:dx + pw // 2]) >> 5, 1, 254)
        return f


# ---------------------------------------------------------------- the text cards

_type = {}
def typeface(weight):
    """Outlines, widths and kerning of Fraunces in one weight."""
    if weight in _type: return _type[weight]
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    f = instancer.instantiateVariableFont(TTFont(FILM + "/type/Fraunces-variable.woff2"), {"wght": weight})
    f.flavor = None; path = f"{TMP}/fraunces-{weight}.ttf"; f.save(path)
    names, widths, em = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm
    pairs = []
    gpos = f["GPOS"].table; use = {i for r in gpos.FeatureList.FeatureRecord if r.FeatureTag == "kern" for i in r.Feature.LookupListIndex}
    for i in sorted(use):
        for t in gpos.LookupList.Lookup[i].SubTable: pairs.append(t.ExtSubTable if t.LookupType == 9 else t)
    def kern(a, b):
        for t in pairs:
            if t.LookupType != 2 or a not in t.Coverage.glyphs: continue
            if t.Format == 1:
                for r in t.PairSet[t.Coverage.glyphs.index(a)].PairValueRecord:
                    if r.SecondGlyph == b: return (getattr(r.Value1, "XAdvance", 0) or 0) / em
            else:
                r = t.Class1Record[t.ClassDef1.classDefs.get(a, 0)].Class2Record[t.ClassDef2.classDefs.get(b, 0)]
                return (getattr(r.Value1, "XAdvance", 0) or 0) / em
        return 0
    from fontTools.pens.boundsPen import BoundsPen
    pen = BoundsPen(f.getGlyphSet()); f.getGlyphSet()["H"].draw(pen)
    _type[weight] = dict(path=path, adv=lambda c: widths[names[ord(c)]][0] / em, kern=lambda a, b: kern(names[ord(a)], names[ord(b)]), cap=pen.bounds[3] / em)
    return _type[weight]


def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)


class Card:
    """One line of text that arrives like windows lighting up: every letter comes from soft and dim to sharp in half a second."""
    FINE = 8                        # letters are drawn 8 times larger, so slow movement has no steps
    LETTER, SPREAD, LEAVE = 15, 9, 14  # frames: one letter, first to last start, fade at the end
    TRACK, GROW = 0.20, 0.018       # letter spacing in em, and how much it grows while the card is on

    def __init__(self, spec, height, picture):
        k = height / 1080; self.spec, self.k = spec, k
        self.size = spec["size"] * k; self.weight = spec.get("weight", 560); self.shade = spec.get("shade")
        self.pw, self.ph = round(picture[0] * k), round(picture[1] * k)
        t = self.type = typeface(self.weight); text = spec["text"]
        self.base, x = [], 0.0
        for i, c in enumerate(text):
            if i: x += t["kern"](text[i - 1], c)
            self.base.append(x); x += t["adv"](c)
        self.base, self.wide = np.array(self.base), x
        n = len(text) - 1; full = (self.wide + n * (self.TRACK + self.GROW)) * self.size
        self.cx, self.cy = spec["x"] * self.pw, spec["y"] * self.ph
        cap = t["cap"] * self.size; self.box = (self.cx - full / 2, self.cy - cap / 2, self.cx + full / 2, self.cy + cap / 2)
        mx, my = 0.05 * self.pw, 0.05 * self.ph
        if self.box[0] < mx or self.box[2] > self.pw - mx or self.box[1] < my or self.box[3] > self.ph - my:
            raise Stop(f"card '{text}' leaves the safe area (it is {full / k:.0f} pixels wide)")
        # Mostly by chance (always the same chance), a little left to right. A strict order would look like typing.
        chance = np.random.default_rng(sum(map(ord, text))).random(n + 1)
        order = np.argsort(np.argsort(0.3 * np.arange(n + 1) / max(n, 1) + 0.7 * chance)) / max(n, 1)
        self.delay = order * self.SPREAD; self.glyphs = {}
        pad = math.ceil(3.2 * self.size); self.x0, self.y0 = max(0, int(self.box[0]) - pad), max(0, int(self.box[1]) - pad)
        self.x1, self.y1 = min(self.pw, int(self.box[2]) + pad), min(self.ph, int(self.box[3]) + pad)

    def glyph(self, c):
        if c not in self.glyphs:
            from PIL import Image, ImageDraw, ImageFont
            q = self.FINE; font = ImageFont.truetype(self.type["path"], round(self.size * q), layout_engine=ImageFont.Layout.BASIC)
            self.edge = math.ceil(self.size * 0.6); w = math.ceil(self.type["adv"](c) * self.size) + 2 * self.edge; h = math.ceil(self.size * 2)
            im = Image.new("L", (w * q, h * q)); ImageDraw.Draw(im).text((self.edge * q, math.ceil(self.size * 1.35) * q), c, 255, font, anchor="ls")
            self.glyphs[c] = np.asarray(im, np.float32) / 255
        return self.glyphs[c]

    def letters(self, t):
        """How much of every pixel is letter, 0 to 1, at frame t of the card."""
        H, W = self.y1 - self.y0, self.x1 - self.x0; m = np.zeros((H, W), np.float32); life = self.spec["frames"]
        away = 1 - ease((t - (life - self.LEAVE)) / self.LEAVE)
        if away <= 0: return m
        track = self.TRACK + self.GROW * t / life; n = len(self.base)
        xs = self.cx + (self.base + np.arange(n) * track - (self.wide + (n - 1) * track) / 2) * self.size
        base = self.cy + self.type["cap"] * self.size / 2; q = self.FINE
        for c, x, d in zip(self.spec["text"], xs, self.delay):
            u = (t + 1 - d) / self.LETTER
            if c == " " or u <= 0: continue
            u = min(u, 1); g = self.glyph(c); ox, oy = x - self.edge - self.x0, base - math.ceil(self.size * 1.35) - self.y0
            ix, iy = math.floor(ox), math.floor(oy); h, w = g.shape[0] // q, g.shape[1] // q
            big = cv2.warpAffine(g, np.float32([[1, 0, (ox - ix) * q], [0, 1, (oy - iy) * q]]), (g.shape[1], g.shape[0]), flags=cv2.INTER_LINEAR)
            small = cv2.resize(big, (w, h), interpolation=cv2.INTER_AREA); soft = 0.13 * self.size * (1 - u) ** 1.6
            if soft > 0.12: small = cv2.GaussianBlur(small, (0, 0), soft, borderType=cv2.BORDER_CONSTANT)
            a, b = max(0, iy), max(0, ix); e, f = min(H, iy + h), min(W, ix + w)
            if e > a and f > b: m[a:e, b:f] = np.maximum(m[a:e, b:f], small[a - iy:e - iy, b - ix:f - ix] * float(ease(u)))
        return m * float(away)

    def dark(self, m):
        """The soft shadow behind the letters, 0 to 1: a close one for the edges, a wide one so it has no outline."""
        close = cv2.GaussianBlur(m, (0, 0), 0.17 * self.size)
        s = cv2.resize(m, (max(1, m.shape[1] // 4), max(1, m.shape[0] // 4)), interpolation=cv2.INTER_AREA)
        wide = cv2.resize(cv2.GaussianBlur(s, (0, 0), 0.8 * self.size / 4, borderType=cv2.BORDER_CONSTANT), (m.shape[1], m.shape[0]), interpolation=cv2.INTER_CUBIC)
        return 1 - np.exp(-(2.6 * close + 2.4 * np.maximum(wide, 0)))

    def look(self, pictures):
        """Picks the weakest shadow that gives the letters 3.2 to 1 against the brightest part behind them."""
        if self.shade is not None: return self.shade
        x0, y0, x1, y1 = (int(v) for v in self.box); worst = 0
        for y, u, v in pictures:
            lum = to_linear(np.clip((cv2.resize(y[y0:y1, x0:x1], None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA).astype(np.float32) - 64) / 876, 0, 1))
            worst = max(worst, float(np.percentile(cv2.GaussianBlur(lum.astype(np.float32), (0, 0), max(0.1, self.size / 22)), 96)))
        cream = float(to_linear(np.array([c / 255 for c in CREAM])) @ [0.2126, 0.7152, 0.0722])
        want = (cream + 0.05) / 3.2 - 0.05; self.shade = float(np.clip((1 - want / max(worst, 1e-6)) / 0.82, 0.45, 0.85)); self.behind = worst
        return self.shade

    def draw(self, t, y, u, v):
        """Lays the card over the picture in linear light. Pixels it does not reach stay as they are."""
        m = self.letters(t)
        if not m.any(): return y, u, v
        d = self.dark(m) * self.look([(y, u, v)]); area = (slice(self.y0, self.y1), slice(self.x0, self.x1))
        rgb = to_linear(np.clip(yuv_to_rgb(y[area], u[area], v[area]), 0, 1)); ink = to_linear(np.array(CREAM, np.float32) / 255)
        rgb = rgb * (1 - d[..., None]); rgb += (ink - rgb) * m[..., None]
        new = rgb_to_yuv(to_screen(rgb)); touched = (d > 0.002) | (m > 0.002); out = []
        for p, q in zip((y, u, v), new): p = p.copy(); p[area] = np.where(touched, q, p[area]); out.append(p)
        return out


# ---------------------------------------------------------------- pictures, frame by frame

def planes(frame):
    if frame.format.name != "yuv444p10le": frame = frame.reformat(format="yuv444p10le")
    return [np.frombuffer(p, np.uint16).reshape(frame.height, p.line_size // 2)[:, :frame.width] for p in frame.planes]


def take_frames(path, first, count):
    """Frames of a take by their number. Time stamps are not used: Matroska rounds them to a millisecond.
    A 4K take that is two rows short (1606, a rounding slip of the first ones) gets its first and last row twice."""
    with av.open(path) as c:
        s = c.streams.video[0]; s.thread_type = "AUTO"; s.thread_count = 6 if s.height > 804 else 0
        for i, f in enumerate(c.decode(s)):
            if i >= first + count: return
            if i >= first: yield [np.pad(p, ((1, 1), (0, 0)), mode="edge") for p in planes(f)] if f.height == 1606 else planes(f)


def still_planes(path, w, h):
    im = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_COLOR)
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA if im.shape[1] > w else cv2.INTER_CUBIC)
    return rgb_to_yuv(im[..., ::-1].astype(np.float32) / 255)


def slate(name, w, h):
    im = np.full((h, w, 3), (44, 32, 26), np.uint8); size = w / 480
    (tw, th), _ = cv2.getTextSize(name, cv2.FONT_HERSHEY_SIMPLEX, size, 2)
    cv2.putText(im, name, ((w - tw) // 2, (h + th) // 2), cv2.FONT_HERSHEY_SIMPLEX, size, (150, 140, 130), 2, cv2.LINE_AA)
    return rgb_to_yuv(im[..., ::-1].astype(np.float32) / 255)


def shot_frames(shot, w, h, big, loose):
    """The frames of one shot. `loose` (the proof) accepts missing or short takes, the master does not."""
    path, n = take_path(shot["take"], big), 0
    if os.path.exists(path):
        last = None
        for p in take_frames(path, shot["from"], shot["frames"]):
            if p[0].shape != (h, w): p = [cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA) for q in p] if loose else p
            last = p; n += 1; yield p, ""
        if n == shot["frames"]: return
        if last is not None:
            for _ in range(shot["frames"] - n): yield last, "TAKE TOO SHORT"
            return
    still = f"{STILLS}/{shot['take']}.jpg"
    p, note = (still_planes(still, w, h), "STILL") if os.path.exists(still) else (slate(shot["take"], w, h), "NO TAKE")
    for _ in range(shot["frames"]): yield p, note


def fade(shot, i, p):
    """Fade from and to black, in linear light, only where the cut list asks for it."""
    a = 1.0
    if shot["in"] and i < shot["in"]: a = min(a, float(ease((i + 1) / (shot["in"] + 1))))
    if shot["out"] and i >= shot["frames"] - shot["out"]: a = min(a, float(ease((shot["frames"] - 1 - i) / shot["out"])))
    return p if a == 1 else rgb_to_yuv(to_screen(to_linear(np.clip(yuv_to_rgb(*p), 0, 1)) * a))


def need_takes(cut, big):
    bad = []
    for name in dict.fromkeys(s["take"] for s in cut["shots"]):
        path = take_path(name, big)
        if not os.path.exists(path): bad.append(f"{path} is missing"); continue
        with av.open(path) as c: v = c.streams.video[0]; size, form = (v.width, v.height), v.format.name
        want = tuple(v * (2 if big else 1) for v in cut["picture"])
        if size != want and size != (3840, 1606): bad.append(f"{name} is {size[0]} x {size[1]}, not {want[0]} x {want[1]}")
        if form != "yuv444p10le": bad.append(f"{name} is {form}, not yuv444p10le")
        n = take_length(path)
        for s in cut["shots"]:
            if s["take"] == name and s["from"] + s["frames"] > n: bad.append(f"{name} has {n} frames, the cut wants {s['from'] + s['frames']}")
    if bad: raise Stop("The takes are not ready:\n  " + "\n  ".join(bad))


def set_shades(cards, cut, w, h, big, loose):
    """Looks at the pictures behind every card first, so its shadow has one fixed strength and never pumps."""
    for c in cards:
        if c.shade is not None: continue
        seen = []; a, b = c.spec["start"], c.spec["start"] + c.spec["frames"]
        for s in cut["shots"]:
            lo, hi = max(a, s["start"]), min(b, s["start"] + s["frames"])
            if lo >= hi: continue
            part = dict(s, **{"from": s["from"] + lo - s["start"], "frames": hi - lo})
            seen += [[q.copy() for q in p] for i, (p, _) in enumerate(shot_frames(part, w, h, big, loose)) if i % 12 == 0 or i == hi - lo - 1]
        c.look(seen); print(f"  card '{c.spec['text']}': shadow {c.shade:.2f}, brightest part behind it {c.behind:.2f}")


def picture(cut, out, cards=True, big=False, proof=False):
    """Writes the picture without sound."""
    k = 0.5 if proof else 2 if big else 1
    w, h = (round(v * k) for v in cut["size"]); pw, ph = (round(v * k) for v in cut["picture"])
    if not proof: need_takes(cut, big)
    lines = [Card(c, h, cut["picture"]) for c in cut["cards"]] if cards else []
    set_shades(lines, cut, pw, ph, big, proof)
    keys = ",".join(f"{n / 30:.5f}" for n in sorted({*range(0, cut["frames"], 60), *(s["start"] for s in cut["shots"])}))
    code = ["-preset", "veryfast", "-crf", "22"] if proof else ["-preset", "slow", "-crf", "17" if big else "16", "-x264-params", "keyint=60:aq-mode=3:aq-strength=1.3:trellis=0:deadzone-inter=6:deadzone-intra=6:deblock=-1,-1:bframes=2:b-pyramid=none:pbratio=1.0" + (":rc-lookahead=30:threads=8" if big else "")]
    # Few B frames: each one rounds up a little, and with many the picture grew half a step brighter within two seconds.
    # Strong aq and small dead zones keep the dither alive in smooth skies, where the encoder would iron it out into steps.
    bar = (h - ph) // 2
    # The rows where picture meets bar get finer coding, so nothing rings into the black.
    vf = "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709" + ("" if proof else "".join(f",addroi=x=0:y={y}:w=iw:h=16:qoffset=-0.6" for y in (bar // 16 * 16, (bar + ph) // 16 * 16)))
    log = open(out + ".log", "w+b")
    enc = subprocess.Popen([FFMPEG, "-hide_banner", "-nostdin", "-y", "-loglevel", "warning", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{w}x{h}", "-r", "30", "-i", "-", "-vf", vf, "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", *code, "-force_key_frames", keys,
        "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-fps_mode", "cfr", "-map_metadata", "-1", "-fflags", "+bitexact", "-f", "mp4", out], stdin=subprocess.PIPE, stderr=log, creationflags=QUIET)
    eight, n, began, gaps = Eight(w, h, pw, ph), 0, time.time(), {}
    try:
        for s in cut["shots"]:
            for i, (p, note) in enumerate(shot_frames(s, pw, ph, big, proof)):
                p = fade(s, i, p)
                for c in lines:
                    t = n - c.spec["start"]
                    if 0 <= t < c.spec["frames"]: p = c.draw(t, *p)
                f = eight(n, *p)
                if proof:
                    if note: gaps[s["take"]] = note
                    put = lambda text, x: cv2.putText(f[:h], text, (x, h - bar // 2 + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, 170, 1, cv2.LINE_AA)
                    put(f"{n:03d}   {n / 30:05.2f} s", 24); put(f"{s['take']}  +{s['from'] + i}  {note}", 240)
                enc.stdin.write(f.tobytes()); n += 1
                if n % 150 == 0: print(f"  {n} of {cut['frames']} frames, {n / (time.time() - began):.0f} a second", flush=True)
    except (BrokenPipeError, OSError): pass
    enc.stdin.close(); code = enc.wait(); log.seek(0); said = log.read().decode("utf8", "replace"); log.close(); os.remove(out + ".log")
    if code or n != cut["frames"]: raise Stop(f"the encoder stopped after {n} frames: {said[-1500:]}")
    for name, note in gaps.items(): print(f"  {name}: {note.lower()}")


# ---------------------------------------------------------------- sound

def db(v): return 10 ** (np.asarray(v, float) / 20)
def find_sound(name):
    for f in (name, f"{FILM}/{name}", f"{FILM}/../{name}", f"{OUT}/sound/effects/{name}", f"{OUT}/sound/score/{name}", f"{OUT}/sound/{name}"):
        if os.path.isfile(f): return f


def read_sound(path):
    x, r = sf.read(path, dtype="float64", always_2d=True)
    if r != RATE: g = math.gcd(r, RATE); x = signal.resample_poly(x, RATE // g, r // g, axis=0)
    return x[:, :2]


def place(e, x, total):
    """Cuts, fades and pans one effect and puts it on its sample."""
    a = round(e["from"] * RATE); b = len(x) if e["to"] is None else round(e["to"] * RATE); x = x[a:b].copy()
    start = round(e["at"] * RATE); x = x[:total - start]; n = len(x)
    if not n: raise Stop(f"effect {e['file']}: nothing is left between from and to")
    i, o = (min(n, round(e[k] * RATE)) for k in ("in", "out"))
    if i: x[:i] *= (0.5 - 0.5 * np.cos(np.pi * (np.arange(i) + 0.5) / i))[:, None]
    if o: x[n - o:] *= (0.5 + 0.5 * np.cos(np.pi * (np.arange(o) + 0.5) / o))[:, None]
    # Equal power: the energy stays the same wherever the sound sits. Two numbers make it travel, a car going by for example.
    pan = np.clip(np.linspace(*e["pan"], n) if isinstance(e["pan"], list) else np.full(n, float(e["pan"])), -1, 1)
    if x.shape[1] == 1: q = (pan + 1) * np.pi / 4; x = np.stack([x[:, 0] * np.cos(q), x[:, 0] * np.sin(q)], 1)
    else:
        q = np.abs(pan) * np.pi / 2; l, r = x[:, 0], x[:, 1]
        x = np.stack([np.where(pan > 0, l * np.cos(q), l + np.where(pan < 0, r * np.sin(q), 0)), np.where(pan < 0, r * np.cos(q), r + np.where(pan > 0, l * np.sin(q), 0))], 1)
    out = np.zeros((total, 2)); out[start:start + n] = x * db(e["gain"]); return out


def follow(level, up, down, step):
    """Smooths a curve with one speed for going up and one for coming down, both in seconds."""
    a, b, y, out = math.exp(-step / up), math.exp(-step / down), float(level[0]), np.empty(len(level))
    for i, v in enumerate(level.tolist()): k = a if v > y else b; y = v + (y - v) * k; out[i] = y
    return out


def stretch(curve, step, total): return np.interp(np.arange(total), (np.arange(len(curve)) + 0.5) * step, curve)


def gather(cut, loose):
    total = round(cut["frames"] / 30 * RATE); bus = np.zeros((total, 2)); lost = []; duck = np.zeros(total); s = cut["sound"]; step = 480
    for e in s["effects"]:
        f = find_sound(e["file"])
        if not f: lost.append(e["file"]); continue
        x = place(e, read_sound(f), total); bus += x
        if e["duck"]:
            level = np.sqrt((x ** 2).mean(1).reshape(-1, step).mean(1)); level = np.clip(level / (0.25 * level.max() + 1e-12), 0, 1)
            level = follow(ndimage.maximum_filter1d(level, 9), 0.03, 0.25, step / RATE); duck = np.maximum(duck, stretch(level, step, total) * abs(e["duck"]))
    if s["score"]:
        f = find_sound(s["score"]["file"])
        if not f: lost.append(s["score"]["file"])
        else:
            x = read_sound(f)[:total]; x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
            if len(x) < total: print(f"  the score is {len(x) / RATE:.3f} s long, silence fills the rest"); x = np.pad(x, ((0, total - len(x)), (0, 0)))
            gain = np.full(total, float(s["score"].get("gain", 0)))
            if s["score"].get("moves"): t, g = zip(*s["score"]["moves"]); gain += np.interp(np.arange(total) / RATE, t, g)
            bus += x * db(gain - duck)[:, None]
    if lost:
        if not loose: raise Stop("Sound files are missing:\n  " + "\n  ".join(lost))
        print("  left out, no file yet: " + ", ".join(lost))
    bus = signal.sosfiltfilt(signal.butter(1, 12, "highpass", fs=RATE, output="sos"), bus, axis=0)
    i, o = 240, 3840  # 5 ms and 80 ms, so the film starts and ends on true zero
    bus[:i] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(i) / i))[:, None]; bus[-o:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(1, o + 1) / o))[:, None]
    return bus


def glue(x):
    """Bus compressor: 1.6 to 1, soft knee. It hears less of the bass, so a kick does not pull the melody down."""
    step = 32; ear = signal.sosfilt(signal.butter(1, 120, "highpass", fs=RATE, output="sos"), x, axis=0)
    power = follow((ear ** 2).max(1).reshape(-1, step).mean(1), 0.02, 0.2, step / RATE); over = 10 * np.log10(power + 1e-12) + 15
    knee = 8; over = np.where(over < -knee / 2, 0, np.where(over > knee / 2, over, (over + knee / 2) ** 2 / (2 * knee)))
    cut = over * (1 - 1 / 1.6); return x * db(-stretch(cut, step, len(x)))[:, None], float(cut.max())


def limit(x, ceiling):
    """True-peak limiter: sees peaks between the samples (4 times oversampled) and starts to lean 4 ms before them."""
    step, reach = 16, 12; peak = np.zeros(len(x) // step)
    for c in (0, 1): peak = np.maximum(peak, np.abs(signal.resample_poly(x[:, c], 4, 1)).reshape(-1, 4 * step).max(1))
    need = np.minimum(0, 20 * np.log10(db(ceiling) / np.maximum(peak, 1e-9)))
    held = ndimage.minimum_filter1d(need, 2 * reach + 3); back = -follow(-held, 1e-6, 0.12, step / RATE)
    win = np.hanning(2 * reach + 3)[1:-1]; smooth = np.minimum(0, ndimage.convolve1d(back, win / win.sum(), mode="nearest"))
    return x * db(stretch(smooth, step, len(x)))[:, None], float(-smooth.min())


def loudness(path):
    """Loudness, range and true peak as ffmpeg measures them."""
    said = ffmpeg("-i", path, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"); said = said[said.rindex("Summary:"):]
    pick = lambda key: float(said.split(key)[1].split()[0]); peak = said[said.index("True peak"):].split("Peak:")[1].split()[0]
    return dict(lufs=pick("I:"), range=pick("LRA:"), peak=float(peak))


AAC = ["-c:a", "aac", "-b:a", "320k", "-ar", str(RATE), "-ac", "2"]
def mix(cut, out, quick=False, loose=False):
    """Makes the 24 bit WAV. The numbers are met on the sound after the AAC encoder, which is what people will hear."""
    target, top = -14.0, -1.1
    bus = gather(cut, loose)
    if np.abs(bus).max() < 1e-5: print("  there is no sound yet, the film is silent"); sf.write(out, bus, RATE, "PCM_24"); return None
    probe = f"{TMP}/mix-{os.getpid()}"; sf.write(probe + ".wav", bus.astype(np.float32), RATE, "FLOAT")
    raw = loudness(probe + ".wav")["lufs"]; bus, squeezed = glue(bus * db(-16 - raw))
    gain, ceiling = 1.0, -1.4
    for turn in range(3 if quick else 14):
        y, held = limit(bus * db(gain), ceiling); sf.write(out, y, RATE, "PCM_24")
        if quick: heard = loudness(out)
        else: ffmpeg("-i", out, *AAC, "-fflags", "+bitexact", probe + ".m4a"); heard = loudness(probe + ".m4a")
        off = target - heard["lufs"]
        if abs(off) <= 0.1 and heard["peak"] <= top: break
        if heard["peak"] > top: ceiling -= heard["peak"] - top + 0.05
        gain += off
    for f in (probe + ".wav", probe + ".m4a"):
        if os.path.exists(f): os.remove(f)
    print(f"  sound: {heard['lufs']:.1f} LUFS, true peak {heard['peak']:.1f} dBTP, range {heard['range']:.1f} LU, after {turn + 1} rounds. Compressor at most {squeezed:.1f} dB, limiter at most {held:.1f} dB")
    if held > 6: print("  NOTE: the limiter works hard. One effect or one hit in the score is too loud, turn it down in the cut list")
    if not quick and (abs(target - heard["lufs"]) > 0.5 or heard["peak"] > -1.0): raise Stop("the sound does not reach -14 LUFS under -1 dBTP. Lower the loudest hits in the cut list")
    return heard


def join(video, sound, out):
    ffmpeg("-i", video, "-i", sound, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", *AAC, "-map_metadata", "-1", "-map_chapters", "-1", "-fflags", "+bitexact", "-metadata", "title=" + TITLE, "-metadata", "artist=" + ARTIST, "-movflags", "+faststart", out)
    os.remove(video)


# ---------------------------------------------------------------- the jobs

def new_folder(into=None):
    base = OUT + "/versions"; os.makedirs(base, exist_ok=True)
    if into:
        if not os.path.isdir(f"{base}/{into}"): raise Stop(f"{base}/{into} does not exist")
        return f"{base}/{into}"
    n = max([int(os.path.basename(d)[1:]) for d in glob.glob(base + "/v*") if os.path.basename(d)[1:].isdigit()], default=0) + 1
    while True:
        try: os.mkdir(f"{base}/v{n:02d}"); return f"{base}/v{n:02d}"
        except FileExistsError: n += 1


def fresh(path):
    if os.path.exists(path): raise Stop(f"{path} is there already, and nothing gets written over")
    return path


def job_proof(cut, folder, _):
    out = fresh(folder + "/proof.mp4"); wav = f"{TMP}/proof-{os.getpid()}.wav"; mix(cut, wav, quick=True, loose=True)
    picture(cut, out + ".part", proof=True); join(out + ".part", wav, out); os.remove(wav); return out


def the_mix(cut, folder):
    wav = folder + "/northstar-mix.wav"
    if not os.path.exists(wav): mix(cut, wav)
    return wav


def job_mix(cut, folder, _): fresh(folder + "/northstar-mix.wav"); return the_mix(cut, folder)


def job_master(cut, folder, a):
    out = fresh(f"{folder}/northstar{'-4k' if a.big else ''}{'-clean' if a.clean else ''}.mp4")
    if a.clean:
        for s in cut["shots"]: s["take"] = s.get("clean", s["take"])
    need_takes(cut, a.big); wav = the_mix(cut, folder)
    picture(cut, out + ".part", cards=not a.clean, big=a.big); join(out + ".part", wav, out)
    m = loudness(out); print(f"  measured on the MP4: {m['lufs']:.1f} LUFS, true peak {m['peak']:.1f} dBTP, {os.path.getsize(out) / 1e6:.1f} MB")
    if abs(m["lufs"] + 14) > 0.5 or m["peak"] > -1: raise Stop("the sound on the MP4 is off target")
    return out


def job_thumbs(cut, folder, _):
    """Fills 1920 x 1080: black bars would waste a quarter of a small picture. `bars: true` keeps them, `x` moves the crop."""
    made = []
    for t in cut["thumbs"]:
        big = os.path.exists(take_path(t["take"], True)); path = take_path(t["take"], big)
        if not os.path.exists(path): raise Stop(f"thumb {t['name']}: {path} is missing")
        got = [[q.copy() for q in p] for p in take_frames(path, t["frame"], 1)]
        if not got: raise Stop(f"thumb {t['name']}: the take has no frame {t['frame']}")
        rgb = np.clip(yuv_to_rgb(*got[0]), 0, 1).astype(np.float32); h, w = rgb.shape[:2]
        if t["bars"]:
            small = cv2.resize(rgb, (1920, 804), interpolation=cv2.INTER_AREA) if big else rgb; full = np.zeros((1080, 1920, 3), np.float32); full[138:942] = small
        else:
            cw = round(h * 16 / 9); x = round((w - cw) * t["x"]); full = cv2.resize(rgb[:, x:x + cw], (1920, 1080), interpolation=cv2.INTER_AREA if big else cv2.INTER_LANCZOS4)
        out = fresh(f"{folder}/{t['name']}.png"); im = np.clip(np.rint(full * 255), 0, 255).astype(np.uint8)
        from PIL import Image
        Image.fromarray(im).save(out); Image.fromarray(im).save(out[:-4] + ".jpg", quality=94, subsampling=0); made.append(out)
        if not big and not t["bars"]: print(f"  {t['name']}: enlarged 1.34 times, a -4k take of {t['take']} would be sharper")
    return "\n".join(made)


def job_card(cut, folder, a):
    from PIL import Image
    pw, ph = cut["picture"]; made = []
    for path in a.still or [STILLS + "/s-city-star.jpg", STILLS + "/s-viaduct.jpg"]:
        for i, spec in enumerate(cut["cards"]):
            p = still_planes(path, pw, ph); c = Card(spec, 1080, cut["picture"]); c.look([p]); name = f"{folder}/card-{i + 1}-{os.path.splitext(os.path.basename(path))[0]}"
            for tag, t in (("", spec["frames"] // 2 + 2), *((f"-arrive-{t:02d}", t) for t in ((4, 9, 14) if a.steps else ()))):
                rgb = np.clip(np.rint(np.clip(yuv_to_rgb(*c.draw(t, *p)), 0, 1) * 255), 0, 255).astype(np.uint8); out = fresh(name + tag + ".png"); Image.fromarray(rgb).save(out); made.append(out)
            print(f"  {os.path.basename(name)}: shadow {c.shade:.2f}")
    return "\n".join(made)


def job_testtakes(cut, folder, a):
    """Takes made from stills: slow moves, one true ten bit dusk sky, one with rain, one with a post going by."""
    k = 2 if a.big else 1; W, H = 1920 * k, 804 * k; rng = np.random.default_rng(3); made = set()
    for j, s in enumerate(cut["shots"]):
        name = s["take"]
        if not name.startswith("test-") or name in made: continue
        made.add(name); out = take_path(name, a.big)
        if os.path.exists(out): continue
        n = max(x["from"] + x["frames"] for x in cut["shots"] if x["take"] == name) + 6; still = f"{STILLS}/{name[5:].split('.')[0]}.jpg"
        enc = subprocess.Popen([FFMPEG, "-hide_banner", "-nostdin", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "yuv444p10le", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-vf", "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", out], stdin=subprocess.PIPE, creationflags=QUIET)
        im = None if name == "test-dusk" else cv2.imdecode(np.fromfile(still, np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255
        x, y = np.meshgrid(np.linspace(0, 1, W, dtype=np.float32), np.linspace(0, 1, H, dtype=np.float32))
        for i in range(n):
            if im is None:
                g = np.clip(y + 0.02 * np.sin(3 * x) - 0.0006 * i, 0, 1)[..., None]; rgb = np.float32([.035, .05, .11]) * (1 - g) + np.float32([.20, .11, .13]) * g ** 1.5
            else:
                way = (-1) ** j; z = W / 960 * (1.06 + 0.0009 * i * (1 if j % 3 else 0)); dx, dy = way * 0.45 * k * i, (0.12 * k * i if j % 2 else 0)
                rgb = cv2.warpAffine(im, np.float32([[z, 0, W / 2 - 480 * z + dx], [0, z, H / 2 - 201 * z + dy]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
                if name == "test-s-rain":
                    for _ in range(350): px, py = rng.integers(0, W), rng.integers(0, H); cv2.line(rgb, (int(px), int(py)), (int(px) + 5 * k, int(py) + 45 * k), (.55, .6, .7), k, cv2.LINE_AA)
                if name == "test-s-viaduct": px = -300 * k + 115 * k * (i - 20); cv2.rectangle(rgb, (px, 0), (px + 170 * k, H), (.1, .08, .09), -1)
            enc.stdin.write(b"".join(p.tobytes() for p in rgb_to_yuv(np.clip(rgb, 0, 1))))
        enc.stdin.close()
        if enc.wait(): raise Stop("could not write " + out)
        print("  " + out, flush=True)
    return f"{len(made)} takes"


JOBS = dict(proof=job_proof, master=job_master, mix=job_mix, thumbs=job_thumbs, card=job_card)


def one_at_a_time():
    """Only one run at a time: the laptop has little free memory. Windows lets go of the lock when the program ends."""
    global _lock
    _lock = open(TMP + "/finish.lock", "a+")
    if os.name == "nt":
        import msvcrt
        try: _lock.seek(0); msvcrt.locking(_lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError: raise Stop("another run of finish.py is still working, wait for it")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("job", choices=[*JOBS, "all", "testtakes"]); p.add_argument("--cut", default=FILM + "/cut.json"); p.add_argument("--into")
    p.add_argument("--clean", action="store_true"); p.add_argument("--4k", dest="big", action="store_true"); p.add_argument("--still", action="append"); p.add_argument("--steps", action="store_true")
    a = p.parse_args(); one_at_a_time(); cut = load_cut(a.cut)
    if a.job == "testtakes": print(job_testtakes(cut, None, a)); return
    if a.job in ("master", "all"): need_takes(cut, a.big)  # say so before a folder is made
    folder = new_folder(a.into)
    if not os.path.exists(folder + "/cut.json"): shutil.copyfile(a.cut, folder + "/cut.json")  # what the film was made from
    def go(job, **more):
        t = time.time(); print(job + "".join(" " + k for k, on in more.items() if on), flush=True); out = JOBS[job](cut, folder, argparse.Namespace(**{**vars(a), **more})); print(f"{out}\n  took {time.time() - t:.0f} s", flush=True); return out
    if a.job != "all": go(a.job); return
    go("proof"); go("mix"); film = go("master", clean=False); go("master", clean=True); go("thumbs"); go("card")
    raise SystemExit(subprocess.run([sys.executable, FILM + "/check.py", film, "--sheets"]).returncode)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    try: main()
    except Stop as e: print("STOPPED: " + str(e)); raise SystemExit(1)
