# What is left to do

State of version 1.14.0, December 2026. Everything from the first concept (checks with sources, radiator positions, swap preview, owned parts, sharing) is built, so this list replaces it.

## Before showing Forge to many people

| Task | Who |
| --- | --- |
| Imprint (Impressum) with real name and address. A public page from Austria or Germany usually needs one | Owner |
| Open Forge on a real iPhone and in Firefox. So far it was only tested in Chrome, on desktop and at phone size | Owner, or after installing the test browsers |
| Let two or three people try it with [testing.md](testing.md) | Owner |
| Submit `https://baptistschopfhauser.github.io/Forge/sitemap.xml` in Google Search Console, so the part pages are found | Owner |
| Have a native speaker read the English page | Owner |

## Data that is still weak

Run `npm test` after every change. New manufacturer figures go into `src/lib/hardware/series.ts` for a whole product line, or directly on the part with `sourceUrl`.

Since 1.12.0 most parts come from compact lists (`*-lines.ts`): type, socket, size class and wattage are known, exact dimensions and used prices are estimates and marked as such.

| Category | With a source | Still open |
| --- | --- | --- |
| Cases | 199 of 1,185 | NCASE M2, Meshroom S, Meshlicious, Ghost S1, Node 304, Pure Base 500, IM01, BF 360, RSV-L4500, Supermicro chassis |
| Graphics cards | 334 of 2,401 | Founders Editions, reference cards and the "old card" entries. Only the RTX 4080 Super GameRock, RX 9050 and RX 9060 are pure estimates among new cards |
| Memory | 541 of 1,612 | Crucial (the maker gives no height), ECC modules, DDR4 from Patriot and T-Create |
| Power supplies | 164 of 2,327 | Corsair RM 1000, Seasonic Prime PX, Focus GX 550 and 650, Silverstone DA |
| Coolers | 109 of 1,040 | RAM clearance of most tower coolers is an estimate. Liquid coolers without a source only affect the 3D view |
| Motherboards | 57 of 1,934 | Slot and port counts for older boards |
| Storage, processors, fans, expansion cards | 235 of 2,485 | These rarely decide whether a build fits |
| Monitors | 23 of 63 | Outer size of most monitors, only used for the picture |
| Water cooling | 88 of 91 | Height and volume of most reservoirs. Where a pump fits inside a case is not checked |

How each case is built (front, air inlets, top, side panel, drive bays) is in `src/lib/models/case-facts.ts`. About a quarter comes from reviews and maker pages, the rest is classified from memory and the fan positions in the catalog. Corrections go into that table.

The limits of a case come from the maker, but the outer size of 37 cases in the 3D view is still worked out from volume and limits. Real sizes go into `outerMm` in `src/lib/hardware/cases.ts`.

The Lenovo P520 and HP Z8 G4 (`workstations.ts`) have maker figures for outer size, power supply wattage and drive bays. Room inside, cooler height, power supply length and used prices are estimates.

## Later

- **Live prices.** Needs a contract with a shop or price comparison site. Until then prices are guide prices that everyone can overwrite.
- **An own web address.** Costs about 10 to 15 euros a year. Afterwards change `URL_LIVE` in `scripts/build-preview.mjs`.
- **More shared limits.** Cases where card and cooler share the space are modelled for the Terra, FormD T1 and Era 2. The Meshroom S and Meshlicious work the same way.
