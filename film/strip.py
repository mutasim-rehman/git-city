"""Film strips: one row for each shot of a cut list, frames spread evenly over the part that is used.
   python film/strip.py <cut.json> <out.jpg> [columns] [width of one picture] [shot shot ...]"""
import json, sys
import av, cv2, numpy as np
cut, out, cols, wide = json.load(open(sys.argv[1], encoding="utf8")), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 6, int(sys.argv[4]) if len(sys.argv) > 4 else 320
only, rows = sys.argv[5:], []
for s in cut["shots"]:
    if only and s["take"] not in only and s["take"].removeprefix("d-") not in only: continue
    want = [s["from"] + round(i * (s["frames"] - 1) / (cols - 1)) for i in range(cols)]; got = {}
    with av.open(f"{__file__.replace(chr(92), '/').rsplit('/', 1)[0]}/out/takes/{s['take']}.mkv") as c:
        for n, f in enumerate(c.decode(video=0)):
            if n in want: got[n] = f.to_ndarray(format="bgr24")
            if n >= want[-1]: break
    pics = [cv2.resize(got[n], (wide, round(wide * got[n].shape[0] / got[n].shape[1])), interpolation=cv2.INTER_AREA) for n in want if n in got]
    row = np.concatenate([np.pad(p, ((2, 2), (2, 2), (0, 0))) for p in pics], 1)
    cv2.putText(row, f"{s['take']}  {s['start'] / 30:.2f} s", (8, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 3, cv2.LINE_AA); cv2.putText(row, f"{s['take']}  {s['start'] / 30:.2f} s", (8, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    rows.append(row)
w = max(r.shape[1] for r in rows)
cv2.imwrite(out, np.concatenate([np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows], 0), [cv2.IMWRITE_JPEG_QUALITY, 90]); print(out)
