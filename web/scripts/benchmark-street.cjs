const { chromium } = require("playwright-core");
(async () => {
  const tag = process.argv[2] || "northstar-",
    b = await chromium.launch({
      channel: "msedge",
      args: [
        "--enable-unsafe-swiftshader",
        "--disable-extensions",
        "--no-first-run",
      ],
    });
  try {
    const p = await b.newPage({ viewport: { width: 1080, height: 648 } });
    p.setDefaultTimeout(90000);
    p.on("pageerror", (e) => console.log(e.message.slice(0, 180)));
    p.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/WebSocket|fetch|ERR_|SUPABASE/.test(m.text())
      )
        console.log(m.text().slice(0, 300));
    });
    await p.addInitScript(() => {
      window.framesLog = [];
      let calls = 0;
      for (const fn of [
        "drawElements",
        "drawArrays",
        "drawElementsInstanced",
        "drawArraysInstanced",
      ]) {
        let orig = WebGL2RenderingContext.prototype[fn];
        WebGL2RenderingContext.prototype[fn] = function (...a) {
          calls++;
          return orig.apply(this, a);
        };
      }
      requestAnimationFrame(function step(t) {
        if (calls) framesLog.push([t, calls]);
        calls = 0;
        requestAnimationFrame(step);
      });
    });
    const snap = async (n) =>
      p.screenshot({ path: tag + n + ".jpg", quality: 92 });
    await p.goto(process.argv[3] || "http://localhost:3083/", {
      waitUntil: "domcontentloaded",
    });

    await p.locator(".intro button").first().waitFor();
    console.log("intro", await p.evaluate(() => performance.now()));
    await p.waitForTimeout(3500);
    await p.locator(".intro button").first().click();
    await p.waitForTimeout(2400);
    await snap("park");
    await p.evaluate(() => {
      framesLog.length = 0;
    });
    await p.keyboard.down("w");
    await p.waitForTimeout(8200);
    await p.keyboard.up("w");
    console.log(
      await p.evaluate(() => ({
        cars: performance
          .getEntriesByType("resource")
          .filter((e) => e.name.includes(".glb"))
          .map((e) => [e.name, e.duration, e.encodedBodySize]),
        frames: framesLog.length,
        fps:
          (1000 * (framesLog.length - 1)) /
          (framesLog.at(-1)[0] - framesLog[0][0]),
        calls: framesLog.reduce((s, a) => s + a[1], 0) / framesLog.length,
      })),
    );
    await snap("road");
    console.log(await p.locator("body").innerText());
    await p.waitForTimeout(1700);
    await snap("shops");
    await p.getByText("Nighttime", { exact: true }).first().click();
    await p.waitForTimeout(1500);
    await snap("night");
  } finally {
    await b.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
