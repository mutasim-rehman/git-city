"""Single frames of a take on one sheet:  python film/frames.py <take> <out.jpg> <columns> <width> <frame,frame,...>"""
import sys, av, cv2, numpy as np
take, out, cols, wide, want = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), [int(v) for v in sys.argv[5].split(",")]
path = take if take.endswith((".mkv", ".mp4")) else f"{__file__.replace(chr(92), '/').rsplit('/', 1)[0]}/out/takes/{take}.mkv"; got = {}
with av.open(path) as c:
    for n, f in enumerate(c.decode(video=0)):
        if n in want:
            p = f.to_ndarray(format="bgr24"); p = cv2.resize(p, (wide, round(wide * p.shape[0] / p.shape[1])), interpolation=cv2.INTER_AREA)
            cv2.putText(p, str(n), (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 3, cv2.LINE_AA); cv2.putText(p, str(n), (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1, cv2.LINE_AA); got[n] = np.pad(p, ((2, 2), (2, 2), (0, 0)))
        if n >= max(want): break
pics = [got[n] for n in want if n in got]
while len(pics) % cols: pics.append(np.zeros_like(pics[0]))
cv2.imwrite(out, np.concatenate([np.concatenate(pics[i:i + cols], 1) for i in range(0, len(pics), cols)], 0), [cv2.IMWRITE_JPEG_QUALITY, 91]); print(out)
