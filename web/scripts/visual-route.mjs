// Run against a NEXT_PUBLIC_RENDER_TEST=1 build with playwright-core available.
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const [
  port = "3096",
  out = "../qa/render/capture",
  tier = "medium",
  filter = "",
  city = "Islamabad",
] = process.argv.slice(2);
const street = [1, 4.5, -214, 6, 4, -255];
const shots = {
  park: [street, 14],
  sunset: [street, 17.25],
  rain: [street, 16, 3],
  night: [street, 22],
  storefront: [[5, 2.7, -225, 18, 3.8, -238], 15],
  interior: [[15.55, 2.23, -242, 18, 2.22, -243.8], 16],
  downtown: [[2, 5, -734, -3, 9, -829], 15],
  midnight: [[2, 5, -734, -3, 9, -829], 22],
  residential: [[-1146, 3.4, 166, -1137, 6, 113], 15],
  waterfront: [[495, 9, 141, 450, 8, -60], 16.8],
  aerial: [[439, 386, 449, 0, 40, -510], 15],
  countryside: [[0, 24, -1580, 55, 43, -1780], 16],
  mountain: [[-753, 192, -2920, -945, 201, -2970], 14],
  forest: [[-1530, 78, -1830, -1535, 96, -2070], 16],
  cockpit: [[3.28, 2.57, -229.55, 3.28, 0, -244], 14, 0, [4, -229]],
  car: [[10, 2.45, -218, 4, 1.4, -229], 15, 0, [4, -229]],
  cloud: [[495, 9, 141, 450, 8, -60], 12, 1],
  fog: [[-1530, 78, -1830, -1535, 96, -2070], 8, 2],
  monsoon: [street, 20, 3],
};
(async () => {
  const b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-precise-memory-info"],
  });
  fs.mkdirSync(out, { recursive: true });
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 675 } });
    p.setDefaultTimeout(90000);
    p.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 500)));
    p.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/WebSocket|fetch|ERR_|SUPABASE/.test(m.text())
      )
        console.log(m.text().slice(0, 1200));
    });
    await p.route("**/*", (r) =>
      new URL(r.request().url()).hostname === "localhost"
        ? r.continue()
        : r.abort(),
    );
    await p.routeWebSocket("**/*", () => {});
    await p.route("**/api/city/**", (r) =>
      r.fulfill({ status: 503, body: "{}" }),
    );
    const snap = async (id) => {
      await p.screenshot({ path: out + "/" + id + ".jpg", quality: 93 });
      console.log(id);
    };
    const start = Date.now();
    await p.goto("http://localhost:" + port + "/?garage=1&sandbox=1", {
      waitUntil: "domcontentloaded",
    });
    await p.getByPlaceholder("Your name").fill("River");
    if (city !== "Islamabad") {
      await p.getByRole("button", { name: city, exact: true }).click();
      await p.waitForTimeout(1800);
    }
    const drive = p.getByRole("button", { name: /^Drive$/i });
    await p.waitForFunction(() => !!window.northstarSet);
    console.log("Canvas ready in ms", Date.now() - start);
    await p.waitForTimeout(2200);
    if (!filter) await snap("showroom");
    await drive.click();
    await p.waitForTimeout(2400);
    if (!filter || filter.includes("gameplay")) await snap("gameplay");
    await p.evaluate(() => {
      const r = window.northstarRenderer,
        gl = r.getContext();
      window.hw = {
        gpu: gl.getParameter(
          gl.getExtension("WEBGL_debug_renderer_info")
            ?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
        ),
        timer: !!gl.getExtension("EXT_disjoint_timer_query_webgl2"),
        color: r.outputColorSpace,
        shadow: r.shadowMap.type,
      };
      const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      window.gpuSamples = [];
      if (ext) {
        const original = r.render.bind(r);
        let pending = null;
        r.render = (scene, camera) => {
          if (!scene.isScene) return original(scene, camera);
          const target = r.getRenderTarget();
          window.hw.samples = target?.samples ?? 0;
          window.hw.internalWidth = target?.width ?? r.domElement.width;
          window.hw.internalHeight = target?.height ?? r.domElement.height;
          window.hw.shadowsEnabled = r.shadowMap.enabled;
          if (
            pending &&
            gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)
          ) {
            if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
              window.gpuSamples.push(
                gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6,
              );
            gl.deleteQuery(pending);
            pending = null;
          }
          if (pending) return original(scene, camera);
          pending = gl.createQuery();
          gl.beginQuery(ext.TIME_ELAPSED_EXT, pending);
          try {
            return original(scene, camera);
          } finally {
            gl.endQuery(ext.TIME_ELAPSED_EXT);
          }
        };
      }
      const counters = { calls: 0, tri: 0 };
      window.samples = [];
      for (const name of [
        "drawArrays",
        "drawElements",
        "drawElementsInstanced",
        "drawArraysInstanced",
      ]) {
        const orig = gl[name];
        gl[name] = function (...a) {
          counters.calls++;
          if (a[0] === 4)
            counters.tri +=
              (a[name.includes("Arrays") ? 2 : 1] / 3) *
              (name.includes("Instanced") ? a.at(-1) : 1);
          return orig.apply(this, a);
        };
      }
      requestAnimationFrame(function sample(t) {
        if (counters.calls)
          window.samples.push([t, counters.calls, counters.tri]);
        counters.calls = counters.tri = 0;
        requestAnimationFrame(sample);
      });
    });
    const metrics = {};
    async function measure(name) {
      await p.evaluate(() => {
        window.samples.length = window.gpuSamples.length = 0;
      });
      await p.waitForTimeout(3000);
      metrics[name] = await p.evaluate(() => {
        const r = window.northstarRenderer,
          rows = window.samples,
          sorted = rows
            .slice(1)
            .map(([t], i) => t - rows[i][0])
            .sort((a, b) => a - b);
        return {
          ...window.hw,
          gpuSceneMedianMs: gpuSamples.sort((a, b) => a - b)[
            Math.floor(gpuSamples.length / 2)
          ],
          gpuSamples: gpuSamples.length,
          n: rows.length,
          ms50: sorted[Math.floor(sorted.length * 0.5)],
          ms95: sorted[Math.floor(sorted.length * 0.95)],
          calls: Math.round(rows.reduce((n, a) => n + a[1], 0) / rows.length),
          triangles: Math.round(
            rows.reduce((n, a) => n + a[2], 0) / rows.length,
          ),
          heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          ...r.info.memory,
          programs: r.info.programs.length,
          width: r.domElement.width,
          height: r.domElement.height,
        };
      });
      console.log(metrics[name]);
      fs.writeFileSync(out + "/timing.json", JSON.stringify(metrics, null, 2));
    }
    if (filter === "road") {
      for (const [label, x, z, h, rain] of [
        ["valley", 0, -1380, 15, 0],
        ["bazaar", 3, -710, 20, 3],
        ["parkWalk", 4, -212, 16, 0],
      ]) {
        await p.evaluate(
          ([x, z, h, rain, t]) => window.northstarSet(x, z, h, rain, t),
          [x, z, h, rain, tier],
        );
        await p.waitForTimeout(2400);
        if (label === "parkWalk") {
          await p.keyboard.press("f");
          await p.waitForTimeout(750);
        }
        await p.keyboard.down("w");
        await measure(label);
        await snap(label);
        await p.keyboard.up("w");
      }
      return;
    }
    if (filter === "tiers") {
      await p.evaluate((t) => window.northstarSet(4, -190, 14, 0, t), tier);
      await p.waitForTimeout(2000);
      await p.keyboard.press("f");
      await p.waitForTimeout(750);
      await p.keyboard.down("w");
      await p.waitForTimeout(1400);
      await p.keyboard.up("w");
      await snap("walk");
      await p.keyboard.press("f");
      await p.evaluate((v) => (window.northstarView = v), street);
      await p.locator(".tools-toggle").first().click();
      for (const level of ["low", "medium", "high", "ultra"]) {
        await p.getByLabel("Graphics quality").selectOption(level);
        await p.waitForTimeout(3500);
        await measure(level);
        await snap(level);
      }
      return;
    }
    if (!filter || filter === "drive") {
      await p.evaluate((t) => window.northstarSet(4, -190, 14, 0, t), tier);
      await p.waitForTimeout(2000);
      await p.keyboard.down("w");
      await measure("drive");
      await p.keyboard.up("w");
      await snap("drive");
    }
    if (!filter || filter === "museum") {
      await p.evaluate((t) => window.northstarSet(4, -190, 14, 0, t), tier);
      await p
        .getByRole("button", { name: "Park guide" })
        .evaluate((el) => el.click());
      await p
        .getByRole("button", { name: /Explore .*Computing Museum/i })
        .evaluate((el) => el.click());
      await p.waitForTimeout(1400);
      await snap("museum");
      await p.keyboard.press("Escape");
      await p.waitForTimeout(450);
    }
    await p.addStyleTag({
      content:
        "body *{visibility:hidden!important}canvas{visibility:visible!important}",
    });
    for (const [name, [view, h, rain = 0, at]] of Object.entries(shots)) {
      if (filter && !filter.split(",").includes(name)) continue;
      await p.evaluate(
        ([view, h, rain, at, t]) => {
          window.northstarView = view;
          window.northstarSet(...(at || [view[0], view[2] + 24]), h, rain, t);
        },
        [view, h, rain, at, tier],
      );
      await p.waitForTimeout(rain ? 3200 : 1800);
      if (["park", "night", "rain", "forest", "mountain"].includes(name))
        await measure(name);
      await snap(name);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
