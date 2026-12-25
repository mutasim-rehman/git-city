// The shot list. Each file holds a few shots. A file is read again when it has changed, so
// a camera can be moved without loading the world again. A file with a mistake in it is
// left out and named in the report. It does not stop the others.
const files = (new URL(import.meta.url).searchParams.get("v") ?? "").split(",").filter(Boolean).map((f) => { const i = f.lastIndexOf("."); return { name: f.slice(0, i), stamp: f.slice(i + 1) }; });
const parts = await Promise.all(files.map((f) => import("./" + f.name + ".js?v=" + f.stamp).then((m) => ({ ...f, make: m.default }), (e) => ({ ...f, wrong: e }))));
export default (kit) => parts.flatMap((p) => {
  try { if (p.wrong) throw p.wrong; return p.make(kit).map((s) => ({ ...s, from: p.name + "." + p.stamp })); }
  catch (e) { console.error("film/shots/" + p.name + ".js: " + (e?.stack ?? e)); return []; }
});
