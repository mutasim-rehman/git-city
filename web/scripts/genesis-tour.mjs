import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const { RESIDENCES, PAD } = await import("@/lib/city/genesis");
const { INSIDES } = await import("@/lib/city/genesis/inside");
const out = process.env.BENCHMARK ? "../qa/genesis-game" : "../qa/genesis-tour";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  channel: "msedge",
  args: process.env.GENESIS_GPU ? ["--use-angle=d3d11"] : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await b.newPage({ viewport: process.env.BENCHMARK ? {width:640,height:360} : { width: 960, height: 540 } });
  p.on("crash",()=>{console.error("Game renderer crashed");void b.close()});
  p.setDefaultTimeout(60000);
  p.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
  if (process.env.GENESIS_OFFLINE) await (await import("./genesis-offline.mjs")).offline(p);
  else await p.route("**/*", (r) => (new URL(r.request().url()).hostname === "localhost" ? r.continue() : r.abort()));
  await p.routeWebSocket("**/*", () => {});
  await p.goto("http://localhost:3096/?garage=1&sandbox=1", { waitUntil: "domcontentloaded" });
  const wait = (t) => p.waitForTimeout(t);
  const snap = async (id) => {
    await p.screenshot({ path: out + "/" + id + ".jpg", quality: 90 });
    console.log(id);
  };
  await wait(4500);
  await snap("start");
  const name = p.getByPlaceholder(/Type a name/);
  await name.fill("River");
  await p.getByRole("button", { name: /Pick a garage/ }).click();
  await p.getByRole("button", { name: /Open the doors/ }).click();
  await snap("ready");
  if(await p.getByText(/Graphics connection lost/).count())throw Error("WebGL context lost at garage");
  await p.getByRole("button", { name: /^Drive$/i }).click();
  await p.waitForFunction(() => !!window.northstarSet);
  if (process.env.GATES_ONLY) await p.setViewportSize({ width: 640, height: 360 });
  await wait(3000);
  for (const key of process.argv.slice(2)) {
    const r = RESIDENCES.find((h) => h.key === key),
      c = Math.cos(r.yaw),
      s = Math.sin(r.yaw);
    const pt = (x, y, z) => [r.x + c * x + s * z, r.y + y, r.z - s * x + c * z];
    async function benchmark(){
      if(!process.env.BENCHMARK)return;
      const room=INSIDES[key].rooms.find(r=>key==="sixteen"?r.key==="hall":r.key.startsWith(key==="winter"?"P_":"T_"));
      const [a,b,c,d]=room.box,u=(a+b)/2,v=(c+d)/2;
      for(const hour of [15,22])for(const n of [0,1]){
        const view=[...pt(u+(n?2.7:0),room.y+2.45,v+(key==="sixteen"?4:5.8)),...pt(u-n,room.y+3.8,v-3)];
        await p.evaluate(([hour,view])=>{window.northstarHour(hour);window.northstarView=view},[hour,view]);
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        await snap(key+"-"+n+"-"+hour);
      }
      await p.evaluate(()=>delete window.northstarView);
    }
    const [x, , z] = key === "sixteen" ? pt(8.3, 0, 4.7) : pt(r.gate, 0, PAD[r.tier][1] - 2);
    await p.evaluate(
      ([x, z, yaw]) => {
        delete window.northstarView;
        window.northstarSet(x, z, 15, 0, "low", yaw);
      },
      [x, z, key === "sixteen" ? r.yaw + Math.PI : r.yaw],
    );
    await p.waitForFunction(
      ([x, z]) => {
        const a = window.northstarProbe().pose;
        return Math.hypot(a.x - x, a.z - z) < 10;
      },
      [x, z],
    );
    await p.waitForFunction(
      () => window.northstarProbe().mode === "drive" && Math.abs(window.northstarProbe().pose.speed) < 1,
    );
    await wait(3000);
    await snap(key + "-parked");
    await p.keyboard.press("KeyF");
    await wait(2000);
    if (await p.evaluate(() => window.northstarProbe().mode === "drive")) await p.keyboard.press("KeyF");
    await p.waitForFunction(() => window.northstarProbe().mode === "walk");
    await snap(key + "-walk");
    console.log(
      await p.evaluate(() => [window.northstarProbe().mode, document.querySelector(".visit-home")?.textContent]),
    );
    if (key === "sixteen") {
      // Start beside the driveway, then use the real walking controls through the front door.
      const local = async () =>
        p.evaluate(
          ([x, z, c, s]) => {
            const [a, b, y, key] = window.qaWalker();
            return [(a - x) * c - (b - z) * s, (a - x) * s + (b - z) * c, y, key];
          },
          [r.x, r.z, c, s],
        );
      const walk = async (u, v) => {
        for (let n = 0; n < 35; n++) {
          const [a, b] = await local(),
            dx = u - a,
            dz = v - b;
          if (Math.hypot(dx, dz) < 0.55) return;
          const button = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? "KeyA" : "KeyD") : dz > 0 ? "KeyW" : "KeyS";
          await p.keyboard.down(button);
          await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())));
          await p.keyboard.up(button);
          if (n % 6 === 0) console.log(button, await local());
        }
        throw Error("Stalled beside the entrance at " + (await local()));
      };
      const [a, b] = await local();
      console.log("start", a, b);

      await walk(4.7, 0);
      await walk(4.7, -5);
      if ((await local())[3] !== "entry") throw Error("Entrance not reached");
      await benchmark();
      await snap("sixteen-arrival");
      await walk(4.7, 0);

      await walk(a, b);
      await p.keyboard.press("KeyF");
      await p.waitForFunction(() => window.northstarProbe().mode === "drive");
      console.log(key, "returned to vehicle");
      continue;
    }
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"), null, {
      timeout: 30000,
    });
    await p.keyboard.press("KeyI");
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Leave"), null, {
      timeout: 30000,
    });
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
    await snap(key + "-arrival");
    await p.keyboard.press("KeyL");
    await p.waitForFunction(() => document.querySelector(".room-caption")?.textContent.includes("brighten"));
    await p.keyboard.press("KeyL");
    await benchmark();
    if (!process.env.GATES_ONLY)
      for (const room of INSIDES[key].rooms) {
        const [a, b, d, e] = room.box,
          u = (a + b) / 2,
          v = (d + e) / 2;
        await p.evaluate(
          (view) => (window.northstarView = view),
          [...pt(u - 1.6, room.y + 2.6, e - 0.85), ...pt(u + 0.6, room.y + 1.9, v - 1.6)],
        );
        await p.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        );
        await snap(key + "-" + room.key);
      }
    await p.evaluate(() => delete window.northstarView);
    await p.keyboard.press("KeyI");
    await p.waitForFunction(() => document.querySelector(".visit-home")?.textContent.includes("Enter"));
    await p.keyboard.press("KeyF");
    await p.waitForFunction(() => window.northstarProbe().mode === "drive");
    console.log(key, "returned to vehicle");
  }
} finally {
  await b.close();
}
