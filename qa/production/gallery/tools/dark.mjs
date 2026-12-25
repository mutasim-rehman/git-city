// Opens the darkroom in a hidden browser, so shoot.mjs gets its pictures without a window. Needs loop.mjs.
//   node dark.mjs start      node dark.mjs stop
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "../../../.."), tmp = path.join(root, "qa/ink/tmp"), note = path.join(tmp, "dark.json"), profile = path.join(tmp, "dark-profile");
const CHROME = [process.env.FILM_BROWSER, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => f && fs.existsSync(f));
const close = () => { if (!fs.existsSync(note)) return; const { pid } = JSON.parse(fs.readFileSync(note, "utf8")); process.platform === "win32" ? spawnSync("taskkill", ["/pid", String(pid), "/t", "/f"], { windowsHide: true }) : process.kill(pid); fs.rmSync(note, { force: true }); };
close();
if (process.argv[2] === "start") {
  fs.rmSync(profile, { recursive: true, force: true });
  const kid = spawn(CHROME, ["--headless=new", "--user-data-dir=" + profile, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--window-size=1280,800", `http://localhost:${fs.readFileSync(path.join(tmp, "port.txt"), "utf8").trim()}/darkroom`], { detached: true, stdio: "ignore", windowsHide: true });
  kid.unref(); fs.writeFileSync(note, JSON.stringify({ pid: kid.pid })); console.log("darkroom open");
} else console.log("darkroom closed");
