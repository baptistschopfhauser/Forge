import { board, box, cooler, cpu, memory, psu, slug } from "./library";
import type { CasePart, Cooler, Cpu, CpuFamily, FormFactor, MemType, Motherboard, Part, Psu, PsuForm, Socket } from "./types";

/*
 * Servertechnik. Technische Daten stehen auf den verlinkten Seiten der Hersteller.
 * Preise: Eine Zahl ist ein Ladenpreis vom Dezember 2026, meist von Alternate. "~" davor heißt geschätzt.
 */
type Price = number | `~${number}`;
const cost = (price: Price): Pick<Part, "price" | "priceBasis"> =>
  typeof price === "number" ? { price, priceBasis: "beleg" } : { price: Number(price.slice(1)), priceBasis: "trend" };

/* ---------- Prozessoren ---------- */

type CpuRow = [name: string, cores: number, boost: number, base: number, l3: number, tdp: number, price: Price, extra?: { threads?: number; speed?: number; sku?: number }];
type CpuSeries = {
  brand: "AMD" | "Intel"; prefix: string; socket: Socket; family: CpuFamily; mem: MemType; speed: number; gen: 4 | 5;
  /** Spielewert je GHz Boost, geschätzt aus den Desktop-Chips derselben Architektur. */
  pace: number;
  source: string;
  rows: CpuRow[];
};

const AMD = "https://www.amd.com/en/products/specifications/server-processor.html";
const ARK = "https://www.intel.com/content/www/us/en/ark/products/series/";
const XEON_6 = `${ARK}240357/intel-xeon-6-processors.html`;

const CPUS: CpuSeries[] = [
  { brand: "AMD", prefix: "EPYC", socket: "SP5", family: "epyc9005", mem: "DDR5", speed: 6400, gen: 5, pace: 14.5, source: AMD, rows: [
    ["9015", 8, 4.1, 3.6, 64, 125, 627], ["9115", 16, 4.1, 2.6, 64, 125, "~840"], ["9135", 16, 4.3, 3.65, 64, 200, 1369], ["9255", 24, 4.3, 3.2, 128, 200, "~2900"],
    ["9335", 32, 4.4, 3, 128, 210, "~3650"], ["9355P", 32, 4.4, 3.55, 256, 280, 3065], ["9455P", 48, 4.4, 3.15, 256, 300, "~4700"], ["9555P", 64, 4.4, 3.2, 256, 360, 5840],
    ["9575F", 64, 5, 3.3, 256, 400, 7806], ["9655P", 96, 4.5, 2.6, 384, 400, "~7300"], ["9755", 128, 4.1, 2.7, 512, 500, "~9600"], ["9965", 192, 3.7, 2.25, 384, 500, "~10500"],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "SP5", family: "epyc9", mem: "DDR5", speed: 4800, gen: 5, pace: 13.5, source: AMD, rows: [
    ["9124", 16, 3.7, 3, 64, 200, 760], ["9224", 24, 3.7, 2.5, 64, 200, 1056], ["9254", 24, 4.15, 2.9, 128, 200, 1291], ["9334", 32, 3.9, 2.7, 128, 210, 2026],
    ["9354", 32, 3.8, 3.25, 256, 280, 1773], ["9454", 48, 3.8, 2.75, 256, 290, 2174], ["9554", 64, 3.75, 3.1, 256, 360, 2977], ["9654", 96, 3.7, 2.4, 384, 360, 3835],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "SP6", family: "epyc8005", mem: "DDR5", speed: 6400, gen: 5, pace: 14.5, source: AMD, rows: [
    ["8025P", 8, 4.5, 2.9, 64, 95, "~575"], ["8125P", 16, 4.5, 2.65, 128, 125, "~880"], ["8225P", 24, 4.5, 2.95, 128, 160, "~1200"], ["8325P", 32, 4.5, 2.7, 256, 175, "~2530"],
    ["8435P", 48, 4.5, 2.45, 256, 200, "~3400"], ["8535P", 64, 4.5, 2, 256, 210, "~5000"], ["8635P", 84, 4.5, 1.6, 384, 225, "~5300"],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "SP6", family: "epyc8004", mem: "DDR5", speed: 4800, gen: 5, pace: 13.5, source: AMD, rows: [
    ["8024P", 8, 3, 2.4, 32, 90, 437], ["8124P", 16, 3, 2.45, 64, 125, 705], ["8224P", 24, 3, 2.55, 64, 160, 995], ["8324P", 32, 3, 2.65, 128, 180, 2088],
    ["8434P", 48, 3.1, 2.5, 128, 200, 2917], ["8534P", 64, 3.1, 2.3, 128, 200, 4108],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "SP3", family: "epyc7", mem: "DDR4", speed: 3200, gen: 4, pace: 12.4, source: AMD, rows: [
    ["7203P", 8, 3.4, 2.8, 64, 120, 356], ["7303P", 16, 3.4, 2.4, 64, 130, 551], ["7313", 16, 3.7, 3, 128, 155, 962], ["7313P", 16, 3.7, 3, 128, 155, 494],
    ["7443P", 24, 4, 2.85, 128, 200, 504], ["7543P", 32, 3.7, 2.8, 256, 225, 1145], ["7713P", 64, 3.67, 2, 256, 225, 1091], ["7763", 64, 3.5, 2.45, 256, 280, 1250],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "AM5", family: "zen5", mem: "DDR5", speed: 5600, gen: 5, pace: 16.9, source: AMD, rows: [
    ["4245P", 6, 5.4, 3.9, 32, 65, 252], ["4345P", 8, 5.5, 3.8, 32, 65, 358], ["4465P", 12, 5.4, 3.4, 64, 65, 453], ["4545P", 16, 5.4, 3, 64, 65, 619],
    ["4565P", 16, 5.7, 4.3, 64, 170, 649], ["4585PX", 16, 5.7, 4.3, 128, 170, 766],
  ] },
  { brand: "AMD", prefix: "EPYC", socket: "AM5", family: "zen4", mem: "DDR5", speed: 5200, gen: 5, pace: 16.3, source: AMD, rows: [
    ["4124P", 4, 5.1, 3.8, 16, 65, 153], ["4244P", 6, 5.1, 3.8, 32, 65, 200], ["4344P", 8, 5.3, 3.8, 32, 65, 190], ["4364P", 8, 5.4, 4.5, 32, 105, 341],
    ["4464P", 12, 5.4, 3.7, 64, 65, 382], ["4564P", 16, 5.7, 4.5, 64, 170, 508],
  ] },
  { brand: "Intel", prefix: "Xeon", socket: "LGA4710", family: "xeon6", mem: "DDR5", speed: 6400, gen: 5, pace: 13.5, source: XEON_6, rows: [
    ["6505P", 12, 4.1, 2.2, 48, 150, 899, { sku: 242667 }], ["6507P", 8, 4.3, 3.5, 48, 150, 1109, { sku: 242668 }], ["6511P", 16, 4.2, 2.3, 72, 150, 1343, { sku: 242666 }],
    ["6515P", 16, 3.8, 2.3, 72, 150, 1123, { sku: 242669 }], ["6517P", 16, 4.2, 3.2, 72, 190, 1747, { sku: 242665 }], ["6520P", 24, 4, 2.4, 144, 210, 1866, { sku: 242640 }],
    ["6521P", 24, 4.1, 2.6, 144, 225, 1836, { sku: 242634 }], ["6527P", 24, 4.2, 3, 144, 255, 3697, { sku: 242642 }], ["6530P", 32, 4.1, 2.3, 144, 225, 3362, { sku: 242636 }],
    ["6731P", 32, 4.1, 2.5, 144, 245, 3243, { sku: 242635 }], ["6737P", 32, 4, 2.9, 144, 270, 5741, { sku: 242628 }], ["6741P", 48, 3.8, 2.5, 288, 300, 5212, { sku: 241828 }],
    ["6747P", 48, 3.9, 2.7, 288, 330, 7031, { sku: 241825 }], ["6761P", 64, 3.9, 2.5, 336, 350, 7933, { sku: 241842 }], ["6767P", 64, 3.9, 2.4, 336, 350, 10630, { sku: 241845 }],
    ["6781P", 80, 3.8, 2, 336, 350, 10457, { sku: 241834 }], ["6787P", 86, 3.8, 2, 336, 350, 11343, { sku: 241844 }],
  ] },
  { brand: "Intel", prefix: "Xeon", socket: "LGA4677", family: "xeon5", mem: "DDR5", speed: 5200, gen: 5, pace: 12.8, source: `${ARK}236644/5th-gen-intel-xeon-scalable-processors.html`, rows: [
    ["Silver 4509Y", 8, 4.1, 2.6, 22.5, 125, "~780", { sku: 236636, speed: 4400 }], ["Silver 4510", 12, 4.1, 2.4, 30, 150, "~740", { sku: 236637, speed: 4400 }],
    ["Silver 4514Y", 16, 3.4, 2, 30, 150, 875, { sku: 237557, speed: 4400 }], ["Silver 4516Y+", 24, 3.7, 2.2, 45, 185, 1598, { sku: 237556, speed: 4400 }],
    ["Gold 5515+", 8, 4.1, 3.2, 22.5, 165, 1201, { sku: 237562, speed: 4800 }], ["Gold 5520+", 28, 4, 2.2, 52.5, 205, 1671, { sku: 237561, speed: 4800 }],
    ["Gold 6526Y", 16, 3.9, 2.8, 37.5, 195, 1485, { sku: 237560 }], ["Gold 6530", 32, 4, 2.1, 160, 270, 1960, { sku: 237249, speed: 4800 }],
    ["Gold 6534", 8, 4.2, 3.9, 22.5, 195, 3187, { sku: 237555, speed: 4800 }], ["Gold 6542Y", 24, 4.1, 2.9, 60, 250, 2932, { sku: 237559 }],
    ["Gold 6548Y+", 32, 4.1, 2.5, 60, 250, 3560, { sku: 237564 }], ["Platinum 8558", 48, 4, 2.1, 260, 330, 4463, { sku: 237255 }], ["Platinum 8592+", 64, 3.9, 1.9, 320, 350, 8909, { sku: 237261, speed: 5600 }],
  ] },
  { brand: "Intel", prefix: "Xeon", socket: "LGA4677", family: "xeon", mem: "DDR5", speed: 4400, gen: 5, pace: 12.8, source: `${ARK}228622/4th-gen-intel-xeon-scalable-processors.html`, rows: [
    ["Silver 4410Y", 12, 3.9, 2, 30, 150, 731, { sku: 232376, speed: 4000 }], ["Gold 5415+", 8, 4.1, 2.9, 22.5, 150, "~1400", { sku: 232373 }],
    ["Gold 5416S", 16, 4, 2, 30, 150, 1225, { sku: 232396 }], ["Gold 6430", 32, 3.4, 2.1, 60, 270, 2034, { sku: 231737 }],
  ] },
  { brand: "Intel", prefix: "Xeon", socket: "LGA4677", family: "xeon-w", mem: "DDR5", speed: 4800, gen: 5, pace: 14.2, source: "https://www.intel.com/content/www/us/en/products/sku/233421/specifications.html", rows: [
    ["w5-3435X", 16, 4.7, 3.1, 45, 270, 1963],
  ] },
  { brand: "Intel", prefix: "Xeon", socket: "LGA1700", family: "xeon-e", mem: "DDR5", speed: 4800, gen: 5, pace: 14.2, source: XEON_6, rows: [
    ["6315P", 4, 4.7, 2.8, 12, 55, 268, { sku: 241603, threads: 4 }], ["6325P", 4, 5.2, 3.5, 12, 55, 328, { sku: 241605 }], ["6333P", 6, 5.2, 3.1, 18, 65, 387, { sku: 241602 }],
    ["6337P", 6, 5.3, 3.5, 18, 80, 476, { sku: 241612 }], ["6349P", 6, 5.7, 3.6, 18, 95, 613], ["6353P", 8, 5.4, 2.7, 24, 65, 514, { sku: 241608 }],
    ["6357P", 8, 5.4, 3, 24, 80, 648, { sku: 241607 }], ["6369P", 8, 5.7, 3.3, 24, 95, 730, { sku: 241616 }], ["6377P", 12, 5.7, 3.1, 36, 95, "~1190", { sku: 246153 }],
  ] },
];

/** AM5 erlaubt im Turbo mehr als die TDP, die großen Sockel halten sich daran. */
const AM5_LIMIT: Record<number, number> = { 65: 88, 105: 142, 170: 230 };

const cpus: Cpu[] = CPUS.flatMap(({ brand, prefix, socket, family, mem, speed, gen, pace, source, rows }) =>
  rows.map(([name, cores, boostGhz, baseGhz, l3Mb, tdp, price, extra = {}]) => {
    const am5 = socket === "AM5";
    return {
      ...cpu({
        id: `cpu-${slug(brand)}-${slug(`${prefix} ${name}`)}`, name: `${prefix} ${name}`, brand, ...cost(price), socket, family, tdp, cores, threads: extra.threads ?? cores * 2,
        baseGhz, boostGhz, l3Mb, pcieGen: gen, gpuLanes: 16, ramNative: { [mem]: am5 ? [speed, 3600] : [extra.speed ?? speed] },
        igpu: am5, igpuTier: am5 ? 11 : 0, mem: [mem], ecc: true, score: Math.round(boostGhz * pace + 7.7 * Math.log2(cores / 16)),
        sourceUrl: extra.sku ? `https://www.intel.com/content/www/us/en/products/sku/${extra.sku}/specifications.html` : source,
      }),
      watt: am5 ? AM5_LIMIT[tdp] : tdp,
    };
  }));

/* ---------- Mainboards ---------- */

type Filled = "price" | "chipset" | "memoryType" | "dimm" | "ecc" | "ipmi" | "wifi";
type BoardRow = Omit<Motherboard, "category" | "watt" | Filled> & Partial<Pick<Motherboard, Filled>> & { cost: Price };
const SM = "https://www.supermicro.com/en/products/motherboard/";
const GB = "https://www.gigabyte.com/Enterprise/Server-Motherboard/";

const BOARDS: BoardRow[] = [
  { id: "sm-h12ssl-i", name: "H12SSL-i", brand: "Supermicro", sourceUrl: `${SM}h12ssl-i`, cost: "~600", socket: "SP3", form: "ATX", memoryType: "DDR4", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 3200, m2: 2, sata: 8, pcie: [16, 8, 16, 8, 16, 16, 16], vrm: "extreme", bios: ["epyc7"] },
  { id: "sm-h12ssl-nt", name: "H12SSL-NT", brand: "Supermicro", sourceUrl: `${SM}h12ssl-nt`, cost: "~830", socket: "SP3", form: "ATX", memoryType: "DDR4", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 3200, m2: 2, sata: 16, pcie: [16, 8, 16, 8, 16, 16, 16], vrm: "extreme", bios: ["epyc7"] },
  { id: "sm-h13ssl-n", name: "H13SSL-N", brand: "Supermicro", sourceUrl: `${SM}h13ssl-n`, cost: 839, socket: "SP5", form: "ATX", outlineMm: [256.5, 304.8], memorySlots: 12, maxMemoryGb: 3072, maxMemoryMHz: 6000, m2: 2, sata: 8, pcie: [16, 8, 16, 8, 16], vrm: "extreme", cpuWatts: 400, bios: ["epyc9", "epyc9005"], needs: { epyc9005: "eine Platine ab Revision 2" } },
  { id: "sm-h13ssl-nt", name: "H13SSL-NT", brand: "Supermicro", sourceUrl: `${SM}h13ssl-nt`, cost: 858, socket: "SP5", form: "ATX", outlineMm: [256.5, 304.8], memorySlots: 12, maxMemoryGb: 3072, maxMemoryMHz: 6000, m2: 2, sata: 8, pcie: [16, 8, 16, 8, 16], vrm: "extreme", cpuWatts: 400, bios: ["epyc9", "epyc9005"], needs: { epyc9005: "eine Platine ab Revision 2" } },
  { id: "sm-h14ssl-n", name: "H14SSL-N", brand: "Supermicro", sourceUrl: `${SM}h14ssl-n`, cost: 790, socket: "SP5", form: "ATX", outlineMm: [256.5, 304.8], memorySlots: 12, maxMemoryGb: 3072, maxMemoryMHz: 6400, m2: 2, sata: 8, pcie: [16, 8, 16, 8, 16], vrm: "extreme", cpuWatts: 500, bios: ["epyc9", "epyc9005"] },
  { id: "sm-h14ssl-nt", name: "H14SSL-NT", brand: "Supermicro", sourceUrl: `${SM}h14ssl-nt`, cost: "~950", socket: "SP5", form: "ATX", outlineMm: [256.5, 304.8], memorySlots: 12, maxMemoryGb: 3072, maxMemoryMHz: 6400, m2: 2, sata: 8, pcie: [16, 8, 16, 8, 16], vrm: "extreme", cpuWatts: 500, bios: ["epyc9", "epyc9005"] },
  { id: "asrock-rack-genoad8x", name: "GENOAD8X-2T", brand: "ASRock Rack", cost: "~780", socket: "SP5", form: "EATX", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 4800, m2: 2, sata: 8, pcie: [16, 16, 16], vrm: "extreme", bios: ["epyc9"] },
  { id: "gigabyte-mz33-ar0", name: "MZ33-AR0", brand: "Gigabyte", sourceUrl: `${GB}MZ33-AR0-rev-1x-3x`, cost: 1171, socket: "SP5", form: "EATX", outlineMm: [330, 305], memorySlots: 24, maxMemoryGb: 6144, maxMemoryMHz: 4800, fullMemoryMHz: 3600, m2: 1, sata: 16, pcie: [16, 16, 16, 16], vrm: "extreme", cpuWatts: 400, bios: ["epyc9"] },
  { id: "gigabyte-me03-ce0", name: "ME03-CE0", brand: "Gigabyte", sourceUrl: `${GB}ME03-CE0-rev-1x-3x`, cost: "~850", socket: "SP6", form: "ATX", outlineMm: [243.8, 304.8], memorySlots: 12, maxMemoryGb: 3072, maxMemoryMHz: 6400, fullMemoryMHz: 5200, m2: 1, sata: 12, pcie: [16, 16, 16, 16, 8, 8], vrm: "extreme", cpuWatts: 225, bios: ["epyc8004", "epyc8005"] },
  { id: "gigabyte-me03-pe0", name: "ME03-PE0", brand: "Gigabyte", sourceUrl: `${GB}ME03-PE0-rev-1x-3x`, cost: "~780", socket: "SP6", form: "ATX", outlineMm: [243.8, 304.8], memorySlots: 6, maxMemoryGb: 1536, maxMemoryMHz: 6400, m2: 1, sata: 16, pcie: [16, 16, 16, 16, 8, 8, 8], vrm: "extreme", cpuWatts: 225, bios: ["epyc8004", "epyc8005"] },
  { id: "sm-h13sae-mf", name: "H13SAE-MF", brand: "Supermicro", sourceUrl: `${SM}h13sae-mf`, cost: "~450", socket: "AM5", form: "mATX", outlineMm: [243.8, 243.8], chipset: "B650", dimm: "UDIMM", ecc: "optional", memorySlots: 4, maxMemoryGb: 192, maxMemoryMHz: 5600, m2: 2, sata: 4, pcie: [16, 8, 4], vrm: "high", cpuWatts: 170, bios: ["zen4", "zen5"] },
  { id: "gigabyte-mc12-le0", name: "MC12-LE0", brand: "Gigabyte", sourceUrl: `${GB}MC12-LE0-rev-1x`, cost: "~230", socket: "AM4", form: "mATX", outlineMm: [243.8, 243.8], chipset: "B550", memoryType: "DDR4", dimm: "UDIMM", ecc: "optional", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 3200, m2: 1, sata: 6, pcie: [16, 4], vrm: "mid", cpuWatts: 105, bios: ["zen3"] },
  { id: "sm-x13sei-f", name: "X13SEI-F", brand: "Supermicro", sourceUrl: `${SM}x13sei-f`, cost: 839, socket: "LGA4677", form: "EATX", outlineMm: [256.5, 312.4], chipset: "C741", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 5600, m2: 2, sata: 10, pcie: [16, 8, 16, 8, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon", "xeon5"], needs: { xeon5: "BIOS 2.1 oder neuer" } },
  { id: "sm-x13sei-tf", name: "X13SEI-TF", brand: "Supermicro", sourceUrl: `${SM}x13sei-tf`, cost: "~950", socket: "LGA4677", form: "EATX", outlineMm: [256.5, 312.4], chipset: "C741", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 5600, m2: 2, sata: 10, pcie: [16, 8, 16, 8, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon", "xeon5"], needs: { xeon5: "BIOS 2.1 oder neuer" } },
  { id: "sm-x13sem-f", name: "X13SEM-F", brand: "Supermicro", sourceUrl: `${SM}x13sem-f`, cost: 880, socket: "LGA4677", form: "mATX", outlineMm: [243.8, 243.8], chipset: "C741", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 5600, m2: 2, sata: 10, pcie: [16, 16, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon", "xeon5"], needs: { xeon5: "BIOS 2.1 oder neuer" } },
  { id: "sm-x13sem-tf", name: "X13SEM-TF", brand: "Supermicro", sourceUrl: `${SM}x13sem-tf`, cost: "~990", socket: "LGA4677", form: "mATX", outlineMm: [243.8, 243.8], chipset: "C741", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 5600, m2: 2, sata: 10, pcie: [16, 16, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon", "xeon5"], needs: { xeon5: "BIOS 2.1 oder neuer" } },
  { id: "gigabyte-ms03-ce0", name: "MS03-CE0", brand: "Gigabyte", sourceUrl: `${GB}MS03-CE0-rev-1x-3x`, cost: 1101, socket: "LGA4677", form: "ATX", outlineMm: [243.8, 304.8], chipset: "C741", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 5600, m2: 1, sata: 12, pcie: [16, 16, 16, 8, 8, 8, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon", "xeon5"] },
  { id: "asus-pro-ws-w790e", name: "Pro WS W790E-SAGE SE", brand: "ASUS", sourceUrl: "https://www.asus.com/motherboards-components/motherboards/workstation/pro-ws-w790e-sage-se/techspec/", cost: "~1190", socket: "LGA4677", form: "EATX", outlineMm: [330, 305], chipset: "W790", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 4800, m2: 3, sata: 8, pcie: [16, 16, 16, 16, 16, 8, 16], vrm: "extreme", bios: ["xeon-w"] },
  { id: "asrock-w790-ws", name: "W790 WS", brand: "ASRock", cost: 523, socket: "LGA4677", form: "EATX", chipset: "W790", memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 4800, m2: 3, sata: 8, pcie: [16, 16, 8], ipmi: false, vrm: "extreme", bios: ["xeon-w"] },
  { id: "sm-x14sbi-f", name: "X14SBI-F", brand: "Supermicro", sourceUrl: `${SM}x14sbi-f`, cost: "~900", socket: "LGA4710", form: "EATX", outlineMm: [266.7, 312.4], memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 6400, minMemoryMHz: 6400, m2: 2, sata: 4, pcie: [16, 8, 16, 8, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon6"], needs: { xeon6: "BIOS 1.2 oder neuer" } },
  { id: "sm-x14sbi-tf", name: "X14SBI-TF", brand: "Supermicro", sourceUrl: `${SM}x14sbi-tf`, cost: "~1000", socket: "LGA4710", form: "EATX", outlineMm: [266.7, 312.4], memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 6400, minMemoryMHz: 6400, m2: 2, sata: 4, pcie: [16, 8, 16, 8, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon6"], needs: { xeon6: "BIOS 1.2 oder neuer" } },
  { id: "sm-x14sbm-tp4f", name: "X14SBM-TP4F", brand: "Supermicro", sourceUrl: `${SM}x14sbm-tp4f`, cost: "~1150", socket: "LGA4710", form: "mATX", outlineMm: [243.8, 243.8], memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 6400, m2: 2, sata: 2, pcie: [16, 16, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon6"], needs: { xeon6: "BIOS 1.2 oder neuer" } },
  { id: "gigabyte-ms04-ce0", name: "MS04-CE0", brand: "Gigabyte", sourceUrl: `${GB}MS04-CE0-rev-1x`, cost: "~1100", socket: "LGA4710", form: "ATX", outlineMm: [243.8, 304.8], memorySlots: 8, maxMemoryGb: 2048, maxMemoryMHz: 6400, m2: 2, sata: 12, pcie: [16, 16, 16, 16, 8], vrm: "extreme", cpuWatts: 350, bios: ["xeon6"] },
  { id: "sm-x13sch-f", name: "X13SCH-F", brand: "Supermicro", sourceUrl: `${SM}x13sch-f`, cost: "~430", socket: "LGA1700", form: "mATX", outlineMm: [243.8, 243.8], chipset: "C266", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 4400, m2: 2, sata: 8, pcie: [16, 4, 4], vrm: "mid", cpuWatts: 95, bios: ["xeon-e"] },
  { id: "sm-x13sch-ln4f", name: "X13SCH-LN4F", brand: "Supermicro", sourceUrl: `${SM}x13sch-ln4f`, cost: "~470", socket: "LGA1700", form: "mATX", outlineMm: [243.8, 243.8], chipset: "C266", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 4400, m2: 2, sata: 8, pcie: [16, 4, 4], vrm: "mid", cpuWatts: 95, bios: ["xeon-e"] },
];
// Ohne eigenen Chipsatz steht dort der Sockel.
const boards = BOARDS.map(({ cost: price, ...row }) => board({ chipset: row.socket, memoryType: "DDR5", dimm: "RDIMM", ecc: "required", ipmi: true, wifi: false, ...row, ...cost(price) }));

/* ---------- Arbeitsspeicher ---------- */

const RDIMMS: [name: string, brand: string, type: MemType, sizeGb: number, sticks: number, speed: number, cas: number, price: Price][] = [
  ["32 GB DDR5-6400 ECC RDIMM", "Kingston", "DDR5", 32, 1, 6400, 52, 1381],
  ["64 GB DDR5-6400 ECC RDIMM", "Kingston", "DDR5", 64, 1, 6400, 52, "~2900"],
  ["96 GB DDR5-6400 ECC RDIMM", "Micron", "DDR5", 96, 1, 6400, 52, "~4300"],
  ["32 GB DDR5-5600 ECC RDIMM", "Kingston", "DDR5", 32, 1, 5600, 46, 1215],
  ["32 GB DDR5-5600 ECC RDIMM", "Samsung", "DDR5", 32, 1, 5600, 46, "~1215"],
  ["64 GB DDR5-5600 ECC RDIMM", "Samsung", "DDR5", 64, 1, 5600, 46, "~2600"],
  ["128 GB DDR5-5600 ECC RDIMM", "Samsung", "DDR5", 128, 1, 5600, 46, "~7350"],
  ["2×32 GB DDR5-5600 ECC RDIMM", "Micron", "DDR5", 64, 2, 5600, 46, "~2430"],
  ["4×32 GB DDR5-5600 ECC RDIMM", "SK Hynix", "DDR5", 128, 4, 5600, 46, "~4860"],
  ["32 GB DDR4-3200 ECC RDIMM", "Samsung", "DDR4", 32, 1, 3200, 22, "~600"],
  ["64 GB DDR4-3200 ECC RDIMM", "Kingston", "DDR4", 64, 1, 3200, 22, 1220],
  ["64 GB DDR4-3200 ECC RDIMM", "Micron", "DDR4", 64, 1, 3200, 22, "~1200"],
  ["4×32 GB DDR4-3200 ECC RDIMM", "SK Hynix", "DDR4", 128, 4, 3200, 22, "~2400"],
];
const rdimms = RDIMMS.map(([name, brand, type, sizeGb, sticks, speed, cas, price]) =>
  memory({ id: `mem-${slug(brand)}-${slug(name)}`, name, brand, ...cost(price), type, dimm: "RDIMM", sizeGb, sticks, speed, cas, ecc: true, heightMm: 31.25, rgb: false }));

/* ---------- Kühler ---------- */

type CoolerRow = [id: string, name: string, brand: string, sockets: Socket[], heightMm: number, tdpRating: number, price: Price, source?: string, extra?: Partial<Cooler>];
const DYNATRON = "https://www.dynatron.co/product-page/";
const NOCTUA = "https://www.noctua.at/en/products/";
const brown = { paint: "#74614a" };

// Noctua nennt keine Kühlleistung in Watt, dort ist sie geschätzt.
const COOLERS: CoolerRow[] = [
  ["air-arctic-freezer-4u-m", "Freezer 4U-M", "Arctic", ["SP3", "SP6", "LGA4677", "LGA4710"], 145, 350, 49.9, "https://www.arctic.de/Freezer-4U-M/ACFRE00133A", { ramClearanceMm: 53 }],
  ["air-arctic-freezer-4u-sp5", "Freezer 4U-SP5", "Arctic", ["SP5"], 145, 360, 64.99, "https://www.arctic.de/Freezer-4U-SP5/ACFRE00158A"],
  ["air-noctua-d9-sp6", "NH-D9 TR5-SP6 4U", "Noctua", ["SP6"], 134, 250, 114.9, `${NOCTUA}nh-d9-tr5-sp6-4u/specifications`, brown],
  ["air-noctua-u14s-sp6", "NH-U14S TR5-SP6", "Noctua", ["SP6"], 165, 300, "~130", `${NOCTUA}nh-u14s-tr5-sp6/specifications`, brown],
  ["air-noctua-d9-4677", "NH-D9 DX-4677 4U", "Noctua", ["LGA4677", "LGA4710"], 134, 250, "~120", `${NOCTUA}nh-d9-dx-4677-4u/specifications`, brown],
  ["air-noctua-dx-4677", "NH-U14S DX-4677", "Noctua", ["LGA4677"], 165, 300, 139.9, `${NOCTUA}nh-u14s-dx-4677/specifications`, { ...brown, ramClearanceMm: 32 }],
  ["air-sm-snk-p0088", "SNK-P0088AP4", "Supermicro", ["SP5"], 65, 280, "~110"],
  ["air-dynatron-a26", "A26", "Dynatron", ["SP3"], 65, 280, 44.9, `${DYNATRON}a26`],
  ["air-dynatron-a38", "A38", "Dynatron", ["SP3"], 65, 280, 48.9, `${DYNATRON}a38`],
  ["air-dynatron-a41", "A41", "Dynatron", ["SP3"], 28.6, 225, 59.9, `${DYNATRON}a41`],
  ["air-dynatron-a51", "A51", "Dynatron", ["SP6"], 27, 205, "~60", `${DYNATRON}a51`],
  ["air-dynatron-a54", "A54", "Dynatron", ["SP6"], 66, 225, "~60", `${DYNATRON}a54`],
  ["air-dynatron-a55", "A55", "Dynatron", ["SP6"], 110, 225, 53.9, `${DYNATRON}a55`],
  ["air-dynatron-j5", "J5", "Dynatron", ["SP5"], 27, 315, "~75", `${DYNATRON}j5`],
  ["air-dynatron-j10", "J10", "Dynatron", ["SP5"], 65, 460, "~75", `${DYNATRON}j10`],
  ["air-dynatron-j12", "J12", "Dynatron", ["SP5"], 105, 580, 72.9, `${DYNATRON}j12`],
  ["air-dynatron-s3", "S3", "Dynatron", ["LGA4677"], 27, 360, "~70", `${DYNATRON}s3`],
  ["air-dynatron-s5", "S5", "Dynatron", ["LGA4677"], 67, 550, "~70", `${DYNATRON}s5`],
  ["air-dynatron-s6", "S6", "Dynatron", ["LGA4677"], 106, 475, "~70", `${DYNATRON}s6`],
  ["air-dynatron-s6-4710", "S6-4710", "Dynatron", ["LGA4710"], 110, 510, 65.9, `${DYNATRON}s6-4710`],
  ["air-dynatron-a45", "A45", "Dynatron", ["AM4", "AM5"], 27.3, 145, 63.9, `${DYNATRON}a45`],
  ["air-dynatron-a47", "A47", "Dynatron", ["AM4", "AM5"], 67, 170, "~60", `${DYNATRON}a47`],
  ["air-dynatron-a49", "A49", "Dynatron", ["AM4", "AM5"], 130, 175, 69.9, `${DYNATRON}a49`],
  ["air-dynatron-q17", "Q17", "Dynatron", ["LGA1700", "LGA1851"], 27, 195, "~60", `${DYNATRON}q17`],
];
const cool = ([id, name, brand, sockets, heightMm, tdpRating, price, sourceUrl, extra]: CoolerRow) =>
  cooler({ id, name, brand, ...cost(price), kind: "air", sockets, heightMm, tdpRating, sourceUrl, ...extra });

/* ---------- Netzteile ---------- */

type PsuRow = [id: string, name: string, brand: string, watts: number, form: PsuForm, grade: Psu["efficiency"], lengthMm: number, price: Price, extra?: Partial<Psu>];
const IT_PSU = "https://www.inter-tech.de/produktdetails-";
const SM_CASE = "https://www.supermicro.com/en/products/chassis/";

const PSUS: PsuRow[] = [
  ["psu-it-u1a-500", "U1A-C20500-D", "Inter-Tech", 500, "1U", "Silver", 205, 119.9, { faceMm: [40, 100], sourceUrl: `${IT_PSU}180/ASPOWER_U1A-C20500-D_EN.html` }],
  ["psu-it-r1a-400", "R1A-KH0400", "Inter-Tech", 400, "1U", "Silver", 245, "~300", { faceMm: [41, 122], modules: 2, sourceUrl: `${IT_PSU}181/ASPOWER_R1A-KH0400_EN.html` }],
  ["psu-it-u2a-600", "U2A-B20600-S", "Inter-Tech", 600, "2U", "Standard", 225, 127.9, { faceMm: [70, 100], sourceUrl: `${IT_PSU}180/ASPOWER_U2A-B20600-S_EN.html` }],
  ["psu-it-r2a-550", "R2A-DV0550-N", "Inter-Tech", 550, "2U", "Gold", 270, 279.9, { faceMm: [84, 96.5], modules: 2, sourceUrl: `${IT_PSU}181/ASPOWER_R2A-DV0550-N_EN.html` }],
  ["psu-it-r2a-800", "R2A-DV0800-N", "Inter-Tech", 800, "2U", "Platinum", 270, 389.9, { faceMm: [84, 96.5], modules: 2, sourceUrl: `${IT_PSU}181/ASPOWER_R2A-DV0800-N_EN.html` }],
  ["psu-it-r2a-1200", "R2A-DV1200-N", "Inter-Tech", 1200, "2U", "Platinum", 270, 449.9, { faceMm: [84, 100], modules: 2, sourceUrl: `${IT_PSU}181/R2A-DV1200-N_EN.html` }],
  ["psu-gw-crps-800", "GW-CRPS-800", "Great Wall", 800, "CRPS", "Platinum", 185, "~150", { sourceUrl: `${IT_PSU}181/GW-CRPS-800_EN.html` }],
  ["psu-gw-crps-1300", "GW-CRPS-1300", "Great Wall", 1300, "CRPS", "Platinum", 185, "~220", { sourceUrl: `${IT_PSU}181/GW-CRPS-1300_EN.html` }],
  ["psu-gw-crps-2000", "GW-CRPS-2000", "Great Wall", 2000, "CRPS", "Platinum", 185, "~330", { sourceUrl: `${IT_PSU}181/GW-CRPS-2000_EN.html` }],
  ["psu-sm-1k23a", "2× PWS-1K23A-1R", "Supermicro", 1200, "Supermicro", "Titanium", 336, "~660", { faceMm: [82, 76], modules: 2, sourceUrl: `${SM_CASE}2U/826/SC826BE1C4-R1K23LPB` }],
  ["psu-sm-802a", "2× PWS-802A-1R", "Supermicro", 800, "Supermicro", "Titanium", 336, "~520", { faceMm: [82, 76], modules: 2, sourceUrl: `${SM_CASE}2U/825/SC825TQC-R802LPB` }],
  ["psu-sm-pws-920", "2× PWS-920P-SQ", "Supermicro", 920, "Supermicro", "Platinum", 336, "~380", { faceMm: [82, 76], modules: 2, sourceUrl: "https://store.supermicro.com/media/wysiwyg/productspecs/PWS-920P-SQ/PWS-920P-SQ_quick_spec.pdf" }],
];
/** Gibt es hier nur zusammen mit dem Gehäuse, deshalb nicht in der Auswahl. */
const BUNDLED: PsuRow[] = [
  ["psu-sm-504p", "2× PWS-504P-1R", "Supermicro", 500, "Supermicro", "Platinum", 320, "~300", { faceMm: [40, 110], modules: 2 }],
  ["psu-sm-407p", "2× PWS-407P-1R", "Supermicro", 400, "Supermicro", "Platinum", 220, "~260", { faceMm: [40, 110], modules: 2 }],
  ["psu-sm-505p", "PWS-505P-1H", "Supermicro", 500, "1U", "Platinum", 180, "~130", { faceMm: [40, 100] }],
  ["psu-sm-865", "PWS-865-PQ", "Supermicro", 865, "ATX", "Bronze", 185, "~150"],
];
const supply = ([id, name, brand, watts, form, efficiency, lengthMm, price, extra]: PsuRow) =>
  psu({ id, name, brand, ...cost(price), watts, form, efficiency, lengthMm, modular: form === "1U" || form === "2U" ? "non" : "full", atx3: false, ...extra });

/* ---------- Gehäuse ---------- */

const ATX: FormFactor[] = ["ATX", "mATX", "ITX"];
const EATX: FormFactor[] = ["EATX", ...ATX];
type Fans = NonNullable<CasePart["included"]>;
const inner = (size: number, count: number) => ({ size, count });
const rear = (size: number, count: number) => ({ size, count, rear: true });

type CaseRow = {
  id: string; name: string; brand: string; cost: Price; source: string; forms: FormFactor[];
  room: [cooler: number, card: number];
  bays: [big: number, small: number];
  fans: Fans; psu: PsuForm[]; psuMm?: number; psuId?: string;
  outer: [width: number, depth: number, height: number];
  kg: number; slots?: number; lowProfile?: boolean; expander?: boolean;
  /** Die Schächte liegen innen, vorn ist ein Lüftungsgitter. */
  mesh?: boolean;
  guessed?: boolean;
};
const IT = "https://www.inter-tech.de/productdetails-";

const CASES: CaseRow[] = [
  { id: "intertech-1u-1404", name: "1U-1404", brand: "Inter-Tech", cost: "~230", source: `${IT}145/1U-1404_EN.html`, forms: EATX, room: [32, 345], bays: [4, 3], fans: [inner(40, 5)], psu: ["1U"], outer: [430, 678, 44.5], kg: 7.94, slots: 1 },
  { id: "intertech-1u-10255", name: "1U-10255", brand: "Inter-Tech", cost: 97.9, source: `${IT}152/1U-10255_EN.html`, forms: ATX, room: [32, 270], bays: [3, 9], fans: [inner(40, 5)], psu: ["1U"], outer: [430, 578, 44.5], kg: 6.9, slots: 1, mesh: true },
  { id: "intertech-2u-2408", name: "2U-2408", brand: "Inter-Tech", cost: "~290", source: `${IT}144/2U-2408_EN.html`, forms: EATX, room: [65, 345], bays: [10, 3], fans: [inner(80, 4)], psu: ["2U"], outer: [430, 688, 89], kg: 10.08 },
  { id: "intertech-2u-2412", name: "2U-2412", brand: "Inter-Tech", cost: 364.9, source: `${IT}144/2U-2412_EN.html`, forms: EATX, room: [65, 345], bays: [13, 2], fans: [inner(80, 4)], psu: ["2U"], outer: [430, 680, 89], kg: 10.5 },
  { id: "intertech-2u-2098-sl", name: "2U-2098-SL", brand: "Inter-Tech", cost: 102.9, source: `${IT}151/2U_2098-SL_EN.html`, forms: ATX, room: [65, 290], bays: [5, 3], fans: [inner(80, 3)], psu: ["2U"], outer: [430, 615, 89], kg: 8.72, mesh: true },
  { id: "intertech-2u-20255", name: "2U-20255", brand: "Inter-Tech", cost: 112.9, source: `${IT}151/2U-20255_EN.html`, forms: ATX, room: [65, 280], bays: [8, 3], fans: [inner(80, 4)], psu: ["2U"], outer: [430, 588, 89], kg: 9.1, mesh: true },
  { id: "intertech-3u-3416", name: "3U-3416", brand: "Inter-Tech", cost: 424, source: `${IT}143/3U-3416_EN.html`, forms: EATX, room: [113, 345], bays: [16, 3], fans: [inner(120, 3), rear(60, 2)], psu: ["2U"], outer: [430, 688, 133.5], kg: 13.4 },
  { id: "intertech-3u-30255", name: "3U-30255", brand: "Inter-Tech", cost: 131.9, source: `${IT}150/3U-30255_EN.html`, forms: ATX, room: [113, 270], bays: [12, 14], fans: [inner(120, 4)], psu: ["ATX"], outer: [430, 588, 133.5], kg: 10.7, mesh: true },
  { id: "intertech-3u-3098-s", name: "3U-3098-S", brand: "Inter-Tech", cost: 117.9, source: `${IT}150/3U_3098-S_EN.html`, forms: ATX, room: [113, 300], bays: [5, 6], fans: [rear(60, 2)], psu: ["ATX"], outer: [430, 530, 133], kg: 9.34, mesh: true },
  { id: "intertech-4u4088", name: "4U-4088-S", brand: "Inter-Tech", cost: 81.9, source: `${IT}149/4U_4088-S_EN.html`, forms: ATX, room: [130, 275], bays: [8, 8], fans: [inner(120, 1)], psu: ["ATX"], outer: [430, 483, 178], kg: 10, mesh: true },
  { id: "intertech-4u-4098-s", name: "4U-4098-S", brand: "Inter-Tech", cost: 136.9, source: `${IT}149/4U_4098-S_EN.html`, forms: ATX, room: [130, 290], bays: [5, 6], fans: [rear(80, 2)], psu: ["ATX"], outer: [430, 520, 178], kg: 11.36, mesh: true },
  { id: "intertech-4u-4129l", name: "4U-4129L", brand: "Inter-Tech", cost: 137.9, source: `${IT}149/4U_4129L_EN.html`, forms: EATX, room: [145, 320], bays: [10, 0], fans: [inner(120, 5), rear(80, 2)], psu: ["ATX"], outer: [430, 695, 178], kg: 13.22, mesh: true },
  // Unter dem Laufwerkskäfig bleiben laut Hersteller nur 80 mm für den Kühler.
  { id: "intertech-4u-4408", name: "4U-4408", brand: "Inter-Tech", cost: 179.9, source: `${IT}142/4U-4408_EN.html`, forms: EATX, room: [155, 270], bays: [8, 0], fans: [rear(80, 2)], psu: ["ATX", "2U"], outer: [430, 520, 178], kg: 9.06 },
  { id: "intertech-4u-4410", name: "4U-4410", brand: "Inter-Tech", cost: 299.9, source: `${IT}142/4U-4410_EN.html`, forms: EATX, room: [155, 345], bays: [11, 4], fans: [inner(120, 3), rear(80, 2)], psu: ["ATX", "2U"], outer: [430, 688, 178], kg: 14.85 },
  { id: "intertech-4u-4416", name: "4U-4416", brand: "Inter-Tech", cost: 424.9, source: `${IT}142/4U-4416_EN.html`, forms: EATX, room: [155, 345], bays: [18, 8], fans: [inner(120, 3), rear(80, 2)], psu: ["ATX", "2U"], outer: [430, 688, 178], kg: 15.14 },
  { id: "intertech-4u-4424", name: "4U-4424", brand: "Inter-Tech", cost: 574.9, source: `${IT}142/4U-4424_EN.html`, forms: EATX, room: [155, 345], bays: [25, 2], fans: [inner(120, 3), rear(80, 2)], psu: ["ATX"], outer: [430, 688, 178], kg: 15.3 },
  { id: "intertech-4u-4736", name: "4U-4736", brand: "Inter-Tech", cost: "~1100", source: `${IT}142/4U-4736_EN.html`, forms: EATX, room: [60, 340], bays: [36, 2], fans: [inner(80, 7)], psu: ["2U", "CRPS"], outer: [430, 685, 176], kg: 18.43, lowProfile: true },

  // Supermicro nennt weder Kühlerhöhe noch Kartenlänge, beides ist aus Bauhöhe und Tiefe geschätzt. Gewicht ohne die beiliegenden Netzteile.
  { id: "sm-cse-514", name: "CSE-514", brand: "Supermicro", cost: "~480", source: `${SM_CASE}1U/514/SC514-R407C`, forms: ATX, room: [28, 200], bays: [0, 2], fans: [inner(40, 4)], psu: ["Supermicro"], psuMm: 220, psuId: "psu-sm-407p", outer: [437, 429, 43], kg: 7.5, slots: 1, guessed: true },
  { id: "sm-cse-813", name: "CSE-813", brand: "Supermicro", cost: "~430", source: `${SM_CASE}1U/813/SC813MFTQC-505CB`, forms: ATX, room: [28, 170], bays: [4, 0], fans: [inner(40, 4)], psu: ["1U"], psuMm: 180, psuId: "psu-sm-505p", outer: [437, 503, 43], kg: 10, slots: 1, guessed: true },
  { id: "sm-cse-815", name: "CSE-815", brand: "Supermicro", cost: "~650", source: `${SM_CASE}1U/815/SC815TQC-R504CB`, forms: EATX, room: [28, 240], bays: [4, 0], fans: [inner(40, 3)], psu: ["Supermicro"], psuMm: 320, psuId: "psu-sm-504p", outer: [437, 650, 43], kg: 12, slots: 1, guessed: true },
  { id: "sm-cse-825", name: "CSE-825", brand: "Supermicro", cost: "~900", source: `${SM_CASE}2U/825/SC825TQC-R802LPB`, forms: EATX, room: [67, 270], bays: [10, 0], fans: [inner(80, 3)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-802a", outer: [437, 647, 89], kg: 15, guessed: true },
  { id: "sm-cse-826", name: "CSE-826", brand: "Supermicro", cost: "~1490", source: `${SM_CASE}2U/826/SC826BE1C4-R1K23LPB`, forms: EATX, room: [67, 270], bays: [12, 0], fans: [inner(80, 3)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-1k23a", outer: [437, 647, 89], kg: 16.3, guessed: true, expander: true },
  { id: "sm-cse-216", name: "CSE-216", brand: "Supermicro", cost: "~1500", source: `${SM_CASE}2U/216/SC216BE1C4-R1K23LPB`, forms: EATX, room: [67, 270], bays: [0, 24], fans: [inner(80, 3)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-1k23a", outer: [437, 630, 89], kg: 17, guessed: true, expander: true },
  { id: "sm-cse-836", name: "CSE-836", brand: "Supermicro", cost: "~1450", source: `${SM_CASE}3U/836/SC836BE1C-R1K23B`, forms: EATX, room: [110, 320], bays: [16, 0], fans: [inner(80, 3), rear(80, 2)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-1k23a", outer: [437, 647, 132], kg: 14.5, guessed: true, expander: true },
  { id: "sm-cse-842", name: "CSE-842", brand: "Supermicro", cost: "~550", source: `${SM_CASE}4U/842/SC842TQC-865B`, forms: EATX, room: [140, 300], bays: [5, 0], fans: [inner(92, 1), rear(80, 2)], psu: ["ATX"], psuMm: 185, psuId: "psu-sm-865", outer: [437, 521, 178], kg: 14.5, guessed: true, mesh: true },
  { id: "sm-cse-846", name: "CSE-846", brand: "Supermicro", cost: "~1500", source: `${SM_CASE}4U/846/SC846BE1C-R1K23B`, forms: EATX, room: [140, 320], bays: [24, 0], fans: [inner(80, 3), rear(80, 2)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-1k23a", outer: [437, 660, 178], kg: 37, guessed: true, expander: true },
  { id: "sm-cse-847", name: "CSE-847", brand: "Supermicro", cost: "~1700", source: `${SM_CASE}4U/847/SC847BE1C4-R1K23LPB`, forms: EATX, room: [67, 270], bays: [36, 0], fans: [inner(80, 7)], psu: ["Supermicro"], psuMm: 336, psuId: "psu-sm-1k23a", outer: [437, 699, 178], kg: 37, lowProfile: true, guessed: true, expander: true },
];

/** Die Lüfterplätze sind ab Werk alle bestückt. */
const places = (fans: Fans) => [...new Set(fans.map((fan) => fan.size))].map((size) => (
  { size: size as CasePart["mounts"][number]["size"], spots: fans.reduce((sum, fan) => sum + (fan.size === size ? fan.count : 0), 0) }));

const cases = CASES.map(({ cost: price, source, room, bays, fans, psu: psuForm, psuMm, outer, slots = 7, mesh, ...row }) => box({
  ...row, ...cost(price), sourceUrl: source, maxCoolerMm: room[0], maxGpuMm: room[1], maxGpuSlots: slots, slotCovers: slots, radiators: [], psuForm, maxPsuMm: psuMm, drive35: bays[0], drive25: bays[1],
  included: fans, mounts: places(fans),
  style: "rack", silhouette: "rack", face: mesh ? "mesh" : "bays", outerMm: outer, volumeL: Math.round((outer[0] * outer[1] * outer[2]) / 1e6), paint: row.brand === "Inter-Tech" ? "#22262a" : "#1c1e22",
}));

/** Aus dem Katalog genommen, gespeicherte Builds finden sie weiter. */
const retired: Part[] = [
  ...BUNDLED.map(supply),
  // Mit 203 mm passen diese Einschübe in keines der Gehäuse hier.
  supply(["psu-sm-pws-1k02", "PWS-1K02A-1R", "Supermicro", 1000, "CRPS", "Platinum", 203, "~220"]),
  supply(["psu-sm-pws-1k62", "PWS-1K62A-1R", "Supermicro", 1600, "CRPS", "Titanium", 203, "~310"]),
  // Beide führt Dynatron nicht, jedenfalls nicht für diese Sockel.
  cool(["air-dynatron-l32", "L32", "Dynatron", ["SP5"], 150, 400, "~149"]),
  cool(["air-dynatron-j11", "J11", "Dynatron", ["LGA4677"], 65, 250, "~79"]),
].map((part) => ({ ...part, retired: true }));

export const SERVER_PARTS: Part[] = [...cpus, ...boards, ...rdimms, ...COOLERS.map(cool), ...PSUS.map(supply), ...cases, ...retired];
