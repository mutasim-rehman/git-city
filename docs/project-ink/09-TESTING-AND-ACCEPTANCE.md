# 09  /  Testing and acceptance

## Review contract

|Gate|Submit|Pass only when|
|---|---|---|
|A · Art and architecture|This directory, approved image and open decisions|Owner accepts the style interpretation, preview boundary, physical floor proposal and measurement plan. Selection of the comic alone does not close A.|
|B · Laboratory|INK-01…06. Control traces, chart, three material classes, arch, foliage, car panel, shadow/no-shadow orbits|Mark weight is stable, the arch reads in untextured gray, curves preserve silhouette, low tier remains illustrated and the owner accepts both stills and motion.|
|C · Street|07…12. Nine real addresses, clock and drive through full block with control pairs|Owner recognizes P1 in ordinary gameplay. Directory works on both fronts. No conflicting old layers or invisible height shell.|
|D · Connected slice|13…17 including 16A. Eleven addresses, café, pedestrian loop, garden, boats, viewpoint and mountain road|One continuous input-driven tour reaches and leaves every zone. No teleport required. Owner accepts P2–P5 and the changes in density.|
|E · Conditions and air|18…20. All eight panels paired with captures, plus piloted H, daytime cycle and weather switch video|Same identity across distance, night and rain. Owner accepts the documented limits of regional P8 coverage.|
|F · Play and cost|21…22. Raw timings, quality comparisons, storage checks, rollback recording and all regression results|Agreed budgets hold per tier, no unresolved gameplay regressions, performance outliers explained and owner accepts the slice.|
|G · Expansion|Separate request listing first additional area, migration diff, staffing and rollback boundary|Owner explicitly authorizes expansion after F. A passing F does not grant G. No world migration ticket is included.|

Use **pending**, **accepted**, **changes required** or **blocked** per gate. A comparison that misses the target returns to the smallest responsible work item. Preserve the failed image, change one cause, repeat the exact route and ask for a new decision. Do not compensate by adding another neighborhood.

## Visual evidence

Use `qa/ink/review/{commit}/{tier}/{shot}/` after approval. Store original capture, matching control, approved panel crop for side-by-side reference, settings JSON and a 10–20 s clip through the pose. Show HUD-on first, then HUD-hidden. Save desktop and constrained resolutions. Record logical and actual camera pose, lens, zoom, velocity, timestamp, climate hour, wetness, city and roster digest, vehicle, graphics level, active chunks and shadow setting. No retouching, lens changes between control and candidate or grading after capture. Report differences in framing from the art, especially the illustrated car width.

Use [07](07-VERTICAL-SLICE.md) locations. At full size check the intended construction. At about 300 px wide test the same readability as the uploaded art. In grayscale verify that vehicle, walking figure and destination separate without relying on yellow. Include one unplanned reverse view chosen during review. Concept differences are evaluated by a person. Pixel differences are useful only between deterministic game captures.

|Shot|Necessary reads|Reject if|
|---|---|---|
|P1|Yellow rear, clock above skyline gap, recessed shop rhythm, people to sides|A street of flat boxes survives beneath the line treatment, or traffic hides the next decision|
|P2|Distinct walking pose, diagonal strap, vine or flower edge, layered café and garden rail|Feet slide, head clips an awning, repetitive mannequins or no usable path|
|P3|Road bend, discontinuous guard, visibly layered cut and receding distant ridge|Flat triangle noise, road floats or shadow jumps across a switchback|
|P4|Water below wall, moored hull, working nets and white or teal frontage|Floating boats, vertical mirror on water, broken rail or empty reverse view|
|P5|Open sky, branch frame, park and small airborne silhouette against civic mass|Sky clutter erases clock or the submission only shows a flight camera|
|P6|Warm door, dark reveal, blue distant layers, clear moving pedestrian|Bloom washes lettering out or film-black shadows hide the route|
|P7|Car contact, red fragments, broken lamp streaks and readable lane|Indoor streaks, screen-fixed grain, hard particle squares or mirror asphalt|
|P8 and H|Same garden, clock and route in overview and flight. Coarse city and water connected|Blank cells, hovering roofs, false claim of full redesign or an image replacing live flight|

## Regression runs

### Baseline results · 7d15a3a · Windows Node 24.11.1

These are offline checks. No browser gameplay, screenshot comparison, production build or GPU measurement is claimed for this recheck. Run from `web/` with installed dependencies. The following six scripts passed when invoked with `node --experimental-strip-types scripts/<name>.mjs`.

|Script|Observed result|
|---|---|
|`check-islands`|All three roster fixtures, manifest groups, sampled routes and island checks passed. 1,823 lots and 2,336 reached nodes per city.|
|`check-skyline`|12 daily and 33 custom approaches passed.|
|`check-collisions`|1,710 pass edge sections, 2,872 trees, six profiles × 115,459 center samples plus contact and recovery checks, zero reported obstructions on the synthetic layout. This does not test every destination prop or terrain triangle.|
|`check-streaming`|237 keys, 35 shops per fixture, day/night generation, valid indices and deterministic transfer replay passed.|
|`check-frequency`|33 signals, seven tapes and waterfall clearance validated.|
|`physics-lab`|All six vehicle runs exited successfully. This is a physics probe, not a visual or traffic-body test.|

Two further scripts fail **before their tests** with direct Node invocation. Static TypeScript imports need resolution before module evaluation. `check-calder` reaches `roadNetwork` through relief before its own hook runs. `check-living-city` needs extension resolution and the `@/` alias. Reproduce the actual assertions without editing game files using the following PowerShell block. Run each in a fresh process.

```powershell
$resolver=@'
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
registerHooks({resolve(id, ctx, next) {
  if(id.startsWith('@/')) id=pathToFileURL('src/'+id.slice(2)+'.ts').href
  return next(id.startsWith('.') && !/\.[cm]?[jt]s$/.test(id) ? id + '.ts' : id, ctx)
}})
'@
foreach ($name in 'check-living-city','check-calder') {
  ($resolver + "`nawait import('./scripts/$name.mjs')") | node --input-type=module
  Write-Output "$name exit $LASTEXITCODE"
}
```

- `check-living-city` passed with this resolver. All 14 destinations and three roundabouts were reachable, 1,925 corridor samples were above water and the schedule assertions passed.
- **`check-calder` failed** at its positive-gap assertion, line 54. First contact (x,z) ≈ (−2,−1321.6035), asphalt minus soil ≈ −0.00196 m. A separate diagnostic enumerated the same 16 × 21 samples per segment without early exit. 2,356 of 121,968 samples had nonpositive gaps across segment end indices 5–7, 265–267 and 298–301. The first 32 segments through (72,−1790) contain 784 such samples. Pilot worst ≈ −0.969 m at (0,−1344.344). This measures geometry, not screenshot visibility. The earlier snapshot passed an older version of this test. Do not infer the exact introducing commit from that comparison.
- To reproduce the count, retain the original assertion for pass/fail. In a separate diagnostic reuse its `passPoint` samples and `mesh` interpolation. For each pair (i,j,k), accumulate `gap <= 0`, minimum gap and segment index before continuing. Include the two actual road triangles and the terrain mesh diagonal. Using `ground()` here would snap to pavement and conceal the fault. Check both `nearestPass` and network grading around the Ringway merge. Do not assume that all three failing regions have the same cause.

After implementation add the planned Ink checks, run `npm run lint` and `npm run build` in an isolated preview checkout and keep failures separate from the baseline. Use `NEXT_PUBLIC_RENDER_TEST=1` only for diagnostic runs. Verify the ordinary launcher separately.

### Gameplay regression matrix

Default keys below assume no remap. Also exercise `northstar.keys`. Capture stock behavior first, especially raw E at the cinema and keyboard focus inside the map.

|ID|Procedure and pass condition|
|---|---|
|R01 · Data|Replay shipped data in all cities. Compare ordered tuple of lot ID, anchor, occupant ID, logical floors, links, sector, positions and workspace range to control for every address. Require equality. Repeat with a live-row fixture and API failure fallback. Test missing communities and project shard errors, no false profile shown.|
|R02 · Search|M opens map. Find an anchor, last tenant, shared-floor member and distant address. Test case variation, project title and name lookup with mocked network failure. Route to correct lot, inspect via normal UI and aerial pick. Change floors and projects rapidly. Check visible façade, profile URL, peers and camera restoration.|
|R03 · Car|Select each variant and change paint in an isolated profile. Roll forward, reverse, brake, handbrake and change chase distance. Compare timed input tape and final pose to control with same fixed steps. Sweep maximal body including side offset around every corner and across preview seams. No visible penetration or inexplicable stop.|
|R04 · Walk|Stop and press F, inspect both exit sides, walk to café, garden, pier, rail and back. Test F at speed and far from parked car. V changes view, E interacts, B boards. T opens listening at eligible sites. Check Space jump, sprint and the counter-side exit at Post stops. Verify bus return, player outfit and collision with counters, moving traffic and opaque barriers.|
|R05 · Volumes|Sample legal walk strip every .25 m with walker clearance. Sweep from each side across every new solid at foot, torso, camera and rotor heights. Record hit owner and distance with debug overlay. Require no hits through an empty arch or above a removed roof. Rails, walls and tree trunks must stop movement at visible boundaries.|
|R06 · Camera|Orbit at 5° increments beside arches, trees, lamp, bus and rails. Sweep quickly through tight turns at all four quality tiers. Compare clip ray against near-plane corner probes. No exposure inside opaque geometry, oscillating camera or sustained loss of player except intentional first person.|
|R07 · Traffic|Log simulation center, actual role mesh center, wheel contacts, projected lane and visible body for a full loop plus Calder grade and pier. Draw the centers together. No sidewalk driving, hovering, wrong-way snap, passing through stalls or ghost collision. Compare red lights at x=0, shuttle and observed remote car placement.|
|R08 · Navigation|Use snapToDrivingLane and A* from park, quay and pass to every pilot address and return. Check route ribbon follows actual height. Verify minimap direction, turn cues, warp and arrival from both approaches. No route across unbridged water.|
|R09 · Air|H from stopped car, V views, G pad selection, assist where eligible, return to road after landing. Check all pad names and elevations, rising from streets, circling clock and passing original tower ceiling. No switch to drive while airborne. Verify rooftop-targeted and daily K kite, gates, replay and return to the parked car.|
|R10 · Activities|Play Relay frontier and timed job, Post pickup and delivery, shuttle, discovery, photo export, Q or R radio on the ground, mute, free-look and pause. Reject double key handling, missing objective, blank export, broken audio unlock or duplicate completion after chunk swaps.|
|R11 · Storage|Use fresh and populated isolated profiles. Snapshot keys in 01. Reload after partial letter, unlock, flight best, paint, audio and camera changes. Match control resume behavior. Avoid mutating the user's real saves. Test flag off and version 2 after preview.|
|R12 · Surface|Pan slowly at shallow angle along markings, drain, water edge, pier, sign and shop sill. Repeat at maximum zoom, night and rain. Fail on alternating faces, floating contact, unstable strokes or double fog. Include paused frame sequences to distinguish temporal aliasing from intended rain.|
|R13 · Residency|Cross boundaries at 144 m detail and 340 m shell boundaries in both directions. Stop, reverse, warp, fly fast, inspect a remote lot and return. Artificially delay a cell and deliver older revision last. Require persistent proxy, unchanged collision hash, no sudden near props, stale uploads or missing picks.|
|R14 · Load|Use `06` protocol and ten transition loops. Inspect context loss/restoration, resize, tab suspension, low shadows off and unsupported optional target path. No unbounded resource growth, render takeover conflict, compilation error or input drift after resume.|
|R15 · Independence|Compare normal launch and legacy with control, including startup requests, intro, selector, neighboring streets and /district. Verify one connection per expected client and unchanged telemetry semantics with local fixtures. Preview must not commit an account change or migrate a save.|
|R16 · Calder clearance|Before road art, run both resolver-assisted checks. Require strictly positive road-to-soil clearance on all original pass samples, a separate junction sweep on the Ringway, and unchanged collision, destination, grade and flight tests. Drive and inspect the exposed junction in both directions. Track inherited failures independently. Gate D remains open until clearance passes.|
|R17 · Cinema|Approach (360,−1208) on the plaza from the south, pass through the 41.8 m prompt distance, inspect showtimes and E visit. Compare 12:00, 19:00 and 03:00, rain and free roam. Verify existing opening display, sound, twelve-agent cohort, physical doorway, bike and marquee clearances and northstar.visited.v1 after reload. No double rewards, hidden poles or lost controls.|
|R18 · Garage and story|Exercise title, license, garage, departure, returning player, sandbox and version 2. Verify car selection, seven stock paint choices, finish preview, saved wear, Y stationary repair, service event, C rear view, J lights and horn. Rebind F and E and confirm the current task and restored controls. Check Frequency arcs and listening progress alongside Post and Relay.|
|R19 · Streaming|Delay a worker reply across an hour boundary, city change and fast travel. Check fallback equivalence, four stable readiness scans and SpawnBarrier. No stale pilot props, stalled departure, duplicate solid or mixed city. Verify F7 diagnostics and F8 collision view separately from timed runs.|
|R20 · Routing|Follow a diagonal route and enter and exit each circle. Check physical deck at 2D crossings. Compare the chosen route cost with Dijkstra for a sample of fast and local links. Record any baseline cost mismatch without altering the visual branch.|

## Reproduce the address comparison in 01

Use the local checkout at `7d15a3a` with `adab3f1` in its Git history. The loader below reuses the input stub from the existing island test. It reads old TS source via Git for the first pass and current disk source for the second. It retains the shipped files for both. Run the following PowerShell from `web/`. No user data is printed. If the loader marker or slot list changes, re-survey before reuse.

```powershell
$pre=(Get-Content scripts/check-islands.mjs -Raw).Split('const {job,deliver')[0]; $b=@'
import {execFileSync} from 'node:child_process'
const use = name => load(path.resolve("src",name))
const source = name => execFileSync("git",["show", "adab3f1:web/"+path.relative(process.cwd(),name).split(path.sep).join("/")],{encoding:"utf8"})
const run = async (city, previous) => {
  cache.clear()
  const native=fs.readFileSync
  try {
    if(previous) fs.readFileSync=(name,...args)=>typeof name==='string'&&name.startsWith(path.resolve('src')+path.sep)&&name.endsWith('.ts') ? source(name) : native(name,...args)
    const lots=await use("lib/district/world").loadWorld(city,false)
    const byUser=new Map()
    lots.forEach((b,i)=>b.workspaces.forEach(w=>{
      const key=w.person.username.toLowerCase()
      assert.ok(!byUser.has(key))
      byUser.set(key,{slot:i,id:b.id})
    }))
    return byUser
  } finally {fs.readFileSync=native}
}
for(const city of ['islamabad','karachi','lahore']){
  const a=await run(city,true),b=await run(city,false)
  assert.equal(a.size,b.size)
  let slotChanges=0, idChanges=0, pilot=0, pilotChanges=0
  for(const [user,now] of b){
    const was=a.get(user)
    assert.ok(was)
    if(was.slot!==now.slot)slotChanges++
    if(was.id!==now.id)idChanges++
    if([297,298,299,300,301,331,332,333,334,367,368].includes(now.slot)){
      pilot++
      if(was.id!==now.id)pilotChanges++
    }
  }
  console.log({city, count:b.size,slotChanges,idChanges,pilot,pilotChanges})
}
'@
($pre+$b) | node --input-type=module
```

## Decision record template

Record gate, revision, evidence paths, fixture hash, tested platforms, facts observed, expected differences, open defects with ticket owner, decision, reviewer and date. A blank decision stays pending. Archive a route-matched failure beside its successful retry.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 10-DECISION-LOG](10-DECISION-LOG.md)
