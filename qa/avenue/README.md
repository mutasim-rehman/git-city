# Northstar street and vehicle pass

## The drive

Take the wheel and drive north through the park. Look for the patisserie, then the side streets before Meridian's clock. Drag to rotate the camera and release to use the night control. M opens the developer directory. F launches the kite.

[Before](oldroad.jpg) · [After](avenueroad.jpg) · [Lantern court](avenueside.jpg) · [Same view after dark](avenuenight.jpg)

[Paint selection](fleetpaint.jpg) · [Selected car on the road](fleetdrive.jpg) · [Developer directory](fleetfloor.jpg) · [Kite run](avenueflight.jpg)

The [NYC storefront guide](https://www.nyc.gov/assets/sbs/downloads/pdf/neighborhoods/storefront-guide.pdf) informed the separation of transoms, display windows, entry surrounds, sign bands and awnings. The new signs use a shared canvas atlas. Nearby shops and figures use instanced geometry. The groups follow the player in 90-unit steps. Streets outside the detail radius retain the building shells. Local contact shading and facade shading approximate ambient occlusion. People are posed figures, and storefront displays are scenery.

## Measurements

Headless Edge, fresh browser context, 1080 × 648, local Next production server, Islamabad roster, default quality and car. One measured run per version using the same instrumented 8.2-second W input from Crown Park. Both reached 43 m/s within the same block in Meridian. The counter samples browser animation frames with WebGL draws and counts WebGL2 draw submissions, including shadow passes. It does not measure GPU completion time.

| Measurement | Previous build | Revised build |
|---|---:|---:|
| Intro button visible after navigation | 16.10 s | 4.61 s |
| Requested GLBs | 2 | 0 |
| GLB encoded body bytes | 2,058,427 | 0 |
| Rendered frames per second | 143.5 | 143.4 |
| Mean draws per rendered frame | 203.6 | 84.9 |

The old car and garage requests took 121 and 112 ms respectively and overlapped. The original files remain on disk. The bytes column excludes JS and all other resources. The full-game comparison includes changes to shadows, street detail, traffic and roster fetching. An interim run with the procedural cars and the previous data retry behavior took 19.84 s to reach the intro. Live Supabase DNS failed throughout testing. The final build skips automatic retries on the first page at each source while retaining the API, direct client and CSV fallbacks. Healthy online load times and mobile performance remain unmeasured.

## Reproduction

Use Edge and make playwright-core available to Node. The tested version was 1.66.0. From web, build with `node node_modules/next/dist/bin/next build --webpack` and serve with `node node_modules/next/dist/bin/next start -p 3083`. In a second terminal run `node scripts/benchmark-street.cjs northstar- http://localhost:3083/`. The first argument prefixes the JPEG filenames. The script prints browser timing, GLB transfers and render counts.

For coverage outside the drive, run `node scripts/check-islands.mjs` and `node scripts/check-skyline.mjs`. These check developer placement, road connectivity and kite routes.
