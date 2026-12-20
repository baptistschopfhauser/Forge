# Forge

**Check that every part fits. Then order.**

Forge is a PC configurator with a 3D view. Pick your parts, and Forge compares sockets, dimensions, power and connectors, then shows you the finished computer before you spend any money.

**[Open the live demo](https://baptistschopfhauser.github.io/Forge/)** · [See a build with conflicts](https://baptistschopfhauser.github.io/Forge/bauen?demo=clash)

No account and no installation needed. After the first visit it also works without internet, and you can install it like an app. The page is in English, with a switch to German at the top and in the footer.

![Forge start page with a finished PC in the 3D view](docs/screenshots/start.png)

## What it does

- **Checks the whole build.** Socket, RAM, case clearance, cooling, power supply, PCIe lanes and drives are checked together. Each check shows what is needed, what is available and how reliable the figure is.
- **Handles several RAM kits and drives.** Combine kits and Forge checks slots, speed and mixed modules. Drives are checked for bays, ports, cables and whether they suit round-the-clock use.
- **Plans a whole rack.** Pick a cabinet first, then choose servers, switches, storage and a UPS and how many of each. Forge shows how many more fit, fills the rack up on request and lets you edit your own servers in place. It checks rack units, depth, weight, sockets, UPS load, heat and noise, and shows how the air moves with the door open or closed. Save several racks, share them with a link or print the parts list.
- **Shows the problem in 3D.** Parts that collide are highlighted inside the case. Click a part to swap it or look at it up close, show the airflow, or go full screen.
- **Helps you fix it.** Forge suggests replacement parts and shows what a swap changes. You can undo every step.
- **Suggests a build.** Enter a budget and your monitor resolution to get a complete starting point, quiet, white or small if you like and built around parts you already own, or pick one of 14 templates. The guided build goes part by part and offers up to three choices that fit. For a NAS or home server, enter how much space you need and how many drives may fail.
- **Plans custom water cooling.** Choose blocks, radiators, pump, tubes and coolant, or let Forge put a whole loop together. It checks sockets, card models, radiator space, fittings and radiator area.
- **Explains the assembly.** Every build gets its own guide with each step shown in the 3D model.
- **Shows which upgrade is worth it.** Enter the PC you already have under "My PC", including older parts. Set a budget, and Forge shows what stays, what to buy and how many frames per second you gain. Your PC is saved in the browser only.
- **Covers more than gaming.** There are profiles for gaming, workstation, small form factor, home server, rack server, NAS, living room and open bench.
- **Estimates power, noise and performance.** See power draw, load spikes, yearly electricity cost, loudness and approximate frame rates.
- **Keeps your shopping list.** Mark parts you already own, enter the prices you really pay, compare builds and share one with a link or as an image.
- **Backs up to a file.** Save all builds, racks and prices to a file and load them in another browser.

The catalog holds over 13,100 parts, from processors and cases to monitors and water cooling, plus 93 rack devices and accessories and 17 racks. That includes server hardware: EPYC, Xeon and Threadripper processors, server boards, rack cases from 1U to 4U, redundant power supplies and ECC memory.

![A build with five conflicts, with the cooler sticking out of the case](docs/screenshots/conflicts.png)

![The rack planner with three servers, storage and a UPS in a 42U cabinet](docs/screenshots/rack.png)

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm run dev
```

Then open http://localhost:8080. Set `FORGE_LANG=de` to see the German version there.

| Command | What it does |
| --- | --- |
| `npm run build:standalone` | Builds the live page as plain files into `preview/site`, one per part and template, English at the top and German in `de/` |
| `node preview/serve.mjs` | Serves that folder at http://127.0.0.1:4175 |
| `npm test` | Tests the catalog, the compatibility rules and the translation |
| `npm run typecheck` | Checks the types |

The live demo is the standalone file. It runs entirely in the browser and saves your builds there.

## Project structure

| Path | Contents |
| --- | --- |
| `src/routes` | Start page, catalog, configurator, guided build, assembly guide and rack planner |
| `src/components` | Interface and 3D viewer |
| `src/lib/hardware` | Catalog, compatibility rules, templates and part layout |
| `src/lib/models` | 3D models drawn in code |
| `src/lib/changelog.ts` | Version number and release notes shown in the "What's new" window |
| `src/lib/hardware/series.ts` | Manufacturer dimensions for whole product lines, with their sources |
| `scripts/sw.js` | Keeps an offline copy of the live page in the browser |
| `scripts/translate.mjs`, `scripts/en.json` | Turn the German texts in the source into the English version |
| `crates/forge-query` | Catalog search in Rust, compiled to WebAssembly |
| `preview` | Standalone version and its small local server |
| `docs/plan.md`, `docs/testing.md` | What is left to do, and a ten-minute guide for testers |

Built with React, TanStack Start, Three.js, Tailwind CSS and Rust.

## Good to know

- **Prices are guide prices** from December 2026, not live shop prices. You can replace any of them with your own.
- **Not every figure comes from a manufacturer.** About 1,750 of 13,100 parts have figures looked up at the maker or a shop. The rest are catalog values, and Forge shows which is which. Check the manufacturer's data sheet before you order.
- **Frame rates, power and noise figures are estimates** meant for comparing builds.
- **The 3D models are reconstructions**, not official manufacturer files.

## Copyright

© 2026 baptistschopfhauser. All rights reserved. The source code is public for viewing only. Please ask before using, copying or modifying it.

Third-party libraries and photos keep their own licenses. The app shows the author and license next to each photo.

Forge is an independent project and is not affiliated with or endorsed by any manufacturer shown. All trademarks belong to their respective owners.
