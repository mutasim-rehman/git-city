const { chromium } = require("E:/git-city/web/cinema/node_modules/playwright-core");
const fs = require("fs");
const http = require("http");
const path = require("path");
const crypto = require("crypto");

const TMP = "E:/git-city/qa/ink/tmp";
process.env.TEMP = TMP;
process.env.TMP = TMP;
fs.mkdirSync(TMP, { recursive: true });

const OUT = "E:/git-city/qa/ink/review/gate-e-qa/frames";
fs.mkdirSync(OUT, { recursive: true });

const analysis = JSON.parse(fs.readFileSync("E:/git-city/qa/ink/review/gate-e-qa/packet-analysis.json", "utf8"));
const scrub = analysis.webm.find((c) => c.file === "ink18-24h-scrub-1080p.webm");
const gap = scrub?.largeGaps?.[0];
const gapFromS = gap ? gap.fromMs / 1000 : 7;
const gapToS = gap ? gap.toMs / 1000 : 14;

const clips = [
  {
    file: "E:/git-city/qa/ink/review/gate-e/ink18-24h-scrub-1080p.webm",
    prefix: "scrub",
    times: [0.4, 1.5, 3.0, 5.0, Math.max(0.2, gapFromS - 0.2), gapFromS + 0.05, (gapFromS + gapToS) / 2, Math.max(0.2, gapToS - 0.05), gapToS + 0.3, 15.0, 16.5],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-e/ink19-shelter-then-clear-1080p.webm",
    prefix: "shelter",
    times: [0.3, 1.2, 2.4, 3.6, 4.4, 5.2, 6.0, 6.8],
  },
  {
    file: "E:/git-city/qa/ink/review/gate-e/attempt-4-failed/ink20-flight-1080p.webm",
    prefix: "flight4",
    times: [0.4, 2.0, 5.0, 8.0, 12.0, 16.0, 20.0, 24.0, 28.0, 32.0, 36.0, 39.4],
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
      `--disk-cache-dir=${path.join(TMP, "chrome-cache-qa-gate-e")}`,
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
        const uniqueTimes = [...new Set(clip.times.map((t) => Number(t.toFixed(3))))].sort((a, b) => a - b);
        for (const t of uniqueTimes) {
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
  fs.writeFileSync("E:/git-city/qa/ink/review/gate-e-qa/decode-log.json", JSON.stringify(report, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
