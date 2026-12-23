// Gate D · Connected Vertical Slice Live Tour, Controls & Regression Verification
// Usage:
//   node scripts/gate-d-verify.mjs --port 3099 --out ../qa/ink/review/gate-d
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const webDir = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const port = getArg("--port", "3099");
const outDir = path.resolve(webDir, getArg("--out", "../qa/ink/review/gate-d"));

function loadPlaywright() {
  for (const c of [
    "playwright-core",
    path.join(webDir, "cinema", "node_modules", "playwright-core"),
  ]) {
    try {
      return require(c);
    } catch {}
  }
  throw new Error("playwright-core not found");
}

function inspectWebmContinuity(filePath) {
  const buf = fs.readFileSync(filePath);
  const readVintId = (pos) => {
    const first = buf[pos];
    let len = 1;
    let mask = 0x80;
    while (len <= 4 && (first & mask) === 0) {
      mask >>= 1;
      len++;
    }
    let val = 0;
    for (let i = 0; i < len; i++) val = val * 256 + buf[pos + i];
    return { id: val, len };
  };
  const readVintSize = (pos) => {
    const first = buf[pos];
    let len = 1;
    let mask = 0x80;
    while (len <= 8 && (first & mask) === 0) {
      mask >>= 1;
      len++;
    }
    let val = first & (mask - 1);
    let allOnes = val === mask - 1;
    for (let i = 1; i < len; i++) {
      const b = buf[pos + i];
      if (b !== 0xff) allOnes = false;
      val = val * 256 + b;
    }
    return { size: allOnes ? -1 : val, len };
  };
  const readUint = (pos, len) => {
    let val = 0;
    for (let i = 0; i < len; i++) val = val * 256 + buf[pos + i];
    return val;
  };
  const timestamps = [];
  let timecodeScaleNs = 1_000_000;
  let clusterTimecode = 0;
  let pixelWidth = 0;
  let pixelHeight = 0;
  const CONTAINERS = new Set([0x18538067, 0x1549a966, 0x1654ae6b, 0xae, 0xe0, 0x1f43b675, 0xa0]);
  function walk(start, end) {
    let pos = start;
    while (pos < end - 2) {
      const idRes = readVintId(pos);
      if (pos + idRes.len >= end) break;
      const szRes = readVintSize(pos + idRes.len);
      const dataStart = pos + idRes.len + szRes.len;
      const dataEnd = szRes.size < 0 ? end : Math.min(end, dataStart + szRes.size);
      if (idRes.id === 0x2ad7b1 && szRes.size > 0 && szRes.size <= 8) {
        timecodeScaleNs = readUint(dataStart, szRes.size);
      } else if (idRes.id === 0xb0 && szRes.size > 0 && szRes.size <= 4) {
        pixelWidth = readUint(dataStart, szRes.size);
      } else if (idRes.id === 0xba && szRes.size > 0 && szRes.size <= 4) {
        pixelHeight = readUint(dataStart, szRes.size);
      } else if (idRes.id === 0xe7 && szRes.size > 0 && szRes.size <= 8) {
        clusterTimecode = readUint(dataStart, szRes.size);
      } else if ((idRes.id === 0xa3 || idRes.id === 0xa1) && dataEnd - dataStart >= 4) {
        const trk = readVintSize(dataStart);
        const rel = buf.readInt16BE(dataStart + trk.len);
        timestamps.push((clusterTimecode + rel) * (timecodeScaleNs / 1e6));
      } else if (CONTAINERS.has(idRes.id)) {
        walk(dataStart, dataEnd);
      }
      if (szRes.size < 0) break;
      pos = dataEnd;
    }
  }
  walk(0, buf.length);
  timestamps.sort((a, b) => a - b);
  let maxGap = 0;
  let maxGapPair = [0, 0];
  let gapsOver200 = 0;
  for (let i = 1; i < timestamps.length; i++) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxGap) {
      maxGap = gap;
      maxGapPair = [Math.round(timestamps[i - 1]), Math.round(timestamps[i])];
    }
    if (gap > 200) gapsOver200++;
  }
  const spanMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  return {
    pixelWidth,
    pixelHeight,
    encodedFrames: timestamps.length,
    durationSpanMs: Math.round(spanMs),
    avgFps: spanMs > 0 ? Number(((timestamps.length / spanMs) * 1000).toFixed(2)) : 0,
    maxFrameGapMs: Math.round(maxGap),
    maxGapWindowMs: maxGapPair,
    gapsOver200ms: gapsOver200,
  };
}

function assertCheck(failures, cond, msg) {
  if (!cond) {
    failures.push(msg);
    console.error(`[GATE-D FAIL] ${msg}`);
  }
}

async function setupRoutes(page, reqs = null) {
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (reqs) reqs.push(`${r.request().method()} ${u.pathname}${u.search}`);
    if (u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return r.abort();
    if (u.pathname.startsWith("/api/city/")) return r.fulfill({ status: 204, body: "" });
    return r.continue();
  });
}

async function enterPlay(page, urlPath, driver) {
  await page.goto(`http://localhost:${port}${urlPath}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".ns-copy", { timeout: 30000 });
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 20000 });
  await page.getByPlaceholder("Your name").fill(driver);
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForTimeout(2500);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-webgl", "--ignore-gpu-blocklist"],
  });

  const failures = [];
  const report = {
    recordedAt: new Date().toISOString(),
    port,
    controlComparisons: {},
    elevenLotInspection: [],
    continuousTour: {
      driveToMarket: null,
      walkerPoses: null,
      cinemaR17: null,
      quayWalkAndRail: null,
    },
    calderDriveVideo: null,
    capturedFiles: [],
    localErrors: [],
    failures: [],
  };

  const wireErrors = (page, tag) => {
    page.on("pageerror", (e) => report.localErrors.push(`${tag} pageerror: ${e.message}`));
    page.on("console", (m) => {
      const t = m.text();
      if (m.type() === "error" && !/ERR_FAILED|SUPABASE|\[ANALYTICS\]|WebSocket|supabase\.co/i.test(t)) {
        report.localErrors.push(`${tag} console.error: ${t.slice(0, 300)}`);
      }
    });
  };

  const EAST_YAW = -Math.PI / 2;
  const NORTH_YAW = 0;

  try {
    // ── 1. Unstyled Stock Control (?ink=off) — Post-INK-16A Calder Merge/Bend + P2/P4 Control Pairs ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, "gate-d-off");

      await enterPlay(page, "/?ink=off&sandbox=1", "GateDOff");

      // Post-INK-16A unstyled Calder controls (before side art!)
      const controlShots = [
        { file: "p3-ringway-merge-off-1080p.png", x: 0, z: -1350, yaw: NORTH_YAW, view: null },
        { file: "p3-calder-bend-off-1080p.png", x: 0, z: -1580, yaw: NORTH_YAW, view: null },
        { file: "p2-market-garden-off-1080p.png", x: 312, z: -1155, yaw: EAST_YAW, view: [305, 3.0, -1143, 345, 2.2, -1158] },
        { file: "p4-quay-off-1080p.png", x: 432, z: -1110, yaw: EAST_YAW, view: [478, 3.2, -1132, 476, 1.5, -1085] },
      ];
      for (const s of controlShots) {
        await page.evaluate(
          ([x, z, yaw, view]) => {
            window.northstarView = view ?? undefined;
            window.northstarSet?.(x, z, 16.75, 0, "high", yaw);
          },
          [s.x, s.z, s.yaw, s.view],
        );
        await page.waitForTimeout(2400);
        await page.screenshot({ path: path.join(outDir, s.file) });
        report.capturedFiles.push(s.file);
        console.log(`[GATE-D] Captured control ${s.file}`);
      }
      const offInk = reqs.filter((u) => u.includes("/ink/"));
      report.controlComparisons.offInkAssetsCount = offInk.length;
      assertCheck(failures, offInk.length === 0, `Control ?ink=off loaded ${offInk.length} Ink assets`);
      await ctx.close();
    }

    // ── 2. Gate D Candidate (?ink=slice): Continuous Input-Driven Tour + 11-Lot Check + R17 Cinema + Quay + P3 Calder Video ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, "gate-d-slice");

      await enterPlay(page, "/?ink=slice&sandbox=1", "GateDSlice");

      // A. Confirm 11 Gate D lots & inspect the 2 new south market extension lots (slots 367 & 368) + all 11 IDs
      const gateDSites = await page.evaluate(() => window.northstarProbe?.()?.gateCSites ?? []);
      assertCheck(failures, gateDSites.length === 11, `Expected 11 Gate D sites, got ${gateDSites.length}`);

      for (const site of gateDSites) {
        const ok = await page.evaluate((id) => window.northstarInspect?.(id) ?? false, site.id);
        assertCheck(failures, ok, `Failed to inspect Gate D site ${site.id}`);
        await page.locator('section[aria-label="Building directory"]').waitFor({ state: "visible", timeout: 10000 });
        await page.waitForTimeout(300);
        const initHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
        const floorBtns = page.locator('section[aria-label="Building directory"] > button[aria-pressed]');
        const fCount = await floorBtns.count();
        let topHeading = initHeading;
        if (fCount >= 2) {
          await floorBtns.nth(fCount - 1).click();
          await page.waitForTimeout(280);
          topHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
        }
        const topBandMatch = topHeading.match(/Band (\d+)/i);
        const topBand = topBandMatch ? Number(topBandMatch[1]) : null;
        report.elevenLotInspection.push({
          id: site.id,
          slotIndex: site.slotIndex,
          row: site.row,
          upperBands: site.upperBands,
          initHeading,
          topHeading,
          topBand,
        });
        assertCheck(
          failures,
          topBand === site.upperBands,
          `Gate D lot ${site.id} (slot ${site.slotIndex}) top band mismatch: got ${topBand}, expected ${site.upperBands}`,
        );
        await page.getByRole("button", { name: /^Back to /i }).click();
        await page.waitForSelector('section[aria-label="Building directory"]', { state: "detached", timeout: 8000 });
      }
      console.log(`[INK-13] Verified all ${report.elevenLotInspection.length}/11 Gate D lots`);

      // B. Overhead check of new x=432 waterfront junction + P2/P4 matched scenic shots
      await page.evaluate(
        ([yaw]) => {
          window.northstarSet?.(395, -1155, 16.75, 0, "high", yaw);
          window.northstarView = [432, 38, -1154.6, 432, 0, -1155];
        },
        [EAST_YAW],
      );
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(outDir, "junction-x432-overhead-slice-1080p.png") });
      report.capturedFiles.push("junction-x432-overhead-slice-1080p.png");

      await page.evaluate(() => {
        window.northstarView = [305, 3.0, -1143, 345, 2.2, -1158];
      });
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(outDir, "p2-market-garden-slice-1080p.png") });
      report.capturedFiles.push("p2-market-garden-slice-1080p.png");

      // C. Continuous Input-Driven Tour Part 1: Drive Street C -> Market Extension -> Stop -> Press F to Walk!
      await page.evaluate(
        ([yaw]) => {
          window.northstarView = undefined;
          window.northstarSet?.(225, -1155, 16.75, 0, "high", yaw);
        },
        [EAST_YAW],
      );
      await page.waitForTimeout(1800);
      await page.locator("canvas").click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(400);

      // Drive east past x=288 & the stationary green rickshaw into the market extension (~x=315)
      await page.keyboard.down("w");
      await page.waitForTimeout(5400);
      await page.keyboard.up("w");
      await page.keyboard.down("Space");
      await page.waitForTimeout(1400);
      await page.keyboard.up("Space");
      const parkedPose = await page.evaluate(() => window.northstarProbe?.()?.pose);
      report.continuousTour.driveToMarket = parkedPose;
      assertCheck(failures, (parkedPose?.x ?? 0) > 290, `Car did not drive into market extension (x=${parkedPose?.x})`);

      // Press F to exit car via normal walking control!
      await page.keyboard.press("f");
      await page.waitForTimeout(900);

      // Walk east, sprint & jump to test INK-14 named-pivot walker rig (stay within easy return distance of car!)
      await page.keyboard.down("w");
      await page.waitForTimeout(1000);
      await page.keyboard.down("Shift");
      await page.waitForTimeout(450);
      await page.keyboard.press("Space");
      await page.waitForTimeout(550);
      await page.keyboard.up("Shift");
      await page.keyboard.up("w");
      const walkedPose = await page.evaluate(() => window.northstarProbe?.()?.pose);
      await page.screenshot({ path: path.join(outDir, "p2-walker-cafe-garden-slice-1080p.png") });
      report.capturedFiles.push("p2-walker-cafe-garden-slice-1080p.png");

      // Test first-person toggle (V) & back to 3rd person!
      await page.keyboard.press("v");
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(outDir, "ink14-walker-first-person-slice.png") });
      report.capturedFiles.push("ink14-walker-first-person-slice.png");
      await page.keyboard.press("v");
      await page.waitForTimeout(500);

      // Walk back to parked car via S and press F to re-enter car cleanly!
      await page.keyboard.down("Shift");
      await page.keyboard.down("s");
      for (let t = 0; t < 25; t++) {
        await page.waitForTimeout(120);
        const cur = await page.evaluate(() => window.northstarProbe?.()?.pose);
        if (cur && parkedPose && Math.hypot(cur.x - parkedPose.x, cur.z - parkedPose.z) < 5.5) break;
      }
      await page.keyboard.up("s");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(300);
      await page.keyboard.press("f");
      await page.waitForTimeout(500);
      const backInCar = await page.evaluate(() => !(window.northstarProbe?.()?.walking ?? true));
      assertCheck(failures, backInCar, "Walker failed to re-enter parked car with F after walking back");

      report.continuousTour.walkerPoses = {
        parkedX: parkedPose?.x ?? null,
        walkedX: walkedPose?.x ?? null,
        walkedZ: walkedPose?.z ?? null,
        movedOnFoot:
          parkedPose && walkedPose
            ? Math.hypot(walkedPose.x - parkedPose.x, walkedPose.z - parkedPose.z) > 2.5
            : false,
        returnedToCarWithF: backInCar,
      };
      assertCheck(
        failures,
        report.continuousTour.walkerPoses.movedOnFoot,
        `Walker did not move on foot after pressing F: ${JSON.stringify(report.continuousTour.walkerPoses)}`,
      );
      console.log("[INK-14] Walker tour:", JSON.stringify(report.continuousTour.walkerPoses));

      // D. Drive to Kohsar Cinema approach (358, -1165) facing north, walk into 41.8 m prompt zone & verify R17 E visit!
      await page.evaluate(() => document.exitPointerLock?.());
      await page.waitForTimeout(300);
      await page.evaluate(() => window.northstarSet?.(358, -1165, 16.75, 0, "high", 0));
      await page.waitForTimeout(1400);
      await page.locator("canvas").click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(300);
      await page.keyboard.press("f"); // exit on foot facing north toward Kohsar Cinema (360, -1208)
      await page.waitForTimeout(700);
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForTimeout(1800);
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(800);

      const bodyAtCinema = await page.locator("body").innerText();
      const cinemaPromptVisible = /Kohsar|showtimes/i.test(bodyAtCinema);
      await page.screenshot({ path: path.join(outDir, "ink13-cinema-r17-slice-1080p.png") });
      report.capturedFiles.push("ink13-cinema-r17-slice-1080p.png");
      // Press E to interact with Kohsar Cinema & verify northstar.visited.v1 updates!
      await page.keyboard.press("e");
      await page.waitForTimeout(900);
      const visitedJson = await page.evaluate(() => localStorage.getItem("northstar.visited.v1"));
      report.continuousTour.cinemaR17 = {
        promptVisible: cinemaPromptVisible,
        visitedStorage: visitedJson,
        cinemaVisitedRecorded: !!visitedJson && visitedJson.includes("dest-kohsar-cinema"),
      };
      assertCheck(
        failures,
        cinemaPromptVisible && report.continuousTour.cinemaR17.cinemaVisitedRecorded,
        `R17 Kohsar Cinema check failed: ${JSON.stringify(report.continuousTour.cinemaR17)}`,
      );
      console.log("[R17] Cinema check:", JSON.stringify(report.continuousTour.cinemaR17));

      // Walk back to parked car at (358,-1165) & re-enter car cleanly via F
      await page.keyboard.down("Shift");
      await page.keyboard.down("s");
      for (let t = 0; t < 28; t++) {
        await page.waitForTimeout(120);
        const cur = await page.evaluate(() => window.northstarProbe?.()?.pose);
        if (cur && Math.hypot(cur.x - 358, cur.z - -1165) < 5.5) break;
      }
      await page.keyboard.up("s");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(300);
      await page.keyboard.press("f");
      await page.waitForTimeout(500);

      // Capture P5 composition: walking west along north footway near (390,-1165) toward garden & clock
      // + dedicated Pocket Garden interior view cleanly past the jali entrance gate (x=310, z=-1171..-1212)
      await page.evaluate(() => {
        window.northstarView = [310, 2.25, -1171, 310, 2.5, -1212];
      });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(outDir, "p2-pocket-garden-inside-slice-1080p.png") });
      report.capturedFiles.push("p2-pocket-garden-inside-slice-1080p.png");

      await page.evaluate(() => {
        window.northstarView = [392, 2.8, -1163, 322, 6.5, -1188];
      });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(outDir, "p5-garden-clock-slice-1080p.png") });
      report.capturedFiles.push("p5-garden-clock-slice-1080p.png");

      // E. INK-16 Working Coastal Quay — Walk across x=432 at z=-1110 onto deck, stop at waterside rail,
      //    then turn SOUTH along quay near (479, -1110..-1090) for genuine P4 chase framing (water left, stalls right)!
      await page.evaluate(() => {
        window.northstarView = undefined;
      });
      await page.evaluate(
        ([yaw]) => window.northstarSet?.(436, -1110, 16.75, 0, "high", yaw),
        [EAST_YAW],
      );
      await page.waitForTimeout(1400);
      await page.keyboard.press("f"); // exit car on foot at quay entrance z=-1110 facing east!
      await page.waitForTimeout(800);

      // Walk east across the entire quay promenade from x~438 straight to the waterside rail at x=483.35!
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForTimeout(6800);
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(500);
      const railPose = await page.evaluate(() => window.northstarProbe?.()?.pose);

      // Step slightly west from rail and turn SOUTH (ArrowRight ~780 ms = ~90 deg) for authentic P4 chase framing!
      await page.keyboard.down("s");
      await page.waitForTimeout(450);
      await page.keyboard.up("s");
      await page.keyboard.down("ArrowRight");
      await page.waitForTimeout(780);
      await page.keyboard.up("ArrowRight");
      await page.keyboard.down("w");
      await page.waitForTimeout(900);
      await page.keyboard.up("w");
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(outDir, "p4-quay-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-slice-1080p.png");

      // Turn NORTH (ArrowLeft ~1560 ms = ~180 deg) for genuine reverse-view P4 along quay & moored boats!
      await page.keyboard.down("ArrowLeft");
      await page.waitForTimeout(1560);
      await page.keyboard.up("ArrowLeft");
      await page.keyboard.down("w");
      await page.waitForTimeout(900);
      await page.keyboard.up("w");
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(outDir, "p4-quay-reverse-north-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-reverse-north-slice-1080p.png");

      // Align cleanly into the 12 m wide z=-1110 entrance gap (-1116..-1104) while facing NORTH, then turn WEST and walk to parked car (436,-1110)!
      for (let t = 0; t < 25; t++) {
        const cur = await page.evaluate(() => window.northstarProbe?.()?.pose);
        if (!cur || Math.abs(cur.z - -1110) < 1.5) break;
        const key = cur.z > -1110 ? "w" : "s";
        await page.keyboard.down(key);
        await page.waitForTimeout(160);
        await page.keyboard.up(key);
      }

      // Turn WEST (ArrowLeft ~785 ms = ~90 deg from north) and walk straight through the z=-1110 entrance to parked car at (436, -1110)
      await page.keyboard.down("ArrowLeft");
      await page.waitForTimeout(785);
      await page.keyboard.up("ArrowLeft");

      report.continuousTour.quayWalkAndRail = {
        reachedX: railPose?.x ?? null,
        reachedZ: railPose?.z ?? null,
        crossedOntoQuayDeck: (railPose?.x ?? 0) > 455,
        stoppedAtWatersideRail: (railPose?.x ?? 999) < 483.8,
      };
      assertCheck(
        failures,
        report.continuousTour.quayWalkAndRail.crossedOntoQuayDeck &&
          report.continuousTour.quayWalkAndRail.stoppedAtWatersideRail,
        `INK-16 Quay walk/rail check failed: ${JSON.stringify(report.continuousTour.quayWalkAndRail)}`,
      );
      console.log("[INK-16] Quay walk/rail:", JSON.stringify(report.continuousTour.quayWalkAndRail));

      // Walk back west across quay to parked car at (436,-1110) & re-enter car cleanly via F!
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      for (let t = 0; t < 75; t++) {
        await page.waitForTimeout(120);
        const cur = await page.evaluate(() => window.northstarProbe?.()?.pose);
        if (cur && Math.hypot(cur.x - 436, cur.z - -1110) < 5.5) break;
      }
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(300);
      await page.keyboard.press("f");
      await page.waitForTimeout(600);
      const backInCarAfterQuay = await page.evaluate(() => !(window.northstarProbe?.()?.walking ?? true));
      assertCheck(failures, backInCarAfterQuay, "Walker failed to re-enter parked car after quay walk");

      await page.evaluate(() => window.northstarSet?.(0, -1350, 16.75, 0, "high", 0));
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(outDir, "p3-ringway-merge-slice-1080p.png") });
      report.capturedFiles.push("p3-ringway-merge-slice-1080p.png");

      await page.evaluate(() => window.northstarSet?.(0, -1580, 16.75, 0, "high", 0));
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(outDir, "p3-calder-bend-slice-1080p.png") });
      report.capturedFiles.push("p3-calder-bend-slice-1080p.png");

      // Record continuous 1920x1080 drive video from (0,-1295) northbound through Ringway merge (0,-1380) past -1580!
      await page.evaluate(() => window.northstarSet?.(0, -1295, 16.75, 0, "high", 0));
      await page.waitForTimeout(1600);
      await page.locator("canvas").click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(400);

      // Warm MediaRecorder
      await page.evaluate(async () => {
        const canvas = document.querySelector("canvas");
        const stream = canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm;codecs=vp8";
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
        let chunks = 0;
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks++;
        };
        const stopped = new Promise((r) => {
          rec.onstop = r;
        });
        rec.start(250);
        const t0 = performance.now();
        while (performance.now() - t0 < 2200 || chunks < 3) {
          if (performance.now() - t0 > 8000) break;
          await new Promise((r) => setTimeout(r, 150));
        }
        rec.stop();
        await stopped;
        stream.getTracks().forEach((t) => t.stop());
      });

      // Start P3 Calder drive recording
      await page.evaluate(() => {
        const canvas = document.querySelector("canvas");
        const stream = canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm;codecs=vp8";
        const chunks = [];
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        const tStart = performance.now();
        const trace = [];
        const timer = window.setInterval(() => {
          const p = window.northstarProbe?.()?.pose;
          if (p) {
            trace.push({
              tMs: Math.round(performance.now() - tStart),
              x: Number(p.x.toFixed(2)),
              z: Number(p.z.toFixed(2)),
              speed: Number(p.speed.toFixed(2)),
            });
          }
        }, 250);
        window.__gateDRec = {
          rec,
          stream,
          mime,
          chunks,
          trace,
          timer,
          done: new Promise((r) => {
            rec.onstop = r;
          }),
        };
        rec.start(250);
      });

      await page.keyboard.down("w");
      await page.waitForTimeout(16000);
      await page.keyboard.up("w");
      await page.keyboard.down("Space");
      await page.waitForTimeout(1000);
      await page.keyboard.up("Space");

      const recOut = await page.evaluate(async () => {
        const r = window.__gateDRec;
        window.clearInterval(r.timer);
        r.rec.stop();
        await r.done;
        r.stream?.getTracks().forEach((t) => t.stop());
        const blob = new Blob(r.chunks, { type: r.mime });
        const buf = new Uint8Array(await blob.arrayBuffer());
        let bin = "";
        for (let i = 0; i < buf.length; i += 0x8000) {
          bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        }
        return { mime: r.mime, base64: btoa(bin), trace: r.trace };
      });
      await page.evaluate(() => document.exitPointerLock?.());

      const vidPath = path.join(outDir, "p3-calder-approach-1080p.webm");
      fs.writeFileSync(vidPath, Buffer.from(recOut.base64, "base64"));
      const cont = inspectWebmContinuity(vidPath);
      const zs = recOut.trace.map((s) => s.z);
      const minZ = zs.length ? Math.min(...zs) : 0;
      const maxZ = zs.length ? Math.max(...zs) : 0;
      report.calderDriveVideo = {
        file: "p3-calder-approach-1080p.webm",
        mib: Number((fs.statSync(vidPath).size / 1048576).toFixed(2)),
        ...cont,
        startZ: zs[0] ?? null,
        endZ: zs[zs.length - 1] ?? null,
        crossedRingwayMergeZ1380: maxZ > -1380 && minZ < -1380,
        crossedScenicCutBankZ1580: minZ < -1580,
        positionTrace: recOut.trace,
      };
      console.log(
        "[INK-17] Calder video:",
        JSON.stringify({ ...report.calderDriveVideo, positionTrace: `${recOut.trace.length} samples` }),
      );
      assertCheck(failures, cont.pixelWidth === 1920 && cont.pixelHeight === 1080, `Calder video ${cont.pixelWidth}x${cont.pixelHeight} != 1920x1080`);
      assertCheck(failures, cont.maxFrameGapMs <= 200 && cont.gapsOver200ms === 0, `Calder video maxGap=${cont.maxFrameGapMs} ms`);
      assertCheck(
        failures,
        report.calderDriveVideo.crossedRingwayMergeZ1380 && report.calderDriveVideo.crossedScenicCutBankZ1580,
        `Calder drive did not cross Ringway merge (-1380) and cut banks (-1580): z=${maxZ}..${minZ}`,
      );

      report.controlComparisons.sliceInkAssets = [...new Set(reqs.filter((u) => u.includes("/ink/")))];
      assertCheck(failures, report.controlComparisons.sliceInkAssets.length > 0, "Expected Ink assets in slice mode");
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local runtime errors: ${JSON.stringify(report.localErrors)}`);
  report.failures = failures;
  fs.writeFileSync(path.join(outDir, "gate-d-metrics.json"), JSON.stringify(report, null, 2));
  console.log(`[GATE-D] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("[GATE-D] Fatal:", err);
  process.exitCode = 1;
});
