// INK-07 · Offline verification of Project Ink street manifest across all 3 shipped cities
// Run from web/:
//   node --input-type=module scripts/check-ink-sites.mjs
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const webDir = path.resolve(import.meta.dirname, "..");

// Resolve @/ alias and extensionless TypeScript relative imports cleanly in Node 24
registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith("@/")) {
      const target = path.join(webDir, "src", id.slice(2));
      const full = fs.existsSync(target + ".ts")
        ? target + ".ts"
        : fs.existsSync(target + ".tsx")
          ? target + ".tsx"
          : target;
      return next(pathToFileURL(full).href, ctx);
    }
    if (id.startsWith(".") && ctx.parentURL?.startsWith("file:") && !/\.[cm]?[jt]sx?$/.test(id)) {
      const dir = path.dirname(new URL(ctx.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
      const base = path.resolve(dir, id);
      if (fs.existsSync(base + ".ts")) return next(pathToFileURL(base + ".ts").href, ctx);
      if (fs.existsSync(base + ".tsx")) return next(pathToFileURL(base + ".tsx").href, ctx);
    }
    return next(id, ctx);
  },
});

// Provide offline file-backed fetch for /world/{city}/... and /data/{city}.csv
const origFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const urlStr = typeof input === "string" ? input : input.toString();
  if (urlStr.startsWith("/world/") || urlStr.startsWith("/data/")) {
    const diskPath = path.join(webDir, "public", urlStr.slice(1));
    if (fs.existsSync(diskPath)) {
      const text = fs.readFileSync(diskPath, "utf8");
      return new Response(text, { status: 200 });
    }
    return new Response("", { status: 404 });
  }
  if (urlStr.startsWith("/api/city/")) {
    return new Response("", { status: 204 });
  }
  return origFetch(input, init);
};

const { loadWorld } = await import("@/lib/district/world");
const { computeCityLayout } = await import("@/lib/city/layout");
const { airspace } = await import("@/game/airspace");
const { box, contact } = await import("@/game/physics/Footprints");
const { scenery } = await import("@/lib/city/scenery");
const T = await import("three");
const {
  compileInkStreetManifest,
  validateManifestClearances,
  mapLogicalFloorToBand,
  isTrunkBlockedByClock,
  isTrunkBlockedByInkSite,
  INK_GATE_C_STREET_CUTOUT,
  INK_GATE_D_STREET_CUTOUT,
} = await import("@/components/city/ink/Sites");
const {
  buildInkSpaceOverride,
  computeArcadeBayLayout,
} = await import("@/components/city/ink/Volumes");
const {
  deriveQuayBoatMoorings,
  queryInkQuayDeckY,
} = await import("@/components/city/ink/Quay");
const {
  INK_RICKSHAW_BAY,
  inspectFleetRoleProfileParity,
} = await import("@/components/city/ink/Market");

const EXPECTED_GATE_D_WORKSPACES = {
  islamabad: 181,
  karachi: 242,
  lahore: 304,
};

const summary = {};

for (const city of ["islamabad", "karachi", "lahore"]) {
  const lots = await loadWorld(city, false);
  const layout = computeCityLayout(lots);
  const space = airspace(layout.buildings);
  const sc = scenery(layout, 1);

  // Snapshot original building tuples before manifest compile to prove zero mutation
  const beforeHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify(
        layout.buildings.map((b) => [
          b.id,
          b.x,
          b.z,
          b.width,
          b.depth,
          b.height,
          b.floors,
          b.workspaces?.map((w) => [w.person.username, w.start, w.end]) ?? [],
        ]),
      ),
    )
    .digest("hex");

  const gateC = compileInkStreetManifest(layout.buildings, "gate-c");
  const gateD = compileInkStreetManifest(layout.buildings, "gate-d");

  const afterHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify(
        layout.buildings.map((b) => [
          b.id,
          b.x,
          b.z,
          b.width,
          b.depth,
          b.height,
          b.floors,
          b.workspaces?.map((w) => [w.person.username, w.start, w.end]) ?? [],
        ]),
      ),
    )
    .digest("hex");

  assert.equal(afterHash, beforeHash, `${city}: manifest compile mutated layout.buildings!`);
  assert.equal(gateC.sites.length, 9, `${city}: Gate C must have exactly 9 sites`);
  assert.equal(gateD.sites.length, 11, `${city}: Gate D must have exactly 11 sites`);
  assert.equal(gateC.ownedIds.size, 9, `${city}: Gate C must have 9 unique IDs`);
  assert.equal(gateD.ownedIds.size, 11, `${city}: Gate D must have 11 unique IDs`);
  assert.deepEqual(
    [...gateC.affectedCells],
    ["0,-8", "0,-9", "1,-8", "1,-9"],
    `${city}: Gate C affected street-detail cells must match 07-VERTICAL-SLICE`,
  );

  // Verify every tenant and logical floor retained across Gate C & Gate D
  let gateCWorkspaces = 0;
  let northJharokhas = 0;
  let southJharokhas = 0;
  let northPortals = 0;
  let southPortals = 0;
  for (const s of gateC.sites) {
    const src = layout.buildings[s.slotIndex];
    assert.equal(src.id, s.id, `${city}: slotIndex mismatch for ${s.id}`);
    assert.equal(s.workspaceCount, src.workspaces?.length ?? 0);
    gateCWorkspaces += s.workspaceCount;
    if (s.row === "north") {
      assert.equal(s.frontSign, 1);
      if (s.hasJharokha) northJharokhas++;
      if (s.hasShadedPortal) northPortals++;
    } else {
      assert.equal(s.frontSign, -1);
      if (s.hasJharokha) southJharokhas++;
      if (s.hasShadedPortal) southPortals++;
    }
    // Check every workspace logical floor maps cleanly into [0, upperBands - 1]
    for (const w of src.workspaces ?? []) {
      const band = mapLogicalFloorToBand(w.start, s.logicalFloors, s.upperBands);
      assert.ok(band >= 0 && band < s.upperBands, `${city}: invalid band ${band} for ${s.id}`);
    }
    // Check physical caps from 07-VERTICAL-SLICE.md
    assert.equal(s.bodyHeight, 5 + 3.5 * s.upperBands);
    assert.ok(s.parapetHeight <= 1.1, `${city}: parapet > 1.1m`);
    assert.ok(s.stairHeadExtra <= 2.7, `${city}: stair head > 2.7m`);
  }
  assert.ok(northJharokhas >= 2 && southJharokhas >= 2, `${city}: need >= 2 projecting windows per side`);
  assert.ok(northPortals >= 1 && southPortals >= 1, `${city}: need >= 1 shaded portal per side`);

  const gateDWorkspaces = gateD.sites.reduce((sum, s) => sum + s.workspaceCount, 0);
  assert.equal(
    gateDWorkspaces,
    EXPECTED_GATE_D_WORKSPACES[city],
    `${city}: expected ${EXPECTED_GATE_D_WORKSPACES[city]} workspaces in 11 pilot sites, got ${gateDWorkspaces}`,
  );

  // Verify zero pad intrusion & cinema plaza clearance
  const clearance = validateManifestClearances(gateC, space.pads);
  assert.equal(
    clearance.ok,
    true,
    `${city}: clearance violations: ${clearance.violations.join("; ")}`,
  );

  // Verify conflicting scenery trunk detection at the Quay Clock Tower base
  const clockBlockedTrunks = sc.trunks.filter(([tx, tz]) => isTrunkBlockedByClock(tx, tz));
  assert.ok(
    clockBlockedTrunks.length >= 1,
    `${city}: expected to detect conflicting trunk near (401.81,-1175.97) inside clock base`,
  );

  // ── INK-08 Physical Volume Synchronization Verification ─────────────────────
  const override = buildInkSpaceOverride(gateC);
  const inkSpace = airspace(layout.buildings, override);

  // 1. Test first tall replaced site (slot 297, original 208 m, physical roofTopY ~16.55 m)
  const tallSite = gateC.sites.find((s) => s.originalHeight > 120) ?? gateC.sites[0];
  const bays = computeArcadeBayLayout(tallSite);
  const bayX = tallSite.x + bays.bayXs[0];
  const pierX = tallSite.x + bays.pierXs[1];
  const archZ = tallSite.frontZ - tallSite.frontSign * 0.42;

  // Walker passes under the high arch opening (y = 0.2 .. 1.85 m)
  assert.equal(
    inkSpace.hitsInterval(bayX, archZ, 0.35, 0.2, 1.85),
    false,
    `${city}: walker should pass under high arch at (${bayX.toFixed(2)}, ${archZ.toFixed(2)})`,
  );
  // Walker collides cleanly with the adjacent brick pier
  assert.equal(
    inkSpace.hitsInterval(pierX, archZ, 0.35, 0.2, 1.85),
    true,
    `${city}: walker must collide with brick pier at (${pierX.toFixed(2)}, ${archZ.toFixed(2)})`,
  );
  // GroundIndex also blocks a car/body hitting the pier and clears the arch opening
  const walkerBoxArch = box("player", "test-arch", bayX, archZ, 0.35, 0.35, 1.8, 0.05);
  const walkerBoxPier = box("player", "test-pier", pierX, archZ, 0.35, 0.35, 1.8, 0.05);
  const archHits = [...(inkSpace.physical.at(bayX, archZ) ?? [])].filter((b) => contact(walkerBoxArch, b));
  const pierHits = [...(inkSpace.physical.at(pierX, archZ) ?? [])].filter((b) => contact(walkerBoxPier, b));
  assert.equal(archHits.length, 0, `${city}: GroundIndex must not block inside hollow arch opening`);
  assert.ok(pierHits.length >= 1, `${city}: GroundIndex must collide with arcade pier`);

  // 2. Aircraft flies above new physical roof & below old stock height (ZERO phantom roof/spire!)
  const newTop = inkSpace.block(tallSite.x, tallSite.z, 1.0);
  const oldTop = space.block(tallSite.x, tallSite.z, 1.0);
  assert.ok(
    newTop <= tallSite.maxPhysicalY + 0.01 && newTop >= tallSite.roofTopY - 0.01,
    `${city}: replaced roof top ${newTop} must match physical [${tallSite.roofTopY}, ${tallSite.maxPhysicalY}]`,
  );
  assert.ok(
    oldTop > tallSite.maxPhysicalY + 30,
    `${city}: sanity check old stock height ${oldTop} >> new physical ${tallSite.maxPhysicalY}`,
  );
  // Flight clearance halfway between new roof and old height must be clear!
  const midFlightY = tallSite.maxPhysicalY + 6;
  assert.equal(
    inkSpace.hitsInterval(tallSite.x, tallSite.z, 2.0, midFlightY, midFlightY + 3),
    false,
    `${city}: phantom roof detected at y=${midFlightY} above replaced lot ${tallSite.id}`,
  );

  // 3. Swept camera clip: unobstructed through arch opening, clips into pier
  const focusOpen = new T.Vector3(bayX, 1.65, tallSite.frontZ + tallSite.frontSign * 2.5);
  const eyeOpen = new T.Vector3(bayX, 1.65, archZ);
  const eyeOpenBefore = eyeOpen.clone();
  inkSpace.clip(eyeOpen, focusOpen);
  assert.ok(
    eyeOpen.distanceTo(eyeOpenBefore) < 0.01,
    `${city}: camera should remain unobstructed inside hollow arch opening`,
  );
  const focusPier = new T.Vector3(pierX, 1.65, tallSite.frontZ + tallSite.frontSign * 2.5);
  const eyePier = new T.Vector3(pierX, 1.65, tallSite.frontZ - tallSite.frontSign * 0.5);
  inkSpace.clip(eyePier, focusPier);
  assert.ok(
    eyePier.distanceTo(focusPier) < 2.6,
    `${city}: camera must clip before entering solid arcade pier`,
  );

  // 4. Quay Clock Tower registered up to 39 m
  const clockTop = inkSpace.block(gateC.clock.x, gateC.clock.z, 0.5);
  assert.equal(clockTop, 39, `${city}: Quay Clock Tower top must be 39 m, got ${clockTop}`);

  // 5. Unselected building outside Gate C retains exact stock height
  const untouched = layout.buildings.find((b) => !gateC.ownedIds.has(b.id) && b.sectorId !== 1);
  assert.ok(untouched, `${city}: need untouched control building`);
  assert.equal(
    inkSpace.block(untouched.x, untouched.z, 0.5),
    space.block(untouched.x, untouched.z, 0.5),
    `${city}: untouched building height changed`,
  );

  // 6. Owner release cleanly unregisters clock volumes
  inkSpace.releaseOwner(gateC.clock.id);
  assert.ok(
    inkSpace.block(gateC.clock.x, gateC.clock.z, 0.5) < 1,
    `${city}: releaseOwner(ink-quay-clock) must remove all clock solids`,
  );

  // 7. INK-11 Two-axis junction & carriageway single-owner proof:
  //    Verify ZERO stock road slabs, edge stripes, bike lanes, or center dashes intrude into
  //    any of the 3 junction aprons (x=0, 144, 288) or the Gate C carriageway (x∈[-10, 295.5], z∈[-1162.5, -1147.5])
  //    while connecting stock roads on all four sides remain intact and stock mode is unchanged!
  const clippedScenery = scenery(layout, 255, {
    excludeBuildingIds: gateC.ownedIds,
    excludeTrunk: (x, z) => isTrunkBlockedByInkSite(x, z, gateC),
    splitStreetInterval: {
      axisZ: INK_GATE_C_STREET_CUTOUT.axisZ,
      halfZ: INK_GATE_C_STREET_CUTOUT.halfZ,
      minX: INK_GATE_C_STREET_CUTOUT.minX,
      maxX: INK_GATE_C_STREET_CUTOUT.maxX,
      junctionXs: INK_GATE_C_STREET_CUTOUT.junctions.map((j) => j.x),
    },
  });
  const eps = 0.02;
  const cutMinX = INK_GATE_C_STREET_CUTOUT.minX + eps;
  const cutMaxX = INK_GATE_C_STREET_CUTOUT.maxX - eps;
  const cutMinZ = INK_GATE_C_STREET_CUTOUT.axisZ - INK_GATE_C_STREET_CUTOUT.halfZ + eps;
  const cutMaxZ = INK_GATE_C_STREET_CUTOUT.axisZ + INK_GATE_C_STREET_CUTOUT.halfZ - eps;
  const roadIntrusions = clippedScenery.stone.filter(([x, y, z, w, h, d]) => {
    const topY = y + h * 0.5;
    if (topY <= 0.0) return false; // ignore sub-grade sector ground base (-0.06 m)
    const minX = x - w * 0.5;
    const maxX = x + w * 0.5;
    const minZ = z - d * 0.5;
    const maxZ = z + d * 0.5;
    return maxX > cutMinX && minX < cutMaxX && maxZ > cutMinZ && minZ < cutMaxZ;
  });
  assert.equal(
    roadIntrusions.length,
    0,
    `${city}: INK-11 stock road/paint intrusion inside Gate C carriageway/junctions: ${JSON.stringify(roadIntrusions.slice(0, 5))}`,
  );
  // Confirm connecting stock roads remain present immediately outside each apron edge
  const hasRoadAt = (px, pz) =>
    clippedScenery.stone.some(
      ([x, y, z, w, h, d, col]) =>
        col === "#394056" &&
        y + h * 0.5 > 0.0 &&
        Math.abs(px - x) <= w * 0.5 &&
        Math.abs(pz - z) <= d * 0.5,
    );
  assert.ok(hasRoadAt(-14, -1155), `${city}: missing west connecting road outside x=0 apron`);
  assert.ok(hasRoadAt(300, -1155), `${city}: missing east connecting road outside x=288 apron`);
  for (const j of INK_GATE_C_STREET_CUTOUT.junctions) {
    assert.ok(hasRoadAt(j.x, -1167), `${city}: missing north connecting road outside x=${j.x} apron`);
    assert.ok(hasRoadAt(j.x, -1143), `${city}: missing south connecting road outside x=${j.x} apron`);
  }

  // 8. Gate D (INK-13..17) 11-lot, 4-junction, Pocket Garden, Market, Quay & CutBank assertions!
  const gateDOverride = buildInkSpaceOverride(gateD);
  const gateDSpace = airspace(layout.buildings, gateDOverride);
  const clippedGateDScenery = scenery(layout, 255, {
    excludeBuildingIds: gateD.ownedIds,
    excludeTrunk: (x, z) => isTrunkBlockedByInkSite(x, z, gateD),
    splitStreetInterval: {
      axisZ: INK_GATE_D_STREET_CUTOUT.axisZ,
      halfZ: INK_GATE_D_STREET_CUTOUT.halfZ,
      minX: INK_GATE_D_STREET_CUTOUT.minX,
      maxX: INK_GATE_D_STREET_CUTOUT.maxX,
      junctionXs: INK_GATE_D_STREET_CUTOUT.junctions.map((j) => j.x),
    },
    excludeMeridianNorthWharf: true,
    clipMeridianWestGardenX: 321.5,
  });
  const dMinX = INK_GATE_D_STREET_CUTOUT.minX + eps;
  const dMaxX = INK_GATE_D_STREET_CUTOUT.maxX - eps;
  const dRoadIntrusions = clippedGateDScenery.stone.filter(([x, y, z, w, h, d]) => {
    if (y + h * 0.5 <= 0.0) return false;
    return x + w * 0.5 > dMinX && x - w * 0.5 < dMaxX && z + d * 0.5 > cutMinZ && z - d * 0.5 < cutMaxZ;
  });
  assert.equal(dRoadIntrusions.length, 0, `${city}: Gate D 4-junction stock intrusion: ${JSON.stringify(dRoadIntrusions.slice(0, 3))}`);

  // INK-13 Garden 3 m swept capsule route (x=310, z=-1232..-1165) & east forecourt branch (z=-1174, x=310..324)
  for (let gz = -1232; gz <= -1165; gz += 1.0) {
    assert.equal(gateDSpace.hitsInterval(310, gz, 0.4, 0.2, 1.85), false, `${city}: garden route blocked at (310,${gz})`);
  }
  for (let gx = 310; gx <= 324; gx += 1.0) {
    assert.equal(gateDSpace.hitsInterval(gx, -1174, 0.4, 0.2, 1.85), false, `${city}: garden forecourt branch blocked at (${gx},-1174)`);
  }
  assert.equal(gateDSpace.hitsInterval(304, -1168, 0.4, 0.2, 1.85), true, `${city}: garden south jali rail must block walker`);

  // INK-15 Off-lane rickshaw solid & south walk strip + active lanes completely clear
  assert.equal(gateDSpace.hitsInterval(INK_RICKSHAW_BAY.x, INK_RICKSHAW_BAY.z, 0.4, 0.2, 1.85), true, `${city}: stationary rickshaw must register solid`);
  for (let wx = 296; wx <= 420; wx += 2.0) {
    assert.equal(gateDSpace.hitsInterval(wx, -1144.8, 0.4, 0.2, 1.85), false, `${city}: Gate D south walk strip blocked at (${wx},-1144.8)`);
  }
  const fleetParity = inspectFleetRoleProfileParity();
  assert.ok(fleetParity.length >= 4, `${city}: expected Fleet role profile parity entries`);

  // INK-16 Working Quay entry crossing at z=-1110, deck elevation 0.06, waterside rail blocking, and deep-water boats >= 1.5 m clearance
  assert.equal(queryInkQuayDeckY(460, -1110, gateD.quay), 0.06, `${city}: quay deck query mismatch`);
  assert.equal(queryInkQuayDeckY(420, -1110, gateD.quay), null, `${city}: quay deck leaked outside bounds`);
  for (let qx = 440; qx <= 481.5; qx += 1.5) {
    assert.equal(gateDSpace.hitsInterval(qx, -1110, 0.4, 0.26, 1.9), false, `${city}: quay crossing blocked at (${qx},-1110)`);
  }
  assert.equal(gateDSpace.hitsInterval(gateD.quay.railX, -1110, 0.4, 0.26, 1.9), true, `${city}: quay waterside rail must block walker`);
  const moorings = deriveQuayBoatMoorings(gateD.quay);
  assert.ok(moorings.length >= 2, `${city}: expected at least 2 moored quay boats, got ${moorings.length}`);
  for (const m of moorings) {
    assert.ok(m.minBedClearanceM >= 1.5, `${city}: boat ${m.id} clearance ${m.minBedClearanceM} m < 1.5 m`);
  }

  // INK-17 Calder Ringway merge (0,-1380) & pass centerline completely clear
  assert.equal(gateDSpace.hitsInterval(0, -1380, 2.0, 2.2, 4.0), false, `${city}: Calder Ringway merge blocked`);
  assert.equal(gateDSpace.hitsInterval(12, -1380, 2.0, 2.2, 4.0), false, `${city}: Calder Ringway east entry blocked`);

  const sha = crypto.createHash("sha256").update(JSON.stringify(gateC.sites.map((s) => ({
    slotIndex: s.slotIndex,
    id: s.id,
    row: s.row,
    x: s.x,
    z: s.z,
    upperBands: s.upperBands,
    bodyHeight: s.bodyHeight,
    logicalFloors: s.logicalFloors,
    workspaceCount: s.workspaceCount,
  })))).digest("hex").slice(0, 16);

  summary[city] = {
    gateCSites: gateC.sites.length,
    gateDSites: gateD.sites.length,
    gateCWorkspaces,
    gateDWorkspaces,
    affectedCells: gateC.affectedCells,
    slotIndices: gateC.sites.map((s) => s.slotIndex),
    clockBlockedTrunks: clockBlockedTrunks.map(([x, z]) => [Number(x.toFixed(2)), Number(z.toFixed(2))]),
    manifestDigest: gateC.digest,
    sha256Short: sha,
    clearancesOk: clearance.ok,
  };
  console.log(
    `[INK-07] ${city}: 9/11 sites OK · workspaces=${gateCWorkspaces}/${gateDWorkspaces} · slots=${JSON.stringify(summary[city].slotIndices)} · clockConflicts=${clockBlockedTrunks.length} · digest=${gateC.digest}`,
  );
}

console.log("[INK-07] ALL 3 CITIES PASSED:", JSON.stringify(summary));
