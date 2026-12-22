# 03  /  Rendering specification

## Integrate with the pulled painterly renderer

|Current producer|Ink treatment and check|
|---|---|
|`lib/city/artDirection.ts`, `palette.ts` and `C/Festival.tsx`|Keep the stock palette and `atmosphere` as control. Derive immutable preview colors in a separate adapter. Never mutate the global paint list or replace the title art. Here `C/` denotes `web/src/components/city/`.|
|`C/painterly.ts` and `C/Surfaces.ts`|Audit which callbacks already supply grain or daylight. The painterly patch computes instanced world position but its painted normal uses only modelMatrix. It adjusts fragment color at the dithering hook, after the standard color conversion in a direct draw. A standard rim and a second ink ramp can therefore vary by pass and orientation. Use separate material instances and a versioned Ink callback operating in linear space before output. Compare scaled, rotated and mirrored instances against uninstanced twins.|
|`C/Climate.tsx` `Air`, `C/Motes.tsx`, `C/Print.tsx`|Keep Air mounted to advance `seconds`, `rainfall`, `windStrength`, `daylight`, `sunVector`, `wet` and environment intensity. Split visibility of rain geometry from those updates. The car reads the same wet state. Mute motes only for the lab or a controlled comparison. Avoid a second layer of haze.|
|`C/Print.tsx`|Current street path reconstructs world position from depth, traces up to 12 wet reflection steps on near-level roads near y=.061 and adapts render scale from .72 to 1. These conditions exclude most sloping roads. Record the actual buffer size and scaling history. For the stock control leave Print intact. For an Ink preview compare direct vs a single adapted resolve. Retain one path across the whole frame, including the untreated periphery. Reject abrupt renderer switches at a cell boundary.|
|`C/Calder.tsx` and `C/terrainCache.ts`|The existing water shader already traces a height field. Compare its cost and output with the simpler bands below before replacing it locally. Copy cached heights before stamping physical roof heights. Keep `Cascade` foam, existing harbor vessels and unmodified waters outside the pilot.|

## One view, one output transform

Implement `ink=lab` in an isolated test scene and `ink=slice` on the main workspace route after approval. Default off. Share the same material factory and frame uniforms. No dependency on external art services or a second animation loop.

1. Before render, update a single mutable uniform set from climate, camera and Relay. Compute sun direction once from the actual directional light position minus target, normalize and transform to view space. Advance only simulation-linked movement with the existing paused time. Use world metres for pattern coordinates. Never write React state per material per frame.
2. Render directional depth with the existing local shadow volume. Omit wires, silhouette shells, glass glints and microprops. Cutout casters repeat the same alpha test as color. Use simple tree crowns for shadow. Reuse `AvenueSun` snapping at `152 / shadow.mapSize.x` m for the ±76 street box. It snaps the moving target on world axes. Profile residual shimmer at oblique sun angles before trying light-space refinement. Preserve the six-second adaptive map-size check. Fade received shadow near its perimeter. Check bias on curb and ankle before changing it globally.
3. Render sky, opaque solids, cutout foliage, opaque water where seabed is unnecessary, then sparse transparent glints, rain and spray. Depth test on. Depth writes on except sky and translucent accents. Use ordinary alpha for droplets and premultiplied assets only with matching blend factors. Limit additive blending to small capped lamp cores. Render ink hulls with front faces culled, depth tested against the owner, no shadow casting.
4. Start in the lab with `Print` excluded. For a whole-view comparison disable it only in the direct-output preview branch. Use automatic R3F rendering, browser antialias setting and one final conversion. Freeze exposure and renderer tone mapping in the lab, check against the main scene. For authored Ink materials set `toneMapped=false` and perform final output color conversion once. Match unchanged surroundings with a reference swatch test before altering any global renderer setting. DOM HUD remains outside.
5. Only if measured objectionable gaps remain, test the optional resolve below. One priority-1 owner renders into a linear target, then resolves to the display. Do not grade, encode, or apply fog twice. Restore target, viewport, scissor and renderer settings in finally. Test screenshot reads in `PhotoCamera`. Dispose targets, quads, shader resources and listeners on exit.

## Material contract

Use a named, versioned `MeshLambertMaterial.onBeforeCompile` variant as the first prototype. Keep built-in projection, skinning, instancing, cutouts, directional shadow varyings and depth passes. Inspect installed `three/src/renderers/shaders/ShaderLib/meshlambert.glsl.js` inside web/node_modules. Add a view-space normal and positive eye depth via existing shader variables. Inject after normal preparation and replace the outgoing lighting contribution before `opaque_fragment`. Remove unused lighting work after proving parity. Explicitly include the installed shadow-mask chunk if using `getShadowMask()`, with prerequisites and only one shadow-casting sun. Check defines for cast/receive and no-shadow paths. Suppress built-in fog only on custom-fog materials. Assert anchors occur exactly once. Cache by revision, class, skin/instance features and quality, never by hour, paint or ID. On compile failure log the variant, fall back to vertex color plus painted atlas and fail the lab.

|Data|Units / source|Consumers|
|---|---|---|
|uSunV, uKey, uFill, uShade, uHaze|unit vec3 and linear RGB from `02`|ramps and aerial fade|
|uFogRange, uHeight, uWet, uNight, uCloud, uClock|metres, normalized weights, wrapped seconds|sky, haze, reflections, streaks|
|uViewport, uScale, uLinePx|active target pixels, active target height/1080, authored width|hull expansion and fine-mark fade|
|uPaint, uMasks|sRGB color, linear data RGBA|albedo and hand-authored AO, ink, accent, emission masks respectively|
|vertex / instance|metre UV, normalized tint, style row, seed, power bit, edge weight|shared geometry, deterministic windows, local trims|

Use platform color management for sRGB textures and swatches. Data maps use NoColorSpace. AO white means unoccluded. Store categorical attributes without interpolation across faces. Duplicate vertices at material boundaries. Use indexed buffers and avoid per-instance samplers.

### Lighting kernel · illustrative fragment pseudocode

```glsl
float nl = dot(normalize(Nview), uSunV);
float vis = mix(1., shadowVisibility, shadowCoverage);
float k = max(nl,0.) * vis * (1. - .55*uCloud);
float w = clamp(fwidth(k)*.8, .025, .12);
float a = smoothstep(.16-w,.16+w,k);
float b = smoothstep(.64-w,.64+w,k);
vec3 dark = mix(albedo * uFill, uShade, .30) * mix(.62,1.,mask.r);
vec3 body = mix(dark, albedo*(.48*uFill + .62*uKey), a);
body = mix(body, albedo*(.24*uFill + .96*uKey), b);
body = mix(body, inkPigment, mask.g*inkVisibility);
body += mask.b*highlight + mask.a*emission*powered;
```

Calibrate those coefficients with the lab chart. Cloth and trees combine the top two bands. Brick uses all three. Clearcoat adds one narrow lobe at `dot(N,H)≈.94`, smoothed by derivative and clipped by a shoulder mask. Glass uses a dark opaque base plus two horizon shapes from reflected view direction. Chrome gets a short warm strip. Matte plaster has no view highlight. Paint occlusion inside arches and under cornices. Ground actors with small depth-tested soft footprint decals clamped to receiving surfaces. On low, retain this layer and baked AO with visibility one. Keep night shop color separate from the diffuse ramp.

### Ink hierarchy

**Authored first.** During kit construction tag arch openings, roof lips, bracket lower edges, vehicle shut lines and the inside of deep reveals. For a candidate crease weld positions within 1 mm in the same part, collect adjacent faces, keep a marked exterior fold over 48° only. Reject triangulation diagonals, coplanar UV splits, mortar, every tile and leaf seams. Bake stable flat strokes into UVs. Use narrow inset strips at actual returns. Keep any strip on its owner, with depth bias tested at glancing angles. No automatic wireframe.

**Selective silhouette.** Use closed, smooth-normal proxy shells for car, walker, clock and occasional balcony. Expand after deformation, applying the correct normal transform for nonuniform instance scale. Never use face-split normals as extrusion vectors. Keep geometric hard edges in the color mesh. For a perspective camera with positive eye depth d:

```glsl
vec4 c = projectionMatrix * viewPosition;
vec4 q = projectionMatrix * vec4(smoothNormalV,0.);
vec2 dir = (q.xy*c.w - c.xy*q.w) * uViewport;
float fade = 1. - smoothstep(22.,105.,d);
float px = uLinePx * uScale * edgeWeight * fade;
c.xy += c.w * (2.*px/uViewport) * dir/max(length(dir),1e-5);
gl_Position = c;
```

Cull fully faded shells per batch. Prevent near-plane explosions by clipping or skipping shells near the eye. Blend the line pigment toward the local shadow as width drops below .8 px. Never double the whole city. Check curls, wheel openings and bag straps through a slow orbit. An inside-out proxy cannot draw a concave interior seam. Use painted lines there.

**Optional high-only edge test.** Start with single-sample linear RGBA8 plus readable depth. Only add an octahedral view-normal RG and eligibility B attachment if a measured capture needs it. All participating shaders must write the extra output. Otherwise use a separate simplified eligible-only pass depth-tested against scene depth, budgeting its draws explicitly. Clear the mask to zero. For perspective depth use `z=n*f/(f-depth*(f-n))`. At center C compare ±one physical pixel on both axes. Reject sky and unmarked objects. Near-side silhouette score is the greatest positive neighbor depth jump divided by max(C,.1). Cancel planar slope with `abs(z+ + z− − 2*C)/C`, require both jump and curvature above .012 as a starting threshold. Within continuous depth, add only tagged creases with `dot(Nc,Nq)<.65`. Smooth the decision over a derivative, fade at 40–120 m and composite at most 35% pigment. Avoid existing hull IDs. Disable this path for foliage, transparent fragments and orthographic views. Reject if it produces halos against rain or spends the budget. Default fallback is authored marks alone.

**Stability.** Use mipmaps with dilated gutters at every mip, atlas-clamped UVs and gradients computed before wrapping. Fade a repeating line when its projected period drops from 3 to 1.5 pixels. Use fixed seeds in object space. Start with no temporal history. If a resolve is justified, test a single edge-aware luma blend against native MSAA. Never depend on a multisampled depth resolve without probing support. Avoid ghosting behind rotors and reprojected traffic.

## Sky, water and weather

- Sky dome uses normalized direction, three color stops and two hand-drawn cloud bands with different angular drift. Shade lower lobes cooler. No depth writes, no fog on sky. Match horizon to distant fog. Light shafts are off by default. If tested, confine one soft painted patch to receiver geometry beneath a trellis.
- For view distance d use `t=smoothstep(near,far+2*max(eyeY,0),d)`. Mix 35% toward equal-luminance gray times t, then toward haze by t. Reduce far ink first. In overview compute horizontal distance and preserve the central shore. Inspect flight transitions before extending range. Do not hide unloaded chunks by thickening fog.
- Water keeps Calder height data for approximate occlusion. Decode the atlas in metres (byte × 4 − 128). Derive local shore foam from actual bank distance, not that coarse atlas alone. Combine two scrolling hand-painted strip masks in world XZ. Compress glints across the view direction and taper by Fresnel. Project a few dominant hull colors as broken reflections with source-anchored UVs. Recede to flat teal with pale shoreline. Waterfall ribbons follow the lip into a foam patch, two staggered alpha-cut layers and a bounded spray pool.
- Rain retains the wetness easing and wraps a fixed camera-local field. Evaluate falling segments in vertex shader from seed plus time. Depth test, fade within 1 m and at the box boundary. No square sprites. Cull beneath roofs using coarse cover footprints. Puddle amount is `wet * paintedBasin * (1-crown)`. For each frontage prepare an instanced tapered ground decal along the lane toward the viewer, clipped to its road polygon. Modulate by a stable pavement breakup mask, lamp state and wetness. Dim diffuse, preserve lane and drain contrast. Taillight reflections use two short vehicle-local strips. This omits exact reflected moving scenes. Exclude extra planar or screen-space reflection passes from the proposed path. Disable the existing wet trace wherever decals replace it. Verify rain, fog and snow on the same route.
- Low fallback removes secondary glints, spray, optional edges and moving canopy shadow before changing forms or losing route cues. Uniform changes must not rebuild geometry or recompile on every climate tick.

---

[Project Ink index](00-MASTER-VISION.md) · [Next → 04-WORLD-DESIGN](04-WORLD-DESIGN.md)
