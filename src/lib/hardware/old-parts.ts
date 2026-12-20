import type { Cpu, CpuFamily, Gpu, MemType, Motherboard, Part, Socket } from "./types";

/*
 * Verbreitete Teile aus den Jahren 2016 bis 2020, damit sich ein vorhandener PC eintragen lässt. Es gibt sie nur noch
 * gebraucht, darum sind die Preise geschätzte Gebrauchtpreise und Forge schlägt sie nie zum Kauf vor.
 */
const CPUS: [name: string, socket: Socket, family: CpuFamily, tdp: number, watt: number, baseGhz: number, boostGhz: number, l3Mb: number, cores: number, threads: number, igpuTier: number, score: number, price: number][] = [
  ["Ryzen 5 1600", "AM4", "zen1", 65, 88, 3.2, 3.6, 16, 6, 12, 0, 36, 35],
  ["Ryzen 5 2600", "AM4", "zen1", 65, 88, 3.4, 3.9, 16, 6, 12, 0, 40, 40],
  ["Ryzen 7 2700X", "AM4", "zen1", 105, 142, 3.7, 4.3, 16, 8, 16, 0, 46, 60],
  ["Ryzen 5 3600", "AM4", "zen2", 65, 88, 3.6, 4.2, 32, 6, 12, 0, 50, 55],
  ["Ryzen 7 3700X", "AM4", "zen2", 65, 88, 3.6, 4.4, 32, 8, 16, 0, 53, 85],
  ["Ryzen 9 3900X", "AM4", "zen2", 105, 142, 3.8, 4.6, 64, 12, 24, 0, 56, 130],
  ["Ryzen 7 1700", "AM4", "zen1", 65, 88, 3, 3.7, 16, 8, 16, 0, 37, 40],
  ["Ryzen 5 2600X", "AM4", "zen1", 95, 128, 3.6, 4.2, 16, 6, 12, 0, 43, 48],
  ["Ryzen 3 3100", "AM4", "zen2", 65, 88, 3.6, 3.9, 16, 4, 8, 0, 42, 45],
  ["Ryzen 5 3600X", "AM4", "zen2", 95, 128, 3.8, 4.4, 32, 6, 12, 0, 52, 62],
  ["Ryzen 7 3800X", "AM4", "zen2", 105, 142, 3.9, 4.5, 32, 8, 16, 0, 55, 100],
  ["Ryzen 9 3950X", "AM4", "zen2", 105, 142, 3.5, 4.7, 64, 16, 32, 0, 57, 200],
  ["Core i3-8100", "LGA1151", "cfl", 65, 65, 3.6, 3.6, 6, 4, 4, 7, 36, 25],
  ["Core i3-9100F", "LGA1151", "cfl", 65, 65, 3.6, 4.2, 6, 4, 4, 0, 39, 30],
  ["Core i5-8600K", "LGA1151", "cfl", 95, 119, 3.6, 4.3, 9, 6, 6, 7, 48, 60],
  ["Core i7-8700", "LGA1151", "cfl", 65, 119, 3.2, 4.6, 12, 6, 12, 7, 54, 85],
  ["Core i7-9700", "LGA1151", "cfl", 65, 119, 3, 4.7, 12, 8, 8, 7, 55, 95],
  ["Core i3-10100F", "LGA1200", "cml", 65, 90, 3.6, 4.3, 6, 4, 8, 0, 45, 45],
  ["Core i7-10700", "LGA1200", "cml", 65, 224, 2.9, 4.8, 16, 8, 16, 7, 60, 115],
  ["Core i9-10900K", "LGA1200", "cml", 125, 250, 3.7, 5.3, 20, 10, 20, 7, 64, 190],
  ["Core i5-8400", "LGA1151", "cfl", 65, 81, 2.8, 4, 9, 6, 6, 7, 45, 45],
  ["Core i5-9400F", "LGA1151", "cfl", 65, 81, 2.9, 4.1, 9, 6, 6, 0, 46, 50],
  ["Core i5-9600K", "LGA1151", "cfl", 95, 119, 3.7, 4.6, 9, 6, 6, 7, 50, 70],
  ["Core i7-8700K", "LGA1151", "cfl", 95, 119, 3.7, 4.7, 12, 6, 12, 7, 56, 95],
  ["Core i7-9700K", "LGA1151", "cfl", 95, 119, 3.6, 4.9, 12, 8, 8, 7, 57, 110],
  ["Core i9-9900K", "LGA1151", "cfl", 95, 119, 3.6, 5, 16, 8, 16, 7, 61, 160],
  ["Core i5-10600K", "LGA1200", "cml", 125, 182, 4.1, 4.8, 12, 6, 12, 7, 58, 100],
  ["Core i7-10700K", "LGA1200", "cml", 125, 229, 3.8, 5.1, 16, 8, 16, 7, 62, 140],
];
const RAM: Partial<Record<CpuFamily, Partial<Record<MemType, [number, number?]>>>> = {
  zen1: { DDR4: [2933, 1866] }, zen2: { DDR4: [3200, 2667] }, cfl: { DDR4: [2666] }, cml: { DDR4: [2933] },
};

const BOARDS: Pick<Motherboard, "id" | "brand" | "name" | "socket" | "form" | "chipset" | "maxMemoryMHz" | "m2" | "sata" | "pcie" | "vrm" | "bios" | "price">[] = [
  { id: "msi-b450-tomahawk-max", brand: "MSI", name: "B450 Tomahawk Max", socket: "AM4", form: "ATX", chipset: "B450", maxMemoryMHz: 4133, m2: 1, sata: 6, pcie: [16, 4, 1], vrm: "high", bios: ["zen1", "zen2", "zen3"], price: 60 },
  { id: "gigabyte-b450m-ds3h", brand: "Gigabyte", name: "B450M DS3H", socket: "AM4", form: "mATX", chipset: "B450", maxMemoryMHz: 3600, m2: 1, sata: 4, pcie: [16, 4, 1], vrm: "mid", bios: ["zen1", "zen2", "zen3"], price: 45 },
  { id: "msi-z390-a-pro", brand: "MSI", name: "Z390-A Pro", socket: "LGA1151", form: "ATX", chipset: "Z390", maxMemoryMHz: 4400, m2: 1, sata: 6, pcie: [16, 4, 1], vrm: "high", bios: ["cfl"], price: 70 },
  { id: "gigabyte-b360m-ds3h", brand: "Gigabyte", name: "B360M DS3H", socket: "LGA1151", form: "mATX", chipset: "B360", maxMemoryMHz: 2666, m2: 1, sata: 6, pcie: [16, 1], vrm: "mid", bios: ["cfl"], price: 45 },
  { id: "msi-z490-a-pro", brand: "MSI", name: "Z490-A Pro", socket: "LGA1200", form: "ATX", chipset: "Z490", maxMemoryMHz: 4800, m2: 2, sata: 6, pcie: [16, 4, 1], vrm: "high", bios: ["cml", "rkl"], price: 80 },
];

/** Ergänzt die älteren Karten aus library.ts. Leistung im Verhältnis zur RTX 3060 (34 Punkte) aus üblichen Testübersichten. */
const GPUS: [name: string, chip: string, tdp: number, vram: number, tier: number, lengthMm: number, memory: string, price: number][] = [
  ["GeForce GTX 1050 Ti", "GP107", 75, 4, 11, 230, "GDDR5 · 128 Bit", 50],
  ["GeForce GTX 1060 6 GB", "GP106", 120, 6, 18, 250, "GDDR5 · 192 Bit", 65],
  ["GeForce GTX 1070", "GP104", 150, 8, 24, 267, "GDDR5 · 256 Bit", 90],
  ["GeForce GTX 1080", "GP104", 180, 8, 29, 267, "GDDR5X · 256 Bit", 110],
  ["GeForce GTX 1080 Ti", "GP102", 250, 11, 36, 267, "GDDR5X · 352 Bit", 150],
  ["GeForce GTX 1650", "TU117", 75, 4, 16, 230, "GDDR5 · 128 Bit", 70],
  ["GeForce RTX 2080 Super", "TU104", 250, 8, 42, 267, "GDDR6 · 256 Bit", 210],
  ["GeForce RTX 2080 Ti", "TU102", 250, 11, 48, 267, "GDDR6 · 352 Bit", 270],
  ["Radeon RX 570", "Polaris 20", 150, 4, 15, 240, "GDDR5 · 256 Bit", 45],
];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const cpus = CPUS.map(([name, socket, family, tdp, watt, baseGhz, boostGhz, l3Mb, cores, threads, igpuTier, score, price]): Cpu => ({
  id: `old-${slug(name)}`, category: "cpu", name, brand: socket === "AM4" ? "AMD" : "Intel", price, socket, family, tdp, watt, baseGhz, boostGhz, l3Mb,
  cores, threads, igpu: igpuTier > 0, igpuTier, mem: ["DDR4"], ecc: socket === "AM4", score, pcieGen: family === "zen2" ? 4 : 3, gpuLanes: 16, ramNative: RAM[family],
}));
const boards = BOARDS.map((part): Motherboard => ({
  ...part, category: "motherboard", watt: 0, memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, ecc: "none", wifi: false, ipmi: false,
}));
const gpus = GPUS.map(([name, chip, tdp, vram, tier, lengthMm, memory, price]): Gpu => ({
  id: `old-${slug(name)}`, category: "gpu", name, brand: name.startsWith("Radeon") ? "AMD" : "NVIDIA", price, chip, tdp, watt: tdp, vram, tier, lengthMm, slots: 2, memory, pcieGen: 3, pcie: 16, needsAtx3: false, guessed: true,
}));

export const OLD_PARTS: Part[] = [...cpus, ...boards, ...gpus].map((part) => ({ ...part, gone: "nur gebraucht" }));
