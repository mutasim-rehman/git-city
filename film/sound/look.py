"""A picture of a sound: loudness over time and what notes and noises lie in it, with the cuts of the film marked.
   python film/sound/look.py <file.wav> <out.png> [cut.json]"""
import sys, json, subprocess, numpy as np, cv2, soundfile as sf
from scipy.signal import stft
x, r = sf.read(sys.argv[1], always_2d=True); W, H1, H2 = 1800, 260, 420; T = len(x) / r
f, t, Z = stft(x.mean(1), r, nperseg=4096, noverlap=3072); P = 20 * np.log10(np.abs(Z) + 1e-7)
ys = np.geomspace(30, 16000, H2)[::-1]; xs = np.linspace(0, len(t) - 1, W).astype(int)
S = P[np.searchsorted(f, ys).clip(0, len(f) - 1)][:, xs]; S = np.clip((S + 95) / 75, 0, 1)
pic = cv2.applyColorMap((S * 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
n = int(.05 * r); k = len(x) // n; rms = 10 * np.log10((x[:k * n] ** 2).reshape(k, n, -1).mean((1, 2)) + 1e-10); peak = 20 * np.log10(np.abs(x[:k * n]).reshape(k, -1).max(1) + 1e-6)
top = np.full((H1, W, 3), 24, np.uint8); yy = lambda d: int(H1 - 6 - (max(-60, d) + 60) / 60 * (H1 - 12))
for d in range(-60, 1, 10): cv2.line(top, (0, yy(d)), (W, yy(d)), (60, 60, 60), 1); cv2.putText(top, str(d), (4, yy(d) - 3), 0, .4, (150, 150, 150), 1)
for i in range(1, k): cv2.line(top, (int((i - 1) * W / k), yy(peak[i - 1])), (int(i * W / k), yy(peak[i])), (90, 120, 220), 1); cv2.line(top, (int((i - 1) * W / k), yy(rms[i - 1])), (int(i * W / k), yy(rms[i])), (120, 230, 120), 2)
pic = np.concatenate([top, pic], 0)
if len(sys.argv) > 3:
    for s in json.load(open(sys.argv[3], encoding="utf8"))["shots"]: a = int(s["start"] / 30 / T * W); cv2.line(pic, (a, 0), (a, H1 + H2), (200, 200, 90), 1); cv2.putText(pic, s["take"].replace("d-", ""), (a + 3, 12), 0, .42, (230, 230, 160), 1)
for s in range(0, int(T) + 1, 5): cv2.putText(pic, f"{s}s", (int(s / T * W) + 2, H1 + H2 - 5), 0, .45, (255, 255, 255), 1)
cv2.imwrite(sys.argv[2], pic); print(sys.argv[2], f"{T:.3f} s")
