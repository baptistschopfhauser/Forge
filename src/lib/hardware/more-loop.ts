import { slug } from "./library";
import type { LoopPart, Socket } from "./types";

/*
 * Teile für eine eigene Wasserkühlung. Preise im Dezember 2026 bei Alphacool, Caseking, Aquatuning und Aqua Computer
 * nachgelesen, wo „trend“ steht geschätzt. Die Kartenlisten der GPU-Blöcke stammen von den Produktseiten.
 */
const SHOP = "https://shop.alphacool.com/en/shop/";
const KING = "https://www.caseking.de/en/";

type More = Partial<LoopPart>;
const part = (kind: LoopPart["kind"], brand: string, name: string, price: number, sourceUrl: string | undefined, more: More): LoopPart =>
  ({ category: "loop", kind, id: `loop-${slug(brand)}-${slug(name)}`, name, brand, price, watt: 0, priceBasis: "beleg", sourceUrl, ...more });

/* ---------- Blöcke für den Prozessor ---------- */

/** LGA1851 hat dieselbe Lochung wie LGA1700. */
const USUAL: Socket[] = ["AM4", "AM5", "LGA1700", "LGA1851"];
const EKWB: Socket[] = ["AM5", "LGA1700", "LGA1851"];
const CORE1 = `${SHOP}cpu-water-cooling/intel/13443-alphacool-core-1-black`;
const CPU_BLOCKS = [
  part("cpublock", "Alphacool", "Core 1 LT Black", 79.98, CORE1, { sockets: USUAL }),
  part("cpublock", "Alphacool", "Core 1 LT Aurora Acryl", 84.98, CORE1, { sockets: USUAL, clear: true, rgb: true }),
  part("cpublock", "Alphacool", "Core 1 Black", 105.98, CORE1, { sockets: USUAL }),
  part("cpublock", "Alphacool", "Core 1 Silver", 105.98, CORE1, { sockets: USUAL }),
  part("cpublock", "Alphacool", "Core 1 White", 115.98, CORE1, { sockets: USUAL }),
  part("cpublock", "Alphacool", "Core 1 Aurora Silver", 125.98, CORE1, { sockets: USUAL, clear: true, rgb: true }),
  part("cpublock", "Alphacool", "Core 1 Aurora Carbon", 136.98, `${SHOP}cpu-water-cooling/intel/13769-alphacool-core-1-aurora-carbon`, { sockets: USUAL, clear: true, rgb: true }),
  part("cpublock", "Alphacool", "Core 1 Aurora White", 136.98, CORE1, { sockets: USUAL, clear: true, rgb: true }),
  part("cpublock", "EK", "Quantum Velocity³ Acetal", 139.9, `${KING}ek-water-blocks-ek-quantum-velocity-1700-1851-am5-acetal/WAEK-2804.html`, { sockets: EKWB }),
  part("cpublock", "EK", "Quantum Velocity³ Plexi", 139.9, `${KING}ek-water-blocks-ek-quantum-velocity-1700-1851-am5-acrylic/WAEK-2803.html`, { sockets: EKWB, clear: true, rgb: true }),
  part("cpublock", "Thermal Grizzly", "DeltaMate MPII AM5", 349.9, "https://www.kitguru.net/components/cooling/joao-silva/thermal-grizzly-launches-deltamate-mpii-am5-and-intel-1851-water-blocks/", { sockets: ["AM5"] }),
  part("cpublock", "Watercool", "Heatkiller IV Pro Threadripper", 149.9, `${KING}watercool-heatkiller-iv-pro-amd-threadripper-black-acrylic-nickel/WACP-385.html`, { sockets: ["sTRX4", "sTR5", "SP6"], clear: true }),
];

/* ---------- Blöcke für die Grafikkarte ---------- */

type Row = [name: string, price: number, lengthMm: number | undefined, path: string, ...cards: string[]];
const NV = "gpu-water-cooling/nvidia/";
const AMD = "gpu-water-cooling/amd/";
const ALPHACOOL: Row[] = [
  ["Core RTX 5090 ROG Astral", 229.98, 260, `${NV}10270-alphacool-core-geforce-rtx-5090-rog-astral-with-backplate`, "gpu-asus-geforce-rtx-5090-rog-astral"],
  ["Core RTX 5090 TUF Gaming", 229.98, 236, `${NV}10269-alphacool-core-geforce-rtx-5090-tuf-gaming-with-backplate`, "gpu-asus-geforce-rtx-5090-tuf"],
  ["Core RTX 5090 Suprim + Vanguard", 219.98, 222, `${NV}10268-alphacool-core-geforce-rtx-5090-suprim-vanguard-gaming-trio-with-backplate`, "gpu-msi-geforce-rtx-5090-suprim", "gpu-msi-geforce-rtx-5090-vanguard"],
  ["Core RTX 5090 Reference", 219.98, 201, `${NV}10242-alphacool-core-geforce-rtx-5090-reference-with-backplate`, "gpu-inno3d-geforce-rtx-5090-x3"],
  ["Core RTX 5090 Solid + AMP", 219.98, 234, `${NV}14730-alphacool-core-geforce-rtx-5090-solid-amp-with-backplate`, "gpu-zotac-geforce-rtx-5090-amp-extreme"],
  ["Core RTX 5090 GameRock + Phantom", 219.98, 214, `${NV}10259-wak-alphacool-core-geforce-rtx-5090-gamerock-phantom-with-backplate`, "gpu-palit-geforce-rtx-5090-gamerock"],
  ["Core RTX 5080/5070 Ti TUF Gaming", 219.98, 230, `${NV}10266-alphacool-core-geforce-rtx-5080/5070ti-tuf-gaming-with-backplate`, "gpu-asus-geforce-rtx-5080-tuf", "gpu-asus-geforce-rtx-5070-ti-tuf"],
  ["Core RTX 5080 ROG Astral", 219.98, undefined, `${NV}10267-alphacool-core-geforce-rtx-5080-rog-astral-with-backplate`, "gpu-asus-geforce-rtx-5080-rog-astral"],
  ["Core RTX 5080 Aorus Master + Windforce", 219.98, 206, `${NV}10290-alphacool-core-geforce-rtx-5080-aorus-master-windforce-with-backplate`,
    "gpu-gigabyte-geforce-rtx-5080-aorus-master", "gpu-gigabyte-geforce-rtx-5080-aero", "gpu-gigabyte-geforce-rtx-5070-ti-aero", "gpu-gigabyte-geforce-rtx-5070-ti-windforce"],
  ["Core RTX 5080 Gaming Trio", 219.98, 181, `${NV}wak-alphacool-core-geforce-rtx-5080-gaming-trio-with-backplate`, "gpu-msi-geforce-rtx-5080-gaming-trio", "gpu-msi-geforce-rtx-5070-ti-gaming-trio"],
  ["Core RTX 5080 Suprim + Vanguard", 219.98, 182, `${NV}10265-alphacool-core-geforce-rtx-5080-suprim-vanguard-with-backplate`, "gpu-msi-geforce-rtx-5080-suprim", "gpu-msi-geforce-rtx-5080-vanguard"],
  ["Core RTX 5080 Solid + AMP", 219.98, 236, `${NV}14733-alphacool-core-geforce-rtx-5080-solid-amp-with-backplate`, "gpu-zotac-geforce-rtx-5080-amp-extreme", "gpu-zotac-geforce-rtx-5070-ti-amp-extreme"],
  ["Core RTX 5080/5070 Ti Solid Core", 199.98, 228, `${NV}14845-alphacool-core-geforce-rtx-5080/5070-ti-solid-core-with-backplate`, "gpu-zotac-geforce-rtx-5070-ti-solid-sff"],
  ["Core RTX 5080 Reference", 219.98, undefined, `${NV}10248-alphacool-core-geforce-rtx-5080-reference-with-backplate`, "gpu-inno3d-geforce-rtx-5080-x3"],
  ["Core RTX 5080 GameRock + Phantom", 219.98, undefined, `${NV}10260-alphacool-core-geforce-rtx-5080-gamerock-phantom-with-backplate`, "gpu-palit-geforce-rtx-5080-gamerock"],
  ["Core RX 9070 XT TUF + Prime", 219.98, 220, `${AMD}14779-alphacool-core-rx-9070-xt-tuf-prime-with-backplate`, "gpu-asus-radeon-rx-9070-xt-tuf", "gpu-asus-radeon-rx-9070-xt-prime", "gpu-asus-radeon-rx-9070-prime"],
  ["Core RX 9070 XT Hellhound + Pure", 219.98, 197, `${AMD}14782-alphacool-core-rx-9070-xt-hellhound-pure-with-backplate`,
    "gpu-powercolor-radeon-rx-9070-xt-hellhound", "gpu-powercolor-radeon-rx-9070-xt-reaper", "gpu-sapphire-radeon-rx-9070-xt-pulse", "gpu-sapphire-radeon-rx-9070-xt-pure",
    "gpu-powercolor-radeon-rx-9070-hellhound", "gpu-sapphire-radeon-rx-9070-pulse", "gpu-sapphire-radeon-rx-9070-pure"],
  ["Core RX 9070 XT Swift + Quicksilver", 219.98, 196, `${AMD}14799-alphacool-core-rx-9070-xt-swift-quicksilver-with-backplate`, "gpu-xfx-radeon-rx-9070-xt-swift", "gpu-xfx-radeon-rx-9070-xt-quicksilver"],
  ["Core RX 9070 XT Mercury", 219.98, undefined, `${AMD}10289-alphacool-core-rx-9070-xt-mercury-with-backplate`, "gpu-xfx-radeon-rx-9070-xt-merc"],
  ["Core RX 9070 XT Nitro+", 219.98, undefined, `${AMD}14778-alphacool-core-rx-9070-xt-nitro-with-backplate`, "gpu-sapphire-radeon-rx-9070-xt-nitro"],
  ["Core RX 9070 XT Red Devil", 219.98, undefined, `${AMD}14781-alphacool-core-rx-9070-xt-red-devil-with-backplate`, "gpu-powercolor-radeon-rx-9070-xt-red-devil"],
  ["Core RX 9070 XT Taichi", 219.98, 217, `${AMD}14752-alphacool-core-rx-9070-xt-taichi-with-backplate`, "gpu-asrock-radeon-rx-9070-xt-taichi"],
  ["Core RX 9070 XT Steel Legend", 219.98, 200, `${AMD}14806-alphacool-core-rx-9070-xt-steel-legend-with-backplate`, "gpu-asrock-radeon-rx-9070-xt-steel-legend"],
];
const PCGH = "https://www.pcgameshardware.de/Geforce-RTX-5090-Grafikkarte-281029/News/EK-Quatum-Vertor-3-Astral-und-TUF-1466068/";
const GPU_BLOCKS = [
  ...ALPHACOOL.map(([name, price, lengthMm, path, ...cards]) => part("gpublock", "Alphacool", name, price, SHOP + path, { lengthMm, cards, clear: true, rgb: true })),
  part("gpublock", "EK", "Quantum Vector³ FE RTX 5090", 329.9, "https://www.caseking.de/ek-waterblocks-ek-quantum-vector-fe-rtx-5090-gpu-wasserblock-acryl/WAEK-2810.html", { cards: ["nvidia-rtx-5090-fe"], clear: true, rgb: true }),
  part("gpublock", "EK", "Quantum Vector³ TUF RTX 5090", 289.9, PCGH, { cards: ["gpu-asus-geforce-rtx-5090-tuf"], clear: true, rgb: true }),
  part("gpublock", "EK", "Quantum Vector³ TUF RTX 5080", 289.9, PCGH, { cards: ["gpu-asus-geforce-rtx-5080-tuf"], clear: true, rgb: true }),
];

/* ---------- Radiatoren ---------- */

/** Alphacool NexXxoS: Die Zahl im Namen ist die Dicke in mm. */
const SIZES = [240, 280, 360, 420];
const RADIATORS = ([
  ["ST30", 30, 51.98, 61.98, 66.98, 96.98], ["HPE-30", 30, 99.98, 104.98, 115.98, 136.98], ["XT45", 45, 66.98, 82.98, 89.98, 112.98], ["HPE-45", 45, 98.98, 125.98, 121.98, 154.98], ["UT60", 60, 79.98, 99.98, 104.98, 129.98],
] as const).flatMap(([name, thickMm, ...prices]) => prices.map((price, index) =>
  part("radiator", "Alphacool", `NexXxoS ${name} ${SIZES[index]}`, price, `${SHOP}radiators/${SIZES[index]}mm/`, { radiatorMm: SIZES[index], thickMm })));
const WHITE_RAD = part("radiator", "Alphacool", "NexXxoS HPE-30 360 White", 92.98, `${SHOP}radiators/360mm/`, { radiatorMm: 360, thickMm: 30 });

/* ---------- Pumpen mit Behälter. Höhe und Verbrauch stehen nur beim ULTITUBE 100 im Datenblatt. ---------- */

const TUBES = "https://shop.aquacomputer.de/Water-Cooling/Pumps-Accessories/Pumps-with-reservoirs:::7_25_4650.html?language=en";
const COMBOS = `${SHOP}reservoirs-distro-plates/reservoir-with-pump/`;
const pump = (brand: string, name: string, price: number, source: string, heightMm: number, ml: number, watt: number, more: More = {}) =>
  part("pump", brand, name, price, source, { heightMm, ml, watt, clear: true, guessed: true, ...more });
const PUMPS = [
  pump("Alphacool", "Eisstation DC-LT", 45.98, COMBOS, 85, 80, 5),
  pump("Alphacool", "Eisstation DDC310", 78.98, COMBOS, 100, 150, 10),
  pump("Alphacool", "Core 100 Aurora", 124.98, COMBOS, 190, 150, 18, { rgb: true }),
  pump("Alphacool", "Core 200 Aurora", 134.98, COMBOS, 290, 300, 18, { rgb: true }),
  pump("Alphacool", "Eisbecher Aurora D5 150 mm", 154.98, COMBOS, 230, 250, 23, { rgb: true }),
  pump("Alphacool", "Eisbecher Aurora D5 250 mm", 162.98, COMBOS, 330, 450, 23, { rgb: true }),
  pump("Aqua Computer", "ULTITUBE D5 100", 144.89, TUBES, 200, 230, 23, { guessed: undefined }),
  pump("Aqua Computer", "ULTITUBE D5 150", 149.9, TUBES, 250, 350, 23),
  pump("Aqua Computer", "ULTITUBE D5 200", 154.9, TUBES, 300, 470, 23),
  pump("Aqua Computer", "ULTITUBE D5 150 PRO", 204.89, TUBES, 250, 350, 23),
  pump("Aqua Computer", "ULTITUBE D5 200 PRO LEAKSHIELD", 319.9, TUBES, 320, 470, 25),
  pump("EK", "Quantum Kinetic³ FLT D5 120", 199.9, `${KING}liquid-cooling/components/reservoirs/pump-reservoir-combos`, 120, 120, 23),
];

/* ---------- Schlauch, Rohr, Anschlüsse, Kühlmittel ---------- */

const SOFT = { bore: "16/10" } as const;
const HARD = { bore: "16" } as const;
const HOSES = `${KING}liquid-cooling/components/tubing/by-diameter/16-10mm-tubing`;
const PETG = `${SHOP}hardtubes/petg-pipes/`;
const PIPES = [
  part("tube", "Watercool", "Heatkiller EPDM 16/10 3 m", 17.9, HOSES, SOFT),
  part("tube", "Thermal Grizzly", "DeltaMate ST16 EPDM 16/10 3 m", 19.9, "https://www.aquatuning.com/wasserkuehlung/custom/schlaeuche/schlaeuche/thermal-grizzly-deltamate-soft-tube-st16-epdm-3m", SOFT),
  part("tube", "EK", "ZMT 16/10 3 m", 22.9, `${KING}ek-water-blocks-ek-tube-zmt-tube-16-10-mm-matte-black-3m/WAEK-760.html`, SOFT),
  part("tube", "Alphacool", "AlphaTube HF 16/10 Clear 3 m", 15.9, HOSES, { ...SOFT, clear: true }),
  part("tube", "Alphacool", "PETG Hardtube 16/13 4× 60 cm", 19.98, `${PETG}s16-alphacool-ice-tube-16/13mm-petg-hardtube-60cm-set-of-4-240cm`, { ...HARD, clear: true }),
  part("tube", "Alphacool", "PETG Hardtube 16/13 4× 80 cm", 26.98, `${PETG}s16-alphacool-ice-tube-16/13mm-petg-hardtube-80cm-set-of-4-320cm`, { ...HARD, clear: true }),
  part("tube", "Alphacool", "Acryl Hardtube 16/13 4× 80 cm", 28.98, `${SHOP}hardtubes/acrylic-tubes/s16-alphacool-hardtube-16/13mm-acrylic-pmma-clear-80cm-set-of-4-320cm`, { ...HARD, clear: true }),
];
const WHITE_SIX = `${SHOP}fittings/hardtube-connectors/16mm-od/17621-alphacool-eiszapfen-16mm-hardtube-compression-fitting-900-rotatable-g1/4-white`;
const SIX = `${KING}liquid-cooling/hard-tubing/fittings/16-mm`;
const FITTINGS = [
  part("fitting", "Alphacool", "Eiszapfen 16/10 White (6×)", 35.98, WHITE_SIX, { ...SOFT, count: 6 }),
  part("fitting", "Alphacool", "Eiszapfen 16/10 Black (6×)", 35.98, undefined, { ...SOFT, count: 6, priceBasis: "trend" }),
  part("fitting", "Alphacool", "Apex Grip 16/10 (6×)", 57.49, "https://aio.lv/en/product--alphacool-14923--12408913.md", { ...SOFT, count: 6 }),
  part("fitting", "Alphacool", "Eiszapfen PRO 16 mm White (6×)", 41.98, WHITE_SIX, { ...HARD, count: 6 }),
  part("fitting", "Alphacool", "Eiszapfen PRO 16 mm Black (6×)", 38.98, `${SHOP}fittings/hardtube-connectors/16mm-od/ans-alphacool-eiszapfen-pro-16mm-hardtube-fitting-g1/4-deep-black`, { ...HARD, count: 6 }),
  part("fitting", "EK", "Hardtube Fitting 16 mm Nickel (6×)", 42.9, SIX, { ...HARD, count: 6 }),
  part("fitting", "EK", "Hardtube Fitting 16 mm Black (6×)", 52.9, SIX, { ...HARD, count: 6 }),
];
const CRYSTAL = `${SHOP}cooling-liquids/standard-liquids/`;
const FLUIDS = [
  part("fluid", "Mayhems", "X1 Clear 1 l", 11.98, "https://www.aquatuning.com/en/watercooling/custom-watercooling/cooling-liquids/ready-mix/mayhems-pre-mix-x1-clear-ice-crystal-1000ml", { ml: 1000 }),
  part("fluid", "Alphacool", "Eiswasser Crystal Clear 1 l", 12.98, `${CRYSTAL}18548-alphacool-eiswasser-crystal-clear-uv-active-premixed-coolant-1000ml`, { ml: 1000 }),
  part("fluid", "Alphacool", "Eiswasser Crystal Red 1 l", 12.98, `${CRYSTAL}waz-alphacool-ice-water-crystal-red-ready-mix-1000ml`, { ml: 1000, tint: "#d8202c", priceBasis: "trend" }),
  part("fluid", "Alphacool", "Eiswasser Crystal Blue 1 l", 12.98, undefined, { ml: 1000, tint: "#1f6fe0", priceBasis: "trend" }),
  part("fluid", "EK", "CryoFuel Clear 1 l", 17.9, "https://www.aquatuning.com/en/watercooling/custom-watercooling/cooling-liquids/ready-mix/waz-ek-water-blocks-ek-cryofuel-ready-mix-clear-1000ml", { ml: 1000 }),
  part("fluid", "EK", "CryoFuel Acid Green 1 l", 17.9, undefined, { ml: 1000, tint: "#58d63a", priceBasis: "trend" }),
];

export const MORE_LOOP: LoopPart[] = [...CPU_BLOCKS, ...GPU_BLOCKS, ...RADIATORS, WHITE_RAD, ...PUMPS, ...PIPES, ...FITTINGS, ...FLUIDS];
