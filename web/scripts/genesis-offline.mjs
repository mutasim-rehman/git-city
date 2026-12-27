// Serve an in-memory client build to Playwright, including real city workers and public assets.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
export async function offline(p) {
  const { build } = createRequire(import.meta.url)("esbuild");
  const options = {
    bundle: true,
    write: false,
    tsconfig: "tsconfig.json",
    jsx: "automatic",
    minify: true,
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_RENDER_TEST": '"1"',
      "process.env": "{}",
      "import.meta.url": "location.href",
    },
    external: ["/*.woff2", "/*.png", "/*.jpg", "/*.webp", "/*.svg"],
  };
  const files = new Map();
  const result = await build({
    ...options,
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {createRoot} from "react-dom/client";
 import App from "./src/app/page";
 import {stroller} from "@/game/world/plough";
 import {shelter} from "@/game/world/shelter";
 window.qaWalker=()=>[stroller.x,stroller.z,stroller.y,shelter.here?.room.key];
 import {createElement} from "react";
 createRoot(document.getElementById("app")).render(createElement(App));
 `,
    },
    outfile: "main.js",
    plugins: [
      {
        name: "client",
        setup(build) {
          build.onResolve({ filter: /^next\/dynamic$/ }, () => ({ path: "dynamic", namespace: "qa" }));
          build.onLoad({ filter: /.*/, namespace: "qa" }, () => ({
            resolveDir: process.cwd(),
            contents: `
 import React from "react";
 export default loader=>React.lazy(()=>loader().then(defaultExport=>({default:defaultExport})));
 `,
          }));
        },
      },
    ],
  });
  for (const f of result.outputFiles) files.set(path.basename(f.path), f.contents);
  for (const file of [
    "lib/city/layout",
    "ink/build/city",
    "ink/build/floor",
    "components/city/terrain",
    "ink/nature/leaves",
    "ink/build/genesis/inside/inside",
  ]) {
    const name = file + ".worker.ts";
    files.set(path.basename(name), (await build({ ...options, entryPoints: ["src/" + name] })).outputFiles[0].contents);
  }
  const root = path.resolve("public");
  await p.route("**/*", (r) => {
    const url = new URL(r.request().url()),
      key = path.basename(url.pathname);
    if (url.hostname !== "localhost") return r.abort();
    if (url.pathname === "/")
      return r.fulfill({
        contentType: "text/html",
        body: '<!doctype html><style>body{margin:0}*{box-sizing:border-box}.ns-world .flex-1{flex:1;min-height:0;width:100%;position:relative;height:100%}.absolute{position:absolute}.inset-0{inset:0}.relative{position:relative}</style><link rel="stylesheet" href="/main.css"><div id="app"></div><script src="/main.js"></script>',
      });
    if (files.has(key))
      return r.fulfill({
        contentType: key.endsWith("css") ? "text/css" : "text/javascript",
        body: Buffer.from(files.get(key)),
      });
    const asset = path.resolve(root, "." + url.pathname);
    return asset.startsWith(root + path.sep) && fs.statSync(asset, { throwIfNoEntry: false })?.isFile()
      ? r.fulfill({ path: asset })
      : r.fulfill({ status: 404, body: "" });
  });
}
