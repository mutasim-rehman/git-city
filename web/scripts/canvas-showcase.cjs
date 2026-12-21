// Project Canvas — Art Direction Reset: Vertical Slice Live Gameplay QA & Benchmark
// Captures real gameplay screenshots across Morning, Afternoon, Sunset, and Night
// from driving, walking, street-level, and helicopter/aerial cameras, and measures GPU/CPU performance.
const fs = require("node:fs");
const path = require("node:path");

let chromium;
try {
  ({ chromium } = require("playwright-core"));
} catch {
  ({ chromium } = require(path.join(__dirname, "../cinema/node_modules/playwright-core")));
}

const [, , port = "3182", outDir = path.join(__dirname, "../../qa/canvas-slice")] = process.argv;

// Ordered by mode (Drive -> Walk -> Helicopter) so vehicle/walker transitions never miss the car door radius!
// Forward vector for yaw is (-sin(yaw), -cos(yaw)):
// yaw = 0 -> North (-Z); yaw = PI/2 -> West (-X); yaw = PI -> South (+Z); yaw = -PI/2 -> East (+X).
const SHOTS = [
  // --- DRIVING PERSPECTIVES (Afternoon, Morning, Sunset, Night) ---
  {
    id: "01-bazaar-afternoon-drive",
    x: 43,
    z: 65.5,
    hour: 14.6,
    rain: 0,
    yaw: Math.PI * 0.48,
    mode: "drive",
    bench: "bazaar_afternoon_drive",
  },
  {
    id: "03-bridge-morning-drive",
    x: 70.5,
    z: -4,
    hour: 8.8,
    rain: 0,
    yaw: Math.PI - 0.19,
    driveMs: 900,
    mode: "drive",
    bench: "bridge_morning_drive",
  },
  {
    id: "05-forest-sunset-drive",
    x: -44,
    z: -81,
    hour: 17.25,
    rain: 0,
    yaw: -1.42,
    mode: "drive",
    bench: "forest_sunset_drive",
  },
  {
    id: "07-bazaar-night-drive",
    x: 35,
    z: 67.5,
    hour: 21.25,
    rain: 0,
    yaw: Math.PI * 0.50,
    mode: "drive",
    bench: "bazaar_night_drive",
  },

  // --- WALKING / STREET-LEVEL PERSPECTIVES (Morning, Afternoon, Sunset) ---
  {
    id: "02-chowk-morning-walk",
    x: -14,
    z: 60,
    hour: 8.6,
    rain: 0,
    yaw: 0.05,
    walkMs: 1450,
    mode: "walk",
    bench: "chowk_morning_walk",
  },
  {
    id: "04-terraces-afternoon-walk",
    x: -55,
    z: 54,
    hour: 15.1,
    rain: 0,
    yaw: 0.72,
    walkMs: 1500,
    mode: "walk",
  },
  {
    id: "06-stream-sunset-walk",
    x: 52,
    z: 36,
    hour: 17.25,
    rain: 0,
    yaw: 0.78,
    walkMs: 2600, // Walk down toward the Millpond, Watermill & 3-Arch Stone Bridge at sunset!
    mode: "walk",
  },

  // --- HELICOPTER / AERIAL PERSPECTIVE ---
  {
    id: "08-helicopter-aerial-afternoon",
    x: 64,
    z: 52,
    hour: 15.0,
    rain: 0,
    yaw: 0.72,
    heliMs: 1650,
    mode: "heli",
    bench: "helicopter_aerial",
  },
];

async function run() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-precise-memory-info"],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(75000);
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
    await page.getByPlaceholder("Your name").fill("Zain");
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
    let lastWalkMs = 0;

    for (const s of SHOTS) {
      if (walking) {
        // Walk back to the car door so F reliably re-enters driving mode!
        await page.keyboard.down("s");
        await tick(lastWalkMs + 250);
        await page.keyboard.up("s");
        await tick(250);
        await page.keyboard.press("f");
        await tick(750);
        walking = false;
      }

      await page.evaluate(
        ([x, z, hour, rain, yaw]) => {
          window.northstarView = null;
          window.northstarSet(x, z, hour, rain, "high", yaw);
        },
        [s.x, s.z, s.hour, s.rain, s.yaw],
      );
      await tick(1650);

      if (s.mode === "drive" && s.driveMs) {
        await page.keyboard.down("w");
        await tick(s.driveMs);
        await page.keyboard.up("w");
        await page.keyboard.down(" ");
        await tick(400);
        await page.keyboard.up(" ");
        await tick(350);
      } else if (s.mode === "walk") {
        await page.keyboard.press("f");
        await tick(850);
        walking = true;
        lastWalkMs = s.walkMs || 1450;
        await page.keyboard.down("w");
        await tick(lastWalkMs);
        await page.keyboard.up("w");
        await tick(500);
      } else if (s.mode === "heli") {
        await page.keyboard.press("h");
        await tick(1300);
        await page.keyboard.down("w");
        await tick(s.heliMs || 1650);
        await page.keyboard.up("w");
        await tick(900);
      }

      if (s.bench) {
        await page.evaluate(() => (window.samples.length = 0));
        await tick(2300);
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
            fps: Number((1000 / Math.max(1, ms[Math.floor(ms.length * 0.5)] ?? 16.67)).toFixed(1)),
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
          `[bench:${s.bench}] fps=${metrics[s.bench].fps} ms50=${metrics[s.bench].ms50} ms95=${metrics[s.bench].ms95} calls=${metrics[s.bench].calls} tris=${metrics[s.bench].triangles} heap=${metrics[s.bench].heapMiB}MiB`,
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
    console.log("Canvas vertical slice QA & benchmark completed!");
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
