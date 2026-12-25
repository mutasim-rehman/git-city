"""Proves that a film or a take is clean. How to read the answer: film/FINISHING.md

  python film/check.py film/out/versions/v07/northstar.mp4 [--sheets] [--cut other.json]
  python film/check.py film/out/takes/s01.mkv [more takes ...] [--sheets]
  python film/check.py --selftest       breaks a clean clip on purpose and shows that every fault is found
FAIL is certain and must be mended. LOOK names frames that a person should see. The program ends with 1 if anything fails.
"""
import argparse, json, os, struct, subprocess, sys, time
import numpy as np
from finish import FILM, OUT, TAKES, TMP, RATE, FFMPEG, QUIET, Stop, Card, load_cut, loudness, take_path, take_frames, rgb_to_yuv, yuv_to_rgb
import cv2, av
from scipy import signal

SW, GX, GY = 480, 16, 8  # width for differences, tiles across and down


class Report:
    def __init__(self): self.lines, self.failed, self.looks = [], 0, 0
    def say(self, text=""): print(text, flush=True); self.lines.append(text)
    def row(self, ok, name, value, look=False):
        mark = "ok  " if ok else "LOOK" if look else "FAIL"; self.failed += not ok and not look; self.looks += not ok and look
        self.say(f"  {mark}  {name:<22}{value}")


# ---------------------------------------------------------------- what the file says about itself

def boxes(path):
    out = []
    with open(path, "rb") as f:
        while (head := f.read(8)) and len(head) == 8:
            size, name = struct.unpack(">I4s", head); used = 8
            if size == 1: size = struct.unpack(">Q", f.read(8))[0]; used = 16
            out.append(name.decode("latin1"))
            if size == 0: break
            f.seek(size - used, 1)
    return out


def check_file(r, path, film, cut):
    with av.open(path) as c:
        v = c.streams.video[0]; cc = v.codec_context; pts = sorted(p.pts for p in c.demux(v) if p.size); base = float(v.time_base); tags = dict(c.metadata)
        size, form, profile = (v.width, v.height), v.format.name, str(cc.profile)
        colour = tuple(int(getattr(cc, k)) for k in ("color_range", "colorspace", "color_primaries", "color_trc"))
    n = len(pts); gaps = np.diff(np.array(pts) * base); r.say("File")
    if film:
        tall = 2160 if size[1] == 2160 else 1080
        r.row(n == cut["frames"], "frames", n)
        r.row(abs(gaps - 1 / 30).max() < 1e-5, "frame rate", f"30 a second, constant" if abs(gaps - 1 / 30).max() < 1e-5 else f"steps from {gaps.min():.4f} to {gaps.max():.4f} s")
        with av.open(path) as c: long = float(c.duration / av.time_base)
        r.row(abs(long - cut["frames"] / 30) < 0.0015, "length", f"{long:.3f} s")
        r.row(size == (tall * 16 // 9, tall), "size", f"{size[0]} x {size[1]}"); r.row(form == "yuv420p" and profile.startswith("High") and "4:" not in profile, "pixels", f"{form}, {profile}")
        top = boxes(path); r.row(top.index("moov") < top.index("mdat"), "starts on the web", "index in front" if top.index("moov") < top.index("mdat") else "index at the end")
        extra = {k: x for k, x in tags.items() if k not in ("title", "artist", "major_brand", "minor_version", "compatible_brands")}
        r.row(tags.get("title") == "Northstar" and tags.get("artist") == "Mutasim ur Rehman" and not extra, "names in the file", ", ".join(f"{k}: {x}" for k, x in tags.items() if k in ("title", "artist")) + (f", and also {extra}" if extra else ", nothing else"))
    else:
        r.row(True, "frames", n); r.row(abs(gaps - 1 / 30).max() < 0.0011, "frame rate", f"30 a second" if abs(gaps - 1 / 30).max() < 0.0011 else f"steps from {gaps.min():.4f} to {gaps.max():.4f} s")
        r.row(size in ((1920, 804), (3840, 1608)), "size", f"{size[0]} x {size[1]}"); r.row(form == "yuv444p10le", "pixels", f"{form}, {profile}")
    # Matroska takes carry only the matrix, the other two tags are not always written.
    good = colour == (1, 1, 1, 1) if film else colour[0] == 1 and colour[1] == 1 and all(k in (1, 2) for k in colour[2:])
    r.row(good, "colour tags", "bt709, video range" if good else f"range, matrix, primaries, curve = {colour}")
    return n


def check_sound(r, path, cut):
    r.say("Sound")
    with av.open(path) as c:
        if not c.streams.audio: r.row(False, "sound", "none"); return
        a = c.streams.audio[0]; kind = f"{a.codec_context.name}, {a.rate} Hz, {a.layout.name}"; rate = (a.bit_rate or 0) / 1000; long = float(a.duration * a.time_base)
        r.row(a.codec_context.name == "aac" and a.rate == RATE and a.layout.name == "stereo", "format", f"{kind}, {rate:.0f} kbit/s")
        first = float(a.start_time * a.time_base)
    raw = subprocess.run([FFMPEG, "-v", "error", "-nostdin", "-i", path, "-map", "0:a:0", "-f", "f32le", "-"], capture_output=True, creationflags=QUIET).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2); want = cut["frames"] / 30
    r.row(abs(long - want) < 0.0015 and abs(first) < 1e-6, "length", f"{long:.3f} s, starts at {first:.3f} s"); x = x[:round(want * RATE)]
    m = loudness(path); r.row(abs(m["lufs"] + 14) <= 0.5, "loudness", f"{m['lufs']:.1f} LUFS, range {m['range']:.1f} LU"); r.row(m["peak"] <= -1.0, "true peak", f"{m['peak']:.1f} dBTP")
    full = np.abs(x).max(1) >= 0.999; r.row(not full.any(), "clipping", "none" if not full.any() else f"{int(full.sum())} samples, first at {np.argmax(full) / RATE:.3f} s")
    step = 480; level = 20 * np.log10(np.sqrt((x[:len(x) // step * step].reshape(-1, step, 2) ** 2).mean((1, 2))) + 1e-9); low = level < -60; holes, i = [], 0
    while i < len(low):
        if low[i]:
            j = i
            while j < len(low) and low[j]: j += 1
            a, b = i * step / RATE, j * step / RATE
            if b - a > 0.15 and a > 0.3 and b < want - 0.5 and not any(q[0] - 0.05 <= a and b <= q[1] + 0.05 for q in cut["sound"].get("quiet", [])): holes.append(f"{a:.2f} to {b:.2f} s")
            i = j
        else: i += 1
    r.row(not holes, "silence", "none that is not planned" if not holes else ", ".join(holes), look=True)
    edge = lambda y: 20 * np.log10(np.abs(y).max() + 1e-9); a, b = edge(x[:48]), edge(x[-48:]); r.row(a < -50 and b < -50, "first and last 1 ms", f"{a:.0f} and {b:.0f} dB, no click" if max(a, b) < -50 else f"{a:.0f} and {b:.0f} dB, this clicks")
    sides = 20 * np.log10(np.sqrt((x ** 2).mean(0)) + 1e-9); r.row(abs(sides[0] - sides[1]) < 3, "left and right", f"{sides[0]:.1f} and {sides[1]:.1f} dB", look=True)


# ---------------------------------------------------------------- one walk through all frames

def walk(path, film, r, sheets=None):
    """Decodes once and keeps only what the tests need."""
    d = dict(mean=[], dev=[], d1=[0.0], d2=[0.0], tile=[], shake=[], bar=0); old, mids, sheet = [], [], []
    plain = last = None; clahe = cv2.createCLAHE(3.0, (8, 4)); n = 0; pages = 0
    def page():
        nonlocal pages
        w, h = 640, sheet[0].shape[0]; im = np.zeros((5 * h, 6 * w, 3), np.uint8)
        for i, s in enumerate(sheet): im[i // 6 * h:i // 6 * h + h, i % 6 * w:i % 6 * w + w] = s
        cv2.imwrite(f"{sheets}/frames-{pages * 30:03d}-{pages * 30 + len(sheet) - 1:03d}.jpg", im, [cv2.IMWRITE_JPEG_QUALITY, 88]); pages += 1; sheet.clear()
    with av.open(path) as c:
        s = c.streams.video[0]; s.thread_type = "AUTO"; s.thread_count = 6
        for f in c.decode(s):
            p = f.planes[0]; ten = "10" in f.format.name
            y = np.frombuffer(p, np.uint16 if ten else np.uint8).reshape(f.height, -1)[:, :f.width]; top = 0
            if film:
                top = (f.height - round(f.width * 804 / 1920)) // 2
                bars = np.concatenate([y[:top:2, ::2], y[f.height - top::2, ::2]]); d["bar"] = max(d["bar"], int(np.abs(bars.astype(np.int16) - 16).max())); y = y[top:f.height - top]
            y = np.ascontiguousarray(y); h = round(SW * y.shape[0] / y.shape[1])
            small = cv2.resize(y, (SW, h), interpolation=cv2.INTER_AREA).astype(np.float32) if not ten else cv2.resize(y.astype(np.float32), (SW, h), interpolation=cv2.INTER_AREA) / 4
            d["mean"].append(float(small.mean()) - 16); d["dev"].append(float(small.std())); d["tile"].append(cv2.resize(small, (GX, GY), interpolation=cv2.INTER_AREA))
            if old: d["d1"].append(float(np.abs(small - old[-1]).mean()))
            if len(old) > 1: d["d2"].append(float(np.abs(small - old[-2]).mean()))
            old = (old + [small])[-2:]
            mid = cv2.resize(y, (960, 2 * h), interpolation=cv2.INTER_AREA); mid = (mid >> 2).astype(np.uint8) if ten else mid
            plain, last = last, mid; mids = (mids + [clahe.apply(mid)])[-3:]
            if len(mids) == 3: d["shake"].append(bend(*mids, plain))
            if sheets:
                w, H = 640, round(640 * f.height / f.width); im = f.reformat(w, H, "bgr24").to_ndarray(); cut_off = round(top * 640 / f.width); im = im[cut_off:H - cut_off].copy()
                cv2.rectangle(im, (0, 0), (52, 20), (0, 0, 0), -1); cv2.putText(im, f"{n:03d}", (5, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1, cv2.LINE_AA); sheet.append(im)
                if len(sheet) == 30: page()
            n += 1
    if sheets and sheet: page()
    d["d2"].append(0.0); d["shake"] = [(0, 0, 0)] + d["shake"] + [(0, 0, 0)]
    return {k: np.array(v) for k, v in d.items()}


def bend(a, b, c, raw):
    """How far the picture leaves its path at the middle frame: the same points are followed one frame back and one
    frame on, so depth and a turning camera cancel out. Answer: x, y in pixels of a 1920 picture, number of points."""
    p = cv2.goodFeaturesToTrack(b, 260, 0.01, 14)
    if p is None or len(p) < 20: return 0, 0, 0
    # Points must stand on something. In an empty sky they would only follow the noise.
    firm = cv2.cornerMinEigenVal(raw, 3); xy = p[:, 0].astype(int); p = p[firm[xy[:, 1], xy[:, 0]] > 3e-5]
    if len(p) < 20: return 0, 0, len(p)
    how = dict(winSize=(21, 21), maxLevel=4, criteria=(3, 20, 0.02))
    q, s1, e1 = cv2.calcOpticalFlowPyrLK(b, a, p, None, **how); z, s2, e2 = cv2.calcOpticalFlowPyrLK(b, c, p, None, **how)
    ok = (s1[:, 0] == 1) & (s2[:, 0] == 1) & (e1[:, 0] < 18) & (e2[:, 0] < 18)
    if ok.sum() < 20: return 0, 0, int(ok.sum())
    x = (q + z - 2 * p)[ok, 0] * 2; return float(np.median(x[:, 0])), float(np.median(x[:, 1])), int(ok.sum())


# ---------------------------------------------------------------- judging one shot

def near(x, i, reach=6):
    """The values around i, without i itself."""
    return np.concatenate([x[max(0, i - reach):i], x[i + 1:i + 1 + reach]])


def judge(d, a, n, dark_ok):
    """Faults of the shot that starts at frame a and has n frames: certain ones, and ones for a human eye."""
    fail, look = [], []; mean, dev, tile = d["mean"][a:a + n], d["dev"][a:a + n], d["tile"][a:a + n]
    d1 = d["d1"][a + 1:a + n]        # d1[i] is the step from frame i to i + 1 of the shot
    d2 = d["d2"][a + 1:a + n - 1]    # d2[i] is frame i against frame i + 2
    known = set()
    empty = [(mean[i] < 2.5 and dev[i] < 2) or dev[i] < 0.7 for i in range(n)]; usual_light = float(np.median(mean)); dark_ok = set(dark_ok)
    for way in (range(n), range(n - 1, -1, -1)):  # a shot may come out of black or go to black, if it does so step by step
        run = []
        for i in way:
            if not empty[i]: break
            run.append(i)
        if run and len(run) < n and mean[i] < 0.3 * usual_light: dark_ok |= set(run)
    for i in range(n):
        if empty[i]:
            if i not in dark_ok: fail.append((i, "black frame" if mean[i] < 5 else "empty frame")); known |= {i - 1, i, i + 1}
    if n < 5: return fail, look, 0, 0
    for i in range(n - 2):
        lo = min(d1[i], d1[i + 1])
        if i + 1 not in known and lo > 1.0 and lo > 2.5 * d2[i] and lo > 1.8 * np.median(near(d1, i, 8)): fail.append((i + 1, "flash")); known |= {i, i + 1, i + 2}
    still = float(np.percentile(d1, 75)) < 0.04
    if not still:
        tiny = np.array([d1[i] < 0.12 * np.percentile(near(d1, i), 75) for i in range(n - 1)]); i = 0
        while i < n - 1:
            if not tiny[i]: i += 1; continue
            j = i
            while j + 1 < n - 1 and tiny[j + 1]: j += 1
            # Both sides must move, or a calm moment after something fast would look like a fault.
            sides = [d1[k] for k in (i - 1, j + 1) if 0 <= k < n - 1]
            if d1[i:j + 1].max() < 0.12 * min(sides, default=0) and not {i, j + 1} & known:
                fail.append((i + 1, "repeated frame" if j == i else f"stands still for {j - i + 1} frames")); known |= set(range(i, j + 3))
            i = j + 1
    for i in range(n - 1):
        usual = np.median(near(d1, i))
        alone = all(d1[j] < 0.5 * d1[i] for j in (i - 1, i + 1) if 0 <= j < n - 1)  # a frame that jumps out and back is a jerk, not a jump
        if alone and i not in known and i + 1 not in known and d1[i] > 3 and d1[i] > 4 * max(usual, 0.3): look.append((i + 1, "jump")); known |= {i, i + 1, i + 2}
    # Camera: spikes against the calm of the same shot
    s = d["shake"][a:a + n].astype(float); size = np.hypot(s[:, 0], s[:, 1]); size[[0, -1]] = 0; seen = s[:, 2] >= 20; seen[[0, -1]] = False
    size[1:-1][np.abs(mean[2:] - mean[:-2]) > 0.3 * np.maximum(mean[1:-1], 1)] = 0  # light that changes fast fools the tracking
    calm = float(np.median(size[seen])) if seen.any() else 0.0
    for i in np.argsort(-size):
        rest = near(size, i, 10); far = np.sort(rest)[:max(1, len(rest) - 4)]
        if size[i] < max(0.7, 5 * np.median(far)): continue
        if not known & {int(i) - 1, int(i), int(i) + 1}: look.append((int(i), f"camera jerk {size[i] / 2:.1f} px")); known |= {int(i) - 1, int(i), int(i) + 1}
    if calm > 0.8: look.append((None, f"the camera trembles all the time, {calm / 2:.1f} px"))
    # Flicker: brightness goes up, down, up, down
    def flutter(x, least):
        # A lamp that passes by changes the light a lot, but in one direction. Only what jumps against that slope is flicker.
        h = x[1:-1] - (x[:-2] + x[2:]) / 2; slope = np.abs(x[2:] - x[:-2]) / 2; bad = (np.abs(h) > least) & (np.abs(h) > 0.5 * slope)
        up = (np.sign(h[1:]) != np.sign(h[:-1])) & bad[1:] & bad[:-1]; run = 0
        for i, u in enumerate(up):
            run = run + 1 if u else 0
            if run == 4: return i - 3 + 1
        return None
    most = sum(flutter(tile[:, y, x], 0.35) is not None for y in range(GY) for x in range(GX)) > 0.4 * GX * GY
    spots = []
    if most and (i := flutter(mean, 0.35)) is not None and not {i, i + 1, i + 2} & known: fail.append((i, "the whole picture flickers from here"))
    else:
        spots = [(i, x, y) for y in range(GY) for x in range(GX) if (i := flutter(tile[:, y, x], max(1.6, 0.6 * float(np.median(d1))))) is not None and not {i, i + 1, i + 2, i + 3} & known]
        if spots: i, x, y = min(spots); look.append((i, f"{len(spots)} of 128 tiles flicker, first at {(x + .5) / GX * 100:.0f}% across and {(y + .5) / GY * 100:.0f}% down"))
    # A few tiles that blink for one frame
    if n > 6 and not spots:
        up, down = tile[1:-1] - tile[:-2], tile[1:-1] - tile[2:]; blink = np.where(np.sign(up) == np.sign(down), np.minimum(np.abs(up), np.abs(down)), 0)
        hits = (blink > 9) & (blink > 5 * np.median(blink, 0) + 3) & (blink > 3 * np.abs(tile[2:] - tile[:-2]))
        lots = hits.sum((1, 2)) >= 2; passing = lambda i, j: 0 <= j < len(hits) and hits[j].any() and (hits[i] & hits[j]).sum() < 0.3 * hits[i].sum()
        for i in np.nonzero(lots)[0]:
            if passing(i, i - 1) or passing(i, i + 1): continue  # it wanders from tile to tile: a post or a bird going by
            if int(i) + 1 not in known: look.append((int(i) + 1, f"{int(hits[i].sum())} tiles blink")); known.add(int(i) + 1)
    if still: look.append((None, "nothing moves, so a repeated frame cannot be told"))
    return fail, look, float(np.median(d1)), calm / 2


def judge_all(r, d, shots):
    r.say("Shots"); r.say(f"  {'shot':<20}{'frames':<11}{'change':>7}{'shake':>7}   verdict"); total = len(d["mean"])
    for s in shots:
        a, n = s["start"], min(s["frames"], total - s["start"])
        if n < 1: continue
        dark = set(range(s.get("in", 0) + 1)) if s.get("in") else set(); dark |= set(range(n - s.get("out", 0) - 1, n)) if s.get("out") else set()
        fail, look, change, shake = judge(d, a, n, dark); tell = lambda l: "; ".join(w if i is None else f"{a + i} {w}" for i, w in sorted(l, key=lambda q: (q[0] is None, q[0])))
        r.failed += len(fail); r.looks += len(look)
        verdict = "clean" if not fail and not look else " | ".join(filter(None, ["FAIL " + tell(fail) if fail else "", "LOOK " + tell(look) if look else ""]))
        r.say(f"  {s['take'][:19]:<20}{a:03d}-{a + n - 1:03d}    {change:7.2f}{shake:7.2f}   {verdict}")


def check_colour(r, path, cut, big):
    """The film against the takes: the mean of one frame per shot, in steps of 255. Text is left out."""
    r.say("Colour against the takes"); want = {}; k = 2 if big else 1
    text = [(c["start"], c["start"] + c["frames"]) for c in cut["cards"]]
    for s in cut["shots"]:
        if not os.path.exists(take_path(s["take"], big)): continue
        free = [i for i in range(s["in"], s["frames"] - s["out"]) if not any(a <= s["start"] + i < b for a, b in text)] or [s["in"]]
        want[s["start"] + free[len(free) // 2]] = (s, free[len(free) // 2])
    if not want: r.row(True, "takes", "not here, nothing to compare"); return
    worst, noise, name = 0, 0, ""; pw, ph = cut["picture"][0] * k, cut["picture"][1] * k; last = max(want)
    with av.open(path) as c:
        s = c.streams.video[0]; s.thread_type = "AUTO"
        for n, f in enumerate(c.decode(s)):
            if n > last: break
            if n not in want: continue
            shot, i = want[n]; top = (f.height - ph) // 2; q = [np.frombuffer(p, np.uint8).reshape(-1, p.line_size)[:, :p.width] for p in f.planes]
            up = lambda c: cv2.warpAffine(c[top // 2:(top + ph) // 2].astype(np.float32), np.float32([[2, 0, 0], [0, 2, 0.5]]), (pw, ph), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            got = yuv_to_rgb(q[0][top:top + ph].astype(np.float32) * 4, up(q[1]) * 4, up(q[2]) * 4) * 255
            ref = yuv_to_rgb(*next(take_frames(take_path(shot["take"], big), shot["from"] + i, 1))) * 255; mask = np.ones((ph, pw), bool)
            for card in cut["cards"]:
                if card["start"] <= n < card["start"] + card["frames"]: b = Card(card, f.height, cut["picture"]); mask[b.y0:b.y1, b.x0:b.x1] = False
            diff = (got - ref)[mask]; shift = float(np.abs(diff.mean(0)).max())
            if shift >= worst: worst, name = shift, shot["take"]
            noise = max(noise, float(np.abs(diff).mean()))
    r.row(worst < 1, "shift of the mean", f"{worst:.3f} of 255 at most ({name}), {len(want)} shots compared")
    r.row(noise < 3, "difference per pixel", f"{noise:.2f} of 255 at most, this is dither, halved colour size and coding", look=True)


# ---------------------------------------------------------------- the check, and the check of the check

def check(path, cut_path=None, sheets=False):
    began = time.time(); r = Report(); path = os.path.abspath(path).replace("\\", "/"); film = path.endswith(".mp4"); folder, stem = os.path.dirname(path), os.path.splitext(os.path.basename(path))[0]
    r.say(path); cut = None
    if film: cut = load_cut(cut_path or (folder + "/cut.json" if os.path.exists(folder + "/cut.json") else FILM + "/cut.json"))
    if film and "-clean" in stem: cut["cards"] = []; [s.update(take=s.get("clean", s["take"])) for s in cut["shots"]]  # the film without the lines is made from other takes
    n = check_file(r, path, film, cut)
    if film: check_sound(r, path, cut)
    pages = None
    if sheets:
        home = folder if film else f"{OUT}/versions/takes/{stem}"; pages = home + "/frames"
        if os.path.exists(pages): pages = f"{home}/frames-{stem}"
        k = 2
        while os.path.exists(pages): pages = f"{home}/frames-{stem}-{k}"; k += 1
        os.makedirs(pages)
    d = walk(path, film, r, pages)
    if film: r.say("Picture"); r.row(d["bar"] <= 2, "black bars", "pure black" if d["bar"] == 0 else f"at most {d['bar']} steps of 255 away from pure black")
    judge_all(r, d, cut["shots"] if film else [dict(take=stem, start=0, frames=n)])
    if film: check_colour(r, path, cut, d is not None and av.open(path).streams.video[0].height == 2160)
    if pages: r.say(f"Every frame: {pages}")
    r.say(f"{'BROKEN: ' + str(r.failed) + ' faults' if r.failed else 'CLEAN'}{f', {r.looks} places to look at' if r.looks else ''}. Checked in {time.time() - began:.0f} s")
    if film:
        with open(f"{folder}/{stem}-check.txt", "w", encoding="utf8") as f: f.write("\n".join(r.lines) + "\n")
    return r


def selftest():
    """One clean moving clip, and copies with one fault each at a known frame."""
    source = f"{TAKES}/test-s-harbour.mkv"
    if not os.path.exists(source): raise Stop("make the test takes first: finish.py testtakes --cut film/out/test-cut.json")
    good = [[q.copy() for q in p] for p in take_frames(source, 0, 66)]; at = 31
    def shift(p, dx, dy): return [cv2.warpAffine(q, np.float32([[1, 0, dx], [0, 1, dy]]), (q.shape[1], q.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for q in p]
    def lift(p, k): return [np.clip(64 + (p[0].astype(np.float32) - 64) * k, 64, 940).astype(np.uint16), p[1], p[2]]
    def patch(p, k): q = lift(p, k); y = p[0].copy(); y[200:500, 300:800] = q[0][200:500, 300:800]; return [y, p[1], p[2]]
    dark = [np.full_like(good[0][0], 64), np.full_like(good[0][1], 512), np.full_like(good[0][2], 512)]
    tests = {"clean": (lambda i, p: p, None), "repeated": (lambda i, p: good[at - 1] if i == at else p, "repeated frame"), "flash": (lambda i, p: lift(p, 1.25) if i == at else p, "flash"),
        "shaken": (lambda i, p: shift(p, 2.5, -1.5) if i == at else p, "camera jerk"), "shaken-1px": (lambda i, p: shift(p, 1, 0) if i == at else p, "camera jerk"), "black": (lambda i, p: dark if i == at else p, "black frame"),
        "missing": (lambda i, p: good[i + 6] if i >= at else p, "jump|camera jerk"), "flicker": (lambda i, p: lift(p, 1 + 0.02 * (-1) ** i) if 25 <= i < 40 else p, "flickers"), "tile-flicker": (lambda i, p: patch(p, 1 + 0.06 * (-1) ** i) if 25 <= i < 40 else p, "tiles flicker")}
    bad = 0; print("what is broken   where   found")
    for name, (change, want) in tests.items():
        path = f"{TAKES}/test-broken-{name}.mkv"
        enc = subprocess.Popen([FFMPEG, "-v", "error", "-nostdin", "-y", "-f", "rawvideo", "-pix_fmt", "yuv444p10le", "-s", "1920x804", "-r", "30", "-i", "-", "-vf", "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "10", path], stdin=subprocess.PIPE, creationflags=QUIET)
        for i, p in enumerate(good[:60]): enc.stdin.write(b"".join(np.ascontiguousarray(q).tobytes() for q in change(i, p)))
        enc.stdin.close(); enc.wait(); d = walk(path, False, None); fail, look, *_ = judge(d, 0, 60, set()); got = fail + look
        ok = not got if want is None else len(got) == 1 and any(w in got[0][1] for w in want.split("|")) and abs(got[0][0] - (at if "flicker" not in name else 25)) <= (1 if "flicker" not in name else 2)
        bad += not ok; print(f"{name:<17}{'-' if want is None else at if 'flicker' not in name else 25:<8}{'; '.join(f'{i} {w}' for i, w in got) or 'nothing'}   {'right' if ok else 'WRONG'}", flush=True)
    return bad


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8"); p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("files", nargs="*"); p.add_argument("--cut"); p.add_argument("--sheets", action="store_true"); p.add_argument("--selftest", action="store_true"); a = p.parse_args()
    try:
        if a.selftest: raise SystemExit(1 if selftest() else 0)
        if not a.files: p.error("name a film or a take")
        raise SystemExit(1 if sum(check(f, a.cut, a.sheets).failed for f in a.files) else 0)
    except Stop as e: print("STOPPED: " + str(e)); raise SystemExit(1)
