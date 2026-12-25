// Lets plain node run the game's TypeScript: node --import ./hook.mjs script.mjs
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
const root = fileURLToPath(new URL("../../src/", import.meta.url));
registerHooks({
  resolve(spec, ctx, next) {
    let path = null;
    if (spec.startsWith("@/")) path = join(root, spec.slice(2));
    else if (spec.startsWith(".") && ctx.parentURL?.startsWith("file:")) path = join(dirname(fileURLToPath(ctx.parentURL)), spec);
    if (path)
      for (const e of ["", ".ts", ".tsx", "/index.ts", ".json"])
        if (existsSync(path + e) && (e || /\.\w+$/.test(path))) return { url: pathToFileURL(path + e).href, shortCircuit: true, format: (path + e).endsWith(".json") ? "json" : "module" };
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url.startsWith("file:") && /\.tsx?$/.test(url)) return { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8"), { mode: "transform" }) };
    return next(url, ctx);
  },
});
