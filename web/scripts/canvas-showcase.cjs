// Project Canvas visual QA & performance benchmark harness.
// Build with NEXT_PUBLIC_RENDER_TEST=1, serve production server, then run:
//   node scripts/canvas-showcase.cjs <port> <outputDir>
const fs = require("node:fs");
const path = require("node:path");

let chromium;
try {
  ({ chromium } = require("playwright-core"));
} catch {
  ({ chromium } = require(path.join(__dirname, "../cinema/node_modules/playwright-core")));
}

const [, , port = "3179", outDir = path.join(__dirname, "../../qa/canvas")] = process.argv;

const SHOTS = [
  // 5 Connected Playable Environments + Perspectives + Moods
  { id: "01-downtown-afternoon-drive", x: 3, z: -712, hour: 14.5, rain: 0, yaw: 0, mode: "drive", bench: "downtown" },
  { id: "02-downtown-walk", x: 3, z: -712, hour: 14.5, rain: 0, yaw: 0, mode: "walk" },
  { id: "03-residential-morning-drive", x: -1153, z: 247, hour: 8.8, rain: 0, yaw: 0, mode: "drive", bench: "residential" },
  { id: "04-mountain-sunset-drive", x: -753, z: -2920, hour: 17.5, rain: 0, yaw: 1.12, mode: "drive", bench: "mountain" },
  { id: "05-lakeside-afternoon-drive", x: 1586, z: -985, hour: 15.2, rain: 0, yaw: -2.92, mode: "drive", bench: "lakeside" },
  { id: "06-entertainment-rain-night-drive", x: 360, z: -1155, hour: 21.5, rain: 3, yaw: 0, mode: "drive", bench: "entertainment_rain" },
  { id: "07-entertainment-rain-night-walk", x: 360, z: -1155, hour: 21.5, rain: 3, yaw: 0, mode: "walk" },
  // Baseline-matched benchmark stops
  { id: "bench-market", x: 1143, z: 71, hour: 15.0, rain: 0, yaw: 0, mode: "drive", bench: "market", skipSnap: true },
  { id: "bench-highway", x: 1004, z: -1598, hour: 14.5, rain: 0, yaw: 1.08, mode: "drive", bench: "highway", skipSnap: true },
  { id: "bench-rain", x: 1143, z: 71, hour: 16.0, rain: 3, yaw: 0, mode: "drive", bench: "rain", skipSnap: true },
  // Vehicle close-up & Helicopter perspectives
  { id: "10-vehicle-stylized", x: 4, z: -229, hour: 15.0, rain: 0, yaw: 0, mode: "exterior" },
  { id: "09-helicopter-lakeside", x: 1586, z: -960, hour: 15.2, rain: 0, yaw: -2.5, mode: "heli_lakeside" },
  { id: "08-helicopter-sunset", x: 4, z: -420, hour: 17.45, rain: 0, yaw: 0, mode: "heli" },
];

async function run() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-precise-memory-info"],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 675 } });
    page.setDefaultTimeout(70000);
    const errors = [];
    const shaderErrors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error("[pageerror]", e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error" && /WebGL|shader|THREE\.WebGLProgram/i.test(m.text())) {
        shaderErrors.push(m.text().slice(0, 500));
        console.error("[webgl]", m.text().slice(0, 500));
      }
    });

    await page.route("**/*", (r) =>
      new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort(),
    );
    await page.routeWebSocket("**/*", () => {});
    await page.route("**/api/city/**", (r) => r.fulfill({ status: 503, body: "{}" }));

    const tick = (ms) => page.waitForTimeout(ms);

    const t0 = Date.now();
    await page.goto(`http://127.0.0.1:${port}/?garage=1&sandbox=1`, {
      waitUntil: "domcontentloaded",
    });
    await page.getByPlaceholder("Your name").fill("River");
    await page.getByText(/Choose your car/).first().click();
    await page.getByText(/^Drive$/).first().click();
    await page.waitForFunction(() => !!window.northstarSet);
    await page.locator(".tools-toggle").first().waitFor();
    const loadingMs = Date.now() - t0;
    await tick(1800);

    const metrics = await page.evaluate(() => {
      const gl = window.northstarRenderer.getContext();
      let calls = 0;
      let triangles = 0;
      for (const name of [
        "drawArrays",
        "drawElements",
        "drawElementsInstanced",
        "drawArraysInstanced",
      ]) {
        const draw = gl[name];
        gl[name] = function (...a) {
          calls++;
          if (a[0] === 4) {
            triangles +=
              (a[name.includes("Arrays") ? 2 : 1] / 3) *
              (name.includes("Instanced") ? a.at(-1) : 1);
          }
          return draw.apply(this, a);
        };
      }
      window.samples = [];
      requestAnimationFrame(function sample(t) {
        if (calls) window.samples.push([t, calls, triangles]);
        calls = triangles = 0;
        requestAnimationFrame(sample);
      });
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        gpu: gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      };
    });
    metrics.loadingMs = loadingMs;
    console.log("GPU:", metrics.gpu, "| Load time:", loadingMs, "ms");

    let walking = false;
    let flying = false;

    for (const s of SHOTS) {
      // Exit walk/flight if needed before warping
      if (walking && s.mode !== "walk") {
        await page.keyboard.press("f");
        await tick(900);
        walking = false;
      }

      if (s.mode === "heli") {
        // Exit helicopter if already flying by starting fresh warp after reload-less toggle?
        // Instead, capture heli_lakeside first, then warp in-air or land? Better: use northstarView for aerial lakeside, then launch real helicopter for sunset!
      }

      if (!flying) {
        await page.evaluate(
          ([x, z, hour, rain, yaw, mode]) => {
            window.northstarView =
              mode === "exterior"
                ? [10, 2.35, -219, 4, 1.35, -229]
                : mode === "heli_lakeside"
                  ? [1682, 46, -1012, 1572, 10, -885]
                  : null;
            window.northstarSet(x, z, hour, rain, "medium", yaw);
          },
          [s.x, s.z, s.hour, s.rain, s.yaw, s.mode],
        );
        // Allow rain ramp-up + day->night block worker rebuild to finish cleanly before measuring
        await tick(s.rain ? 8500 : 2500);
      }

      if (s.mode === "walk" && !walking) {
        await page.keyboard.press("f");
        await tick(1200);
        await page.keyboard.down("w");
        await tick(650);
        await page.keyboard.up("w");
        await tick(900);
        walking = true;
      } else if (s.mode === "heli") {
        await page.keyboard.press("h");
        await tick(1400);
        await page.keyboard.down("w");
        await tick(4200);
        await page.keyboard.up("w");
        await tick(1000);
        flying = true;
      }

      if (s.bench) {
        await page.evaluate(() => (window.samples.length = 0));
        await tick(3000);
        metrics[s.bench] = await page.evaluate(() => {
          const rows = window.samples;
          const r = window.northstarRenderer;
          const ms = rows
            .slice(1)
            .map(([t], i) => t - rows[i][0])
            .sort((a, b) => a - b);
          const mean = (idx) =>
            Math.round(rows.reduce((sum, a) => sum + a[idx], 0) / Math.max(1, rows.length));
          return {
            frames: rows.length,
            ms50: Number((ms[Math.floor(ms.length * 0.5)] ?? 0).toFixed(2)),
            ms95: Number((ms[Math.floor(ms.length * 0.95)] ?? 0).toFixed(2)),
            calls: mean(1),
            triangles: mean(2),
            heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
            ...r.info.memory,
            width: r.domElement.width,
            height: r.domElement.height,
          };
        });
        console.log(
          `[bench:${s.bench}] ms50=${metrics[s.bench].ms50} ms95=${metrics[s.bench].ms95} calls=${metrics[s.bench].calls} tris=${metrics[s.bench].triangles} heap=${metrics[s.bench].heapMiB}MiB`,
        );
      }

      if (!s.skipSnap) {
        const dest = path.join(outDir, `${s.id}.jpg`);
        await page.screenshot({ path: dest, quality: 92 });
        console.log("Captured:", dest);
      }
    }

    fs.writeFileSync(path.join(outDir, "performance.json"), JSON.stringify(metrics, null, 2));

    if (shaderErrors.length) {
      throw new Error("WebGL shader errors detected:\n" + shaderErrors.join("\n"));
    }
    if (errors.length) {
      throw new Error("Runtime page errors detected:\n" + errors.join("\n"));
    }
    console.log("Project Canvas QA & benchmark completed cleanly!");
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
