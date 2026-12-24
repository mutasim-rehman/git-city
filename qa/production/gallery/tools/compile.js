// How long each shader takes to build. Load it before the game opens its canvas: every wait over 4 ms lands in
// window.__compiles as [when, how long, which]. Set window.__cold = true first to get past the browser's saved copies.
(() => {
  const P = WebGL2RenderingContext.prototype, source = P.shaderSource, attach = P.attachShader, get = P.getProgramParameter, uni = P.getActiveUniform;
  const text = new WeakMap(), parts = new WeakMap(), log = (window.__compiles = []);
  P.shaderSource = function (s, t) {
    text.set(s, t);
    if (window.__cold) t = t.replace(/(#version[^\n]*\n)/, "$1//" + Math.random() + "\n");
    return source.call(this, s, t);
  };
  P.attachShader = function (p, s) { (parts.get(p) ?? parts.set(p, []).get(p)).push(s); return attach.call(this, p, s); };
  const name = (p) => {
    const t = (parts.get(p) ?? []).map((s) => text.get(s) ?? ""), all = t.join("");
    const flags = ["USE_INSTANCING", "INK_DRAW", "INK_SHINE", "LEAF_LOW", "LEAF_FAR", "LEAF_TURF", "INK_MOVES", "INK_OWN", "INK_TRUE", "DEPTH_PACKING", "USE_MAP", "DOUBLE_SIDED"].filter((f) => all.includes("#define " + f));
    return ((all.match(/#define SHADER_NAME (\S+)/) ?? [])[1] ?? "?") + " " + t.map((x) => x.length).join("+") + " " + flags.join(",");
  };
  const wrap = (own) => function (p, ...a) {
    const from = performance.now(), v = own.call(this, p, ...a), took = performance.now() - from;
    if (took > 4) log.push([Math.round(from), Math.round(took), name(p)]);
    return v;
  };
  P.getProgramParameter = wrap(get);
  P.getActiveUniform = wrap(uni);
  P.getProgramInfoLog = wrap(P.getProgramInfoLog);
  // Every pause between frames longer than 120 ms, as [when, how long].
  const gaps = (window.__gaps = []);
  let last = performance.now();
  const tick = () => { const now = performance.now(); if (now - last > 120) gaps.push([Math.round(last), Math.round(now - last)]); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();
