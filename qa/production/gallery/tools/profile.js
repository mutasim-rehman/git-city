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
// Frames a second without showing the picture. The preview browser copies every shown frame, which can hold
// even an empty page at 16. Here the last pass goes to a hidden picture and the interface is put away, so only
// the game itself counts. The graphics chip saves power until it has been busy for a while, so it is warmed up first.
window.__real = async (ms = 1500, warm = 2600, then) => {
  const page = document.createElement("style");
  page.textContent = "body *{animation:none!important;transition:none!important}main *:not(:has(canvas)):not(canvas){display:none!important}";
  document.head.append(page);
  const r = await window.__renderer(), own = r.render;
  let hidden = null, frames = 0;
  r.render = function (scene, camera) {
    const to = r.getRenderTarget();
    if (to && !hidden) hidden = new to.constructor(r.domElement.width, r.domElement.height, { depthBuffer: false });
    if (scene.isScene) frames++;
    if (to || !hidden) return own.call(this, scene, camera);
    r.setRenderTarget(hidden); own.call(this, scene, camera); r.setRenderTarget(null);
  };
  const count = async () => {
    frames = 0;
    const t = performance.now();
    await new Promise((d) => setTimeout(d, ms));
    return Math.round((frames / (performance.now() - t)) * 1000);
  };
  await new Promise((d) => setTimeout(d, warm));
  let fps = await count();
  // A second way of drawing the same place, measured straight after the first.
  if (then) { then(); await new Promise((d) => setTimeout(d, 500)); fps = [fps, await count()]; }
  r.render = own; hidden?.dispose(); page.remove();
  return fps;
};
// The honest cost of a picture, free of the browser's pacing. One frame is drawn again and again until the chip is
// warm, then timed: milliseconds a frame for the world alone, with everything drawn and with hiding on.
// The ink pass adds about 5 ms at 1280 x 800. await window.__cost() measures where you are,
// await window.__costsAt(["avenue", "food"]) goes round a list and fills window.__duels.
window.__cost = async (n = 12) => {
  const r = await window.__renderer(), own = r.render;
  return new Promise((done) => {
    r.render = function (scene, camera) {
      const to = r.getRenderTarget();
      if (!scene.isScene || !to) return own.call(this, scene, camera);
      r.render = own;
      const pixel = new Uint16Array(4), wait = () => r.readRenderTargetPixels(to, 0, 0, 1, 1, pixel), out = { all: [], now: [] }, count = {};
      const run = (all, k) => { window.__all = all; const t = performance.now(); for (let i = 0; i < k; i++) own.call(r, scene, camera); wait(); count[all ? "all" : "now"] = [r.info.render.triangles, r.info.render.calls]; return (performance.now() - t) / k; };
      for (const t = performance.now(); performance.now() - t < 900; ) run(true, 4);
      for (let i = 0; i < 3; i++) { out.all.push(run(true, n)); out.now.push(run(false, n)); }
      window.__all = false;
      const mid = (l) => Math.round(l.sort((p, q) => p - q)[1] * 10) / 10;
      done({ all: mid(out.all), now: mid(out.now), before: count.all, after: count.now });
    };
  });
};
window.__costsAt = async (names, tier = "high") => {
  const out = (window.__duels = {});
  window.__duelDone = false;
  for (const n of names) {
    const [x, z, h, w, y] = window.__S[n];
    window.northstarSet(x, z, h, w, tier, y);
    await new Promise((d) => setTimeout(d, 3200));
    out[n] = await window.__cost();
  }
  window.__duelDone = true;
  return out;
};
// Speed at a list of places: await window.__speed(["avenue", "bazaar"]) after __go. Also counts what is drawn.
window.__speed = async (names, ms = 2500, tier = "high") => {
  const out = {};
  for (const n of names) {
    const [x, z, h, w, y] = window.__S[n];
    window.northstarSet(x, z, h, w, tier, y);
    await new Promise((d) => setTimeout(d, 3500));
    const real = await window.__real(ms);
    out[n] = { ...(await window.__gpu(1200)), fps: real };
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

// Proof that hiding things never changes the picture. Draws one frame three times: everything, with hiding on,
// everything again. Returns how many pixels differ (the second number is the noise between two equal frames),
// where they are, and what each way costs: await window.__same().
window.__same = async () => {
  const r = await window.__renderer(), own = r.render;
  return new Promise((done) => {
    r.render = function (scene, camera) {
      const to = r.getRenderTarget();
      if (!scene.isScene || !to) return own.call(this, scene, camera);
      r.render = own;
      const w = to.width, h = to.height, shots = [], cost = [];
      for (const all of [true, false, true]) {
        window.__all = all;
        own.call(r, scene, camera);
        cost.push([r.info.render.calls, r.info.render.triangles]);
        const a = new Uint16Array(w * h * 4);
        r.readRenderTargetPixels(to, 0, 0, w, h, a);
        shots.push(a);
      }
      window.__all = false;
      const differ = (a, b) => {
        let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
        for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) { const p = i / 4, x = p % w, y = h - 1 - ((p / w) | 0); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return n ? { n, box: [x0, y0, x1, y1] } : 0;
      };
      done({ missing: differ(shots[0], shots[1]), noise: differ(shots[0], shots[2]), size: [w, h], all: cost[0], now: cost[1] });
    };
  });
};
// The same proof at a list of views: await window.__proof([[name, [x, y, z, look x, look y, look z], hour], ...]).
window.__proof = async (views) => {
  const out = (window.__proofs = {});
  for (const [name, v, hour = 16.4] of views) {
    const dx = v[3] - v[0], dz = v[5] - v[2], l = Math.hypot(dx, dz) || 1;
    window.northstarSet(v[0] - (dx / l) * 34, v[2] - (dz / l) * 34, hour, 0, "high", Math.atan2(-dx, -dz));
    window.__view = v;
    await new Promise((d) => setTimeout(d, 3000));
    out[name] = await window.__same();
  }
  window.__view = undefined;
  return out;
};
// The cost of a complete picture: game logic, world and ink, one after another without waiting for the screen.
// The preview browser hands out pictures at its own pace, so this is the number to compare.
// await __whole() gives milliseconds where you stand. __wholeAt([["food", "high"], ...]) goes round a list and fills __wholes.
window.__whole = async (n = 40) => {
  const r = await window.__renderer(), state = window.__scene.__r3f.root.getState(), g = r.getContext(), px = new Uint8Array(4);
  const run = (k) => {
    const t = performance.now();
    let logic = 0;
    for (let i = 0; i < k; i++) { const a = performance.now(); state.advance(a); logic += performance.now() - a; }
    // Reading one point back waits until the graphics chip has finished everything.
    r.setRenderTarget(null);
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
    return [(performance.now() - t) / k, logic / k];
  };
  for (const t = performance.now(); performance.now() - t < 1500; ) run(6);
  const mid = [run(n), run(n), run(n)].sort((a, b) => a[0] - b[0])[1].map((v) => Math.round(v * 10) / 10);
  return { ms: mid[0], script: mid[1], size: [r.domElement.width, r.domElement.height] };
};
window.__wholeAt = async (list) => {
  window.__wholes = {};
  window.__wholesDone = false;
  for (const [name, tier = "high"] of list) {
    const [x, z, hour, weather, yaw] = window.__S[name];
    window.northstarSet(x, z, hour, weather, tier, yaw);
    await new Promise((d) => setTimeout(d, 3600));
    window.__wholes[name + "-" + tier] = await window.__whole();
  }
  window.__wholesDone = true;
};
// Change the quality while playing: __quality([["avenue", "low"], ["avenue", "high"]]) fills __changes with
// what the graphics driver complained about and with the longest stop in milliseconds.
window.__quality = async (list, ms = 5200) => {
  const r = await window.__renderer(), g = r.getContext(), said = [], own = console.error;
  console.error = (...a) => { said.push(a.map(String).join(" ").slice(0, 400)); own(...a); };
  while (g.getError()) {}
  window.__changes = [];
  for (const [name, tier] of list) {
    const [x, z, hour, weather, yaw] = window.__S[name];
    let last = performance.now(), longest = 0, on = true;
    const tick = () => { const now = performance.now(); longest = Math.max(longest, now - last); last = now; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    window.northstarSet(x, z, hour, weather, tier, yaw);
    await new Promise((d) => setTimeout(d, ms));
    on = false;
    window.__changes.push({ place: name, tier, driver: g.getError(), errors: said.length, stop: Math.round(longest) });
  }
  console.error = own;
  window.__changes.push(said.slice(0, 2), "done");
};
