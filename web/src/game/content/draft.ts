import * as T from "three";
import type { PaperKind } from "@/ink/build/workshop";
import { getGameCarConfig, streetTuning, type CarVariant } from "./cars";
import { buildGreenhouseGlass, sharedCoach } from "./vehicleBuilder";
import { paints } from "./Coachwork";

/**
 * The designer's sheet on the garage wall. It is drawn from the car itself: the
 * body is looked at square from the side and from the front, and every edge the
 * eye would see becomes a pen line. So the drawing is always true to the car.
 */
const W = 2048, H = 940, METRE = 0.4536;
type Style = { paper: string; grid: string; pen: string; note: string; wash: number; glass: string };
const STYLE: Record<PaperKind, Style> = {
  cream: { paper: "#f0dfb8", grid: "#d9b98a", pen: "#25262e", note: "#a3342f", wash: 0.82, glass: "#8fb0ae" },
  white: { paper: "#f4eedd", grid: "#b9cbd6", pen: "#22365e", note: "#c2492f", wash: 0.82, glass: "#9fc0cc" },
  kraft: { paper: "#c99a63", grid: "#b08150", pen: "#2a1f1c", note: "#7a1f22", wash: 0.78, glass: "#8a8f86" },
  blue: { paper: "#1f4a80", grid: "#2f5f98", pen: "#eef0e2", note: "#ffc25a", wash: 0.34, glass: "#5f8fb8" },
  night: { paper: "#17163a", grid: "#3a2f7a", pen: "#7df0ee", note: "#ff6fb4", wash: 0.5, glass: "#4a4fa8" },
};

const look = new T.ShaderMaterial({
  vertexColors: true,
  vertexShader: "attribute float part;varying vec3 n,c;varying float d,p;void main(){n=normalMatrix*normal;c=color;p=part;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}",
  fragmentShader: "varying vec3 n,c;varying float d,p;uniform float glassy;void main(){vec3 m=normalize(n);float k=mod(floor(p+.5),32.);if(glassy>.5)k=7.;float l=floor(clamp(dot(c,vec3(.35,.5,.15)),0.,.99)*7.);gl_FragColor=vec4(m.x*.5+.5,m.y*.5+.5,clamp(d/24.,0.,1.),(1.+k+16.*l)/255.);}",
  uniforms: { glassy: { value: 0 } },
});

/** Looks at a car square on and returns normals, depth and what each dot is made of, top row first. */
function survey(gl: T.WebGLRenderer, id: CarVariant, side: boolean, wide: number, tall: number, UNIT: number) {
  const w = Math.round(wide * UNIT), h = Math.round(tall * UNIT), scene = new T.Scene(), solid = new T.Mesh(sharedCoach(id, paints[0]!), look), windows = buildGreenhouseGlass(id), pane = new T.Mesh(windows, look);
  scene.add(solid);
  const eye = new T.OrthographicCamera(-wide / 2, wide / 2, tall - 0.12, -0.12, 0.1, 60);
  if (side) eye.position.set(-14, 0, 0);
  else eye.position.set(0, 0, -14);
  eye.lookAt(0, 0, 0);
  const rt = new T.WebGLRenderTarget(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), px = new Uint8Array(w * h * 4), was = gl.getRenderTarget(), clear = gl.getClearAlpha(), hue = gl.getClearColor(new T.Color()), auto = gl.autoClear;
  gl.setRenderTarget(rt);
  gl.setClearColor(0x000000, 0);
  gl.autoClear = false;
  gl.clear();
  look.uniforms.glassy!.value = 0;
  gl.render(scene, eye);
  // The windows go in on their own, so the seats behind them stay off the page.
  look.uniforms.glassy!.value = 1;
  look.uniformsNeedUpdate = true;
  scene.remove(solid);
  scene.add(pane);
  gl.render(scene, eye);
  gl.readRenderTargetPixels(rt, 0, 0, w, h, px);
  gl.setRenderTarget(was);
  gl.setClearColor(hue, clear);
  gl.autoClear = auto;
  rt.dispose();
  windows.dispose();
  return { w, h, px };
}

type Trace = { w: number; h: number; paint: HTMLCanvasElement; shade: HTMLCanvasElement; glass: HTMLCanvasElement; dark: HTMLCanvasElement; fine: HTMLCanvasElement; bold: HTMLCanvasElement };
const layer = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Turns a survey into layers: washes of colour, and fine and bold lines. */
function trace({ w, h, px }: ReturnType<typeof survey>): Trace {
  const names = ["paint", "shade", "glass", "dark", "fine", "bold"] as const, data = names.map(() => new Uint8ClampedArray(w * h * 4));
  const put = (k: number, x: number, y: number, a: number) => { const i = (y * w + x) * 4 + 3; if (data[k]![i]! < a) data[k]![i] = a; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = ((h - 1 - y) * w + x) * 4, id = px[i + 3]!;
    if (id) {
      const k = (id - 1) % 16;
      if (k <= 2) { put(0, x, y, 255); if (px[i + 1]! < 134) put(1, x, y, 255); } else if (k === 7) put(2, x, y, 255); else if (k === 3 || k === 10) put(3, x, y, 255); else if (k === 4 || k === 8 || k === 9) put(3, x, y, 130);
    }
    for (const j of [i + 4, i - w * 4]) {
      const jd = px[j + 3]!;
      if (!id && !jd) continue;
      if (!id !== !jd) { put(5, x, y, 255); continue; }
      const deep = Math.abs(px[i + 2]! - px[j + 2]!), dx = px[i]! - px[j]!, dy = px[i + 1]! - px[j + 1]!, bend = Math.hypot(dx, dy);
      if (deep > 5) put(5, x, y, 210);
      else if (bend > 34 || (id - 1) % 16 !== (jd - 1) % 16) put(4, x, y, 235);
      else if (bend > 15) put(4, x, y, 110);
    }
  }
  const out = { w, h } as Trace;
  names.forEach((n, k) => { const c = layer(w, h); c.getContext("2d")!.putImageData(new ImageData(data[k]!, w, h), 0, 0); out[n] = c; });
  return out;
}
const views = new Map<CarVariant, { side: Trace; front: Trace; hubs: number[]; length: number; height: number; wide: number; unit: number }>();
function viewsOf(gl: T.WebGLRenderer, id: CarVariant) {
  let v = views.get(id);
  if (!v) {
    const body = sharedCoach(id, paints[0]!), hub = body.getAttribute("hub"), at = new Set<number>();
    for (let i = 0; i < hub.count; i += 7) if (hub.getW(i) > 0.5) at.add(Math.round(hub.getZ(i) * 100) / 100);
    body.computeBoundingBox();
    const { min, max } = body.boundingBox!;
    // The widest scale at which both views, the title and the measurements still fit.
    const length = max.z - min.z, wide = max.x - min.x, unit = Math.min((W - 170) / (length + wide + 1.5), 500 / max.y);
    v = { side: trace(survey(gl, id, true, length + 0.6, max.y + 0.5, unit)), front: trace(survey(gl, id, false, wide + 0.6, max.y + 0.5, unit)), hubs: [...at].sort((a, b) => a - b), length, height: max.y, wide, unit };
    views.set(id, v);
  }
  return v;
}

/** A pen line that shakes a little, as a hand does. */
function pen(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, wide = 3, dash: number[] = []) {
  c.save();
  c.lineWidth = wide;
  c.lineCap = "round";
  c.setLineDash(dash);
  c.beginPath();
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 60));
  for (let i = 0; i <= n; i++) { const t = i / n, q = 1.1 * Math.sin(t * 19 + x0 * 0.7 + y0); c.lineTo(x0 + (x1 - x0) * t + (y1 === y0 ? 0 : q), y0 + (y1 - y0) * t + (y1 === y0 ? q : 0)); }
  c.stroke();
  c.restore();
}
function tinted(from: HTMLCanvasElement, paint: string) { const c = layer(from.width, from.height), g = c.getContext("2d")!; g.drawImage(from, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = paint; g.fillRect(0, 0, c.width, c.height); return c; }

const fonts = () => { const s = getComputedStyle(document.documentElement), read = (n: string) => s.getPropertyValue(n).trim(); return { big: read("--font-display") || "Georgia, serif", plain: read("--font-geist-sans") || "sans-serif" }; };

/** Draws the sheet for one car in one paint. */
export function draftSheet(gl: T.WebGLRenderer, id: CarVariant, paint: string, kind: PaperKind, garage: string, number: number, into?: HTMLCanvasElement) {
  const k = STYLE[kind], v = viewsOf(gl, id), UNIT = v.unit, sheet = into ?? layer(W, H), c = sheet.getContext("2d")!, { big, plain } = fonts(), dark = kind === "blue" || kind === "night";
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = k.paper;
  c.fillRect(0, 0, W, H);
  // Squared paper, a border, and the ring somebody's cup left.
  c.strokeStyle = k.grid;
  c.globalAlpha = 0.55;
  for (let x = 44; x < W - 40; x += 59) pen(c, x, 40, x, H - 40, x % 118 < 60 ? 2 : 1);
  for (let y = H - 40; y > 40; y -= 59) pen(c, 40, y, W - 40, y, 1.5);
  c.globalAlpha = 1;
  c.strokeStyle = k.pen;
  c.lineWidth = 5;
  c.strokeRect(30, 30, W - 60, H - 60);
  c.lineWidth = 2;
  c.strokeRect(42, 42, W - 84, H - 84);
  if (!dark) { c.save(); c.globalAlpha = 0.16; c.strokeStyle = "#7a3f1f"; c.lineWidth = 11; c.beginPath(); c.arc(1660, 150, 74, 0.5, 6.1); c.stroke(); c.restore(); }
  const floor = 744, place = (view: Trace, x: number) => {
    const y = floor - view.h + 0.12 * UNIT, wash = (from: HTMLCanvasElement, hue: string, a: number, dx = 9, dy = -7) => { c.globalAlpha = a; c.drawImage(tinted(from, hue), x + dx, y + dy); c.globalAlpha = 1; };
    // Colour goes on first and never quite meets the line.
    wash(view.paint, paint, k.wash);
    wash(view.shade, dark ? "#0c1330" : "#3a2a4a", dark ? 0.34 : 0.3);
    wash(view.glass, k.glass, 0.75);
    wash(view.dark, dark ? "#0b1024" : "#2a2630", 0.82, 3, -2);
    const line = tinted(view.fine, k.pen), edge = tinted(view.bold, k.pen);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) c.drawImage(line, x + dx, y + dy);
    for (let i = 0; i < 8; i++) c.drawImage(edge, x + 2.1 * Math.cos((i / 8) * 6.283), y + 2.1 * Math.sin((i / 8) * 6.283));
  };
  const slack = Math.max(0, W - 150 - v.side.w - v.front.w), left = 66 + slack * 0.24, mid = left + v.side.w / 2, right = left + v.side.w + slack * 0.42, face = right + v.front.w / 2, scale = (n: number) => Math.round((n * METRE * 1000) / 5) * 5;
  // Ground and centre lines.
  c.strokeStyle = k.pen;
  pen(c, 64, floor, W - 64, floor, 4);
  c.strokeStyle = k.note;
  for (const z of v.hubs) pen(c, mid + z * UNIT, floor - 1.75 * UNIT, mid + z * UNIT, floor + 40, 2.5, [26, 9, 6, 9]);
  pen(c, face, floor - v.height * UNIT - 34, face, floor + 34, 2.5, [26, 9, 6, 9]);
  place(v.side, left);
  place(v.front, right);
  // Measurements, in millimetres, as anyone in the trade would write them.
  const say = (t: string, x: number, y: number, size: number, hue = k.note, align: CanvasTextAlign = "center", face = plain, weight = 800) => { c.fillStyle = hue; c.textAlign = align; c.textBaseline = "alphabetic"; c.font = `${weight} ${size}px ${face}`; c.fillText(t, x, y); };
  const span = (x0: number, x1: number, y: number, t: string) => { c.strokeStyle = k.note; pen(c, x0, y, x1, y, 3); for (const [x, e] of [[x0, 1], [x1, -1]] as const) { pen(c, x, y - 18, x, y + 18, 3); c.fillStyle = k.note; c.beginPath(); c.moveTo(x, y); c.lineTo(x + e * 26, y - 8); c.lineTo(x + e * 26, y + 8); c.fill(); } const w = 34 + t.length * 21; c.fillStyle = k.paper; c.fillRect((x0 + x1) / 2 - w / 2, y - 20, w, 40); say(t, (x0 + x1) / 2, y + 14, 40); };
  const number3 = (n: number) => n.toLocaleString("en").replace(",", " ");
  span(mid + v.hubs[0]! * UNIT, mid + v.hubs[v.hubs.length - 1]! * UNIT, floor + 62, number3(scale(v.hubs[v.hubs.length - 1]! - v.hubs[0]!)));
  span(mid - (v.length / 2) * UNIT, mid + (v.length / 2) * UNIT, floor + 122, number3(scale(v.length)));
  span(face - (v.wide / 2) * UNIT, face + (v.wide / 2) * UNIT, floor + 122, number3(scale(v.wide)));
  // Title, the paints it comes in, and the stamp of the house.
  const { label } = getGameCarConfig(id), spec = streetTuning(id);
  say(label, 78, 150, 104, k.pen, "left", big, 900);
  const beside = 78 + (c.font = `900 104px ${big}`, c.measureText(label).width) + 34;
  say(`No. ${number} of 6`, beside, 106, 36, k.note, "left"); say(`${spec.layout === "All four" ? "four driven wheels" : spec.layout.toLowerCase() + "-wheel drive"}, ${spec.mass.toLocaleString("en")} kg`, beside, 150, 36, k.pen, "left");
  paints.forEach((p, i) => { const x = W - 96 - (paints.length - 1 - i) * 66, y = 106; c.fillStyle = p; c.beginPath(); c.arc(x + 4, y - 3, 23, 0, 7); c.fill(); c.strokeStyle = k.pen; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 24, 0, 7); c.stroke(); if (p === paint) { c.strokeStyle = k.note; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 35, 0.3, 6.3); c.stroke(); } });
  c.save();
  c.translate(W - 250, 214);
  c.rotate(-0.055);
  c.strokeStyle = c.fillStyle = k.note;
  c.globalAlpha = 0.9;
  c.lineWidth = 6;
  c.strokeRect(-176, -42, 352, 84);
  c.lineWidth = 2;
  c.strokeRect(-166, -32, 332, 64);
  let size = 40;
  do c.font = `900 ${size}px ${big}`; while (c.measureText(garage.toUpperCase()).width > 312 && --size > 18);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(garage.toUpperCase(), 0, 3);
  c.restore();
  return sheet;
}
