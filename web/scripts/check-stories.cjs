// Run with playwright-core and Edge against a local Northstar server.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

async function run() {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 648 } });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const see = async text => {
      await page.getByText(text).first().waitFor();
      console.log("Found", text);
    };
    const press = async (key, text) => {
      await page.keyboard.press(key);
      await page.waitForTimeout(1000);
      console.log(await page.locator("body").innerText().then(t => t.slice(0,200)));
      await see(text);
    };
    const url = "http://localhost:" + (Number(process.argv[2]) || 3000);
    await page.goto(url + "/?garage=1");
    await page.getByPlaceholder("Your name").fill("River");
    await see(/Select your car/i);
    await page.screenshot({ path: "garage.jpg" });
    if (process.argv.includes("--enter")) await page.keyboard.press("Enter");
    else await page.getByRole("button", { name: /^Drive$/i }).click();
    await see(/T step out/);
    await page.waitForTimeout(9000);
    assert.equal(await page.locator(".post-help").evaluate(el => getComputedStyle(el).opacity), "1");
    await page.screenshot({ path: "garage-drive.jpg" });
    await press("t", /Talk to Noor/);
    await press("e", /Carry to Orchard/);
    await press("e", /Deliver to Sana/);
    await press("t", /Districts lit/i);
    await press("m", /Orchard Steps · BREAD/);
    await page.getByText(/Orchard Steps · BREAD/).first().click();
    await page.getByText("Fast travel", {exact:true}).click();
    await see(/T step out · E talk to Sana/);
    await press("t", /Talk to Sana/);
    await press("e", /Give Sana the bakery key/);
    await press("e", /50 stamps/);
    await page.goto(url);
    await page.getByText(/Continue story/).click();
    await see(/T step out · E talk to Sana/);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
