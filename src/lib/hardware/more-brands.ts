import { fromSides } from "./cases";
import { box, drive, psu, slug } from "./library";
import type { CasePart, FormFactor, Part, Psu } from "./types";

/*
 * Gehäuse, Netzteile und SSDs weiterer Marken, Stand Dezember 2026. Gehäusemaße mit `sourceUrl` stammen vom Hersteller,
 * einem Test oder einem Händler, die Verteilung der Lüfterplätze ist dort teils nach Bauform ergänzt.
 */
const ATX: FormFactor[] = ["ATX", "mATX", "ITX"];
const EATX: FormFactor[] = ["EATX", ...ATX];
const MATX: FormFactor[] = ["mATX", "ITX"];
const BLACK = "#17191c";
const WHITE = "#f1f2f0";

/* ---------- Gehäuse ---------- */

const R240 = [120, 240];
const R280 = [120, 140, 240, 280];
const R360 = [...R280, 360];
const three = { 120: 3, 140: 2 };
const rear = { fans: { 120: 1 } };
const fans = (front: number, back = 1, size = 120) => [...(front ? [{ size, count: front }] : []), ...(back ? [{ size: 120, count: back, rear: true }] : [])];
const sharkoon = (page: string) => `https://en.sharkoon.com/product/${page}`;

type Row = Pick<CasePart, "id" | "name" | "brand" | "price" | "maxGpuMm" | "maxCoolerMm" | "maxPsuMm" | "drive35" | "drive25" | "sides"> & Partial<CasePart> & { size?: [number, number, number] };
const CASES: Row[] = [
  // Sharkoon
  { id: "sharkoon-steel-shark", name: "Steel Shark", brand: "Sharkoon", price: 109, size: [285, 460, 452], maxGpuMm: 424, maxCoolerMm: 168, maxPsuMm: 244, drive35: 2, drive25: 2, sides: { top: { rads: R360, fans: three }, side: { rads: [120, 240, 360], fans: { 120: 3 } }, bottom: { fans: { 120: 3 } }, rear }, included: fans(3), silhouette: "dual", face: "glass", sourceUrl: sharkoon("44924") },
  { id: "sharkoon-night-shark-rgb", name: "Night Shark RGB", brand: "Sharkoon", price: 99, forms: EATX, size: [210, 503, 475], maxGpuMm: 420, maxCoolerMm: 160, maxPsuMm: 295, drive35: 3, drive25: 5, sides: { front: { rads: R280, fans: { 120: 2, 140: 2 } }, bottom: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: R240, fans: { 120: 2 } }, rear }, included: fans(2), sourceUrl: sharkoon("26258") },
  { id: "sharkoon-elite-shark-ca500", name: "Elite Shark CA500", brand: "Sharkoon", price: 119, size: [235, 467, 518], maxGpuMm: 437, maxCoolerMm: 176, maxPsuMm: 265, drive35: 2, drive25: 6, sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: R240, fans: { 120: 3 } }, rear }, included: fans(3), face: "glass", sourceUrl: sharkoon("41121") },
  { id: "sharkoon-pure-steel", name: "Pure Steel", brand: "Sharkoon", price: 89, forms: EATX, size: [210, 474, 475], maxGpuMm: 420, maxCoolerMm: 160, maxPsuMm: 295, drive35: 3, drive25: 5, sides: { front: { rads: R280, fans: { 120: 2, 140: 2 } }, side: { rads: R240, fans: { 120: 2 } }, bottom: { fans: { 120: 1 } }, rear }, included: fans(1), face: "solid", style: "silent", sourceUrl: sharkoon("PURESTEEL") },
  { id: "sharkoon-pure-steel-white", name: "Pure Steel Weiß", brand: "Sharkoon", price: 89, forms: EATX, size: [210, 474, 475], maxGpuMm: 420, maxCoolerMm: 160, maxPsuMm: 295, drive35: 3, drive25: 5, sides: { front: { rads: R280, fans: { 120: 2, 140: 2 } }, side: { rads: R240, fans: { 120: 2 } }, bottom: { fans: { 120: 1 } }, rear }, included: fans(1), face: "solid", style: "silent", paint: WHITE, sourceUrl: sharkoon("PURESTEEL") },
  { id: "sharkoon-elite-shark-ca200g", name: "Elite Shark CA200G", brand: "Sharkoon", price: 109, forms: EATX, size: [240, 506, 517], maxGpuMm: 425, maxCoolerMm: 165, maxPsuMm: 240, drive35: 4, drive25: 7, sides: { front: { rads: [...R360, 420], fans: { 120: 3, 140: 3 } }, top: { rads: [120, 240, 360], fans: three }, rear }, included: fans(0), sourceUrl: sharkoon("27163") },
  { id: "sharkoon-tg6m-rgb", name: "TG6M RGB", brand: "Sharkoon", price: 79, size: [215, 452, 465], maxGpuMm: 400, maxCoolerMm: 167, maxPsuMm: 205, drive35: 3, drive25: 4, sides: { front: { rads: [120, 240, 360], fans: { 120: 3 } }, top: { fans: three }, rear }, included: fans(3), sourceUrl: "https://www.manualslib.com/manual/2653066/Sharkoon-Tg6m.html?page=2" },
  // MSI
  { id: "msi-gungnir-300r", name: "MPG Gungnir 300R Airflow", brand: "MSI", price: 159, forms: EATX, size: [235, 505, 510], maxGpuMm: 360, maxCoolerMm: 175, maxPsuMm: 220, drive35: 2, drive25: 4, sides: { front: { rads: [120, 240, 360], fans: three }, top: { rads: [120, 240, 360], fans: three }, rear: { rads: [120], fans: { 120: 1 } } }, included: fans(3), sourceUrl: "https://us-store.msi.com/MPG-GUNGNIR-300R-AIRFLOW" },
  { id: "msi-pano-100r", name: "MAG Pano 100R PZ", brand: "MSI", price: 139, size: [290, 482, 519], maxGpuMm: 400, maxCoolerMm: 166, maxPsuMm: undefined, drive35: 2, drive25: 2, sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: [120, 240, 360], fans: { 120: 3 } }, bottom: { rads: [120, 240, 360], fans: { 120: 3 } }, rear }, included: fans(3), silhouette: "dual", face: "glass", sourceUrl: "https://www.tomshardware.com/pc-components/pc-cases/msi-mag-pano-100r-pz-case-review" },
  { id: "msi-pano-100r-white", name: "MAG Pano 100R PZ Weiß", brand: "MSI", price: 145, size: [290, 482, 519], maxGpuMm: 400, maxCoolerMm: 166, maxPsuMm: undefined, drive35: 2, drive25: 2, sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: [120, 240, 360], fans: { 120: 3 } }, bottom: { rads: [120, 240, 360], fans: { 120: 3 } }, rear }, included: fans(3), silhouette: "dual", face: "glass", paint: WHITE, sourceUrl: "https://www.tomshardware.com/pc-components/pc-cases/msi-mag-pano-100r-pz-case-review" },
  { id: "msi-pano-m100r", name: "MAG Pano M100R PZ", brand: "MSI", price: 99, forms: MATX, size: [235, 440, 405], maxGpuMm: 390, maxCoolerMm: 166, maxPsuMm: undefined, drive35: 1, drive25: 2, sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { fans: { 120: 2 } }, bottom: { fans: { 120: 3 } }, rear }, included: fans(3), face: "glass", sourceUrl: "https://us-store.msi.com/MAG-PANO-M100R-PZ" },
  { id: "msi-forge-100r", name: "MAG Forge 100R", brand: "MSI", price: 65, size: [210, 421, 499], maxGpuMm: 330, maxCoolerMm: 160, maxPsuMm: 200, drive35: 2, drive25: 4, sides: { front: { rads: R240, fans: three }, top: { fans: { 120: 2, 140: 2 } }, rear }, included: fans(2), sourceUrl: "https://www.msi.com/PC-Case/MAG-FORGE-100R/Overview" },
  { id: "msi-forge-112r", name: "MAG Forge 112R", brand: "MSI", price: 69, volumeL: 42, maxGpuMm: 330, maxCoolerMm: 160, maxPsuMm: 200, drive35: 2, drive25: 3, sides: { front: { rads: R240, fans: three }, top: { fans: { 120: 2, 140: 2 } }, rear }, included: fans(3), sourceUrl: "https://us.msi.com/PC-Case/MAG-FORGE-112R/Overview" },
  { id: "msi-forge-120a", name: "MAG Forge 120A Airflow", brand: "MSI", price: 69, volumeL: 42, maxGpuMm: 330, maxCoolerMm: 160, maxPsuMm: 200, drive35: 2, drive25: 3, sides: { front: { rads: R240, fans: three }, top: { fans: { 120: 2, 140: 2 } }, rear }, included: fans(3, 3), sourceUrl: "https://www.msi.com/PC-Case/MAG-FORGE-120A-AIRFLOW/Specification" },
  // Endorfy
  { id: "endorfy-arx-700-air", name: "Arx 700 Air", brand: "Endorfy", price: 119, forms: EATX, size: [228, 472, 486], maxGpuMm: 410, maxCoolerMm: 179, maxPsuMm: 310, drive35: 2, drive25: 4, sides: { front: { rads: R360, fans: { 120: 3, 140: 3 } }, top: { rads: R360, fans: three }, rear: { rads: [120, 140], fans: { 120: 1, 140: 1 } } }, included: [{ size: 140, count: 3 }, { size: 140, count: 1, rear: true }], sourceUrl: "https://endorfy.com/en/product/arx-700-air/" },
  { id: "endorfy-arx-500-air", name: "Arx 500 Air", brand: "Endorfy", price: 95, size: [228, 429, 486], maxGpuMm: 350, maxCoolerMm: 179, maxPsuMm: undefined, drive35: 2, drive25: 4, sides: { front: { rads: R360, fans: { 120: 3, 140: 3 } }, top: { rads: R280, fans: { 120: 2, 140: 2 } }, rear: { fans: { 120: 1, 140: 1 } } }, included: [{ size: 140, count: 3 }, { size: 140, count: 1, rear: true }], sourceUrl: "https://endorfy.com/en/product/arx-500-air" },
  { id: "endorfy-signum-300-air", name: "Signum 300 Air", brand: "Endorfy", price: 69, size: [216, 413, 447], maxGpuMm: 350, maxCoolerMm: 161, maxPsuMm: undefined, drive35: 2, drive25: 4, sides: { front: { rads: [120, 240, 360], fans: three }, top: { rads: R240, fans: { 120: 2, 140: 2 } }, rear }, included: fans(3), sourceUrl: "https://arvutitark.ee/en/pc-components/cases/obudowa-endorfy-signum-300-air-1168856" },
  { id: "endorfy-regnum-400-air", name: "Regnum 400 Air", brand: "Endorfy", price: 85, size: [220, 442, 472], maxGpuMm: 370, maxCoolerMm: 162, maxPsuMm: 296, drive35: 2, drive25: 4, sides: { front: { rads: R360, fans: three }, top: { rads: R280, fans: { 120: 2, 140: 2 } }, rear }, included: fans(3), sourceUrl: "https://endorfy.com/en/product/regnum-400-air/" },
  { id: "endorfy-regnum-400-argb", name: "Regnum 400 ARGB", brand: "Endorfy", price: 99, size: [220, 442, 472], maxGpuMm: 370, maxCoolerMm: 162, maxPsuMm: 296, drive35: 2, drive25: 4, sides: { front: { rads: R360, fans: three }, top: { rads: R280, fans: { 120: 2, 140: 2 } }, rear }, included: fans(3), sourceUrl: "https://endorfy.com/en/product/regnum-400-argb/" },
  // Kolink
  { id: "kolink-observatory-hf", name: "Observatory HF Mesh ARGB", brand: "Kolink", price: 89, size: [200, 350, 440], maxGpuMm: 330, maxCoolerMm: 160, maxPsuMm: undefined, drive35: 2, drive25: 2, sides: { front: { rads: R360, fans: { 120: 3, 140: 3 } }, top: { rads: R240, fans: { 120: 2 } }, rear }, included: [{ size: 140, count: 3 }, { size: 120, count: 2 }, { size: 120, count: 1, rear: true }], sourceUrl: "https://www.pccasegear.com/products/63166" },
  { id: "kolink-observatory-hf-white", name: "Observatory HF Mesh ARGB Weiß", brand: "Kolink", price: 95, size: [200, 350, 440], maxGpuMm: 330, maxCoolerMm: 160, maxPsuMm: undefined, drive35: 2, drive25: 2, sides: { front: { rads: R360, fans: { 120: 3, 140: 3 } }, top: { rads: R240, fans: { 120: 2 } }, rear }, included: [{ size: 140, count: 3 }, { size: 120, count: 2 }, { size: 120, count: 1, rear: true }], paint: WHITE, sourceUrl: "https://www.ldlc.com/en/product/PB00606700.html" },
  { id: "kolink-citadel-mesh-rgb", name: "Citadel Mesh RGB", brand: "Kolink", price: 69, forms: MATX, size: [230, 400, 375], maxGpuMm: 345, gpuWithFrontRadMm: 320, maxCoolerMm: 190, maxPsuMm: 200, drive35: 2, drive25: 2, sides: { front: { rads: R280, fans: { 120: 2, 140: 2 } }, top: { rads: R240, fans: { 120: 2 } }, rear }, included: fans(2), sourceUrl: "https://www.caseking.de/kolink-citadel-mesh-rgb-micro-atx-gehaeuse-schwarz-gekl-076.html" },
];

const cases = CASES.map(({ size, ...row }) => fromSides(box({
  forms: ATX, maxGpuSlots: 4, radiators: [], psuForm: ["ATX"], mounts: [], style: "gaming", silhouette: "tower", face: "mesh", paint: BLACK, frontUsbC: !/forge-1|citadel|night|tg6m|ca200g/.test(row.id),
  volumeL: size ? Math.round((size[0] * size[1] * size[2]) / 1e6) : 40, ...(size && { outerMm: size }), ...row,
})));

/* ---------- Netzteile ---------- */

type Line = { brand: string; name: string; length: number; eff: Psu["efficiency"]; mod: Psu["modular"]; atx3: boolean; watts: [watts: number, price: number][]; gone?: true; source?: string };
const EVGA = "https://www.newegg.com/p/N82E16817438163";
const PSUS: Line[] = [
  { brand: "EVGA", name: "SuperNOVA G7", length: 130, eff: "Gold", mod: "full", atx3: false, gone: true, watts: [[650, 55], [750, 65], [850, 75], [1000, 95]], source: EVGA },
  { brand: "EVGA", name: "SuperNOVA G6", length: 140, eff: "Gold", mod: "full", atx3: false, gone: true, watts: [[650, 50], [750, 60], [850, 70], [1000, 90]] },
  { brand: "EVGA", name: "SuperNOVA P6", length: 140, eff: "Platinum", mod: "full", atx3: false, gone: true, watts: [[650, 60], [750, 70], [850, 80], [1000, 105]] },
  { brand: "EVGA", name: "SuperNOVA GT", length: 150, eff: "Gold", mod: "full", atx3: false, gone: true, watts: [[750, 55], [850, 65], [1000, 85]] },
  { brand: "EVGA", name: "W1", length: 140, eff: "Standard", mod: "non", atx3: false, gone: true, watts: [[500, 22], [600, 28], [700, 33]] },
  { brand: "Super Flower", name: "Leadex VII XG", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[750, 125], [850, 139], [1000, 175]], source: "https://hwbusters.com/psus/super-flower-leadex-vii-gold-1000w-sf-1000f14xg/" },
  { brand: "Super Flower", name: "Leadex VII Platinum PRO", length: 150, eff: "Platinum", mod: "full", atx3: true, watts: [[850, 169], [1000, 205], [1200, 245]], source: "https://www.pccasegear.com/products/67922/super-flower-leadex-vii-platinum-pro-atx-3-1-1200w-power-supply" },
  { brand: "Enermax", name: "Revolution D.F. 12", length: 122, eff: "Gold", mod: "full", atx3: true, watts: [[750, 115], [850, 129]], source: "https://www.techpowerup.com/review/enermax-revolution-d-f-12-850-w" },
  { brand: "Enermax", name: "MarbleBron", length: 140, eff: "Bronze", mod: "semi", atx3: false, watts: [[650, 69], [750, 79], [850, 89]], source: "https://enermax.com/en/products/marblebron-850w" },
  { brand: "Sharkoon", name: "Rebel P30 Gold", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[850, 109], [1000, 139]], source: "https://www.sharkoon.com/Download/Cases_and_Power/PSU/Rebel_P30/ds_Rebel_P30_Gold_en_02.pdf" },
  { brand: "Endorfy", name: "Supremo FM6", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[750, 99], [850, 109], [1000, 135]], source: "https://endorfy.com/en/product/supremo-fm6-850-w/" },
  { brand: "Gigabyte", name: "UD GM PG5", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[750, 95], [850, 109], [1000, 139]], source: "https://www.gigabyte.com/Power-Supply/GP-UD850GM-PG5-V2/sp" },
  { brand: "Deepcool", name: "PX-G", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[850, 125], [1000, 155], [1200, 195]] },
  { brand: "Deepcool", name: "PN-M", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[650, 75], [750, 85], [850, 95]] },
];
const psus = PSUS.flatMap(({ brand, name, length, eff, mod, atx3, watts, gone, source }) => watts.map(([power, price]) => psu({
  id: `psu-${slug(brand)}-${slug(name)}-${power}`, name: `${name} ${power}W`, brand, price, watts: power, form: "ATX", lengthMm: length, efficiency: eff, modular: mod, atx3,
  gone: gone && "nur gebraucht", sourceUrl: source, guessed: source ? undefined : true,
})));

/* ---------- SSDs ---------- */

// Katalogpreise vor dem Anstieg 2026, market.ts rechnet sie hoch.
const SSDS: [brand: string, name: string, iface: "NVMe" | "SATA", read: number, prices: Record<number, number>][] = [
  ["ADATA", "XPG Gammix S70 Blade", "NVMe", 7400, { 1000: 72, 2000: 119, 4000: 245 }],
  ["ADATA", "XPG Mars 980 Blade", "NVMe", 14000, { 1000: 129, 2000: 205, 4000: 389 }],
  ["ADATA", "Legend 960", "NVMe", 7400, { 1000: 75, 2000: 125, 4000: 249 }],
  ["ADATA", "Legend 860", "NVMe", 6000, { 500: 39, 1000: 54, 2000: 92 }],
  ["ADATA", "SU650", "SATA", 520, { 240: 20, 480: 29, 960: 49 }],
  ["SanDisk", "Optimus 5100", "NVMe", 7100, { 500: 44, 1000: 64, 2000: 109, 4000: 225 }],
  ["SanDisk", "Optimus GX 7100", "NVMe", 7250, { 1000: 78, 2000: 129, 4000: 255 }],
  ["SanDisk", "Optimus GX PRO 8100", "NVMe", 14900, { 1000: 199, 2000: 355, 4000: 690 }],
  ["SanDisk", "Ultra 3D", "SATA", 560, { 500: 42, 1000: 65, 2000: 115 }],
  ["KIOXIA", "Exceria Pro G2", "NVMe", 14900, { 1000: 139, 2000: 219, 4000: 415 }],
  ["KIOXIA", "Exceria Plus G4", "NVMe", 10000, { 1000: 89, 2000: 145 }],
  ["KIOXIA", "Exceria Plus G3", "NVMe", 5000, { 1000: 56, 2000: 95 }],
  ["KIOXIA", "Exceria SATA", "SATA", 555, { 240: 22, 480: 31, 960: 51 }],
  ["Patriot", "Viper PV593", "NVMe", 14000, { 1000: 135, 2000: 209, 4000: 395 }],
  ["Patriot", "Viper VP4300 Lite", "NVMe", 7400, { 500: 42, 1000: 62, 2000: 105, 4000: 215 }],
  ["Patriot", "P400 Lite", "NVMe", 3500, { 500: 35, 1000: 49, 2000: 85 }],
  ["Patriot", "P220", "SATA", 550, { 256: 19, 512: 29, 1000: 47, 2000: 85 }],
];
const ssds = SSDS.flatMap(([brand, name, iface, seqRead, prices]) => Object.entries(prices).map(([cap, price]) => {
  const capacityGb = Number(cap);
  return drive({
    id: `${iface === "SATA" ? "sata" : "ssd"}-${slug(brand)}-${slug(name)}-${cap}`, name: `${name} ${capacityGb >= 1000 ? `${capacityGb / 1000} TB` : `${capacityGb} GB`}`, brand, price,
    iface, form: iface === "SATA" ? "2.5" : "M.2", capacityGb, kind: "SSD", seqRead,
  });
}));

export const MORE_BRANDS: Part[] = [...cases, ...psus, ...ssds];
