// Run with node --import ./scripts/map/hook.mjs scripts/velocity.mjs <label> after a render-test Next production build.
import fs from "node:fs";
import { createRequire } from "node:module";
import { spawn, execFileSync } from "node:child_process";
import { INSIDES } from "@/lib/city/genesis/inside";
import { RESIDENCES, PAD } from "@/lib/city/genesis";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const out = "../qa/velocity/" + (process.argv[2] || "local");
fs.mkdirSync(out, { recursive: true });
const port = 3179,
  url = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
  { stdio: "inherit", windowsHide: true },
);
let browser;
const results = { build: fs.readFileSync(".next/BUILD_ID", "utf8"), runs: {} };
const save = () => fs.writeFileSync(out + "/game.json", JSON.stringify(results, null, 2));
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw Error("Next exited");
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-precise-memory-info", "--disable-extensions", "--no-first-run"],
  });
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  p.setDefaultTimeout(120000);
  p.on("pageerror", (e) => console.warn(e.message.slice(0, 200)));
  p.on("crash", () => {
    console.warn("renderer crashed");
    void browser.close();
  });
  await p.route("**/*", (r) => (new URL(r.request().url()).origin === url ? r.continue() : r.abort()));
  await p.routeWebSocket("**/*", () => {});
  await p.addInitScript(() => {
    window.__sharp = true;
    window.long = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) long.push([e.startTime, e.duration]);
    }).observe({ type: "longtask", buffered: true });
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      window.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "hidden";
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  });
  results.browser = browser.version();
  const contexts = new Set();
  const audio = await p.context().newCDPSession(p);
  audio.on("WebAudio.contextCreated", ({ context }) => contexts.add(context.contextId));
  audio.on("WebAudio.contextWillBeDestroyed", ({ contextId }) => contexts.delete(contextId));
  await audio.send("WebAudio.enable").catch(() => {});
  const snap = async (id) => {
    await p.screenshot({ path: out + "/" + id + ".png", timeout: 30000 });
    console.log(id);
  };
  if (process.env.REFERENCE)
    await p.addInitScript(() => {
      window.__velocityOff = true;
    });
  await p.goto(url + "/?garage=1&sandbox=1", { waitUntil: "domcontentloaded" });
  results.gpu = await p.evaluate(() => window.gpu);
  console.log(results.gpu);
  if (/SwiftShader|llvmpipe|software/i.test(results.gpu)) throw Error("Hardware WebGL required");
  await p.getByPlaceholder(/Type a name/).fill("River");
  await p.getByRole("button", { name: /Pick a garage/ }).click();
  await p.getByRole("button", { name: /Open the doors/ }).click();
  await p.getByRole("button", { name: /^Drive$/i }).waitFor();
  results.showroomMs = await p.evaluate(() => performance.now());
  save();
  await snap("showroom");
  if (process.env.FOCUS) {
    await p.locator(".gr-wait").waitFor({ state: "detached" });
    results.drawnMs = await p.evaluate(() => performance.now());
    results.showroomFrames = await p.evaluate(async () => {
      const times = [];
      for (let i = 0; i <= 240; i++) times.push(await new Promise(requestAnimationFrame));
      return times.slice(1).map((t, i) => t - times[i]);
    });
    await snap("drawn");
  }
  await p.getByRole("button", { name: /^Drive$/i }).click();
  await p.waitForFunction(() => window.northstarRenderer && window.__scene && window.northstarProbe().mode === "drive");
  results.worldMs = await p.evaluate(() => performance.now());
  save();
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const perf = async () =>
    Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  // Separate draw attribution and CPU samples from the timed stretch.
  const inventory = () =>
    p.evaluate(async () => {
      const gl = northstarRenderer,
        draw = gl.renderBufferDirect,
        bins = {},
        costs = {};
      gl.renderBufferDirect = function (...a) {
        const [, , g, m, o] = a;
        const bin =
          (m.isMeshDepthMaterial ? "shadow" : m.customProgramCacheKey().slice(0, 40)) +
          ":" +
          Object.keys(g.attributes).join(",") +
          (o.isInstancedMesh ? ":inst" : "");
        const before = gl.info.render.triangles;
        const v = draw.apply(this, a);
        const stats = (bins[bin] ??= [0, 0]);
        stats[0]++;
        stats[1] += gl.info.render.triangles - before;
        return v;
      };
      try {
        await new Promise(requestAnimationFrame);
        for (const k of Object.keys(bins)) delete bins[k];
        await new Promise(requestAnimationFrame);
      } finally {
        gl.renderBufferDirect = draw;
      }
      return bins;
    });
  // Render the same scene twice within a single simulation tick. Read the actual
  // half-float world target before Finish, including active shadows, lights and sky.
  const compare = () =>
    p.evaluate(
      () =>
        new Promise((done, fail) => {
          const gl = northstarRenderer,
            render = gl.render;
          gl.render = function (scene, camera) {
            const target = gl.getRenderTarget();
            if (scene !== window.__scene || !target?.depthTexture) return render.call(this, scene, camera);
            gl.render = render;
            try {
              const pixels = () => {
                const data = new Uint16Array(target.width * target.height * 4);
                gl.readRenderTargetPixels(target, 0, 0, target.width, target.height, data);
                return data;
              };
              window.__velocityOff = true;
              render.call(this, scene, camera);
              const first = pixels();
              render.call(this, scene, camera);
              const reference = pixels(),
                before = { ...gl.info.render };
              window.__velocityOff = false;
              render.call(this, scene, camera);
              const optimized = pixels(),
                after = { ...gl.info.render };
              let changed = 0,
                nonzero = 0,
                noise = 0;
              for (let i = 0; i < optimized.length; i += 4) {
                if (
                  first[i] !== reference[i] ||
                  first[i + 1] !== reference[i + 1] ||
                  first[i + 2] !== reference[i + 2] ||
                  first[i + 3] !== reference[i + 3]
                )
                  noise++;
                if (optimized[i] || optimized[i + 1] || optimized[i + 2]) nonzero++;
                if (
                  optimized[i] !== reference[i] ||
                  optimized[i + 1] !== reference[i + 1] ||
                  optimized[i + 2] !== reference[i + 2] ||
                  optimized[i + 3] !== reference[i + 3]
                )
                  changed++;
              }
              done({ changed, noise, nonzero, before, after });
            } catch (e) {
              fail(e);
            } finally {
              window.__velocityOff = false;
            }
          };
        }),
    );
  // ABBA blocks limit warm-up/order bias. GPU queries surround only the world draw,
  // including its shadows, and are polled without synchronizing the CPU.
  const paired = () =>
    p.evaluate(async () => {
      const renderer = northstarRenderer,
        gl = renderer.getContext(),
        timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      const render = renderer.render,
        out = [[], []],
        pending = [];
      let block = 0;
      renderer.render = function (scene, camera) {
        if (scene !== window.__scene || !renderer.getRenderTarget()?.depthTexture)
          return render.call(this, scene, camera);
        const q = timer && gl.createQuery();
        if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
        const t = performance.now();
        render.call(this, scene, camera);
        const sample = [performance.now() - t, renderer.info.render.calls, renderer.info.render.triangles, null];
        if (q) {
          gl.endQuery(timer.TIME_ELAPSED_EXT);
          if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
            for (const [q] of pending) gl.deleteQuery(q);
            pending.length = 0;
          }
          pending.push([q, sample]);
          while (pending.length && gl.getQueryParameter(pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
            const [id, data] = pending.shift();
            data[3] = gl.getQueryParameter(id, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(id);
          }
        }
        out[block].push(sample);
      };
      try {
        for (block of [0, 1, 1, 0]) {
          window.__velocityOff = block === 0;
          for (let i = 0; i < 36; i++) await new Promise(requestAnimationFrame);
        }
      } finally {
        renderer.render = render;
        window.__velocityOff = false;
        for (const [id] of pending) gl.deleteQuery(id);
      }
      return out;
    });
  const run = async (name, view) => {
    if (view) await p.evaluate((v) => (window.northstarView = v), view);
    await p.waitForTimeout(2500);
    const start = await perf();
    const r = await p.evaluate(
      async (count) => {
        const renderer = window.northstarRenderer,
          gl = renderer.getContext(),
          info = renderer.info;
        const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2"),
          queries = [],
          gpu = [],
          frames = [];
        let last,
          begin = performance.now(),
          objects = 0,
          visible = 0;
        window.__scene.traverse(() => objects++);
        window.__scene.traverseVisible(() => visible++);
        const auto = info.autoReset;
        info.autoReset = false;
        info.reset();
        let query;
        try {
          for (let i = 0; i <= count; i++) {
            const now = await new Promise(requestAnimationFrame);
            if (query) {
              gl.endQuery(timer.TIME_ELAPSED_EXT);
              queries.push(query);
              query = null;
            }
            if (last != null) frames.push([now - last, info.render.calls, info.render.triangles]);
            info.reset();
            last = now;
            if (timer) {
              if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
                queries.forEach((q) => gl.deleteQuery(q));
                queries.length = 0;
              }
              while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
                const q = queries.shift();
                gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
                gl.deleteQuery(q);
              }
              if (i < count) {
                query = gl.createQuery();
                gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
              }
            }
          }
        } finally {
          info.autoReset = auto;
          queries.forEach((q) => gl.deleteQuery(q));
        }
        return {
          frames,
          gpu,
          objects,
          visible,
          memory: { ...info.memory },
          programs: info.programs.length,
          heap: performance.memory?.usedJSHeapSize,
          long: long.filter((e) => e[0] >= begin),
          quality: northstarProbe().quality,
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          bytes: performance.getEntriesByType("resource").reduce((n, r) => n + r.transferSize, 0),
        };
      },
      Number(process.env.FRAMES || 120),
    );
    if (r.frames.every((frame) => frame[1] < 2)) throw Error("Scene was not drawing during " + name);
    const end = await perf();
    for (const k of ["TaskDuration", "ScriptDuration", "LayoutDuration", "RecalcStyleDuration"])
      r[k] = end[k] - start[k];
    const times = r.frames.map((f) => f[0]).sort((a, b) => a - b),
      mean = (a) => a.reduce((s, t) => s + t, 0) / a.length;
    r.summary = {
      fps: 1000 / mean(times),
      ms: [0.5, 0.95, 0.99].map((q) => times[Math.ceil(times.length * q) - 1]),
      low: 1000 / mean(times.slice(-Math.ceil(times.length * 0.01))),
      calls: mean(r.frames.map((f) => f[1])),
      triangles: mean(r.frames.map((f) => f[2])),
    };
    r.draws = await inventory();
    if (process.env.COMPARE && !process.env.REFERENCE) {
      r.comparison = await compare();
      if (name !== "driving") {
        r.paired = await paired();
        if (process.env.FOCUS) {
          r.repeats = [];
          for (let i = 0; i < 5; i++) r.repeats.push(await paired());
        }
      }
      console.log(
        name,
        "pixel diff",
        r.comparison.changed,
        r.comparison.nonzero,
        "draw pair",
        r.comparison.before.calls,
        r.comparison.after.calls,
      );
    }
    if (["spawn", "heights", "palace"].includes(name)) {
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.start");
      await p.waitForTimeout(1300);
      const { profile } = await cdp.send("Profiler.stop");
      r.samples = profile.nodes
        .sort((a, b) => b.hitCount - a.hitCount)
        .slice(0, 24)
        .map(({ hitCount, callFrame: f }) => [
          hitCount,
          f.functionName,
          f.url.split("/").pop(),
          f.lineNumber,
          f.columnNumber,
        ]);
      await cdp.send("Profiler.disable");
    }
    r.audio = [];
    for (const contextId of contexts) {
      const data = await audio.send("WebAudio.getRealtimeData", { contextId }).catch(() => null);
      if (data) r.audio.push(data.realtimeData);
    }
    console.log(name, r.summary);
    results.runs[name] = r;
    save();
    await snap(name);
  };
  if (process.env.TOUR) {
    results.views = {};
    const warp = async (x, z, yaw = 0) => {
      await p.evaluate(
        ([x, z, yaw]) => {
          delete window.__view;
          delete window.northstarView;
          window.northstarSet(x, z, 15, 0, "medium", yaw);
        },
        [x, z, yaw],
      );
      await p.waitForFunction(
        ([x, z]) => Math.hypot(northstarProbe().pose.x - x, northstarProbe().pose.z - z) < 10,
        [x, z],
      );
      await p.waitForTimeout(1900);
    };
    if (!process.env.FROM && !process.env.SHORT) {
      await warp(0, -200);
      await p.keyboard.down("w");
      results.route = [];
      try {
        for (let i = 0; i < 20; i++) {
          await p.waitForTimeout(500);
          results.route.push(await p.evaluate(() => northstarProbe().pose));
        }
      } finally {
        await p.keyboard.up("w");
      }
      console.log("travel", results.route[0], results.route.at(-1));
      save();
    }
    for (const r of RESIDENCES.slice(Number(process.env.FROM || 0))) {
      console.log("approach", r.key);
      const c = Math.cos(r.yaw),
        s = Math.sin(r.yaw),
        pt = (x, y, z) => [r.x + c * x + s * z, r.y + y, r.z - s * x + c * z];
      const physical = r.key === "sixteen";
      const [x, , z] = physical ? pt(8.3, 0, 4.7) : pt(r.gate, 0, PAD[r.tier][1] - 2);
      await warp(x, z, physical ? r.yaw + Math.PI : r.yaw);
      if (!physical) {
        await p.keyboard.press("KeyF");
        await p.waitForTimeout(750);
        if (await p.evaluate(() => northstarProbe().mode === "drive")) await p.keyboard.press("KeyF");
        await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"), null, {
          timeout: 15000,
        });
        await p.keyboard.press("KeyI");
        await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Leave"));
      }
      const checks = (results.views[r.key] = {});
      for (const room of INSIDES[r.key].rooms) {
        const [a, b, d, e] = room.box,
          u = (a + b) / 2,
          v = (d + e) / 2;
        const view = [...pt(u - 1.6, room.y + 2.6, e - 0.85), ...pt(u + 0.6, room.y + 1.9, v - 1.6)];
        await p.evaluate(async (view) => {
          window.__view = view;
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          if (window.__camera.position.distanceTo({ x: view[0], y: view[1], z: view[2] }) > 0.01)
            throw Error("Camera override failed");
        }, view);
        checks[room.key] = await compare();
        if (
          (r.key === "palace" && room.key.startsWith("T_")) ||
          (r.key === "winter" && room.key.startsWith("P_")) ||
          (physical && room.key === "hall")
        )
          await snap(r.key + "-room");
      }
      console.log(
        r.key,
        Object.keys(checks).length,
        "max pixels",
        Math.max(...Object.values(checks).map((x) => x.changed)),
      );
      save();
      await p.evaluate(() => delete window.__view);
      if (!physical) {
        await p.keyboard.press("KeyI");
        await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"));
        for (let j = 0; j < 3; j++) {
          await p.waitForTimeout(550);
          await p.keyboard.press("KeyF");
          await p.waitForTimeout(750);
          if (await p.evaluate(() => northstarProbe().mode === "drive")) break;
        }
        await p.waitForFunction(() => northstarProbe().mode === "drive", null, { timeout: 5000 });
      }
    }
    if (!process.env.SHORT) {
      await warp(0, -200);
      await p.keyboard.press("KeyH");
      await p.waitForTimeout(1200);
      results.mode = await p.evaluate(() => northstarProbe().mode);
      if (results.mode === "ship") {
        await p.keyboard.down("KeyW");
        await p.waitForTimeout(6500);
        await p.keyboard.up("KeyW");
        await p.keyboard.down("ArrowUp");
        await run("flight");
        await p.keyboard.up("ArrowUp");
        results.flight = await p.evaluate(() => northstarProbe().ship);
      }
    }
  } else {
    if (!process.env.FOCUS) {
      await run("spawn");
      await p.keyboard.down("w");
      try {
        await run("driving");
      } finally {
        await p.keyboard.up("w");
      }
      await run("aerial", [0, 270, -400, 0, 0, 0]);
      await p.evaluate(() => {
        delete window.northstarView;
        window.northstarSet(0, -200, 22, 1, "medium");
      });
      await run("rain", [0, 12, -200, 0, 4, -300]);
      await p.evaluate(() => {
        delete window.northstarView;
        window.northstarSet(-1622, -1640, 15, 0, "medium");
      });
      await p.waitForFunction(() => Math.abs(northstarProbe().pose.x + 1622) < 20);
      await run("forest");
    }
    const home = RESIDENCES.find((h) => h.key === "palace"),
      z = PAD[home.tier][1] - 2;
    const x0 = home.x + Math.cos(home.yaw) * home.gate + Math.sin(home.yaw) * z,
      z0 = home.z - Math.sin(home.yaw) * home.gate + Math.cos(home.yaw) * z;
    await p.evaluate(
      ([x, z, yaw]) => {
        delete window.northstarView;
        window.northstarSet(x, z, 15, 0, "medium", yaw);
      },
      [x0, z0, home.yaw],
    );
    await p.waitForFunction(
      ([x, z]) => {
        const a = northstarProbe().pose;
        return Math.hypot(a.x - x, a.z - z) < 10;
      },
      [x0, z0],
    );
    if (process.env.FOCUS) {
      // Cold direct jumps can reach the gate while the first scene is still compiling.
      await p.waitForFunction(() => window.northstarRenderer.info.render.frame > 100);
    }
    await run("heights");
    await p.keyboard.press("KeyF");
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"));
    const t = Date.now();
    await p.keyboard.press("KeyI");
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Leave"));
    results.enterMs = Date.now() - t;
    await run("palace");
    await p.keyboard.press("KeyI");
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"));
    results.revisit = [];
    for (let i = 0; i < 4; i++) {
      const start = Date.now();
      await p.keyboard.press("KeyI");
      await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Leave"));
      results.revisit.push([
        Date.now() - start,
        await p.evaluate(() => ({ ...northstarRenderer.info.memory, heap: performance.memory.usedJSHeapSize })),
      ]);
      await p.keyboard.press("KeyI");
      await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"));
    }
  }
  if (process.env.TRACE) {
    const gc = [],
      threads = [];
    cdp.on("Tracing.dataCollected", ({ value }) => {
      for (const e of value) {
        if (e.name === "thread_name" && e.args?.name === "CrRendererMain") threads.push(e.tid);
        if (e.ph === "X" && /^(MinorGC|MajorGC)$/.test(e.name)) gc.push({ name: e.name, tid: e.tid, ms: e.dur / 1000 });
      }
    });
    await cdp.send("Tracing.start", { categories: "devtools.timeline,v8", transferMode: "ReportEvents" });
    await p.waitForTimeout(6000);
    const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
    await cdp.send("Tracing.end");
    await done;
    results.trace = { seconds: 6, threads, gc };
    await cdp.send("HeapProfiler.collectGarbage");
    results.liveHeap = await p.evaluate(() => performance.memory.usedJSHeapSize);
    results.longTasks = await p.evaluate(() => window.long);
  }
  // Record independently of benchmarks. Preserve presentation timestamps from Chromium.
  const frames = [];
  cdp.on("Page.screencastFrame", (e) => {
    frames.push(e);
    void cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId });
  });
  const origin = await p.evaluate(() => window.__camera.position.toArray());
  for (const reference of [true, false]) {
    frames.length = 0;
    await p.evaluate((ref) => (window.__velocityOff = ref), reference);
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 3 });
    await p.evaluate(async (origin) => {
      const [x, y, z] = origin,
        c = { x, y, z };
      for (let i = 0; i < 180; i++) {
        const angle = (i * Math.PI) / 90;
        window.__view = [c.x, c.y, c.z, c.x + Math.sin(angle), c.y, c.z + Math.cos(angle)];
        await new Promise(requestAnimationFrame);
      }
    }, origin);
    await cdp.send("Page.stopScreencast");
    if (frames.length < 2) throw Error("No rotation frames recorded");
    const encode = async (frames, out) => {
      const sharp = (await import("sharp")).default,
        images = [];
      for (const f of frames)
        images.push(await sharp(Buffer.from(f.data, "base64")).resize(640, 360).removeAlpha().raw().toBuffer());
      const delay = frames.map((f, i) =>
        Math.max(
          10,
          Math.round(
            ((frames[i + 1]?.metadata.timestamp ?? f.metadata.timestamp + 0.05) - f.metadata.timestamp) * 1000,
          ),
        ),
      );
      await sharp(Buffer.concat(images), {
        raw: { width: 640, height: 360 * frames.length, pageHeight: 360, channels: 3 },
      })
        .webp({ delay, loop: 0, quality: 83 })
        .toFile(out + ".webp");
    };
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        "let text='';for await(const part of process.stdin)text+=part;await (" +
          encode.toString() +
          ")(JSON.parse(text),process.argv[1])",
        out + (reference ? "/unculled" : "/rotation"),
      ],
      { input: JSON.stringify(frames), windowsHide: true },
    );
    console.log("rotation frames", frames.length);
  }
} finally {
  save();
  await browser?.close();
  server.kill();
}
