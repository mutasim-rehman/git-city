const { chromium } = require("E:/git-city/web/cinema/node_modules/playwright-core");
const fs = require("fs");
const http = require("http");
const path = require("path");
const out = "E:/git-city/qa/ink/review/gate-d-v4b/root-review-frames";
const clips = [
  { file: "E:/git-city/qa/ink/review/gate-d-v4b/p4-quay-waterline-sweep-1080p.webm", prefix: "water", times: [0.4, 2, 5, 9, 14, 18] },
  { file: "E:/git-city/qa/ink/review/gate-d-v4b/p4-quay-airborne-pass-1080p.webm", prefix: "flight", times: [0.4, 2.5, 5, 7.5, 10.5] },
  { file: "E:/git-city/qa/ink/review/gate-d-v4b/ink15-pedestrian-loops-1080p.webm", prefix: "loops", times: [1, 17, 35, 54, 73] },
  { file: "E:/git-city/qa/ink/review/gate-d-v4b/p4-quay-approaches-motion-1080p.webm", prefix: "approach", times: [2, 8, 14, 20, 28] },
];
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu-sandbox"] });
  for (const clip of clips) {
    const bytes = fs.readFileSync(clip.file);
    const server = http.createServer((req, res) => {
      if ((req.url || "").startsWith("/clip.webm")) {
        const range = req.headers.range;
        if (range) {
          const m = /bytes=(\d+)-(\d*)/.exec(range);
          const start = Number(m[1]);
          const end = m[2] ? Number(m[2]) : bytes.length - 1;
          res.writeHead(206, { "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Accept-Ranges": "bytes", "Content-Length": end-start+1, "Content-Type": "video/webm" });
          res.end(bytes.subarray(start, end+1));
        } else {
          res.writeHead(200, { "Content-Length": bytes.length, "Accept-Ranges": "bytes", "Content-Type": "video/webm" });
          res.end(bytes);
        }
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end('<!doctype html><video id="v" src="/clip.webm" muted playsinline preload="auto"></video><canvas id="c"></canvas>');
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const port = server.address().port;
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(() => document.getElementById("v").readyState >= 2, { timeout: 20000 });
    const meta = await page.evaluate(async () => {
      const v = document.getElementById("v");
      v.pause();
      if (!Number.isFinite(v.duration)) {
        v.currentTime = 1e6;
        await new Promise((r) => { v.ontimeupdate = () => { v.ontimeupdate = null; r(); }; setTimeout(r, 2500); });
      }
      return { w: v.videoWidth, h: v.videoHeight, d: v.duration };
    });
    console.log(clip.prefix, JSON.stringify(meta));
    for (const t of clip.times) {
      const dataUrl = await page.evaluate(async (time) => {
        const v = document.getElementById("v");
        const c = document.getElementById("c");
        await new Promise((resolve, reject) => {
          const done = () => { v.removeEventListener("seeked", done); resolve(); };
          v.addEventListener("seeked", done);
          v.currentTime = time;
          setTimeout(() => reject(new Error("seek timeout "+time)), 4000);
        });
        c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext("2d").drawImage(v, 0, 0);
        return c.toDataURL("image/png");
      }, t);
      fs.writeFileSync(path.join(out, `${clip.prefix}-t${String(t).replace(".","p")}.png`), Buffer.from(dataUrl.split(",")[1], "base64"));
    }
    await page.close();
    server.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
