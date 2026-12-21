// Project Canvas — Fundamental Artistic Reconstruction QA & Benchmark Harness
// Captures real-time gameplay screenshots across all 4 connected illustrated zones
// at driving height, pedestrian height, and aerial/helicopter height across
// daytime, sunset, twilight/night, and rain — and measures performance!
const fs = require("node:fs");
const path = require("node:path");

let chromium;
try {
  ({ chromium } = require("playwright-core"));
} catch {
  ({ chromium } = require(path.join(__dirname, "../cinema/node_modules/playwright-core")));
}

const [, , port = "3180", outDir = path.join(__dirname, "../../qa/canvas-v2")] = process.argv;

const SHOTS = [
  // 1. Lively Illustrated Commercial Street (Driving + Walking + Rainy Night!)
  { id: "01-bazaar-day-drive", x: 42, z: 144, hour: 15.1, rain: 0, yaw: Math.PI * 0.48, mode: "drive", bench: "commercial_day" },
  { id: "02-bazaar-day-walk", x: 30, z: 142, hour: 15.1, rain: 0, yaw: Math.PI * 0.5, mode: "walk" },
  { id: "03-bazaar-rain-night-drive", x: 24, z: 142, hour: 21.4, rain: 3, yaw: Math.PI * 0.5, mode: "drive", bench: "commercial_rain_night" },

  // 2. Illustrated Residential Village (Morning Driving + Walking)
  { id: "04-village-morning-drive", x: -182, z: 88, hour: 9.0, rain: 0, yaw: 0.22, mode: "drive", bench: "village_morning" },
  { id: "05-village-morning-walk", x: -186, z: 66, hour: 9.0, rain: 0, yaw: 0.35, mode: "walk" },

  // 3. Winding Road Entering Dense Ancient Atmospheric Forest (Sunset + Golden Morning)
  { id: "06-forest-sunset-drive", x: -158, z: -158, hour: 17.55, rain: 0, yaw: -0.58, mode: "drive", bench: "forest_sunset" },
  { id: "07-forest-ruins-walk", x: -118, z: -178, hour: 16.4, rain: 0, yaw: -1.42, mode: "walk" },

  // 4. Lakeside Lighthouse, Cozy Cabin, Campfire Cove & Pastel Harbor Village (Twilight Night + Afternoon + Aerial)
  { id: "08-lighthouse-twilight-drive", x: 168, z: -64, hour: 20.8, rain: 0, yaw: -1.12, mode: "drive", bench: "lighthouse_twilight" },
  { id: "09-lighthouse-pier-walk", x: 190, z: -84, hour: 20.8, rain: 0, yaw: -1.32, mode: "walk" },
  { id: "10-harbor-village-day-drive", x: 162, z: 32, hour: 14.8, rain: 0, yaw: 0.16, mode: "drive", bench: "harbor_day" },

  // Aerial & Helicopter perspectives over the connected 4-zone illustrated world
  { id: "11-aerial-harbor-lighthouse", x: 162, z: -30, hour: 15.0, rain: 0, yaw: 0, mode: "aerial_harbor" },
  { id: "12-helicopter-valley-sunset", x: -40, z: 40, hour: 17.45, rain: 0, yaw: 0.6, mode: "heli" },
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
    await tick(1600);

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

    for (const s of SHOTS) {
      if (walking && s.mode !== "walk") {
        await page.keyboard.press("f");
        await tick(700);
        walking = false;
      }

      await page.evaluate(
        ([x, z, hour, rain, yaw, mode]) => {
          window.northstarView =
            mode === "aerial_harbor"
              ? [235, 36, 48, 152, 6, -42]
              : null;
          window.northstarSet(x, z, hour, rain, "medium", yaw);
        },
        [s.x, s.z, s.hour, s.rain, s.yaw, s.mode],
      );
      await tick(s.rain ? 5500 : 2000);

      if (s.mode === "walk") {
        if (!walking) {
          await page.keyboard.press("f");
          await tick(1100);
          walking = true;
        }
        await page.keyboard.down("w");
        await tick(500);
        await page.keyboard.up("w");
        await tick(700);
      } else if (s.mode === "heli") {
        await page.keyboard.press("h");
        await tick(1300);
        await page.keyboard.down("w");
        await tick(3800);
        await page.keyboard.up("w");
        await tick(900);
      }

      if (s.bench) {
        await page.evaluate(() => (window.samples.length = 0));
        await tick(2800);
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

      const dest = path.join(outDir, `${s.id}.jpg`);
      await page.screenshot({ path: dest, quality: 92 });
      console.log("Captured:", dest);
    }

    fs.writeFileSync(path.join(outDir, "performance.json"), JSON.stringify(metrics, null, 2));

    if (shaderErrors.length) {
      throw new Error("WebGL shader errors detected:\n" + shaderErrors.join("\n"));
    }
    if (errors.length) {
      throw new Error("Runtime page errors detected:\n" + errors.join("\n"));
    }
    console.log("Canvas v2 QA & benchmark completed cleanly!");
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
