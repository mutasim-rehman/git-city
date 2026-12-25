// Where things are, for every script of the film.
import path from "node:path";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
export const root = path.resolve(import.meta.dirname, "..");
export const FILM = path.join(root, "film");
export const OUT = path.join(FILM, "out");
export const PORT = Number(process.env.FILM_PORT ?? 3180);
export const PYTHON = (() => {
  if (process.env.FILM_PYTHON) return process.env.FILM_PYTHON;
  // On Windows the word "python" may only open the shop, so look where the installer puts it.
  const home = path.join(process.env.LOCALAPPDATA ?? "", "Programs/Python");
  const own = process.platform === "win32" && fs.existsSync(home) ? fs.readdirSync(home).sort().reverse().map((d) => path.join(home, d, "python.exe")).find((f) => fs.existsSync(f)) : null;
  return own ?? "python3";
})();
/** ffmpeg from FILM_FFMPEG, from the path, or the copy that comes with the Python package imageio-ffmpeg. */
export const FFMPEG = (() => {
  if (process.env.FILM_FFMPEG) return process.env.FILM_FFMPEG;
  if (spawnSync("ffmpeg", ["-version"], { windowsHide: true }).status === 0) return "ffmpeg";
  const p = spawnSync(PYTHON, ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8", windowsHide: true }).stdout?.trim();
  if (p && fs.existsSync(p)) return p;
  throw Error("ffmpeg not found. Set FILM_FFMPEG.");
})();
