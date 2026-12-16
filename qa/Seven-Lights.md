# Git City · The Seven Lights

Take the wheel at the root route. The garage and region selector are available on the opening screen and in the signal chart. Each roster inhabits the same fictional archipelago. Shared tenancy does not establish collaboration.

Follow the gold line north through the clock gate to Sunspire. Later assignments lead past market lanterns, pumps, harbour cranes, aerials and kilns. Pass the gold markers in order and drive through the central diamond. Click the current objective to pick another eligible district or return to a lit island.

Use WASD or the arrows to drive. Space brakes, V cycles the chase camera and M opens developer search. Select a resident in the directory to see their floor and available project windows.

F launches a kite run. Steer sideways with A and D and vertically with W and S. Six successful gates reconnect an eligible island. After all seven lights are on, use the signal chart to start the timed circuit. The direction alternates weekly. Flight ghosts, station progress and unlocks stay in this browser.

## Design references

- [Rockstar North art direction interview](https://www.gta.cz/eng/gta5/novinka/buzzfeed-interview-with-gtav-art-director/) informed the placement of workshops along the player's route.
- [Playground Games on biome contrast](https://news.xbox.com/en-us/podcast/discord-comes-to-xbox-and-hot-wheels-in-forza-horizon-5/) informed the differences between harbour, garden and tower districts.
- [Cities Skylines II road design](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) informed the distinction between avenues, connecting spans and local streets.
- [Nintendo's sightline design](https://www.gamedeveloper.com/design/enjoy-a-bit-of-fresh-insight-into-how-nintendo-built-i-breath-of-the-wild-i-) informed the framing of the clock through the bridge towers.
- [Death Stranding's infrastructure](https://blog.playstation.com/archive/2019/11/06/death-stranding-20-essential-gameplay-tips-to-help-you-start-reconnecting-the-world/) inspired the travel unlocks.

## Checks

From web with Node 24, run node scripts/check-islands.mjs to check the shipped rosters, floor allocation, parcel overlaps and road connectivity. Run node scripts/check-skyline.mjs to check flight gates, speed, replay sampling and endpoints. Build with npm run build -- --webpack.
