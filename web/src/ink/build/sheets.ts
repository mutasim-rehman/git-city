import type { Board } from "./discoveries";
import { rnd } from "./facade";

/**
 * Sheets lettered in the browser for the walls of the museum and the observatory:
 * the numbers of South Asia through two thousand years, and a round map of the stars.
 */
const URDU = '"Noto Naskh Arabic","Urdu Typesetting","Segoe UI",Tahoma,serif', NAGARI = '"Noto Sans Devanagari","Nirmala UI",Mangal,serif', LATIN = 'Georgia,"Times New Roman",serif';

function digits(c: CanvasRenderingContext2D, W: number, H: number) {
  c.fillStyle = "#f0dfb8"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#7d2f28"; c.lineWidth = 7; c.strokeRect(18, 18, W - 36, H - 36); c.lineWidth = 2; c.strokeRect(30, 30, W - 60, H - 60);
  c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = "#231b20";
  c.font = `800 ${H * 0.085}px ${LATIN}`; c.fillText("Ten digits", W / 2, H * 0.125);
  const rows: [string, string[], string, number][] = [
    ["Nagari", [..."०१२३४५६७८९"], NAGARI, 1],
    ["Urdu", [..."۰۱۲۳۴۵۶۷۸۹"], URDU, 1.12],
    ["English", [..."0123456789"], LATIN, 0.95],
  ];
  rows.forEach(([name, list, face, k], j) => {
    const y = H * (0.31 + j * 0.23);
    c.fillStyle = ["#e4b565", "#8fb7ae", "#d98a6a"][j]!; c.fillRect(48, y - H * 0.098, W - 96, H * 0.196);
    c.fillStyle = "#5a2a26"; c.font = `700 ${H * 0.052}px ${LATIN}`; c.textAlign = "left"; c.fillText(name, 66, y);
    c.textAlign = "center"; c.fillStyle = "#1d1a22"; c.font = `700 ${H * 0.15 * k}px ${face}`;
    list.forEach((d, i) => c.fillText(d, W * 0.258 + i * W * 0.0716, y + H * 0.008));
  });
}

/** Stars that people here know by name, as hours and degrees from the pole, and the lines between them. */
export const FIGURES: [number, number][][] = [
  [[11.06, 28], [11.03, 34], [11.9, 36], [12.26, 33], [12.9, 34], [13.4, 35], [13.79, 41]], // the seven of the north
  [[2.5, 1], [17.5, 4], [16.8, 8], [15.7, 12], [16.3, 14], [15.35, 18], [14.85, 16], [15.7, 12]],
  [[0.15, 31], [0.67, 33.5], [0.95, 29], [1.43, 30], [1.9, 26]],
  [[5.92, 82.6], [5.42, 83.7], [5.53, 90.3], [5.8, 99.7], [5.24, 98.2], [5.68, 92], [5.92, 82.6]],
  [[5.53, 90.3], [5.6, 91.2], [5.68, 92]],
  [[20.69, 45], [20.37, 50], [19.75, 45], [19.5, 62]], [[20.37, 50], [20.77, 56]],
  [[18.62, 51], [18.75, 52.4], [18.83, 56.6], [18.98, 57.3], [18.91, 53.1], [18.75, 52.4]],
  [[10.14, 78], [10.12, 73], [10.33, 70], [10.28, 66.6], [9.76, 66]], [[10.33, 70], [11.24, 69.5], [11.82, 75.4], [11.24, 74.6], [10.14, 78]],
  [[4.6, 73.5], [4.48, 74], [4.33, 74.4], [4.38, 72.5], [4.48, 70.8]], [[4.6, 73.5], [5.63, 69]], [[4.48, 70.8], [5.44, 61.4]],
  [[7.75, 62], [7.58, 58], [6.73, 65], [6.38, 67.5]], [[7.75, 62], [7.33, 68], [7.07, 69.4]],
  [[14.26, 71], [14.75, 63], [15.26, 57], [15.03, 49.6], [14.53, 51.7], [14.53, 59.6], [14.26, 71]],
  [[0.14, 61], [23.06, 75], [23.08, 62], [0.14, 61], [0.22, 75], [23.06, 75]], [[0.14, 61], [0.66, 59], [1.16, 54.4], [2.06, 47.7]],
];
function stars(c: CanvasRenderingContext2D, W: number, H: number) {
  const R = Math.min(W, H) / 2, at = (hour: number, down: number) => { const a = (hour / 24) * 2 * Math.PI, r = (down / 112) * R * 0.84; return [W / 2 + r * Math.sin(a), H / 2 - r * Math.cos(a)] as const; }, round = (r: number) => { c.beginPath(); c.arc(W / 2, H / 2, r, 0, 7); };
  c.clearRect(0, 0, W, H);
  c.fillStyle = "#e2ad4a"; round(R * 0.995); c.fill(); c.fillStyle = "#5c2a20"; round(R * 0.965); c.fill(); c.fillStyle = "#ecd6a2"; round(R * 0.95); c.fill(); c.fillStyle = "#1d2c58"; round(R * 0.85); c.fill();
  c.strokeStyle = "#5c2a20"; c.fillStyle = "#4a2320"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `800 ${R * 0.062}px ${LATIN}`;
  for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * Math.PI, k = i % 6 ? 0.875 : 0.9; c.lineWidth = i % 6 ? 1.5 : 4; c.beginPath(); c.moveTo(W / 2 + R * 0.85 * Math.sin(a), H / 2 - R * 0.85 * Math.cos(a)); c.lineTo(W / 2 + R * k * Math.sin(a), H / 2 - R * k * Math.cos(a)); c.stroke(); }
  ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"].forEach((t, i) => { const a = ((i + 0.5) / 12) * 2 * Math.PI; c.save(); c.translate(W / 2 + R * 0.915 * Math.sin(a), H / 2 - R * 0.915 * Math.cos(a)); c.rotate(a); c.fillText(t, 0, 0); c.restore(); });
  c.save(); round(R * 0.84); c.clip();
  // The milky way, the circles and the hours.
  const r = rnd(12); c.fillStyle = "#3a4c86"; for (let i = 0; i < 260; i++) { const t = r() * 6.3, a = 0.75 + 0.18 * Math.sin(t) + (r() - 0.5) * 0.2; c.globalAlpha = 0.25; c.beginPath(); c.arc(W / 2 + R * a * Math.cos(t) * 0.86 + R * 0.12, H / 2 + R * a * Math.sin(t) * 0.7 - R * 0.05, R * (0.02 + 0.05 * r()), 0, 7); c.fill(); }
  c.globalAlpha = 1; c.strokeStyle = "#6f7fb4"; c.lineWidth = 1.6; for (const d of [30, 60, 90]) { round((d / 112) * R * 0.84); c.stroke(); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + R * Math.sin(a), H / 2 - R * Math.cos(a)); c.stroke(); }
  c.strokeStyle = "#d8a24a"; c.lineWidth = 3; c.beginPath(); c.arc(W / 2 + R * 0.17, H / 2, R * 0.66, 0, 7); c.stroke();
  c.fillStyle = "#c9cfe4"; for (let i = 0; i < 420; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * R * 0.83, q = 0.8 + 2.2 * r() ** 4; c.beginPath(); c.arc(W / 2 + d * Math.cos(a), H / 2 + d * Math.sin(a), q, 0, 7); c.fill(); }
  c.strokeStyle = "#f0c56a"; c.lineWidth = 3.4; c.lineJoin = "round"; for (const f of FIGURES) { c.beginPath(); f.forEach(([h, d], i) => { const [x, y] = at(h, d); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }
  c.fillStyle = "#fff0c8"; for (const f of FIGURES) for (const [h, d] of f) { const [x, y] = at(h, d); c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, q = i % 4 === 0 ? 11 : i % 2 ? 4 : 5; c.lineTo(x + q * Math.sin(a), y + q * Math.cos(a)); } c.fill(); }
  c.restore();
}
export function letterBoard(kind: Board["kind"], canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  (kind === "digits" ? digits : stars)(c, canvas.width, canvas.height);
}
