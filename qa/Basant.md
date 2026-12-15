# Git City · Basant

On the main route, choose a car and enter the city. Drive along the festival boulevard or press **F** to fly the daily course. The car stays where you left it. Press **M** to find a developer, set a route, and choose **Fly a kite to this rooftop** for a personal course. Both flights end with a link into the building directory.

| Input | Flight action |
| --- | --- |
| A / D or left / right | Bank |
| W / S or up / down | Rise or dive |
| Space | Pause or resume |
| R | Retry the same flight |
| Escape | Return to the car |

Line up the white dot with the inner hexagon. Hitting the outer ring adds speed, a bullseye gives a stronger push, and a miss costs the remaining boost. A chain of three draws two small manta kites into formation. Try beating the translucent replay of your fastest run.

## Implementation notes

- Daily flights rotate at midnight UTC and select a rooftop from the loaded roster. The first four gates teach steering, then the rhythm and offsets vary by day. A selected building gets a 2,200-unit approach.
- Flight physics run at 60 simulation steps per second. Ghost positions are sampled every fourth step. Time is simulation time, so slow rendering can stretch a run in real time. Records are browser-local and scoped to the course. No remote leaderboard is involved.
- Geometry, shaders, reflection texture, interface artwork and synthesized gate notes were created in code. No new media downloads or third-party asset licenses are required.
- From the web directory, run `node scripts/check-skyline.mjs` with Node 24 and `npm run build -- --webpack`. The simulation checks gate reachability, speed rewards, deterministic ghost samples and arrival coordinates. For a manual check, fly a daily course, retry, return to the car, and fly to a searched username.
- The comparison route `/?version=2` retains the existing legacy selector. The festival runs in the connected city on `/`.

