// Where the time goes. window.__profile(6000) resolves to the busiest functions and the longest stalls.
// Needs the page header the test loop sends ("document-policy: js-profiling").
(() => {
  window.__profile = async (ms = 6000, top = 16) => {
    const p = new Profiler({ sampleInterval: 5, maxBufferSize: 200000 });
    const ticks = [];
    let on = true, last = performance.now();
    const tick = () => { const n = performance.now(); ticks.push([last, n]); last = n; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    await new Promise((r) => setTimeout(r, ms));
    on = false;
    const t = await p.stop();
    const name = (f) => { const x = t.frames[f]; return (x.name || "anon") + (x.line ? "@" + x.line + ":" + x.column : ""); };
    const spans = t.samples.map((s, i) => [s.timestamp, Math.min(400, (t.samples[i + 1]?.timestamp ?? s.timestamp) - s.timestamp), s.stackId]);
    const sum = (from, to) => {
      const self = {}, whole = {};
      for (const [at, dt, id] of spans) {
        if (at < from || at > to || id === undefined) continue;
        const seen = new Set();
        let s = t.stacks[id];
        const leaf = name(s.frameId);
        self[leaf] = (self[leaf] || 0) + dt;
        while (s) { const n = name(s.frameId); if (!seen.has(n)) { seen.add(n); whole[n] = (whole[n] || 0) + dt; } s = s.parentId === undefined ? null : t.stacks[s.parentId]; }
      }
      const best = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => n + " " + Math.round(v));
      return { self: best(self, top), whole: best(whole, top + 12) };
    };
    const gaps = ticks.map(([a, b]) => b - a).sort((a, b) => a - b);
    const worst = [...ticks].sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 3).map(([a, b]) => ({ ms: Math.round(b - a), ...sum(a, b) }));
    return { frames: ticks.length, middle: Math.round(gaps[gaps.length >> 1]), slow: Math.round(gaps[Math.floor(gaps.length * 0.95)]), ...sum(0, 1e12), worst };
  };
})();
// Time spent on the graphics chip, by pass: window.__gpu(2500) resolves to milliseconds per frame.
// window.__trials([[name, on, off], ...]) repeats it with parts of the scene switched off.
(() => {
  let renderer = null;
  window.__renderer = () => new Promise((done) => {
    if (renderer) return done(renderer);
    const s = window.__scene, own = s.onBeforeRender;
    s.onBeforeRender = function (r, ...rest) { renderer = r; s.onBeforeRender = own; done(r); return own?.call(this, r, ...rest); };
  });
  window.__gpu = async (ms = 2500) => {
    const r = await window.__renderer(), g = r.getContext(), ext = g.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!ext) return "no timer";
    const own = r.render, sums = {}, wait = [];
    let frames = 0, calls = 0, tris = 0, busy = false, on = true;
    const t0 = performance.now();
    r.render = function (scene, camera) {
      if (busy || !on) return own.call(r, scene, camera);
      busy = true;
      const label = scene.isScene ? "scene" : scene.material?.uniforms?.sceneColor ? "ink" : "fit";
      const q = g.createQuery();
      g.beginQuery(ext.TIME_ELAPSED_EXT, q);
      own.call(r, scene, camera);
      g.endQuery(ext.TIME_ELAPSED_EXT);
      if (label === "scene") { frames++; calls += r.info.render.calls; tris += r.info.render.triangles; }
      wait.push([label, q]);
      busy = false;
    };
    await new Promise((d) => setTimeout(d, ms));
    on = false;
    r.render = own;
    const span = performance.now() - t0;
    await new Promise((d) => setTimeout(d, 400));
    for (const [label, q] of wait) if (g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) { (sums[label] ||= []).push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6); g.deleteQuery(q); }
    const mid = (a) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1] * 10) / 10;
    return { fps: Math.round((frames / span) * 1000), ...Object.fromEntries(Object.entries(sums).map(([k, a]) => [k, mid(a)])), calls: Math.round(calls / frames), tris: Math.round(tris / frames), size: [r.domElement.width, r.domElement.height] };
  };
  window.__trials = async (list, ms = 1500) => {
    const out = { all: await window.__gpu(ms) };
    for (const [name, on, off] of list) { const kept = on(); await new Promise((d) => setTimeout(d, 200)); out[name] = await window.__gpu(ms); off(kept); }
    return out;
  };
})();
// Speed at a list of places: await window.__speed(["avenue", "bazaar"]) after __go. Also counts what is drawn.
window.__speed = async (names, ms = 2500, tier = "high") => {
  const out = {};
  for (const n of names) {
    const [x, z, h, w, y] = window.__S[n];
    window.northstarSet(x, z, h, w, tier, y);
    await new Promise((d) => setTimeout(d, 3500));
    out[n] = await window.__gpu(ms);
  }
  return (window.__speeds = out);
};
// What is drawn, by kind: await window.__census() lists triangles and draw calls in view, grouped by name or material.
window.__census = async (top = 30) => {
  const s = window.__scene, cam = window.__camera, out = {};
  const box = { all: [0, 0] };
  const V = cam.position.constructor, M = cam.matrixWorld.constructor;
  const pv = new M().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
  const planes = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([r, k]) => { const p = [0, 1, 2, 3].map((c) => pv[c * 4 + 3] + k * pv[c * 4 + r]); const l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); });
  const v = new V();
  s.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry, m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.frustumCulled !== false) {
      const sp = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere));
      v.copy(sp.center).applyMatrix4(o.matrixWorld);
      const r = sp.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (planes.some((p) => p[0] * v.x + p[1] * v.y + p[2] * v.z + p[3] < -r)) return;
    }
    const n = g.index ? Math.min(g.index.count, g.drawRange.count === Infinity ? 1e12 : g.drawRange.count) : Math.min(g.attributes.position?.count || 0, g.drawRange.count === Infinity ? 1e12 : g.drawRange.count);
    const t = Math.round(n / 3) * (o.isInstancedMesh ? o.count : 1);
    let p = o, name = o.name;
    while (!name && p.parent) { p = p.parent; name = p.name; }
    const key = (name || "?") + " | " + (m?.name || m?.type || "") + (o.castShadow ? " | shadow" : "");
    const e = (out[key] ||= { tris: 0, draws: 0, cast: 0 });
    e.tris += t; e.draws++; if (o.castShadow) e.cast += t;
    box.all[0] += t; box.all[1]++;
  });
  return { all: box.all, list: Object.entries(out).sort((a, b) => b[1].tris - a[1].tris).slice(0, top).map(([k, e]) => `${k}: ${e.tris} in ${e.draws}`) };
};
// What each kind of thing costs on the graphics chip: await window.__costs(["leaf", "coach"], 1200).
// Every word is matched against the shader name and the path of the object. "small" draws a sixteenth of the
// picture, which leaves only the cost of the shapes. "shadows" stops redrawing the shadow map.
window.__costs = async (words, ms = 1200) => {
  const r = await window.__renderer(), s = window.__scene, wait = (t) => new Promise((d) => setTimeout(d, t));
  const path = (o) => { let p = o, a = []; for (let i = 0; i < 4 && p; i++) { a.push((p.name || p.type) + "*" + p.children.length); p = p.parent; } const m = Array.isArray(o.material) ? o.material[0] : o.material; return a.join("<") + "|" + (m?.customProgramCacheKey?.() || "").slice(0, 40) + "|" + (o.isInstancedMesh ? "inst" : "one"); };
  const out = {}, base = [];
  const run = async (name) => { const g = await window.__gpu(ms); out[name] = g.scene; return g.scene; };
  base.push(await run("all"));
  const own = r.setRenderTarget;
  r.setRenderTarget = function (t, ...a) { if (t?.depthTexture && t.width > 600) { t.viewport.set(0, 0, t.width / 4, t.height / 4); } return own.call(this, t, ...a); };
  await wait(200); await run("small");
  r.setRenderTarget = function (t, ...a) { if (t?.depthTexture && t.width > 600) t.viewport.set(0, 0, t.width, t.height); return own.call(this, t, ...a); };
  await wait(200); r.setRenderTarget = own;
  const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; await wait(200); await run("no shadows"); r.shadowMap.autoUpdate = auto;
  for (const w of words) {
    const kept = [];
    s.traverse((o) => { if (o.isMesh && (typeof w === "string" ? path(o).includes(w) : w[1](o, path(o)))) { kept.push([o, o.layers.mask]); o.layers.mask = 0; } });
    await wait(200); await run("no " + (typeof w === "string" ? w : w[0])); for (const [o, m] of kept) o.layers.mask = m;
  }
  await wait(200); await run("all again");
  return out;
};
