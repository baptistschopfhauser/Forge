# Forge

**Check that every part fits. Then order.**

Forge is a PC configurator with a 3D view. Pick your parts, and Forge compares sockets, dimensions, power and connectors, then shows you the finished computer before you spend any money.

**[Open the live demo](https://baptistschopfhauser.github.io/Forge/)** · [See a build with conflicts](https://baptistschopfhauser.github.io/Forge/#/bauen?demo=clash)

No account and no installation needed. The interface is in German.

![Forge start page with a finished PC in the 3D view](docs/screenshots/start.png)

## What it does

- **Checks the whole build.** Socket, RAM, case clearance, cooling, power supply, PCIe lanes and drives are checked together. Each check shows what is needed, what is available and how reliable the figure is.
- **Handles several RAM kits and drives.** Combine kits and Forge checks slots, speed and mixed modules. Drives are checked for bays, ports, cables and whether they suit round-the-clock use.
- **Plans a whole rack.** Pick a cabinet, then add servers, switches, storage and a UPS, including servers you built in Forge. Forge checks rack units, depth, weight, sockets, UPS load and heat.
- **Shows the problem in 3D.** Parts that collide are highlighted inside the case.
- **Helps you fix it.** Forge suggests replacement parts and shows what a swap changes. You can undo every step.
- **Suggests a build.** Enter a budget and your monitor resolution to get a complete starting point, or pick one of 13 templates.
- **Covers more than gaming.** There are profiles for gaming, workstation, small form factor, home server, rack server, NAS, living room and open bench.
- **Estimates power and performance.** See power draw, load spikes, yearly electricity cost and approximate frame rates.
- **Keeps your shopping list.** Mark parts you already own, compare builds and share one with a link.

The catalog holds 1,549 parts, from processors and cases to fans and expansion cards. That includes server hardware: EPYC and Xeon processors, server boards, rack cases from 1U to 4U, redundant power supplies and ECC memory.

![A build with five conflicts, with the cooler sticking out of the case](docs/screenshots/conflicts.png)

![The rack planner with three servers, storage and a UPS in a 42U cabinet](docs/screenshots/rack.png)

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm run dev
```

Then open http://localhost:8080.

| Command | What it does |
| --- | --- |
| `npm run build:standalone` | Builds the whole app into one file, `preview/index.html` |
| `node preview/serve.mjs` | Serves that file at http://127.0.0.1:4175 |
| `npm test` | Tests the catalog and the compatibility rules |
| `npm run typecheck` | Checks the types |

The live demo is the standalone file. It runs entirely in the browser and saves your builds there.

## Project structure

| Path | Contents |
| --- | --- |
| `src/routes` | Start page, catalog, configurator and rack planner |
| `src/components` | Interface and 3D viewer |
| `src/lib/hardware` | Catalog, compatibility rules, templates and part layout |
| `src/lib/models` | 3D models drawn in code |
| `src/lib/changelog.ts` | Version number and release notes shown in the footer |
| `public/hardware/models` | Detailed case models exported from Blender |
| `crates/forge-query` | Catalog search in Rust, compiled to WebAssembly |
| `preview` | Standalone version and its small local server |
| `docs/konzept.md` | Product concept and roadmap (German) |

Built with React, TanStack Start, Three.js, Tailwind CSS and Rust.

## Good to know

- **Prices are guide prices** from December 2026, not live shop prices.
- **Some dimensions are estimates.** Forge labels them. Check the manufacturer's data sheet before you order.
- **Frame rates and power figures are estimates** meant for comparing builds.
- **The 3D models are reconstructions**, not official manufacturer files.

## Copyright

© 2026 baptistschopfhauser. All rights reserved. The source code is public for viewing only. Please ask before using, copying or modifying it.

Third-party libraries and photos keep their own licenses. The app shows the author and license next to each photo.

Forge is an independent project and is not affiliated with or endorsed by any manufacturer shown. All trademarks belong to their respective owners.
