const { chromium } = require("E:/git-city/web/cinema/node_modules/playwright-core");
const fs = require("fs");
const http = require("http");
const path = require("path");
const crypto = require("crypto");

const TMP = "E:/git-city/qa/ink/tmp";
process.env.TEMP = TMP;
process.env.TMP = TMP;
fs.mkdirSync(TMP, { recursive: true });

const OUT = "E:/git-city/qa/ink/review/gate-d-v4c-qa/frames";
fs.mkdirSync(OUT, { recursive: true });

const clips = [
  {
    file: "E:/git-city/qa/ink/review/gate-d-v4c/p4-quay-approaches-motion-1080p.webm",
    prefix: "approach",
    times: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 32.8],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-d-v4c/p4-quay-airborne-pass-1080p.webm",
    prefix: "flight",
    times: [0.4, 1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.0, 6.8, 7.6, 8.4, 9.2, 10.0, 10.5],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-d-v4c/p4-quay-waterline-sweep-1080p.webm",
    prefix: "water",
    times: [0.4, 1.2, 2.2, 3.2, 4.5, 6, 8, 10, 12, 14, 16, 18, 20],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-d-v4c/ink15-pedestrian-loops-1080p.webm",
    prefix: "loops",
    times: [1, 8, 16.5, 17.0, 17.5, 25, 34.8, 35.3, 45, 53.8, 54.3, 64, 72.8, 73.2],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-d-v4c-connected-tour/gate-d-connected-tour-1080p.webm",
    prefix: "tour",
    times: [2, 20, 40, 60, 80, 100, 120, 140, 160, 180, 183.5],
  },
];

function serveWebm(bytes) {
  const html =
    '<!doctype html><html><body style="margin:0;background:#000"><video id="v" muted playsinline preload="auto"></video><canvas id="c"></canvas></body></html>';
  const rangeLog = [];
  const server = http.createServer((req, res) => {
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html", "Content-Length": Buffer.byteLength(html) });
      res.end(html);
      return;
    }
    const range = req.headers.range;
    rangeLog.push({ url: req.url, range: range || null, t: Date.now() });
    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      const start = Number(m?.[1] ?? 0);
      const end = m?.[2] ? Number(m[2]) : bytes.length - 1;
      res.writeHead(206, {
        "Content-Type": "video/webm",
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
        "Content-Length": end - start + 1,
      });
      res.end(bytes.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "video/webm",
      "Accept-Ranges": "bytes",
      "Content-Length": bytes.length,
    });
    res.end(bytes);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, rangeLog }));
  });
}

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--disable-dev-shm-usage",
      `--disk-cache-dir=${path.join(TMP, "chrome-cache-qa-v4c")}`,
    ],
  });
  const report = { method: "same-origin HTTP Range Chrome video seek + canvas extract", clips: [] };
  try {
    for (const clip of clips) {
      const bytes = fs.readFileSync(clip.file);
      const { server, port, rangeLog } = await serveWebm(bytes);
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      const clipReport = {
        file: clip.file,
        bytes: bytes.length,
        prefix: clip.prefix,
        frames: [],
        rangeRequests: 0,
        range206: 0,
      };
      try {
        await page.goto(`http://127.0.0.1:${port}/`);
        const meta = await page.evaluate(async (src) => {
          const v = document.getElementById("v");
          v.src = src;
          await new Promise((resolve, reject) => {
            v.onloadeddata = resolve;
            v.onerror = () => reject(new Error("video decode error"));
            setTimeout(() => reject(new Error("video decode timeout")), 30000);
          });
          v.pause();
          if (!Number.isFinite(v.duration)) {
            v.currentTime = 1e6;
            await new Promise((resolve, reject) => {
              const timer = setTimeout(() => {
                v.ontimeupdate = null;
                reject(new Error("video duration seek timeout"));
              }, 8000);
              v.ontimeupdate = () => {
                clearTimeout(timer);
                v.ontimeupdate = null;
                resolve();
              };
            });
          }
          return {
            duration: Number.isFinite(v.duration) ? v.duration : v.currentTime,
            width: v.videoWidth,
            height: v.videoHeight,
          };
        }, `http://127.0.0.1:${port}/clip.webm`);
        clipReport.meta = meta;
        let prevHash = null;
        for (const t of clip.times) {
          const time = Math.min(t, Math.max(0, meta.duration - 0.05));
          const grabbed = await page.evaluate(async (seekTime) => {
            const v = document.getElementById("v");
            const c = document.getElementById("c");
            const ctx = c.getContext("2d");
            const seeked = await new Promise((resolve, reject) => {
              const timer = setTimeout(() => {
                v.onseeked = null;
                reject(new Error(`video seek timeout at t=${seekTime}`));
              }, 8000);
              v.onseeked = () => {
                clearTimeout(timer);
                v.onseeked = null;
                resolve(true);
              };
              v.currentTime = seekTime;
            });
            if (!seeked) throw new Error(`video seek did not complete at t=${seekTime}`);
            if (Math.abs((v.currentTime ?? 0) - seekTime) > 0.45) {
              throw new Error(`video seek landed at ${v.currentTime} instead of ${seekTime}`);
            }
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            return {
              landed: v.currentTime,
              width: v.videoWidth,
              height: v.videoHeight,
              dataUrl: c.toDataURL("image/png"),
            };
          }, time);
          const buf = Buffer.from(grabbed.dataUrl.split(",")[1], "base64");
          const hash = crypto.createHash("sha256").update(buf).digest("hex");
          const name = `${clip.prefix}-t${String(t).replace(".", "p")}.png`;
          fs.writeFileSync(path.join(OUT, name), buf);
          clipReport.frames.push({
            requested: t,
            landed: grabbed.landed,
            width: grabbed.width,
            height: grabbed.height,
            file: name,
            bytes: buf.length,
            sha256: hash,
            identicalToPrevious: prevHash === hash,
          });
          prevHash = hash;
        }
        clipReport.rangeRequests = rangeLog.length;
        clipReport.range206 = rangeLog.filter((r) => r.range).length;
        clipReport.identicalConsecutive = clipReport.frames.filter((f) => f.identicalToPrevious).length;
      } catch (err) {
        clipReport.error = String(err?.stack || err);
      } finally {
        await page.close();
        server.close();
      }
      report.clips.push(clipReport);
      console.log(
        JSON.stringify({
          prefix: clip.prefix,
          meta: clipReport.meta,
          error: clipReport.error,
          frames: clipReport.frames.length,
          identicalConsecutive: clipReport.identicalConsecutive,
          range206: clipReport.range206,
        }),
      );
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync("E:/git-city/qa/ink/review/gate-d-v4c-qa/decode-log.json", JSON.stringify(report, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
