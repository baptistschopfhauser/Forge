import { enrichCase } from "./cases";
import { enrichCpu, enrichGpu } from "./chips";
import { withSeries } from "./series";
import { BOARD_LINES } from "./board-lines";
import { BUILD_LINES } from "./build-lines";
import { CPU_LINES } from "./cpu-lines";
import { GPU_LINES } from "./gpu-lines";
import { ENTERPRISE_STORAGE } from "./enterprise-storage";
import { LIBRARY } from "./library";
import { WORKSTATIONS } from "./workstations";
import { marketPrice } from "./market";
import { MEMORY_DRIVE_LINES } from "./memory-drive-lines";
import { MORE_BRANDS } from "./more-brands";
import { MORE_EXTRAS } from "./more-extras";
import { MORE_GPUS } from "./more-gpus";
import { MORE_LOOP } from "./more-loop";
import { MORE_PLATFORMS } from "./more-platforms";
import { OLD_PARTS } from "./old-parts";
import { SERVER_PARTS } from "./server-parts";
import { whiteParts } from "./white-parts";
import type {
  CasePart,
  Cooler,
  Cpu,
  Expansion,
  Fan,
  Gpu,
  Memory,
  Motherboard,
  Part,
  Psu,
  Storage,
} from "./types";

const cpu = (part: Omit<Cpu, "category" | "watt">): Cpu => ({
  category: "cpu",
  watt: part.tdp,
  ...part,
});

const board = (part: Omit<Motherboard, "category" | "watt">): Motherboard => ({
  category: "motherboard",
  watt: part.integrated ? 15 : part.form === "ITX" ? 25 : 40,
  ...part,
});

const memory = (part: Omit<Memory, "category" | "watt">): Memory => ({
  category: "memory",
  watt: part.sticks * (part.type === "DDR5" ? 5 : 3),
  ...part,
});

const gpu = (part: Omit<Gpu, "category" | "watt">): Gpu => ({
  category: "gpu",
  watt: part.tdp,
  ...part,
});

const drive = (part: Omit<Storage, "category" | "watt">): Storage => ({
  category: "storage",
  watt: part.kind === "HDD" ? 8 : part.iface === "NVMe" ? 7 : 4,
  ...part,
});

const cooler = (part: Omit<Cooler, "category" | "watt">): Cooler => ({
  category: "cooler",
  watt: part.kind === "aio" ? 8 : 2,
  ...part,
});

const box = (part: Omit<CasePart, "category" | "watt">): CasePart => ({
  category: "case",
  watt: 0,
  ...part,
});

const psu = (part: Omit<Psu, "category" | "watt">): Psu => ({
  category: "psu",
  watt: 0,
  ...part,
});

const fan = (part: Omit<Fan, "category" | "watt">): Fan => ({
  category: "fan",
  watt: part.pack * 2,
  ...part,
});

const card = (part: Omit<Expansion, "category">): Expansion => ({
  category: "expansion",
  ...part,
});

/** Kleines Board mit verlötetem Intel N und einem SO-DIMM. */
const solderedItx = (part: Pick<Motherboard, "id" | "name" | "brand" | "price" | "sourceUrl" | "chipset" | "maxMemoryGb" | "m2" | "sata" | "pcie" | "integrated"> & Partial<Motherboard>): Motherboard => board({
  socket: "SOLDERED", form: "ITX", outlineMm: [170, 170], memoryType: "DDR5", dimm: "SO-DIMM", memorySlots: 1, maxMemoryMHz: 4800,
  ecc: "none", wifi: false, ipmi: false, vrm: "entry", bios: ["intel14"], ...part,
});
const N150 = { name: "Intel N150", tdp: 6, cores: 4, threads: 4, igpu: true, igpuTier: 5, score: 20, ecc: false, family: "intel14" } as const;
const N305 = { name: "Intel Core i3-N305", tdp: 15, cores: 8, threads: 8, igpu: true, igpuTier: 6, score: 28, ecc: false, family: "intel14" } as const;
const N355 = { ...N305, name: "Intel Core 3 N355", score: 30 } as const;

const ALL_SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200"] as const;

const CORE: Part[] = [
  cpu({ id: "amd-r5-5600", name: "Ryzen 5 5600", brand: "AMD", price: 99, socket: "AM4", tdp: 65, cores: 6, threads: 12, igpu: false, igpuTier: 0, mem: ["DDR4"], ecc: true, family: "zen3", score: 58 }),
  cpu({ id: "amd-r5-5600g", name: "Ryzen 5 5600G", brand: "AMD", price: 119, socket: "AM4", tdp: 65, cores: 6, threads: 12, igpu: true, igpuTier: 14, mem: ["DDR4"], ecc: true, family: "zen3", score: 52 }),
  cpu({ id: "amd-r5-7600", name: "Ryzen 5 7600", brand: "AMD", price: 189, socket: "AM5", tdp: 65, cores: 6, threads: 12, igpu: true, igpuTier: 11, mem: ["DDR5"], ecc: true, family: "zen4", score: 74 }),
  cpu({ id: "amd-r7-7700", name: "Ryzen 7 7700", brand: "AMD", price: 249, socket: "AM5", tdp: 65, cores: 8, threads: 16, igpu: true, igpuTier: 11, mem: ["DDR5"], ecc: true, family: "zen4", score: 80 }),
  cpu({ id: "amd-r7-7800x3d", name: "Ryzen 7 7800X3D", brand: "AMD", price: 359, socket: "AM5", tdp: 120, cores: 8, threads: 16, igpu: false, igpuTier: 0, mem: ["DDR5"], ecc: true, family: "zen4", score: 92 }),
  cpu({ id: "amd-r7-9800x3d", name: "Ryzen 7 9800X3D", brand: "AMD", price: 449, socket: "AM5", tdp: 120, cores: 8, threads: 16, igpu: true, igpuTier: 12, mem: ["DDR5"], ecc: true, family: "zen5", score: 100 }),
  cpu({ id: "amd-r9-9900x", name: "Ryzen 9 9900X", brand: "AMD", price: 399, socket: "AM5", tdp: 120, cores: 12, threads: 24, igpu: true, igpuTier: 12, mem: ["DDR5"], ecc: true, family: "zen5", score: 90 }),
  cpu({ id: "amd-r9-9950x", name: "Ryzen 9 9950X", brand: "AMD", price: 549, socket: "AM5", tdp: 170, cores: 16, threads: 32, igpu: true, igpuTier: 12, mem: ["DDR5"], ecc: true, family: "zen5", score: 94 }),
  cpu({ id: "amd-r9-9950x3d", name: "Ryzen 9 9950X3D", brand: "AMD", price: 679, socket: "AM5", tdp: 170, cores: 16, threads: 32, igpu: true, igpuTier: 12, mem: ["DDR5"], ecc: true, family: "zen5", score: 99 }),
  cpu({ id: "intel-i5-14400f", name: "Core i5-14400F", brand: "Intel", price: 155, socket: "LGA1700", tdp: 148, cores: 10, threads: 16, igpu: false, igpuTier: 0, mem: ["DDR4", "DDR5"], ecc: false, family: "intel14", score: 68 }),
  cpu({ id: "intel-i5-14600k", name: "Core i5-14600K", brand: "Intel", price: 249, socket: "LGA1700", tdp: 181, cores: 14, threads: 20, igpu: true, igpuTier: 9, mem: ["DDR4", "DDR5"], ecc: false, family: "intel14", score: 82 }),
  cpu({ id: "intel-i7-14700k", name: "Core i7-14700K", brand: "Intel", price: 369, socket: "LGA1700", tdp: 253, cores: 20, threads: 28, igpu: true, igpuTier: 10, mem: ["DDR4", "DDR5"], ecc: false, family: "intel14", score: 90 }),
  cpu({ id: "intel-u5-245k", name: "Core Ultra 5 245K", brand: "Intel", price: 289, socket: "LGA1851", tdp: 159, cores: 14, threads: 14, igpu: true, igpuTier: 15, mem: ["DDR5"], ecc: false, family: "arl", score: 80 }),
  cpu({ id: "intel-u7-265k", name: "Core Ultra 7 265K", brand: "Intel", price: 399, socket: "LGA1851", tdp: 250, cores: 20, threads: 20, igpu: true, igpuTier: 16, mem: ["DDR5"], ecc: false, family: "arl", score: 88 }),
  cpu({ id: "intel-u9-285k", name: "Core Ultra 9 285K", brand: "Intel", price: 569, socket: "LGA1851", tdp: 250, cores: 24, threads: 24, igpu: true, igpuTier: 18, mem: ["DDR5"], ecc: false, family: "arl", score: 94 }),
  cpu({ id: "intel-xeon-e2436", name: "Xeon E-2436", brand: "Intel", price: 339, socket: "LGA1700", tdp: 65, cores: 6, threads: 12, igpu: false, igpuTier: 0, mem: ["DDR5"], ecc: true, family: "intel14", score: 64 }),

  board({ id: "msi-b550-tomahawk", name: "MAG B550 Tomahawk", brand: "MSI", price: 129, socket: "AM4", form: "ATX", chipset: "B550", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 4400, ecc: "none", m2: 2, sata: 6, pcie: [16, 4, 1], wifi: false, ipmi: false, vrm: "high", bios: ["zen3"] }),
  board({ id: "gigabyte-a520m", name: "A520M K V2", brand: "Gigabyte", price: 65, socket: "AM4", form: "mATX", chipset: "A520", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 64, maxMemoryMHz: 4000, ecc: "none", m2: 1, sata: 4, pcie: [16, 1], wifi: false, ipmi: false, vrm: "entry", bios: ["zen3"] }),
  board({ id: "asrock-b550m-itx", name: "B550 Phantom Gaming-ITX/ax", brand: "ASRock", price: 159, socket: "AM4", form: "ITX", chipset: "B550", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 64, maxMemoryMHz: 4733, ecc: "none", m2: 1, sata: 4, pcie: [16], wifi: true, ipmi: false, vrm: "mid", bios: ["zen3"] }),
  board({ id: "asrock-b650m-h", name: "B650M-H/M.2+", brand: "ASRock", price: 109, socket: "AM5", form: "mATX", chipset: "B650", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 6000, ecc: "none", m2: 2, sata: 4, pcie: [16, 1], wifi: false, ipmi: false, vrm: "entry", bios: ["zen4"] }),
  board({ id: "msi-b650-tomahawk", name: "MAG B650 Tomahawk WIFI", brand: "MSI", price: 179, socket: "AM5", form: "ATX", chipset: "B650", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 192, maxMemoryMHz: 6400, ecc: "none", m2: 3, sata: 6, pcie: [16, 4, 1], wifi: true, ipmi: false, vrm: "high", bios: ["zen4"] }),
  board({ id: "gigabyte-b650i", name: "B650I AORUS Ultra", brand: "Gigabyte", price: 219, socket: "AM5", form: "ITX", chipset: "B650", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 96, maxMemoryMHz: 6400, ecc: "none", m2: 2, sata: 4, pcie: [16], wifi: true, ipmi: false, vrm: "mid", bios: ["zen4"] }),
  board({ id: "msi-b850-tomahawk", name: "MAG B850 Tomahawk WIFI", brand: "MSI", price: 229, socket: "AM5", form: "ATX", chipset: "B850", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 256, maxMemoryMHz: 7600, ecc: "none", m2: 4, sata: 4, pcie: [16, 4, 1], wifi: true, ipmi: false, vrm: "high", bios: ["zen4", "zen5"] }),
  board({ id: "asus-x870e-hero", name: "ROG Crosshair X870E Extreme", brand: "ASUS", price: 689, socket: "AM5", form: "EATX", chipset: "X870E", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 256, maxMemoryMHz: 8000, ecc: "none", m2: 5, sata: 4, pcie: [16, 16, 4], wifi: true, ipmi: false, vrm: "extreme", bios: ["zen4", "zen5"] }),
  board({ id: "asrock-b650d4u", name: "B650D4U", brand: "ASRock Rack", sourceUrl: "https://www.asrockrack.com/general/productdetail.asp?Model=B650D4U", price: 349, socket: "AM5", form: "mATX", outlineMm: [244,244], chipset: "B650E", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 192, maxMemoryMHz: 5600, ecc: "optional", m2: 2, sata: 4, pcie: [16,4,1], wifi: false, ipmi: true, vrm: "mid", bios: ["zen4"] }),
  board({ id: "asrock-h610m", name: "H610M-HDV", brand: "ASRock", price: 75, socket: "LGA1700", form: "mATX", chipset: "H610", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 64, maxMemoryMHz: 3200, ecc: "none", m2: 1, sata: 4, pcie: [16, 1], wifi: false, ipmi: false, vrm: "entry", bios: ["intel14"] }),
  board({ id: "asus-b760-d4", name: "TUF B760-PLUS D4", brand: "ASUS", price: 139, socket: "LGA1700", form: "ATX", chipset: "B760", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 5066, ecc: "none", m2: 2, sata: 4, pcie: [16, 4, 1], wifi: false, ipmi: false, vrm: "mid", bios: ["intel14"] }),
  board({ id: "gigabyte-z790-elite", name: "Z790 AORUS Elite AX", brand: "Gigabyte", price: 279, socket: "LGA1700", form: "ATX", chipset: "Z790", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 192, maxMemoryMHz: 7600, ecc: "none", m2: 4, sata: 6, pcie: [16, 16, 4, 1], wifi: true, ipmi: false, vrm: "extreme", bios: ["intel14"] }),
  board({ id: "msi-b760i", name: "MPG B760I Edge WIFI", brand: "MSI", price: 189, socket: "LGA1700", form: "ITX", chipset: "B760", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 96, maxMemoryMHz: 6800, ecc: "none", m2: 2, sata: 4, pcie: [16], wifi: true, ipmi: false, vrm: "mid", bios: ["intel14"] }),
  board({ id: "sm-x13sai", name: "X13SCL-F", brand: "Supermicro", sourceUrl: "https://www.supermicro.com/en/products/motherboard/x13scl-f", price: 339, socket: "LGA1700", form: "mATX", outlineMm: [244, 244], chipset: "C262", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 4400, ecc: "required", m2: 1, sata: 8, pcie: [8, 8, 4, 4], wifi: false, ipmi: true, vrm: "mid", bios: ["xeon-e"] }),
  board({ id: "msi-z890-tomahawk", name: "MAG Z890 Tomahawk WIFI", brand: "MSI", price: 299, socket: "LGA1851", form: "ATX", chipset: "Z890", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 256, maxMemoryMHz: 8200, ecc: "none", m2: 4, sata: 4, pcie: [16, 4, 1], wifi: true, ipmi: false, vrm: "high", bios: ["arl"] }),
  board({ id: "gigabyte-b860m", name: "B860M DS3H", brand: "Gigabyte", price: 149, socket: "LGA1851", form: "mATX", chipset: "B860", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 192, maxMemoryMHz: 6400, ecc: "none", m2: 2, sata: 4, pcie: [16, 4, 1], wifi: false, ipmi: false, vrm: "mid", bios: ["arl"] }),
  board({ id: "asus-z890i", name: "ROG Strix Z890-I", brand: "ASUS", price: 389, socket: "LGA1851", form: "ITX", chipset: "Z890", memoryType: "DDR5", dimm: "UDIMM", memorySlots: 2, maxMemoryGb: 96, maxMemoryMHz: 8000, ecc: "none", m2: 2, sata: 4, pcie: [16], wifi: true, ipmi: false, vrm: "high", bios: ["arl"] }),
  board({
    id: "asrock-n100m",
    name: "N100M",
    outlineMm: [178, 226],
    sourceUrl: "https://www.asrock.com/mb/Intel/N100M/",
    brand: "ASRock",
    price: 109,
    socket: "SOLDERED",
    form: "mATX",
    chipset: "Alder Lake-N",
    memoryType: "DDR4",
    dimm: "UDIMM",
    memorySlots: 1,
    maxMemoryGb: 32,
    maxMemoryMHz: 3200,
    ecc: "none",
    m2: 1,
    sata: 2,
    pcie: [16, 1],
    wifi: false,
    ipmi: false,
    vrm: "entry",
    bios: ["intel14"],
    integrated: { name: "Intel N100", tdp: 6, cores: 4, threads: 4, igpu: true, igpuTier: 5, score: 18, ecc: false, family: "intel14" },
  }),
  board({
    id: "cwwk-cw-nas-at-k-n305",
    name: "CW-NAS-AT-K N305",
    brand: "CWWK",
    modelNumber: "CW-NAS-AT-K",
    sourceUrl: "https://www.changwang.com/product?id=52",
    price: 219,
    socket: "SOLDERED",
    form: "ITX",
    outlineMm: [170,170],
    chipset: "Alder Lake-N",
    memoryType: "DDR5",
    dimm: "SO-DIMM",
    memorySlots: 1,
    maxMemoryGb: 48,
    maxMemoryMHz: 4800,
    ecc: "none",
    m2: 2,
    sata: 6,
    pcie: [16],
    wifi: false,
    ipmi: false,
    vrm: "entry",
    bios: ["intel14"],
    integrated: { name: "Intel Core i3-N305", tdp: 15, cores: 8, threads: 8, igpu: true, igpuTier: 6, score: 28, ecc: false, family: "intel14" },
  }),
  board({
    id: "asrock-n305itx",
    name: "N305-ITX",
    brand: "ASRock",
    price: 219,
    socket: "SOLDERED",
    form: "ITX",
    chipset: "Alder Lake-N",
    memoryType: "DDR5",
    dimm: "SO-DIMM",
    memorySlots: 1,
    maxMemoryGb: 32,
    maxMemoryMHz: 4800,
    ecc: "none",
    m2: 1,
    sata: 4,
    pcie: [4],
    wifi: false,
    ipmi: false,
    vrm: "entry",
    bios: ["intel14"],
    integrated: { name: "Intel N305", tdp: 15, cores: 8, threads: 8, igpu: true, igpuTier: 6, score: 28, ecc: false, family: "intel14" },
  }),
  solderedItx({ id: "topton-n18-n150", name: "N18 NAS N150", brand: "Topton", sourceUrl: "https://www.cnx-software.com/2025/06/26/topton-n18-nas-mini-itx-motherboard-ships-with-intel-n150-or-core-i3-n305-soc-offers-6x-sata-10gbe-2x-2-5gbe/", price: 189, chipset: "Twin Lake", maxMemoryGb: 32, m2: 2, sata: 6, pcie: [], integrated: N150 }),
  solderedItx({ id: "topton-n18-n305", name: "N18 NAS N305", brand: "Topton", sourceUrl: "https://www.cnx-software.com/2025/06/26/topton-n18-nas-mini-itx-motherboard-ships-with-intel-n150-or-core-i3-n305-soc-offers-6x-sata-10gbe-2x-2-5gbe/", price: 279, chipset: "Alder Lake-N", maxMemoryGb: 32, m2: 2, sata: 6, pcie: [], integrated: N305 }),
  solderedItx({ id: "cwwk-nas-n150-6p", name: "NAS-N150-6P 2× 10GbE", brand: "CWWK", modelNumber: "NAS-N150-6P", sourceUrl: "https://nascompares.com/review/cwwk-n150-2x10gbe-3x-nvme-6-bay-nas-motherboard-review/", price: 289, chipset: "Twin Lake", maxMemoryGb: 48, m2: 3, sata: 6, pcie: [], integrated: N150 }),
  solderedItx({ id: "cwwk-nas-n355", name: "NAS N355 2× 2.5GbE", brand: "CWWK", sourceUrl: "https://nascompares.com/?p=78019", price: 289, chipset: "Twin Lake", maxMemoryGb: 48, m2: 2, sata: 6, pcie: [4], integrated: N355 }),
  solderedItx({ id: "cwwk-m8-n150", name: "M8 N150 10GbE", brand: "CWWK", sourceUrl: "https://nascompares.com/review/cwwk-m8-n150-n355-10gbe-nas-board-combo-review-worth-200/", price: 189, chipset: "Twin Lake", maxMemoryGb: 48, m2: 2, sata: 8, pcie: [1], integrated: N150 }),
  solderedItx({ id: "cwwk-m8-n355", name: "M8 N355 10GbE", brand: "CWWK", sourceUrl: "https://nascompares.com/review/cwwk-m8-n150-n355-10gbe-nas-board-combo-review-worth-200/", price: 269, chipset: "Twin Lake", maxMemoryGb: 48, m2: 2, sata: 8, pcie: [1], integrated: N355 }),
  solderedItx({ id: "asus-n100i-d-d4", name: "Prime N100I-D D4", brand: "ASUS", sourceUrl: "https://www.asus.com/motherboards-components/motherboards/prime/prime-n100i-d-d4/techspec/", price: 119, chipset: "Alder Lake-N", memoryType: "DDR4", maxMemoryMHz: 3200, maxMemoryGb: 16, m2: 1, sata: 1, pcie: [1], integrated: { ...N150, name: "Intel N100", score: 18 } }),

  memory({ id: "ddr5-32-6000-lp", name: "Flare X5 32 GB DDR5-6000", brand: "G.Skill", price: 109, type: "DDR5", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 6000, cas: 30, ecc: false, heightMm: 33, rgb: false }),
  memory({ id: "ddr5-32-6000", name: "Fury Beast 32 GB DDR5-6000", brand: "Kingston", price: 99, type: "DDR5", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 6000, cas: 30, ecc: false, heightMm: 40, rgb: false }),
  memory({ id: "ddr5-32-6000-rgb", name: "Trident Z5 RGB 32 GB DDR5-6000", brand: "G.Skill", price: 129, type: "DDR5", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 6000, cas: 30, ecc: false, heightMm: 44, rgb: true }),
  memory({ id: "ddr5-32-ultra-lp", name: "ValueRAM 32 GB DDR5-5200 flach", brand: "Kingston", price: 95, type: "DDR5", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 5200, cas: 40, ecc: false, heightMm: 31, rgb: false }),
  memory({ id: "ddr5-64-6400", name: "Ripjaws S5 64 GB DDR5-6400", brand: "G.Skill", price: 219, type: "DDR5", dimm: "UDIMM", sizeGb: 64, sticks: 2, speed: 6400, cas: 32, ecc: false, heightMm: 40, rgb: false }),
  memory({ id: "ddr5-96-6400", name: "Trident Z5 RGB 96 GB DDR5-6400", brand: "G.Skill", price: 369, type: "DDR5", dimm: "UDIMM", sizeGb: 96, sticks: 2, speed: 6400, cas: 32, ecc: false, heightMm: 44, rgb: true }),
  memory({ id: "ddr5-128-5600", name: "Fury Beast 128 GB DDR5-5600", brand: "Kingston", price: 429, type: "DDR5", dimm: "UDIMM", sizeGb: 128, sticks: 4, speed: 5600, cas: 40, ecc: false, heightMm: 40, rgb: false }),
  memory({ id: "ddr5-32-ecc", name: "ECC UDIMM 32 GB DDR5-4800", brand: "Kingston", price: 149, type: "DDR5", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 4800, cas: 40, ecc: true, heightMm: 32, rgb: false }),
  memory({ id: "ddr5-64-ecc", name: "ECC UDIMM 64 GB DDR5-5600", brand: "Kingston", price: 279, type: "DDR5", dimm: "UDIMM", sizeGb: 64, sticks: 2, speed: 5600, cas: 46, ecc: true, heightMm: 32, rgb: false }),
  memory({ id: "ddr5-so-16", name: "SO-DIMM 16 GB DDR5-4800", brand: "Crucial", price: 45, type: "DDR5", dimm: "SO-DIMM", sizeGb: 16, sticks: 1, speed: 4800, cas: 40, ecc: false, heightMm: 30, rgb: false }),
  memory({ id: "kingston-kvr48s40bd8", name: "ValueRAM DDR5-4800 SO-DIMM 32 GB", brand: "Kingston", modelNumber: "KVR48S40BD8-32", sourceUrl: "https://www.kingston.com/datasheets/KVR48S40BD8-32.pdf", price: 89, type: "DDR5", dimm: "SO-DIMM", sizeGb: 32, sticks: 1, speed: 4800, cas: 40, ecc: false, heightMm: 30, rgb: false }),
  memory({ id: "ddr5-so-32", name: "SO-DIMM 32 GB DDR5-4800", brand: "Crucial", price: 89, type: "DDR5", dimm: "SO-DIMM", sizeGb: 32, sticks: 1, speed: 4800, cas: 40, ecc: false, heightMm: 30, rgb: false }),
  memory({ id: "ddr4-16-3200", name: "Fury Beast 16 GB DDR4-3200", brand: "Kingston", price: 35, type: "DDR4", dimm: "UDIMM", sizeGb: 16, sticks: 2, speed: 3200, cas: 16, ecc: false, heightMm: 34, rgb: false }),
  memory({ id: "ddr4-32-3600", name: "Ripjaws V 32 GB DDR4-3600", brand: "G.Skill", price: 64, type: "DDR4", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 3600, cas: 18, ecc: false, heightMm: 40, rgb: false }),
  memory({ id: "ddr4-32-lp", name: "Vengeance LPX 32 GB DDR4-3200", brand: "Corsair", price: 62, type: "DDR4", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 3200, cas: 16, ecc: false, heightMm: 31, rgb: false }),
  memory({ id: "ddr4-64-3200", name: "Fury Beast 64 GB DDR4-3200", brand: "Kingston", price: 119, type: "DDR4", dimm: "UDIMM", sizeGb: 64, sticks: 2, speed: 3200, cas: 16, ecc: false, heightMm: 40, rgb: false }),
  memory({ id: "ddr4-32-ecc", name: "ECC UDIMM 32 GB DDR4-3200", brand: "Kingston", price: 99, type: "DDR4", dimm: "UDIMM", sizeGb: 32, sticks: 2, speed: 3200, cas: 22, ecc: true, heightMm: 32, rgb: false }),
  memory({ id: "ddr4-so-16", name: "SO-DIMM 16 GB DDR4-3200", brand: "Crucial", price: 29, type: "DDR4", dimm: "SO-DIMM", sizeGb: 16, sticks: 1, speed: 3200, cas: 22, ecc: false, heightMm: 30, rgb: false }),
  memory({ id: "ddr4-so-32", name: "SO-DIMM 32 GB DDR4-3200", brand: "Crucial", price: 69, type: "DDR4", dimm: "SO-DIMM", sizeGb: 32, sticks: 1, speed: 3200, cas: 22, ecc: false, heightMm: 30, rgb: false }),

  gpu({ id: "rx-6600", name: "Radeon RX 6600", brand: "Sapphire", price: 209, chip: "Navi 23", lengthMm: 200, slots: 2, tdp: 132, vram: 8, needsAtx3: false, pcie: 16, tier: 30 }),
  gpu({ id: "arc-b580", name: "Arc B580", brand: "Intel", price: 269, chip: "BMG-G21", lengthMm: 272, slots: 2, tdp: 190, vram: 12, needsAtx3: false, pcie: 16, tier: 42 }),
  gpu({ id: "rtx-5060", name: "GeForce RTX 5060", brand: "NVIDIA", price: 319, chip: "GB206", lengthMm: 242, slots: 2, tdp: 145, vram: 8, needsAtx3: false, pcie: 16, tier: 46 }),
  gpu({ id: "rtx-5060-lp", name: "RTX 5060 Low Profile", brand: "NVIDIA", price: 349, chip: "GB206", lengthMm: 182, slots: 2, tdp: 145, vram: 8, needsAtx3: false, pcie: 8, tier: 45 }),
  gpu({ id: "rx-9060xt", name: "Radeon RX 9060 XT 16 GB", brand: "Sapphire", price: 369, chip: "Navi 44", lengthMm: 270, slots: 2.2, tdp: 160, vram: 16, needsAtx3: false, pcie: 16, tier: 52 }),
  gpu({ id: "rtx-5070", name: "GeForce RTX 5070", brand: "NVIDIA", price: 589, chip: "GB205", lengthMm: 304, slots: 2.5, tdp: 250, vram: 12, needsAtx3: true, pcie: 16, tier: 64 }),
  gpu({ id: "rx-9070", name: "Radeon RX 9070", brand: "Sapphire", price: 569, chip: "Navi 48", lengthMm: 310, slots: 2.5, tdp: 220, vram: 16, needsAtx3: false, pcie: 16, tier: 66 }),
  gpu({ id: "rx-9070xt", name: "Radeon RX 9070 XT", brand: "Sapphire", price: 699, chip: "Navi 48", lengthMm: 332, slots: 3, tdp: 304, vram: 16, needsAtx3: false, pcie: 16, tier: 74 }),
  gpu({ id: "rtx-5070ti", name: "GeForce RTX 5070 Ti", brand: "NVIDIA", price: 849, chip: "GB203", lengthMm: 330, slots: 3, tdp: 300, vram: 16, needsAtx3: true, pcie: 16, tier: 78 }),
  gpu({ id: "nvidia-rtx-5070-fe", name: "GeForce RTX 5070 Founders Edition", brand: "NVIDIA", modelNumber: "RTX 5070 Founders Edition", sourceUrl: "https://www.nvidia.com/en-eu/geforce/news/small-form-factor-sff-ready/", price: 589, chip: "GB205", lengthMm: 242, slots: 2, tdp: 250, vram: 12, needsAtx3: true, pcie: 16, tier: 64 }),
  gpu({ id: "nvidia-rtx-5090-fe", name: "GeForce RTX 5090 Founders Edition", brand: "NVIDIA", modelNumber: "RTX 5090 Founders Edition", sourceUrl: "https://www.nvidia.com/en-eu/geforce/news/small-form-factor-sff-ready/", price: 2340, chip: "GB202", lengthMm: 304, slots: 2, tdp: 575, vram: 32, needsAtx3: true, pcie: 16, tier: 100 }),
  gpu({ id: "nvidia-rtx-5080-fe", name: "GeForce RTX 5080 Founders Edition", brand: "NVIDIA", modelNumber: "RTX 5080 Founders Edition", sourceUrl: "https://www.nvidia.com/en-gb/geforce/graphics-cards/50-series/rtx-5080/", price: 1190, chip: "GB203", lengthMm: 304, slots: 2, tdp: 360, vram: 16, needsAtx3: true, pcie: 16, tier: 88 }),
  gpu({ id: "rtx-5080", name: "GeForce RTX 5080", brand: "NVIDIA", price: 1190, chip: "GB203", lengthMm: 342, slots: 3, tdp: 360, vram: 16, needsAtx3: true, pcie: 16, tier: 88 }),
  gpu({ id: "rtx-5090", name: "GeForce RTX 5090", brand: "NVIDIA", price: 2340, chip: "GB202", lengthMm: 358, slots: 3.5, tdp: 575, vram: 32, needsAtx3: true, pcie: 16, tier: 100 }),
  gpu({ id: "rtx-pro4000", name: "RTX 4000 Ada", brand: "NVIDIA", sourceUrl: "https://www.nvidia.com/en-gb/products/workstations/rtx-4000/", price: 1380, chip: "AD104", lengthMm: 241.3, slots: 1, tdp: 130, vram: 20, needsAtx3: false, pcie: 16, tier: 58 }),

  drive({ id: "wd-sn7100-1", name: "Black SN7100 1 TB", brand: "WD", price: 72, iface: "NVMe", form: "M.2", capacityGb: 1000, kind: "SSD", seqRead: 7000 }),
  drive({ id: "samsung-990pro-1", name: "990 PRO 1 TB", brand: "Samsung", price: 95, iface: "NVMe", form: "M.2", capacityGb: 1000, kind: "SSD", seqRead: 7450 }),
  drive({ id: "samsung-990evo-2", name: "990 EVO 2 TB", brand: "Samsung", price: 129, iface: "NVMe", form: "M.2", capacityGb: 2000, kind: "SSD", seqRead: 5000 }),
  drive({ id: "samsung-990pro-hs-1", name: "990 PRO 1 TB mit Kühlkörper", brand: "Samsung", modelNumber: "MZ-V9P1T0CW", price: 109, iface: "NVMe", form: "M.2", capacityGb: 1000, kind: "SSD", seqRead: 7450 }),
  drive({ id: "samsung-990pro-hs-2", name: "990 PRO 2 TB mit Kühlkörper", brand: "Samsung", modelNumber: "MZ-V9P2T0CW", price: 179, iface: "NVMe", form: "M.2", capacityGb: 2000, kind: "SSD", seqRead: 7450 }),
  drive({ id: "samsung-990pro-hs-4", name: "990 PRO 4 TB mit Kühlkörper", brand: "Samsung", modelNumber: "MZ-V9P4T0CW", price: 309, iface: "NVMe", form: "M.2", capacityGb: 4000, kind: "SSD", seqRead: 7450 }),
  drive({ id: "samsung-990pro-2", name: "990 PRO 2 TB", brand: "Samsung", price: 159, iface: "NVMe", form: "M.2", capacityGb: 2000, kind: "SSD", seqRead: 7450 }),
  drive({ id: "crucial-t500-2", name: "T500 2 TB", brand: "Crucial", price: 145, iface: "NVMe", form: "M.2", capacityGb: 2000, kind: "SSD", seqRead: 7400 }),
  drive({ id: "wd-sn850x-4", name: "Black SN850X 4 TB", brand: "WD", price: 319, iface: "NVMe", form: "M.2", capacityGb: 4000, kind: "SSD", seqRead: 7300 }),
  drive({ id: "samsung-870-1", name: "870 EVO 1 TB", brand: "Samsung", price: 79, iface: "SATA", form: "2.5", capacityGb: 1000, kind: "SSD", seqRead: 560 }),
  drive({ id: "mx500-2", name: "MX500 2 TB", brand: "Crucial", price: 128, iface: "SATA", form: "2.5", capacityGb: 2000, kind: "SSD", seqRead: 560 }),
  drive({ id: "wd-red-4", name: "Red Plus 4 TB", brand: "WD", price: 98, iface: "SATA", form: "3.5", capacityGb: 4000, kind: "HDD", seqRead: 180 }),
  drive({ id: "seagate-iron-8", name: "IronWolf 8 TB", brand: "Seagate", modelNumber: "ST8000VN004", sourceUrl: "https://www.seagate.com/files/www-content/product-content/ironwolf/en-us/docs/100844482f.pdf", price: 169, iface: "SATA", form: "3.5", capacityGb: 8000, kind: "HDD", seqRead: 210 }),
  drive({ id: "seagate-iron-16", name: "IronWolf 16 TB", brand: "Seagate", price: 319, iface: "SATA", form: "3.5", capacityGb: 16000, kind: "HDD", seqRead: 250 }),
  drive({ id: "hdd-st30000nt011", name: "IronWolf Pro 30 TB", brand: "Seagate", modelNumber: "ST30000NT011", sourceUrl: "https://preisvergleich.heise.de/seagate-ironwolf-pro-nas-hdd-rescue-30tb-st30000nt011-a3539542.html", price: 1329, priceBasis: "beleg", iface: "SATA", form: "3.5", capacityGb: 30000, kind: "HDD", seqRead: 275 }),
  drive({ id: "hdd-st30000nm004k", name: "Exos M 30 TB", brand: "Seagate", modelNumber: "ST30000NM004K", sourceUrl: "https://preisvergleich.heise.de/seagate-exos-m-30tb-st30000nm004k-a3539562.html", price: 1641, priceBasis: "beleg", iface: "SATA", form: "3.5", capacityGb: 30000, kind: "HDD", seqRead: 275 }),
  drive({ id: "toshiba-mg-22", name: "MG10 22 TB", brand: "Toshiba", price: 469, iface: "SATA", form: "3.5", capacityGb: 22000, kind: "HDD", seqRead: 280 }),

  cooler({ id: "deepcool-am4", name: "Gammaxx 400", brand: "Deepcool", price: 22, kind: "air", sockets: ["AM4"], heightMm: 155, ramClearanceMm: 36, tdpRating: 150 }),
  cooler({ id: "ak400", name: "AK400", brand: "Deepcool", price: 32, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 155, ramClearanceMm: 40, tdpRating: 180 }),
  cooler({ id: "peerless", name: "Peerless Assassin 120", brand: "Thermalright", price: 42, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 157, ramClearanceMm: 45, tdpRating: 230 }),
  cooler({ id: "phantom", name: "Phantom Spirit 120", brand: "Thermalright", price: 48, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 154, ramClearanceMm: 44, tdpRating: 240 }),
  cooler({ id: "nh-d15", name: "NH-D15", brand: "Noctua", price: 109, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 165, ramClearanceMm: 32, tdpRating: 250 }),
  cooler({ id: "nh-l9i-115x", name: "NH-L9i", brand: "Noctua", sourceUrl: "https://www.noctua.at/en/products/nh-l9i/specifications", price: 49, kind: "air", sockets: ["LGA1200"], heightMm: 37, tdpRating: 65 }),
  cooler({ id: "nh-l9a", name: "NH-L9a-AM4", brand: "Noctua", price: 49, kind: "air", sockets: ["AM4", "AM5"], heightMm: 37, tdpRating: 65 }),
  cooler({ id: "nh-l12s", name: "NH-L12S", brand: "Noctua", price: 79, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 70, ramClearanceMm: 36, tdpRating: 120 }),
  cooler({ id: "axp90", name: "AXP90-X47", brand: "Thermalright", price: 28, kind: "air", sockets: [...ALL_SOCKETS], heightMm: 47, tdpRating: 95 }),
  cooler({ id: "lf3-240", name: "Liquid Freezer III 240", brand: "Arctic", price: 79, kind: "aio", sockets: [...ALL_SOCKETS], radiatorMm: 240, tdpRating: 250 }),
  cooler({ id: "lf3-280", name: "Liquid Freezer III 280", brand: "Arctic", price: 89, kind: "aio", sockets: [...ALL_SOCKETS], radiatorMm: 280, tdpRating: 270 }),
  cooler({ id: "lf3-360", name: "Liquid Freezer III 360", brand: "Arctic", price: 99, kind: "aio", sockets: [...ALL_SOCKETS], radiatorMm: 360, tdpRating: 300 }),
  cooler({ id: "aio-120", name: "MasterLiquid 120", brand: "Cooler Master", price: 49, kind: "aio", sockets: [...ALL_SOCKETS], radiatorMm: 120, tdpRating: 160 }),

  box({ id: "fractal-north", name: "North", brand: "Fractal", sourceUrl: "https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/", outerMm: [215, 447, 469], price: 149, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 355, maxGpuSlots: 3.5, maxCoolerMm: 170, radiators: [120, 140, 240, 280, 360], psuForm: ["ATX"], maxPsuMm: 250, drive35: 2, drive25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "silent", volumeL: 45, silhouette: "tower", face: "wood", paint: "#343a40" }),
  box({ id: "nzxt-h5", name: "H5 Flow", brand: "NZXT", price: 109, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 365, maxGpuSlots: 3.5, maxCoolerMm: 165, radiators: [120, 240, 360], psuForm: ["ATX"], maxPsuMm: 200, drive35: 2, drive25: 2, mounts: [{ size: 120, spots: 4 }], style: "gaming", volumeL: 47, silhouette: "tower", face: "mesh", paint: "#f7f7f5" }),
  box({ id: "corsair-4000d", name: "4000D Airflow", brand: "Corsair", price: 99, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 360, maxGpuSlots: 3.5, maxCoolerMm: 170, radiators: [120, 140, 240, 280, 360], psuForm: ["ATX"], maxPsuMm: 220, drive35: 2, drive25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "gaming", volumeL: 48, silhouette: "tower", face: "mesh", paint: "#1c1e22" }),
  box({ id: "lianli-o11", name: "O11 Dynamic EVO", brand: "Lian Li", price: 169, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 420, maxGpuSlots: 4, maxCoolerMm: 167, radiators: [120, 240, 280, 360], psuForm: ["ATX"], maxPsuMm: 220, drive35: 2, drive25: 4, mounts: [{ size: 120, spots: 10 }, { size: 140, spots: 3 }], style: "gaming", volumeL: 56, silhouette: "dual", face: "glass", paint: "#111214" }),
  box({ id: "phanteks-enthoo", name: "Enthoo Pro 2", brand: "Phanteks", price: 189, forms: ["EATX", "ATX", "mATX", "ITX"], maxGpuMm: 490, maxGpuSlots: 4, maxCoolerMm: 195, radiators: [120, 140, 240, 280, 360, 420], psuForm: ["ATX"], maxPsuMm: 240, drive35: 6, drive25: 4, mounts: [{ size: 120, spots: 4 }, { size: 140, spots: 4 }], style: "workstation", volumeL: 67, silhouette: "tower", face: "mesh", paint: "#1c1e22" }),
  box({ id: "define-7xl", name: "Define 7 XL Black Solid", brand: "Fractal", sourceUrl: "https://www.fractal-design.com/products/cases/define-series/define-7-xl/define-7-xl-black-solid/", outerMm: [240,604,566], price: 219, forms: ["EATX", "ATX", "mATX", "ITX"], maxGpuMm: 480, maxGpuSlots: 4, maxCoolerMm: 185, radiators: [120, 140, 240, 280, 360, 420], psuForm: ["ATX"], maxPsuMm: 220, drive35: 8, drive25: 4, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 3 }], style: "workstation", volumeL: 72, silhouette: "tower", face: "solid", paint: "#2a2e32" }),
  box({ id: "nr200p", name: "NR200P", brand: "Cooler Master", price: 99, forms: ["ITX"], maxGpuMm: 330, maxGpuSlots: 3, maxCoolerMm: 155, radiators: [120, 240, 280], psuForm: ["SFX", "SFX-L"], maxPsuMm: 130, drive35: 0, drive25: 3, mounts: [{ size: 120, spots: 4 }], style: "sff", volumeL: 18, silhouette: "tower", face: "mesh", paint: "#1c1e22" }),
  box({ id: "fractal-terra", name: "Terra Graphite", brand: "Fractal", sourceUrl: "https://www.fractal-design.com/products/cases/terra-series/terra/terra-graphite/", outerMm: [153,343,218], trim: "wood", price: 179, forms: ["ITX"], maxGpuMm: 322, maxGpuSlots: 3, maxCoolerMm: 77, radiators: [], psuForm: ["SFX", "SFX-L"], maxPsuMm: 130, drive35: 0, drive25: 2, mounts: [{ size: 120, spots: 1 }], style: "sff", volumeL: 10.4, silhouette: "sandwich", face: "solid", paint: "#343637" }),
  box({ id: "a4-h2o", name: "A4-H2O", brand: "Lian Li", price: 149, forms: ["ITX"], maxGpuMm: 322, maxGpuSlots: 3, maxCoolerMm: 55, radiators: [240], psuForm: ["SFX"], maxPsuMm: 100, drive35: 0, drive25: 1, mounts: [{ size: 120, spots: 2 }], style: "sff", volumeL: 11, silhouette: "sandwich", face: "mesh", paint: "#d5dae0" }),
  box({ id: "corsair-2000d", name: "2000D Airflow", brand: "Corsair", price: 149, forms: ["ITX"], maxGpuMm: 365, maxGpuSlots: 3.5, maxCoolerMm: 90, radiators: [240, 280, 360], psuForm: ["SFX", "SFX-L"], maxPsuMm: 130, drive35: 0, drive25: 2, mounts: [{ size: 120, spots: 8 }], style: "sff", volumeL: 25, silhouette: "column", face: "mesh", outerMm: [200, 271, 458], paint: "#1c1e22" }),
  box({ id: "fractal-ridge", name: "Ridge", brand: "Fractal", price: 139, forms: ["ITX"], maxGpuMm: 335, maxGpuSlots: 2.7, maxCoolerMm: 70, radiators: [120, 240], psuForm: ["SFX"], maxPsuMm: 130, drive35: 0, drive25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "htpc", volumeL: 13, silhouette: "console", face: "solid", outerMm: [375, 355, 110], paint: "#2c3238" }),
  box({ id: "node202", name: "Node 202", brand: "Fractal", price: 89, forms: ["ITX"], maxGpuMm: 310, maxGpuSlots: 2, maxCoolerMm: 56, radiators: [], psuForm: ["SFX"], maxPsuMm: 130, drive35: 0, drive25: 2, mounts: [{ size: 120, spots: 2 }], style: "htpc", volumeL: 10, silhouette: "console", face: "solid", paint: "#2c3238" }),
  box({ id: "jonsbo-n2", name: "N2 White", brand: "Jonsbo", price: 159, forms: ["ITX"], maxGpuMm: 197, maxGpuSlots: 1, maxCoolerMm: 65, radiators: [], psuForm: ["SFX"], maxPsuMm: 150, drive35: 5, drive25: 1, mounts: [{ size: 120, spots: 1 }], style: "nas", volumeL: 12, silhouette: "nas", face: "bays", outerMm: [222.5, 222.5, 224], paint: "#c5c9ce" }),
  box({ id: "jonsbo-n2-black", name: "N2 Black", brand: "Jonsbo", price: 159, forms: ["ITX"], maxGpuMm: 197, maxGpuSlots: 1, maxCoolerMm: 65, radiators: [], psuForm: ["SFX"], maxPsuMm: 150, drive35: 5, drive25: 1, mounts: [{ size: 120, spots: 1 }], style: "nas", volumeL: 12, silhouette: "nas", face: "bays", outerMm: [222.5, 222.5, 224], paint: "#202930" }),
  box({ id: "node804", name: "Node 804", brand: "Fractal", price: 119, forms: ["mATX", "ITX"], maxGpuMm: 320, maxGpuSlots: 3.5, maxCoolerMm: 160, radiators: [120, 240], psuForm: ["ATX"], maxPsuMm: 180, drive35: 8, drive25: 4, mounts: [{ size: 120, spots: 4 }], style: "nas", volumeL: 40.3, silhouette: "nas", face: "mesh", outerMm: [344, 389, 307], paint: "#2c3238" }),
  box({ id: "cs380", name: "CS380", brand: "Silverstone", price: 209, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 360, maxGpuSlots: 3.5, maxCoolerMm: 165, radiators: [120, 240, 280], psuForm: ["ATX"], maxPsuMm: 200, drive35: 8, drive25: 2, mounts: [{ size: 120, spots: 4 }], style: "nas", volumeL: 45, silhouette: "tower", face: "bays", outerMm: [215, 487, 426], paint: "#1c1e22" }),
  box({ id: "core-p3", name: "Core P3", brand: "Thermaltake", price: 139, forms: ["ATX", "mATX", "ITX"], maxGpuMm: 450, maxGpuSlots: 4, maxCoolerMm: 180, radiators: [120, 240, 280, 360], psuForm: ["ATX"], maxPsuMm: 220, drive35: 2, drive25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "open", volumeL: 40, silhouette: "open", face: "mesh", paint: "#1a1a1a" }),

  psu({ id: "cm-v550-sfx-gold", name: "V550 SFX Gold", brand: "Cooler Master", modelNumber: "MPY-5501-SFHAGV", sourceUrl: "https://www.coolermaster.com/en-global/products/v550-sfx-gold.html", price: 99, watts: 550, form: "SFX", lengthMm: 100, efficiency: "Gold", modular: "full", atx3: false }),
  psu({ id: "cm-450-sfx", name: "V450 SFX", brand: "Cooler Master", price: 59, watts: 450, form: "SFX", lengthMm: 100, efficiency: "Bronze", modular: "non", atx3: false }),
  psu({ id: "sf750", name: "SF750", brand: "Corsair", price: 159, watts: 750, form: "SFX", lengthMm: 100, efficiency: "Gold", modular: "full", atx3: true }),
  psu({ id: "sx700", name: "SX700-PT", brand: "Silverstone", price: 129, watts: 700, form: "SFX", lengthMm: 100, efficiency: "Platinum", modular: "full", atx3: true }),
  psu({ id: "pure650", name: "Pure Power 12 M 650W", brand: "be quiet!", price: 89, watts: 650, form: "ATX", lengthMm: 140, efficiency: "Gold", modular: "full", atx3: false }),
  psu({ id: "focus550", name: "Focus GX-550", brand: "Seasonic", price: 79, watts: 550, form: "ATX", lengthMm: 140, efficiency: "Gold", modular: "full", atx3: false }),
  psu({ id: "rm750", name: "RM750x", brand: "Corsair", price: 119, watts: 750, form: "ATX", lengthMm: 160, efficiency: "Gold", modular: "full", atx3: true }),
  psu({ id: "gx850", name: "Focus GX-850", brand: "Seasonic", price: 139, watts: 850, form: "ATX", lengthMm: 160, efficiency: "Gold", modular: "full", atx3: true }),
  psu({ id: "rm1000", name: "RM1000x", brand: "Corsair", price: 189, watts: 1000, form: "ATX", lengthMm: 180, efficiency: "Gold", modular: "full", atx3: true }),
  psu({ id: "px1200", name: "Prime PX-1200", brand: "Seasonic", price: 259, watts: 1200, form: "ATX", lengthMm: 180, efficiency: "Platinum", modular: "full", atx3: true }),
  psu({ id: "pp1600", name: "Dark Power 13 1600W", brand: "be quiet!", price: 399, watts: 1600, form: "ATX", lengthMm: 200, efficiency: "Titanium", modular: "full", atx3: true }),

  fan({ id: "p12-3", name: "P12 PWM 120 (3×)", brand: "Arctic", price: 16, size: 120, pack: 3, rpm: 1800, rgb: false }),
  fan({ id: "p12-1", name: "P12 PWM 120", brand: "Arctic", price: 8, size: 120, pack: 1, rpm: 1800, rgb: false }),
  fan({ id: "p14-2", name: "P14 PWM 140 (2×)", brand: "Arctic", price: 18, size: 140, pack: 2, rpm: 1700, rgb: false }),
  fan({ id: "a12", name: "NF-A12x25", brand: "Noctua", price: 32, size: 120, pack: 1, rpm: 2000, rgb: false }),
  fan({ id: "a14", name: "NF-A14", brand: "Noctua", price: 28, size: 140, pack: 1, rpm: 1500, rgb: false }),
  fan({ id: "ql120-3", name: "iCUE QL120 (3×)", brand: "Corsair", price: 89, size: 120, pack: 3, rpm: 1500, rgb: true }),
  fan({ id: "sw4-140", name: "Silent Wings 4 140 (2×)", brand: "be quiet!", price: 42, size: 140, pack: 2, rpm: 1600, rgb: false }),

  card({ id: "hba-9300", name: "9300-8i", brand: "Broadcom", price: 85, watt: 12, kind: "hba", pcie: 8, extraSata: 8, ports: "8× SATA über SAS" }),
  card({ id: "nic-x550", name: "X550-T2", brand: "Intel", price: 99, watt: 8, kind: "nic", pcie: 4, extraSata: 0, ports: "2× 10GbE" }),
  card({ id: "nic-i226", name: "2.5GbE Karte", brand: "Intel", price: 29, watt: 3, kind: "nic", pcie: 1, extraSata: 0, ports: "1× 2.5GbE" }),
  card({ id: "nic-tplink-tx401", name: "TX401", brand: "TP-Link", sourceUrl: "https://www.tp-link.com/de/home-networking/pci-adapter/tx401/", price: 89, watt: 6, kind: "nic", pcie: 4, extraSata: 0, ports: "1× 10GBASE-T" }),
  card({ id: "nic-asus-xg-c100c", name: "XG-C100C", brand: "ASUS", sourceUrl: "https://www.asus.com/networking-iot-servers/wired-networking/all-series/xg-c100c/", price: 99, watt: 6, kind: "nic", pcie: 4, extraSata: 0, ports: "1× 10GBASE-T" }),
  card({ id: "nic-rtl8127", name: "RTL8127 10GbE-Karte", brand: "Realtek", sourceUrl: "https://www.cnx-software.com/2025/09/05/buy-realtek-rtl8127-10gbe-pcie-cards-and-m2-modules/", price: 59, watt: 2, kind: "nic", pcie: 1, extraSata: 0, ports: "1× 10GBASE-T" }),
  card({ id: "sata-startech-asm1166", name: "6-Port-SATA ASM1166", brand: "StarTech", modelNumber: "6P6G-PCIE-SATA-CARD", sourceUrl: "https://www.farnell.com/datasheets/3623063.pdf", price: 79, watt: 4, kind: "hba", pcie: 4, extraSata: 6, ports: "6× SATA" }),
  card({ id: "capture-4k", name: "Capture 4K Pro", brand: "Elgato", price: 189, watt: 8, kind: "capture", pcie: 4, extraSata: 0, ports: "HDMI 2.0 In/Out" }),
];

function enrich(part: Part): Part {
  if (part.category === "cpu") return enrichCpu(part);
  if (part.category === "gpu") return enrichGpu(part);
  if (part.category === "case") return enrichCase(part);
  if (part.category === "cooler") {
    const sockets = [...part.sockets];
    // Gleiche Lochung: LGA115x wie LGA1200, Threadripper wie der jeweilige EPYC, X99 wie X299.
    if (sockets.includes("LGA1200")) sockets.push("LGA1151", "LGA1150", "LGA1155");
    if (sockets.includes("SP6")) sockets.push("sTR5");
    if (sockets.includes("SP3")) sockets.push("sTRX4", "TR4");
    // Diese beiden legen den Rahmen für LGA2066 allen Kühlern für LGA1200 bei.
    if (sockets.includes("LGA1200") && /Noctua|be quiet!/.test(part.brand)) sockets.push("LGA2066");
    if (sockets.includes("LGA2066")) sockets.push("LGA2011-3");
    return { ...part, sockets };
  }
  // Diese Boards starten auch die Vorgängergeneration.
  if (part.category === "motherboard" && part.bios.includes("zen3") && !part.bios.includes("zen2")) return { ...part, bios: ["zen2", ...part.bios] };
  return part;
}

/** Dieselben Teile unter einem Namen, den `sameName` nicht erkennt. */
const DOUBLE = new Set([
  "asus-b760-d4", "mb-msi-mpg-b760i-edge-wifi-ddr5", "mb-asrock-b550-phantom-gaming-itx", "arc-b580", "gpu-intel-arc-a750",
  "mem-kingston-32-gb-ddr5-5600-ecc-udimm", "mem-kingston-32-gb-ddr4-3200-ecc-udimm", "fan-noctua-nf-a12x25-120-1",
  "drive-wd-sn850x-1-tb", "drive-wd-sn850x-2-tb", "drive-wd-sn850x-4-tb",
]);
/** Gleich trotz anderer Schreibweise: „SF 750W“ und „SF750“, „N300 8 TB“ und „N300 8 TB · MN10ADA800S“. */
export const sameName = ({ category, brand, name }: Part, model = false) => `${category}${brand}${model ? name : name.split(" · ")[0]}`.toLowerCase().replace(/(\d) ?w\b/g, "$1").replace(/[^a-z0-9äöüß+]/g, "");

/** Festplatten ohne Modellnummer sind das aktuelle Modell ihrer Reihe. */
const DISKS = new Map(MEMORY_DRIVE_LINES.flatMap((part) => (part.category === "storage" && part.kind === "HDD" && !part.gone ? [[sameName(part), part.modelNumber] as const] : [])));
const withModel = (part: Part): Part => {
  if (part.category !== "storage" || part.kind !== "HDD" || part.name.includes(" · ")) return part;
  const known = DISKS.get(sameName(part));
  const modelNumber = known && (part.modelNumber ?? known);
  return modelNumber ? { ...part, name: `${part.name} · ${modelNumber}`, modelNumber } : part;
};

const map = new Map<string, Part>();
const names = new Set<string>();
// Einträge mit belegter Modellnummer stehen vor den erzeugten und bleiben.
for (const row of [...CORE, ...ENTERPRISE_STORAGE, ...LIBRARY, ...SERVER_PARTS, ...OLD_PARTS, ...MORE_GPUS, ...GPU_LINES, ...MORE_PLATFORMS, ...BOARD_LINES, ...CPU_LINES, ...MORE_BRANDS, ...MEMORY_DRIVE_LINES, ...BUILD_LINES, ...MORE_EXTRAS, ...MORE_LOOP, ...WORKSTATIONS]) {
  if (map.has(row.id)) throw new Error(`Doppelte Teilenummer ${row.id}`);
  const full = enrich(withModel(withSeries(row)));
  // Einmal je Teil gerechnet: Das läuft beim Öffnen der Seite über den ganzen Katalog.
  const exact = sameName(full, true);
  // Doppeltes verschwindet aus der Auswahl, gespeicherte Builds finden es weiter.
  // Zwei Modellnummern sind zwei Teile, auch wenn die Reihe und die Größe gleich heißen.
  const double = DOUBLE.has(full.id) || (!full.retired && names.has(exact));
  if (!full.retired && !double) names.add(full.name.includes(" · ") ? sameName(full) : exact).add(exact);
  map.set(full.id, { ...full, ...marketPrice(full), ...(double && { retired: true }) });
}

for (const part of whiteParts((id) => map.get(id))) map.set(part.id, part);

export const PARTS: Part[] = [...map.values()].filter((part) => !part.retired);

export const PARTS_BY: Record<Part["category"], Part[]> = {
  cpu: [],
  motherboard: [],
  memory: [],
  gpu: [],
  storage: [],
  cooler: [],
  case: [],
  psu: [],
  fan: [],
  loop: [],
  expansion: [],
  monitor: [],
};
for (const part of PARTS) PARTS_BY[part.category].push(part);

/** Ohne Teile, die es nicht neu zu kaufen gibt. Vorschläge greifen nur hierauf zu. */
export const NEW_BY = Object.fromEntries(Object.entries(PARTS_BY).map(([category, parts]) => [category, parts.filter((part) => !part.gone)])) as typeof PARTS_BY;

export function getPart(id: string | undefined): Part | undefined {
  if (!id) return undefined;
  return map.get(id);
}

export const CATEGORY_ORDER: Part["category"][] = [
  "cpu",
  "motherboard",
  "memory",
  "gpu",
  "storage",
  "cooler",
  "case",
  "psu",
  "fan",
  "loop",
  "expansion",
  "monitor",
];

export const CATEGORY_LABEL: Record<Part["category"], string> = {
  cpu: "Prozessoren",
  motherboard: "Mainboards",
  memory: "Arbeitsspeicher",
  gpu: "Grafikkarten",
  storage: "Laufwerke",
  cooler: "Kühlung",
  case: "Gehäuse",
  psu: "Netzteile",
  fan: "Lüfter",
  loop: "Wasserkühlung",
  expansion: "Erweiterungen",
  monitor: "Monitore",
};
