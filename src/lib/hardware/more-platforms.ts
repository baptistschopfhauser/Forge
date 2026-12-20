import { board, cooler, cpu, memory, slug } from "./library";
import type { Cpu, CpuFamily, FormFactor, MemType, Motherboard, Part, Socket, VrmTier } from "./types";

/*
 * Threadripper und Core X sowie die verbreiteten Boards der Jahre 2017 bis 2022. Stand Dezember 2026.
 * Boards ohne `sourceUrl` sind nicht einzeln nachgeschlagen. Preise sind geschätzt.
 */
const USED = "nur gebraucht" as const;
const TR9 = "https://www.amd.com/content/dam/amd/en/documents/partner-hub/threadripper/ryzen-threadripper-pro-9000-series-qrg.pdf";
const TR7 = "https://www.theregister.com/2023/10/20/amd_7000_threadripper_cpus_revealed/";
const TR3 = "https://www.tomshardware.com/reviews/amd-threadripper-3970x-review";
const trend = { priceBasis: "trend" as const };

/* ---------- Prozessoren ---------- */

type Row = [name: string, cores: number, baseGhz: number, boostGhz: number, l3Mb: number, score: number, price: number, tdp?: number];
type Series = { brand: "AMD" | "Intel"; prefix: string; socket: Socket; family: CpuFamily; mem: MemType; speed: number; gen: 3 | 4 | 5; tdp: number; gone?: typeof USED; source?: string; rows: Row[] };

// Der Spielewert liegt unter dem der Ryzen mit gleichem Takt, weil der Weg zum Speicher länger ist.
const CPUS: Series[] = [
  { brand: "AMD", prefix: "Ryzen Threadripper", socket: "sTR5", family: "tr9", mem: "DDR5", speed: 6400, gen: 5, tdp: 350, source: TR9, rows: [
    ["9960X", 24, 4.2, 5.4, 128, 86, 1450], ["9970X", 32, 4, 5.4, 128, 86, 2250], ["9980X", 64, 3.2, 5.4, 256, 82, 4700],
  ] },
  { brand: "AMD", prefix: "Ryzen Threadripper", socket: "sTR5", family: "tr7", mem: "DDR5", speed: 5200, gen: 5, tdp: 350, source: TR7, rows: [
    ["7960X", 24, 4.2, 5.3, 128, 80, 1250], ["7970X", 32, 4, 5.3, 128, 80, 2100], ["7980X", 64, 3.2, 5.1, 256, 76, 4300],
  ] },
  { brand: "AMD", prefix: "Ryzen Threadripper PRO", socket: "sTR5", family: "trp9", mem: "DDR5", speed: 6400, gen: 5, tdp: 350, source: TR9, rows: [
    ["9945WX", 12, 4.7, 5.4, 64, 84, 1450], ["9955WX", 16, 4.5, 5.4, 64, 85, 1650], ["9965WX", 24, 4.2, 5.4, 128, 86, 2750],
    ["9975WX", 32, 4, 5.4, 128, 86, 3900], ["9985WX", 64, 3.2, 5.4, 256, 82, 7600], ["9995WX", 96, 2.5, 5.4, 384, 79, 11000],
  ] },
  { brand: "AMD", prefix: "Ryzen Threadripper PRO", socket: "sTR5", family: "trp7", mem: "DDR5", speed: 5200, gen: 5, tdp: 350, source: TR7, rows: [
    ["7945WX", 12, 4.7, 5.3, 64, 79, 1350], ["7955WX", 16, 4.5, 5.3, 64, 80, 1750], ["7965WX", 24, 4.2, 5.3, 128, 80, 2450],
    ["7975WX", 32, 4, 5.3, 128, 80, 3600], ["7985WX", 64, 3.2, 5.1, 256, 76, 6900], ["7995WX", 96, 2.5, 5.1, 384, 73, 9500],
  ] },
  { brand: "AMD", prefix: "Ryzen Threadripper", socket: "sTRX4", family: "tr3", mem: "DDR4", speed: 3200, gen: 4, tdp: 280, gone: USED, source: TR3, rows: [
    ["3960X", 24, 3.8, 4.5, 128, 55, 380], ["3970X", 32, 3.7, 4.5, 128, 55, 550], ["3990X", 64, 2.9, 4.3, 256, 52, 1200],
  ] },
  { brand: "Intel", prefix: "Core", socket: "LGA2066", family: "skx", mem: "DDR4", speed: 2933, gen: 3, tdp: 165, gone: USED, rows: [
    ["i7-7820X", 8, 3.6, 4.3, 11, 49, 80, 140], ["i9-7900X", 10, 3.3, 4.3, 13.75, 49, 95, 140], ["i7-9800X", 8, 3.8, 4.4, 16.5, 51, 110],
    ["i9-9900X", 10, 3.5, 4.4, 19.25, 52, 140], ["i9-10900X", 10, 3.7, 4.5, 19.25, 54, 190], ["i9-10940X", 14, 3.3, 4.6, 19.25, 55, 260], ["i9-10980XE", 18, 3, 4.6, 24.75, 56, 380],
  ] },
];

const cpus: Cpu[] = CPUS.flatMap(({ brand, prefix, socket, family, mem, speed, gen, tdp, gone, source, rows }) =>
  rows.map(([name, cores, baseGhz, boostGhz, l3Mb, score, price, own]) => cpu({
    id: `cpu-${slug(`${prefix} ${name}`)}`, name: `${prefix} ${name}`, brand, price, ...trend, socket, family, tdp: own ?? tdp, cores, threads: cores * 2, baseGhz, boostGhz, l3Mb,
    pcieGen: gen, gpuLanes: 16, ramNative: { [mem]: [speed] }, igpu: false, igpuTier: 0, mem: [mem], ecc: brand === "AMD", score, gone, sourceUrl: source,
  })));

/* ---------- Boards für Threadripper ab 7000 ---------- */

const ASUS = "https://www.asus.com/motherboards-components/motherboards/workstation/";
const TR_ANY: CpuFamily[] = ["tr7", "trp7", "tr9", "trp9"];
const workstation = [
  { id: "asus-pro-ws-trx50-sage", name: "Pro WS TRX50-SAGE WIFI", brand: "ASUS", sourceUrl: `${ASUS}pro-ws-trx50-sage-wifi/techspec/`, price: 850, chipset: "TRX50", outlineMm: [267, 305], memorySlots: 4, maxMemoryGb: 1024, m2: 3, sata: 4, pcie: [16, 16, 16, 16, 4], bios: TR_ANY },
  { id: "asus-pro-ws-trx50-sage-a", name: "Pro WS TRX50-SAGE WIFI A", brand: "ASUS", sourceUrl: `${ASUS}pro-ws-trx50-sage-wifi-a/techspec/`, price: 899, chipset: "TRX50", outlineMm: [267, 305], memorySlots: 4, maxMemoryGb: 1024, m2: 3, sata: 4, pcie: [16, 16, 16, 16], bios: TR_ANY },
  { id: "gigabyte-trx50-aero-d", name: "TRX50 AERO D", brand: "Gigabyte", sourceUrl: "https://www.gigabyte.com/Motherboard/TRX50-AERO-D-rev-12/sp", price: 620, chipset: "TRX50", outlineMm: [269, 305], memorySlots: 4, maxMemoryGb: 1024, m2: 4, sata: 8, pcie: [16, 16, 16], bios: TR_ANY },
  { id: "gigabyte-trx50-ai-top", name: "TRX50 AI TOP", brand: "Gigabyte", sourceUrl: "https://www.gigabyte.com/Motherboard/TRX50-AI-TOP/sp", price: 1350, chipset: "TRX50", memorySlots: 8, maxMemoryGb: 2048, m2: 3, sata: 4, pcie: [16, 16, 16, 16], bios: TR_ANY },
  { id: "asrock-trx50-ws", name: "TRX50 WS", brand: "ASRock", sourceUrl: "https://www.newegg.com/asrock-trx50-ws/p/N82E16813162153", price: 690, chipset: "TRX50", outlineMm: [277, 305], memorySlots: 4, maxMemoryGb: 1024, m2: 2, sata: 4, pcie: [16, 16, 16, 8], bios: TR_ANY },
  { id: "asus-pro-ws-wrx90e", name: "Pro WS WRX90E-SAGE SE", brand: "ASUS", sourceUrl: `${ASUS}pro-ws-wrx90e-sage-se/techspec/`, price: 1290, chipset: "WRX90", outlineMm: [330, 305], memorySlots: 8, maxMemoryGb: 2048, m2: 4, sata: 4, pcie: [16, 16, 16, 16, 16, 8, 16], wifi: false, ipmi: true, bios: ["trp7", "trp9"] },
  { id: "asrock-wrx90-ws-evo", name: "WRX90 WS EVO", brand: "ASRock", sourceUrl: "https://www.asrock.com/MB/AMD/WRX90%20WS%20EVO/index.asp", price: 1090, chipset: "WRX90", outlineMm: [330, 305], memorySlots: 8, maxMemoryGb: 2048, m2: 2, sata: 4, pcie: [16, 16, 16, 16, 16, 16, 16], wifi: false, ipmi: true, bios: ["trp7", "trp9"] },
] satisfies Partial<Motherboard>[];
const threadripper = workstation.map((row) => board({
  socket: "sTR5", form: "EATX", memoryType: "DDR5", dimm: "RDIMM", maxMemoryMHz: 7600, ecc: "required", wifi: true, ipmi: false, vrm: "extreme", ...trend, ...row, outlineMm: row.outlineMm as [number, number] | undefined,
}));

/* ---------- Boards, die es nur noch gebraucht gibt ---------- */

const LATE_ZEN3 = { zen3: "ein BIOS von 2022 oder neuer" };
type Platform = { socket: Socket; bios: CpuFamily[]; needs?: Motherboard["needs"]; maxGb?: number };
const AM5: Platform = { socket: "AM5", bios: ["zen4", "zen5"] };
const ARROW: Platform = { socket: "LGA1851", bios: ["arl"] };
const SKYLAKE: Platform = { socket: "LGA1151", bios: ["skl"], maxGb: 64 };
const HASWELL: Platform = { socket: "LGA1150", bios: ["hsw"] };
const IVY: Platform = { socket: "LGA1155", bios: ["snb"] };
export const CHIPS: Record<string, Platform> = {
  A320: { socket: "AM4", bios: ["zen1", "zen2", "zen3"], needs: LATE_ZEN3, maxGb: 64 },
  A520: { socket: "AM4", bios: ["zen2", "zen3"], maxGb: 128 }, B550: { socket: "AM4", bios: ["zen2", "zen3"], maxGb: 128 }, X570: { socket: "AM4", bios: ["zen2", "zen3"], maxGb: 128 },
  A620: AM5, B650: AM5, B650E: AM5, X670: AM5, X670E: AM5, B850: AM5, X870: AM5, X870E: AM5,
  H81: HASWELL, B85: HASWELL, Z87: HASWELL, H97: HASWELL, Z97: HASWELL, P67: IVY, Z68: IVY, B75: IVY, Z77: IVY,
  H110: SKYLAKE, B150: SKYLAKE, H170: SKYLAKE, Z170: SKYLAKE, B250: SKYLAKE, H270: SKYLAKE, Z270: SKYLAKE, H370: { socket: "LGA1151", bios: ["cfl"] },
  H470: { socket: "LGA1200", bios: ["cml", "rkl"] }, H570: { socket: "LGA1200", bios: ["cml", "rkl"] },
  H610: { socket: "LGA1700", bios: ["intel14"] }, B760: { socket: "LGA1700", bios: ["intel14"] }, Z790: { socket: "LGA1700", bios: ["intel14"] },
  H810: ARROW, B860: ARROW, Z890: ARROW,
  X99: { socket: "LGA2011-3", bios: ["hsx"], maxGb: 128 }, X399: { socket: "TR4", bios: ["tr1"], maxGb: 128 },
  "990FX": { socket: "AM3+", bios: ["fx"] }, "970": { socket: "AM3+", bios: ["fx"] }, "760G": { socket: "AM3+", bios: ["fx"] },
  B350: { socket: "AM4", bios: ["zen1", "zen2", "zen3"], needs: LATE_ZEN3, maxGb: 64 }, X370: { socket: "AM4", bios: ["zen1", "zen2", "zen3"], needs: LATE_ZEN3, maxGb: 64 },
  B450: { socket: "AM4", bios: ["zen1", "zen2", "zen3"] }, X470: { socket: "AM4", bios: ["zen1", "zen2", "zen3"] },
  H310: { socket: "LGA1151", bios: ["cfl"], maxGb: 32 }, B365: { socket: "LGA1151", bios: ["cfl"] }, B360: { socket: "LGA1151", bios: ["cfl"] }, Z370: { socket: "LGA1151", bios: ["cfl"] }, Z390: { socket: "LGA1151", bios: ["cfl"] },
  // H410 und B460 nehmen die 11. Generation nicht.
  H410: { socket: "LGA1200", bios: ["cml"], maxGb: 64 }, B460: { socket: "LGA1200", bios: ["cml"] }, Z490: { socket: "LGA1200", bios: ["cml", "rkl"] },
  H510: { socket: "LGA1200", bios: ["cml", "rkl"], maxGb: 64 }, B560: { socket: "LGA1200", bios: ["cml", "rkl"] }, Z590: { socket: "LGA1200", bios: ["cml", "rkl"] },
  B660: { socket: "LGA1700", bios: ["intel14"] }, H670: { socket: "LGA1700", bios: ["intel14"] }, Z690: { socket: "LGA1700", bios: ["intel14"] },
  X299: { socket: "LGA2066", bios: ["skx"], maxGb: 256 }, TRX40: { socket: "sTRX4", bios: ["tr3"], maxGb: 256 },
};

/** Marke, Name, Chipsatz, Format, Speicher, Takt, M.2, SATA, Steckplätze, WLAN, Spannungswandler, Gebrauchtpreis, Speicherplätze. */
const OLD_BOARDS: [brand: string, name: string, chipset: string, form: FormFactor, mem: MemType, mhz: number, m2: number, sata: number, pcie: number[], wifi: 0 | 1, vrm: VrmTier, price: number, slots?: number][] = [
  ["ASUS", "TUF GAMING Z690-PLUS WIFI D4", "Z690", "ATX", "DDR4", 5333, 4, 4, [16, 4, 1], 1, "high", 130],
  ["ASUS", "ROG STRIX Z690-A GAMING WIFI D4", "Z690", "ATX", "DDR4", 5333, 4, 6, [16, 4, 1], 1, "extreme", 160],
  ["ASUS", "PRIME Z690-P WIFI D4", "Z690", "ATX", "DDR4", 5333, 3, 4, [16, 4, 1], 1, "high", 115],
  ["ASUS", "ROG MAXIMUS Z690 HERO", "Z690", "ATX", "DDR5", 6400, 3, 6, [16, 8, 4], 1, "extreme", 260],
  ["MSI", "PRO Z690-A WIFI DDR4", "Z690", "ATX", "DDR4", 5200, 4, 6, [16, 4, 1], 1, "high", 125],
  ["MSI", "MAG Z690 TOMAHAWK WIFI DDR4", "Z690", "ATX", "DDR4", 5200, 4, 6, [16, 4, 1], 1, "high", 145],
  ["MSI", "MPG Z690 CARBON WIFI", "Z690", "ATX", "DDR5", 6666, 5, 6, [16, 8, 4], 1, "extreme", 190],
  ["Gigabyte", "Z690 AORUS ELITE AX DDR4", "Z690", "ATX", "DDR4", 5333, 4, 6, [16, 4, 4], 1, "high", 135],
  ["Gigabyte", "Z690 GAMING X DDR4", "Z690", "ATX", "DDR4", 5333, 4, 6, [16, 4, 4], 0, "high", 115],
  ["Gigabyte", "Z690 AORUS PRO", "Z690", "ATX", "DDR5", 6200, 4, 6, [16, 4, 4], 0, "extreme", 160],
  ["Gigabyte", "Z690I AORUS ULTRA DDR4", "Z690", "ITX", "DDR4", 5333, 2, 4, [16], 1, "high", 150, 2],
  ["ASRock", "Z690 Extreme", "Z690", "ATX", "DDR4", 5333, 3, 8, [16, 4, 1], 0, "high", 120],
  ["ASRock", "Z690 Steel Legend", "Z690", "ATX", "DDR4", 5333, 3, 8, [16, 4, 1], 0, "high", 120],
  ["ASUS", "PRIME H670-PLUS D4", "H670", "ATX", "DDR4", 5066, 3, 4, [16, 4, 1], 0, "mid", 90],
  ["ASUS", "TUF GAMING B660M-PLUS WIFI D4", "B660", "mATX", "DDR4", 5333, 2, 4, [16, 4, 1], 1, "high", 95],
  ["ASUS", "PRIME B660M-A D4", "B660", "mATX", "DDR4", 5333, 2, 4, [16, 1], 0, "mid", 75],
  ["ASUS", "ROG STRIX B660-A GAMING WIFI D4", "B660", "ATX", "DDR4", 5333, 3, 4, [16, 4, 1], 1, "high", 115],
  ["ASUS", "ROG STRIX B660-I GAMING WIFI", "B660", "ITX", "DDR5", 6200, 2, 4, [16], 1, "high", 130, 2],
  ["MSI", "PRO B660M-A WIFI DDR4", "B660", "mATX", "DDR4", 4600, 2, 4, [16, 4, 1], 1, "high", 85],
  ["MSI", "MAG B660M MORTAR WIFI DDR4", "B660", "mATX", "DDR4", 4800, 2, 6, [16, 4, 1], 1, "high", 100],
  ["MSI", "MAG B660 TOMAHAWK WIFI DDR4", "B660", "ATX", "DDR4", 4800, 3, 6, [16, 4, 1], 1, "high", 105],
  ["Gigabyte", "B660M DS3H DDR4", "B660", "mATX", "DDR4", 5333, 2, 4, [16, 1, 1], 0, "mid", 70],
  ["Gigabyte", "B660 GAMING X AX DDR4", "B660", "ATX", "DDR4", 5333, 3, 4, [16, 4, 1], 1, "high", 100],
  ["Gigabyte", "B660I AORUS PRO DDR4", "B660", "ITX", "DDR4", 5333, 2, 4, [16], 1, "mid", 110, 2],
  ["ASRock", "B660M Pro RS", "B660", "mATX", "DDR4", 5066, 2, 4, [16, 4, 1], 0, "mid", 75],
  ["ASRock", "B660 Steel Legend", "B660", "ATX", "DDR4", 5333, 3, 4, [16, 4, 1], 0, "high", 90],
  ["MSI", "X470 GAMING PLUS MAX", "X470", "ATX", "DDR4", 4133, 2, 6, [16, 8, 4], 0, "high", 65],
  ["ASUS", "ROG STRIX X470-F GAMING", "X470", "ATX", "DDR4", 3600, 2, 6, [16, 8, 4], 0, "high", 75],
  ["ASUS", "PRIME X470-PRO", "X470", "ATX", "DDR4", 3600, 2, 6, [16, 8, 4], 0, "high", 70],
  ["Gigabyte", "X470 AORUS ULTRA GAMING", "X470", "ATX", "DDR4", 3600, 2, 6, [16, 8, 4], 0, "high", 65],
  ["ASRock", "X470 Taichi", "X470", "ATX", "DDR4", 3466, 2, 8, [16, 8, 4], 1, "extreme", 85],
  ["ASUS", "PRIME X370-PRO", "X370", "ATX", "DDR4", 3200, 1, 8, [16, 8, 4], 0, "high", 55],
  ["MSI", "X370 GAMING PRO CARBON", "X370", "ATX", "DDR4", 3200, 2, 6, [16, 8, 4], 0, "high", 55],
  ["ASRock", "X370 Taichi", "X370", "ATX", "DDR4", 3200, 2, 10, [16, 8, 4], 1, "extreme", 65],
  ["MSI", "B350 TOMAHAWK", "B350", "ATX", "DDR4", 3200, 1, 4, [16, 4, 1], 0, "mid", 45],
  ["ASUS", "PRIME B350-PLUS", "B350", "ATX", "DDR4", 3200, 1, 6, [16, 4, 1], 0, "mid", 42],
  ["ASUS", "PRIME B350M-A", "B350", "mATX", "DDR4", 3200, 1, 6, [16, 1, 1], 0, "mid", 38],
  ["Gigabyte", "AB350M-DS3H", "B350", "mATX", "DDR4", 3200, 1, 4, [16, 4, 1], 0, "entry", 35],
  ["ASRock", "AB350M Pro4", "B350", "mATX", "DDR4", 3200, 2, 4, [16, 4, 1], 0, "mid", 38],
  ["ASRock", "AB350 Gaming-ITX/ac", "B350", "ITX", "DDR4", 3466, 1, 4, [16], 1, "mid", 65, 2],
  ["ASUS", "ROG STRIX B450-F GAMING", "B450", "ATX", "DDR4", 3533, 2, 6, [16, 8, 4], 0, "high", 65],
  ["ASUS", "TUF B450-PLUS GAMING", "B450", "ATX", "DDR4", 3533, 1, 6, [16, 4, 1], 0, "mid", 58],
  ["ASUS", "PRIME B450M-A II", "B450", "mATX", "DDR4", 4400, 1, 6, [16, 1, 1], 0, "mid", 50],
  ["MSI", "B450 GAMING PLUS MAX", "B450", "ATX", "DDR4", 4133, 1, 6, [16, 4, 1], 0, "mid", 55],
  ["MSI", "B450M MORTAR MAX", "B450", "mATX", "DDR4", 4133, 2, 4, [16, 4, 1], 0, "high", 62],
  ["MSI", "B450I GAMING PLUS AC", "B450", "ITX", "DDR4", 3466, 1, 4, [16], 1, "high", 85, 2],
  ["Gigabyte", "B450 AORUS ELITE", "B450", "ATX", "DDR4", 3600, 2, 6, [16, 4, 1], 0, "mid", 55],
  ["Gigabyte", "B450 I AORUS PRO WIFI", "B450", "ITX", "DDR4", 3600, 2, 4, [16], 1, "high", 85, 2],
  ["ASRock", "B450M Pro4", "B450", "mATX", "DDR4", 3200, 2, 4, [16, 4, 1], 0, "mid", 48],
  ["ASRock", "B450M Steel Legend", "B450", "mATX", "DDR4", 3533, 2, 4, [16, 4, 1], 0, "mid", 52],
  ["ASUS", "ROG STRIX Z370-F GAMING", "Z370", "ATX", "DDR4", 4000, 2, 6, [16, 8, 4], 0, "high", 75],
  ["ASUS", "PRIME Z370-A", "Z370", "ATX", "DDR4", 4000, 2, 6, [16, 8, 4], 0, "high", 70],
  ["ASUS", "PRIME Z370-P", "Z370", "ATX", "DDR4", 4000, 2, 4, [16, 4, 1], 0, "mid", 60],
  ["MSI", "Z370-A PRO", "Z370", "ATX", "DDR4", 4000, 1, 6, [16, 4, 1], 0, "mid", 60],
  ["MSI", "Z370 GAMING PRO CARBON", "Z370", "ATX", "DDR4", 4000, 2, 6, [16, 8, 4], 0, "high", 75],
  ["Gigabyte", "Z370 AORUS GAMING 5", "Z370", "ATX", "DDR4", 4000, 3, 6, [16, 8, 4], 1, "high", 75],
  ["Gigabyte", "Z370 HD3P", "Z370", "ATX", "DDR4", 4000, 2, 6, [16, 4, 1], 0, "mid", 60],
  ["ASRock", "Z370 Extreme4", "Z370", "ATX", "DDR4", 4333, 2, 8, [16, 8, 4], 0, "high", 70],
  ["ASUS", "ROG STRIX Z390-E GAMING", "Z390", "ATX", "DDR4", 4266, 2, 6, [16, 8, 4], 1, "high", 95],
  ["ASUS", "TUF Z390-PLUS GAMING", "Z390", "ATX", "DDR4", 4266, 2, 6, [16, 4, 1], 0, "mid", 75],
  ["MSI", "MPG Z390 GAMING EDGE AC", "Z390", "ATX", "DDR4", 4400, 2, 6, [16, 4, 1], 1, "high", 85],
  ["Gigabyte", "Z390 AORUS PRO WIFI", "Z390", "ATX", "DDR4", 4266, 2, 6, [16, 8, 4], 1, "high", 90],
  ["Gigabyte", "Z390 I AORUS PRO WIFI", "Z390", "ITX", "DDR4", 4266, 2, 4, [16], 1, "high", 110, 2],
  ["ASRock", "Z390 Phantom Gaming 4", "Z390", "ATX", "DDR4", 4300, 2, 6, [16, 4, 1], 0, "mid", 70],
  ["ASUS", "PRIME B360M-A", "B360", "mATX", "DDR4", 2666, 2, 6, [16, 1, 1], 0, "mid", 48],
  ["ASRock", "B365M Pro4", "B365", "mATX", "DDR4", 2666, 2, 6, [16, 4, 1], 0, "mid", 48],
  ["ASUS", "PRIME H310M-A", "H310", "mATX", "DDR4", 2666, 1, 4, [16, 1, 1], 0, "entry", 38, 2],
  ["ASUS", "ROG STRIX Z490-E GAMING", "Z490", "ATX", "DDR4", 4600, 2, 6, [16, 8, 4], 1, "extreme", 110],
  ["ASUS", "TUF GAMING Z490-PLUS WIFI", "Z490", "ATX", "DDR4", 4800, 2, 6, [16, 4, 1], 1, "high", 95],
  ["MSI", "MAG Z490 TOMAHAWK", "Z490", "ATX", "DDR4", 4800, 2, 6, [16, 4, 1], 0, "high", 90],
  ["Gigabyte", "Z490 AORUS ELITE AC", "Z490", "ATX", "DDR4", 4600, 2, 6, [16, 4, 1], 1, "high", 95],
  ["Gigabyte", "Z490 VISION G", "Z490", "ATX", "DDR4", 4600, 2, 6, [16, 8, 4], 0, "high", 95],
  ["ASRock", "Z490 Phantom Gaming 4", "Z490", "ATX", "DDR4", 4400, 2, 4, [16, 4, 1], 0, "mid", 75],
  ["MSI", "MAG B460M MORTAR WIFI", "B460", "mATX", "DDR4", 2933, 2, 6, [16, 4, 1], 1, "high", 70],
  ["Gigabyte", "B460M DS3H", "B460", "mATX", "DDR4", 2933, 1, 6, [16, 4, 1], 0, "mid", 50],
  ["ASUS", "PRIME H410M-A", "H410", "mATX", "DDR4", 2933, 1, 4, [16, 1, 1], 0, "entry", 42, 2],
  ["MSI", "H510M-A PRO", "H510", "mATX", "DDR4", 3200, 1, 4, [16, 1], 0, "entry", 45, 2],
  ["ASUS", "TUF GAMING B560M-PLUS WIFI", "B560", "mATX", "DDR4", 5000, 2, 6, [16, 4, 1], 1, "high", 80],
  ["MSI", "MAG B560 TOMAHAWK WIFI", "B560", "ATX", "DDR4", 5066, 3, 6, [16, 4, 1], 1, "high", 90],
  ["ASUS", "PRIME B560-PLUS", "B560", "ATX", "DDR4", 5000, 2, 6, [16, 4, 1], 0, "mid", 70],
  ["ASRock", "B560M Steel Legend", "B560", "mATX", "DDR4", 4800, 2, 6, [16, 4, 1], 0, "mid", 70],
  ["MSI", "MAG Z590 TOMAHAWK WIFI", "Z590", "ATX", "DDR4", 5333, 3, 6, [16, 4, 1], 1, "high", 105],
  ["ASUS", "ROG STRIX Z590-E GAMING WIFI", "Z590", "ATX", "DDR4", 5333, 4, 6, [16, 8, 4], 1, "extreme", 135],
  ["Gigabyte", "Z590 AORUS ELITE AX", "Z590", "ATX", "DDR4", 5333, 3, 6, [16, 4, 1], 1, "high", 105],
  ["ASUS", "PRIME X299-DELUXE", "X299", "ATX", "DDR4", 4133, 2, 8, [16, 16, 8, 4], 1, "extreme", 150, 8],
  ["ASUS", "TUF X299 MARK 2", "X299", "ATX", "DDR4", 4133, 2, 6, [16, 16, 8, 1], 0, "high", 110, 8],
  ["ASUS", "ROG STRIX X299-E GAMING", "X299", "ATX", "DDR4", 4133, 2, 8, [16, 16, 8, 4], 1, "extreme", 145, 8],
  ["MSI", "X299 SLI PLUS", "X299", "ATX", "DDR4", 4200, 2, 8, [16, 16, 8, 1], 0, "high", 115, 8],
  ["Gigabyte", "X299 AORUS Gaming 7", "X299", "ATX", "DDR4", 4133, 3, 8, [16, 16, 8, 8], 1, "extreme", 150, 8],
  ["ASRock", "X299 Taichi", "X299", "ATX", "DDR4", 4200, 3, 10, [16, 16, 8, 1], 1, "extreme", 150, 8],
  ["ASUS", "PRIME TRX40-PRO S", "TRX40", "ATX", "DDR4", 4666, 3, 8, [16, 16, 16, 4], 0, "extreme", 300, 8],
  ["ASUS", "ROG STRIX TRX40-E GAMING", "TRX40", "ATX", "DDR4", 4666, 3, 8, [16, 16, 16, 4], 1, "extreme", 330, 8],
  ["MSI", "TRX40 PRO WIFI", "TRX40", "ATX", "DDR4", 4666, 2, 8, [16, 16, 16, 16], 1, "extreme", 290, 8],
  ["Gigabyte", "TRX40 AORUS MASTER", "TRX40", "EATX", "DDR4", 4400, 3, 8, [16, 16, 8, 8], 1, "extreme", 340, 8],
  ["ASRock", "TRX40 Creator", "TRX40", "ATX", "DDR4", 4666, 3, 8, [16, 16, 16], 1, "extreme", 320, 8],
];

const oldBoards = OLD_BOARDS.map(([brand, name, chipset, form, memoryType, maxMemoryMHz, m2, sata, pcie, wifi, vrm, price, memorySlots = 4]) => {
  const { socket, bios, needs, maxGb = 128 } = CHIPS[chipset];
  return board({
    id: `mb-${slug(brand)}-${slug(name)}`, name, brand, price, socket, form, chipset, memoryType, dimm: "UDIMM", memorySlots, maxMemoryGb: Math.min(maxGb, memorySlots * 32), maxMemoryMHz,
    ecc: socket === "sTRX4" ? "optional" : "none", m2, sata, pcie, wifi: !!wifi, ipmi: false, vrm, bios, needs, gone: USED,
  });
});

/* ---------- Speicher und Kühler dazu ---------- */

const kits = ([
  ["Zeta R5 Neo 64 GB (4×16) DDR5-6400 CL32 RDIMM", "G.Skill", 64, 6400, 32, 2300], ["Zeta R5 Neo 128 GB (4×32) DDR5-6400 CL32 RDIMM", "G.Skill", 128, 6400, 32, 4700],
  ["Zeta R5 Neo 192 GB (4×48) DDR5-6400 CL32 RDIMM", "G.Skill", 192, 6400, 32, 7200], ["FURY Renegade Pro 64 GB (4×16) DDR5-6000 CL32 RDIMM", "Kingston", 64, 6000, 32, 2200],
  ["FURY Renegade Pro 128 GB (4×32) DDR5-6400 CL32 RDIMM", "Kingston", 128, 6400, 32, 4200],
] as const).map(([name, brand, sizeGb, speed, cas, price]) => memory({
  id: `mem-${slug(brand)}-${slug(name)}`, name, brand, price, ...trend, type: "DDR5", dimm: "RDIMM", sizeGb, sticks: 4, speed, cas, ecc: true, heightMm: brand === "Kingston" ? 34.9 : 33, rgb: false, guessed: true,
}));
const coolers = [
  cooler({ id: "aio-silverstone-xe360-tr5", name: "XE360-TR5", brand: "SilverStone", price: 219, ...trend, kind: "aio", sockets: ["SP6"], radiatorMm: 360, tdpRating: 400, sourceUrl: "https://www.caseking.de/en/silverstone-sst-xe360-tr5-complete-water-cooling-amd-socket-str5-sp6-360mm-black/GESV-564.html" }),
  cooler({ id: "air-noctua-u14s-tr4", name: "NH-U14S TR4-SP3", brand: "Noctua", price: 95, ...trend, kind: "air", sockets: ["SP3"], heightMm: 165, tdpRating: 280, paint: "#74614a", sourceUrl: "https://noctua.at/en/nh-u14s-tr4-sp3/specification" }),
  cooler({ id: "air-noctua-u12s-tr4", name: "NH-U12S TR4-SP3", brand: "Noctua", price: 85, ...trend, kind: "air", sockets: ["SP3"], heightMm: 158, tdpRating: 220, paint: "#74614a", sourceUrl: "https://noctua.at/en/nh-u12s-tr4-sp3/specification" }),
];

export const MORE_PLATFORMS: Part[] = [...cpus, ...threadripper, ...oldBoards, ...kits, ...coolers];
