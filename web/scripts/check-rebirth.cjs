// Run from web with playwright-core and a local production build. Uses disposable storage.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url = "http://127.0.0.1:" + (Number(process.argv[2]) || 3000);
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 648 },
    });
    const errors = [];
    page.setDefaultTimeout(60000);
    page.on("pageerror", (e) => errors.push(e.message));
    const find = (re) => page.getByText(re).first();
    const click = (re) => find(re).click();
    const stamp = async (label) =>
      console.log(
        label,
        await page.evaluate(() => Math.round(performance.now())),
        "ms",
      );
    const key = "northstar.fm.trail.islamabad";
    const index = () =>
      page.evaluate((k) => Number(localStorage.getItem(k)), key);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await find(/Start journey/).waitFor();
    await stamp("Title visible");
    await click(/Start journey/);
    assert.ok(await find(/Choose your car/).isDisabled());
    await page.getByPlaceholder("Your name").fill("River");
    await click(/Choose your car/);
    await find(/Comet GT/).waitFor();
    await stamp("Garage controls");
    await click(/^Drive$/);
    await find(/Dead air/).waitFor();
    await stamp("Driving HUD");
    await page.keyboard.down("w");
    try {
      await page.waitForFunction(
        (k) => Number(localStorage.getItem(k)) >= 3,
        key,
        { timeout: 27000 },
      );
    } finally {
      await page.keyboard.up("w");
    }
    await page.keyboard.down("Space");
    await page.waitForTimeout(1600);
    await page.keyboard.up("Space");
    const saved = await index();
    assert.ok(saved >= 3);
    await page.keyboard.press("m");
    await click(/Field tapes/);
    await find(/Crown sprint/).waitFor();
    await click(/Return to the signal/);
    await find(/Clock Arcade · 37 m/).waitFor();
    assert.equal(await index(), saved);
    await page.reload();
    await click(/Continue/);
    await find(/Clock Arcade · 37 m/).waitFor();
    assert.equal(await index(), saved);
    assert.deepEqual(errors, []);
    console.log(
      "First tape, journal, approach and reload passed at signal",
      saved,
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
