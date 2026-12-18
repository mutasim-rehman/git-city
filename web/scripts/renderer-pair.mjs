// Comparable subset, real Crown Park transforms. No GLSL-only passes on either side.
import { registerHooks, createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
registerHooks({
  resolve(id, ctx, next) {
    return next(
      id.startsWith(".") && !/\.[jt]s$/.test(id) ? id + ".ts" : id,
      ctx,
    );
  },
});
const { prepare } = await import("../src/components/city/blocks.ts");
const { design } = await import("../src/lib/city/design.ts");
const { scenery } = await import("../src/lib/city/scenery.ts");
const { soundLayout, parcels } = await import("../src/lib/city/sound.ts");
const layout = soundLayout(
  parcels().map((_, i) => ({ id: String(i), height: 45 })),
);
const landscape = scenery(layout, 127);
const items = [...landscape.stone, ...design(new Set()).stone];
const blocks = ["-1,-3", "-1,-2", "0,-3", "0,-2"]
  .flatMap((key) => prepare([], key, false).batches)
  .filter((b) => !["shade", "pool", "glass"].includes(b.kind))
  .map((b) => ({ kind: b.kind, matrix: [...b.matrix], color: [...b.color] }));
const repeats = process.argv[2] === "1" ? 1 : 10;
const out = "../qa/render/" + (repeats === 1 ? "backends" : "stress");
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const results = [];
try {
  for (const api of ["webgl", "webgpu", "webgpu", "webgl"]) {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 675 },
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 300));
    });
    await page.route("**/*", (route) => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (!name)
        return route.fulfill({
          contentType: "text/html",
          body: "<style>body{margin:0}</style>",
        });
      if (!/^three\.(module|webgpu|core)\.js$/.test(name)) return route.abort();
      return route.fulfill({
        contentType: "application/javascript",
        path: path.join("node_modules/three/build", name),
      });
    });
    await page.goto("http://localhost:3999");
    const report = await page.evaluate(
      async ({ api, items, blocks, repeats }) => {
        const T = await import(
          api === "webgl" ? "/three.module.js" : "/three.webgpu.js"
        );
        const r =
          api === "webgl" ? new T.WebGLRenderer() : new T.WebGPURenderer();
        if (api === "webgpu") {
          await r.init();
          if (!r.backend.isWebGPUBackend) return { api, unavailable: true };
        }
        document.body.appendChild(r.domElement);
        r.setSize(1200, 675);
        r.toneMapping = T.ACESFilmicToneMapping;
        const scene = new T.Scene(),
          camera = new T.PerspectiveCamera(55, 1200 / 675, 0.35, 6500);
        scene.background = new T.Color("#91c9e3");
        scene.fog = new T.Fog("#bedfee", 60, 1000);
        const sun = new T.DirectionalLight("#ffedd1", 3);
        sun.position.set(120, 230, 60);
        scene.add(sun, new T.HemisphereLight("#ceeaff", "#dda982", 1.4));
        const mat = new T.MeshStandardMaterial({ roughness: 0.76 });
        for (const { kind, matrix, color } of blocks) {
          const g =
            kind === "ball"
              ? new T.IcosahedronGeometry(0.5)
              : kind === "pole" || kind === "canopy"
                ? new T.CylinderGeometry(
                    kind === "pole" ? 0.5 : 0.065,
                    0.5,
                    1,
                    7,
                  )
                : new T.BoxGeometry();
          const mesh = new T.InstancedMesh(g, mat, color.length / 3);
          mesh.instanceMatrix.array.set(matrix);
          mesh.instanceColor = new T.InstancedBufferAttribute(
            new Float32Array(color),
            3,
          );
          scene.add(mesh);
        }
        const city = new T.InstancedMesh(
            new T.BoxGeometry(),
            mat,
            items.length,
          ),
          o = new T.Object3D();
        items.forEach(([x, y, z, w, h, d, col, rx = 0, rz = 0, ry = 0], i) => {
          o.position.set(x, y, z);
          o.rotation.set(rx, ry, rz, "YXZ");
          o.scale.set(w, h, d);
          o.updateMatrix();
          city.setMatrixAt(i, o.matrix);
          city.setColorAt(i, new T.Color(col));
        });
        scene.add(city);
        // Repeat the same moving view within a refresh to get past the vsync cap.
        const frames = [];
        for (let i = 0; i < 151; i++) {
          const t = await new Promise(requestAnimationFrame);
          if (i >= 30) frames.push(t);
          for (let j = 0; j < repeats; j++) {
            camera.position.set(
              1,
              4.5,
              -214 + Math.sin(((i + 0.01 * j) * Math.PI) / 75) * 8,
            );
            camera.lookAt(6, 4, -255);
            r.render(scene, camera);
          }
        }
        const ms = frames
          .slice(1)
          .map((t, i) => t - frames[i])
          .sort((a, b) => a - b);
        return {
          api,
          instances: scene.children.reduce((n, m) => n + (m.count || 0), 0),
          rendersPerFrame: repeats,
          p50: ms[60],
          p95: ms[114],
          fps: 120000 / (frames.at(-1) - frames[0]),
        };
      },
      { api, items, blocks, repeats },
    );
    console.log(report);
    results.push(report);
    if (!report.unavailable)
      await page.screenshot({ path: out + "/" + api + ".png" });
    await page.close();
  }
  fs.writeFileSync(out + "/timing.json", JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
