// Local-only receiver: saves screenshots posted by the game page.
// Run: node receiver.mjs <folder-name>   (saves into qa/production/gallery/<folder-name>)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", process.argv[2] || "latest");
fs.mkdirSync(out, { recursive: true });

http
  .createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "http://localhost:3100");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const name = (new URL(req.url, "http://localhost").searchParams.get("name") || "").replace(/[^a-z0-9._-]/gi, "_");
    // A shader or script being tried out: GET /live/<file> reads it from qa/ink/tmp/live.
    if (req.method === "GET" && req.url.startsWith("/live/")) {
      const file = path.resolve(import.meta.dirname, "../../../ink/tmp/live", path.basename(req.url));
      return fs.existsSync(file) ? res.writeHead(200, { "content-type": "text/plain" }).end(fs.readFileSync(file)) : res.writeHead(404).end();
    }
    if (req.method === "GET") return res.writeHead(200, { "content-type": "text/javascript" }).end(["capture.js", "joins.js", "bot.js", "sky.js", "drive.js"].map((f) => fs.readFileSync(path.join(import.meta.dirname, f))).join("\n"));
    if (req.method !== "POST" || !name) return res.writeHead(400).end();
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      fs.writeFileSync(path.join(out, name), Buffer.concat(chunks));
      res.writeHead(200).end("ok");
    });
  })
  .listen(3999, "127.0.0.1", () => console.log("receiver saving to " + out));
