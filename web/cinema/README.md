# Northstar cinema

This isolated entry point uses the game’s Islamabad roster, world generator, showroom, Kestrel, people and coachwork. The game menus, player camera, mission layer, floating markers and input system never mount. The game’s festival kites, clock and shop signs are physical scenery. Film capture uses only the renderer buffer. The camera gate is 3840 × 1608 inside a 3840 × 2160 frame.

## Rebuild on Windows

Use Node 24, Chrome, Python 3.13, the Segoe UI font family, and an NVIDIA driver with H.264 NVENC support. Install the parent web app dependencies first. Run from web/cinema.

```powershell
npm ci
py -m pip install -r requirements.txt
node shoot.mjs 720 scout
py score.py
node shoot.mjs 3840 output/negatives 1 2 3 4 5 6 7 8 9 10 11 12 13 0
py finish.py
py finish.py uhd
py covers.py
py review.py
```

The first pass samples three frames per shot. The capture command writes numbered JPEG sequences at 30 fps. To match the original session, render shot 12 once more in a fresh browser with `node shoot.mjs 3840 output/negatives 12` before finishing. Individual shots can be re-recorded by passing their zero-based indices. Use a fresh destination if reducing frame counts. Keep the original sequences until you have verified a new render.

## Directing a shot

Edit shots.js. Each item sets the frame count n, the camera eye and its aim. A single XYZ point holds still. Multiple points drive a Catmull–Rom curve. Y points upward and north lies along negative Z. Car and helicopter shots use camera coordinates relative to their subject, while the bridge shot follows surveyed pass points and keeps the camera independent. Set yaw in radians. Extras accept a vehicle model or null for a walker, followed by trajectory points.

Use fov in vertical degrees or mm for focal length. Use focus for a start and end focus distance in world units, iris for blur strength, shutter for the fraction of a frame exposed, and samples for temporal sampling. Speed controls the ambient simulation. Use endRain and endCloud for smooth transitions. Adjust hour, cloud, rain, far, exposure and range per take. The recorder uses a seeded random stream, prebuilt street blocks, two warm-up renders and fixed subframe timestamps. Keep long moves within the prepared region or extend the tile selection in film.jsx.

Finish.py preserves full camera width and adds the matte. The main and clean cuts differ only on the reveal card. The last two seconds carry the same creator credit. Score.py synthesizes all music and environmental effects. Changes to edit points also require retiming its cues. Review.py decodes all exports, checks presentation timestamps and writes every social frame to inspection sheets under tmp.

