# Git City: the game

This folder is the whole game: Next.js, React Three Fiber and three.js.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game at [http://localhost:3000](http://localhost:3000) |
| `npm run build`, then `npm start` | Builds and runs the real version |
| `npm run lint` | Checks the code style |
| `npm run multiplayer:server` | Starts the server for driving together, on port 8787 |

For quick work on the look, use the test loop. It starts in seconds, needs no build and keeps the live database switched off:

```bash
node ../qa/production/gallery/tools/loop.mjs
```

Then open [http://localhost:3100](http://localhost:3100).

| You want to | Read |
|---|---|
| Understand how it is built, and run every check | [../docs/production/03-ARCHITECTURE.md](../docs/production/03-ARCHITECTURE.md) |
| Draw a new place, home or garage | [../docs/production/07-HOW-TO-DRAW.md](../docs/production/07-HOW-TO-DRAW.md) |
| Take pictures of your work | [../qa/production/gallery/README.md](../qa/production/gallery/README.md) |
