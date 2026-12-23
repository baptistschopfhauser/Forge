import { GPU_MODELS } from "./gpu-models";
import type { Cpu, CpuFamily, Gpu, Motherboard, PcieGen } from "./types";

/*
 * Technische Daten je Chip. Quellen: Wikipedia-Tabellen zu Zen 3/4/5, Alder/Raptor/Arrow Lake,
 * GeForce 30/40/50, Radeon RX 6000/7000/9000 und Intel Arc sowie die Produktseiten von NVIDIA.
 * PPT nach AMD: 65 → 88 W, 105 → 142 W, 120 → 162 W, 170 → 230 W.
 */

type Ram = NonNullable<Cpu["ramNative"]>;
const ZEN3: Ram = { DDR4: [3200, 2667] };
const ZEN4: Ram = { DDR5: [5200, 3600] };
const ZEN5: Ram = { DDR5: [5600, 3600] };
const ALDER: Ram = { DDR4: [3200], DDR5: [4800] };
const RAPTOR: Ram = { DDR4: [3200], DDR5: [5600] };
// 6400 MT/s gelten nur für CUDIMMs mit eigenem Taktgeber, gewöhnliche Riegel laufen mit 5600, zu viert mit höchstens 4800.
const ARROW: Ram = { DDR5: [5600, 4800] };

/** TDP, Dauerlimit, Basis-GHz, Boost-GHz, L3 in MB, PCIe, Lanes zur GPU, Speicher. 0 = nicht belegt. */
type CpuRow = [tdp: number, max: number, base: number, boost: number, l3: number, gen: PcieGen, lanes: number, ram: Ram];

const CPU_ROWS: Record<string, CpuRow> = {
  "Ryzen 5 5500": [65, 88, 3.6, 4.2, 16, 3, 16, ZEN3],
  "Ryzen 5 5600": [65, 88, 3.5, 4.4, 32, 4, 16, ZEN3],
  "Ryzen 5 5600X": [65, 76, 3.7, 4.6, 32, 4, 16, ZEN3],
  "Ryzen 5 5600G": [65, 88, 3.9, 4.4, 16, 3, 16, ZEN3],
  "Ryzen 5 5600GT": [65, 88, 3.6, 4.6, 16, 3, 16, ZEN3],
  "Ryzen 5 5500GT": [65, 88, 3.6, 4.4, 16, 3, 16, ZEN3],
  "Ryzen 5 5600T": [65, 88, 3.5, 4.5, 32, 4, 16, ZEN3],
  "Ryzen 7 5700": [65, 88, 3.7, 4.6, 16, 3, 16, ZEN3],
  "Ryzen 7 5700X3D": [105, 142, 3.0, 4.1, 96, 4, 16, ZEN3],
  "Ryzen 7 5800XT": [105, 142, 3.8, 4.8, 32, 4, 16, ZEN3],
  "Ryzen 9 5900XT": [105, 142, 3.3, 4.8, 64, 4, 16, ZEN3],
  "Ryzen 7 5700X": [65, 88, 3.4, 4.6, 32, 4, 16, ZEN3],
  "Ryzen 7 5700G": [65, 88, 3.8, 4.6, 16, 3, 16, ZEN3],
  "Ryzen 7 5800X": [105, 142, 3.8, 4.7, 32, 4, 16, ZEN3],
  "Ryzen 7 5800X3D": [105, 142, 3.4, 4.5, 96, 4, 16, ZEN3],
  "Ryzen 9 5900X": [105, 142, 3.7, 4.8, 64, 4, 16, ZEN3],
  "Ryzen 9 5950X": [105, 142, 3.4, 4.9, 64, 4, 16, ZEN3],
  "Ryzen 5 7500F": [65, 88, 3.7, 5.0, 32, 5, 16, ZEN4],
  "Ryzen 5 7500X3D": [65, 88, 4.0, 4.5, 96, 5, 16, ZEN4],
  "Ryzen 5 8500G": [65, 88, 3.5, 5.0, 16, 4, 4, ZEN4],
  "Ryzen 5 8600G": [65, 88, 4.3, 5.0, 16, 4, 8, ZEN4],
  "Ryzen 7 8700G": [65, 88, 4.2, 5.1, 16, 4, 8, ZEN4],
  "Ryzen 5 9500F": [65, 88, 3.8, 5.0, 32, 5, 16, ZEN5],
  "Ryzen 5 7600": [65, 88, 3.8, 5.1, 32, 5, 16, ZEN4],
  "Ryzen 5 7600X": [105, 142, 4.7, 5.3, 32, 5, 16, ZEN4],
  "Ryzen 5 8400F": [65, 88, 4.2, 4.7, 16, 4, 8, ZEN4],
  "Ryzen 7 7700": [65, 88, 3.8, 5.3, 32, 5, 16, ZEN4],
  "Ryzen 7 7700X": [105, 142, 4.5, 5.4, 32, 5, 16, ZEN4],
  "Ryzen 7 7800X3D": [120, 162, 4.2, 5.0, 96, 5, 16, ZEN4],
  "Ryzen 7 8700F": [65, 88, 4.1, 5.0, 16, 4, 8, ZEN4],
  "Ryzen 9 7900": [65, 88, 3.7, 5.4, 64, 5, 16, ZEN4],
  "Ryzen 9 7900X": [170, 230, 4.7, 5.6, 64, 5, 16, ZEN4],
  "Ryzen 9 7900X3D": [120, 162, 4.4, 5.6, 128, 5, 16, ZEN4],
  "Ryzen 9 7950X": [170, 230, 4.5, 5.7, 64, 5, 16, ZEN4],
  "Ryzen 9 7950X3D": [120, 162, 4.2, 5.7, 128, 5, 16, ZEN4],
  "Ryzen 5 9600": [65, 88, 3.8, 5.2, 32, 5, 16, ZEN5],
  "Ryzen 5 9600X": [65, 88, 3.9, 5.4, 32, 5, 16, ZEN5],
  "Ryzen 7 9700X": [65, 88, 3.8, 5.5, 32, 5, 16, ZEN5],
  "Ryzen 7 9800X3D": [120, 162, 4.7, 5.2, 96, 5, 16, ZEN5],
  "Ryzen 7 9850X3D": [120, 162, 4.7, 5.6, 96, 5, 16, ZEN5],
  "Ryzen 9 9900X": [120, 162, 4.4, 5.6, 64, 5, 16, ZEN5],
  "Ryzen 9 9900X3D": [120, 162, 4.4, 5.5, 128, 5, 16, ZEN5],
  "Ryzen 9 9950X": [170, 230, 4.3, 5.7, 64, 5, 16, ZEN5],
  "Ryzen 9 9950X3D": [170, 230, 4.3, 5.7, 128, 5, 16, ZEN5],
  "Ryzen 9 9950X3D2": [200, 270, 4.3, 5.6, 192, 5, 16, ZEN5],
  "Pentium Gold G7400": [46, 46, 3.7, 0, 6, 5, 16, ALDER],
  "Core i3-12100F": [58, 89, 3.3, 4.3, 12, 5, 16, ALDER],
  "Core i3-13100F": [58, 89, 3.4, 4.5, 12, 5, 16, ALDER],
  "Core i5-13500": [65, 154, 2.5, 4.8, 24, 5, 16, ALDER],
  "Core i5-14500": [65, 154, 2.6, 5.0, 24, 5, 16, ALDER],
  "Core i7-12700F": [65, 180, 2.1, 4.9, 25, 5, 16, ALDER],
  "Core Ultra 5 235": [65, 121, 3.4, 5.0, 24, 5, 16, ARROW],
  "Core i5-12400": [65, 117, 2.5, 4.4, 18, 5, 16, ALDER],
  "Core i5-12600K": [125, 150, 3.7, 4.9, 20, 5, 16, ALDER],
  "Core i7-12700K": [125, 190, 3.6, 5.0, 25, 5, 16, ALDER],
  "Core i9-12900K": [125, 241, 3.2, 5.2, 30, 5, 16, ALDER],
  "Core i5-13400": [65, 148, 2.5, 4.6, 20, 5, 16, ALDER],
  "Core i5-13600K": [125, 181, 3.5, 5.1, 24, 5, 16, RAPTOR],
  "Core i7-13700K": [125, 253, 3.4, 5.4, 30, 5, 16, RAPTOR],
  "Core i9-13900K": [125, 253, 3.0, 5.8, 36, 5, 16, RAPTOR],
  "Core i3-14100": [60, 110, 3.5, 4.7, 12, 5, 16, ALDER],
  "Core i5-14400": [65, 148, 2.5, 4.7, 20, 5, 16, ALDER],
  "Core i5-14600K": [125, 181, 3.5, 5.3, 24, 5, 16, RAPTOR],
  "Core i7-14700": [65, 219, 2.1, 5.4, 33, 5, 16, RAPTOR],
  "Core i7-14700K": [125, 253, 3.4, 5.6, 33, 5, 16, RAPTOR],
  "Core i9-14900K": [125, 253, 3.2, 6.0, 36, 5, 16, RAPTOR],
  "Core Ultra 5 225": [65, 121, 3.3, 4.9, 20, 5, 16, ARROW],
  "Core Ultra 5 245K": [125, 159, 4.2, 5.2, 24, 5, 16, ARROW],
  "Core Ultra 5 250K Plus": [125, 159, 0, 5.3, 30, 5, 16, ARROW],
  "Core Ultra 7 265": [65, 182, 2.4, 5.3, 30, 5, 16, ARROW],
  "Core Ultra 7 265K": [125, 250, 3.9, 5.5, 30, 5, 16, ARROW],
  "Core Ultra 7 270K Plus": [125, 250, 0, 5.5, 36, 5, 16, ARROW],
  "Core Ultra 9 285": [65, 182, 2.5, 5.6, 36, 5, 16, ARROW],
  "Core Ultra 9 285K": [125, 250, 3.7, 5.7, 36, 5, 16, ARROW],
  "Xeon E-2414": [55, 55, 2.6, 4.5, 12, 5, 16, { DDR5: [4800] }],
  "Xeon E-2436": [65, 65, 2.9, 4.8, 18, 5, 16, { DDR5: [4800] }],
  "Xeon E-2488": [95, 95, 3.2, 5.6, 24, 5, 16, { DDR5: [4800] }],
  "Core i5-10400": [65, 134, 2.9, 4.3, 12, 3, 16, { DDR4: [2666] }],
  "Core i5-11400": [65, 154, 2.6, 4.4, 12, 4, 16, { DDR4: [3200] }],
  "Core i7-11700K": [125, 251, 3.6, 5.0, 16, 4, 16, { DDR4: [3200] }],
  "Core i9-11900K": [125, 251, 3.5, 5.3, 16, 4, 16, { DDR4: [3200] }],
};

const FAMILY_GEN: Partial<Record<CpuFamily, PcieGen>> = { "xeon-e": 5 };
const FRESH = /9850X3D|9950X3D2|250K Plus|270K Plus/;

/** Ergänzt Nennleistung, Dauerlimit, Takt, Cache und Anbindung und korrigiert, was der Katalog falsch führt. */
export function enrichCpu(part: Cpu): Cpu {
  // Serverprozessoren bringen ihre Daten schon mit.
  if (part.baseGhz) return part;
  const key = part.name.replace(" Dual Edition", "").replace(/(K|\d)F$/, "$1");
  const row = CPU_ROWS[part.name] ?? CPU_ROWS[key];
  const apu = /5\d00G|5600GT|5700$|8[4-7]00[FG]/.test(part.name);
  const family: CpuFamily = /Xeon E-/.test(part.name) ? "xeon-e" : /8[4-7]00[FG]/.test(part.name) ? "zen4" : part.family;
  const am5Graphics = part.socket === "AM5" && !part.name.endsWith("F");
  const base: Cpu = {
    ...part,
    family,
    watt: part.tdp,
    pcieGen: FAMILY_GEN[family],
    gpuLanes: 16,
    igpu: part.igpu || am5Graphics,
    igpuTier: part.igpuTier || (am5Graphics ? 11 : 0),
    // ECC: bei Ryzen nur ohne Monolith-APU, bei Core 12 bis 14 nur die großen Modelle am W680.
    ecc: apu ? false : part.ecc || /Core i[579]-1[234][679]00(K|KF)?$/.test(part.name),
    fresh: FRESH.test(part.name) || undefined,
  };
  if (!row) return base;
  const [tdp, max, ghz, boost, l3, gen, lanes, ram] = row;
  return {
    ...base,
    tdp,
    watt: max,
    baseGhz: ghz || undefined,
    boostGhz: boost || undefined,
    l3Mb: l3 || undefined,
    pcieGen: gen,
    gpuLanes: lanes,
    ramNative: ram,
  };
}

/** Board Power, PCIe, Lanes, Netzteil-Empfehlung, 8-Pin am Adapter, Speicher, Recheneinheiten. 0 = nicht belegt. */
type GpuRow = [name: string, tbp: number, gen: PcieGen, lanes: number, psu: number, adapter: number, memory: string, shaders: number];

const GPU_ROWS: GpuRow[] = [
  ["RTX 5090", 575, 5, 16, 1000, 4, "GDDR7 · 512 Bit", 21760],
  ["RTX 5080", 360, 5, 16, 850, 3, "GDDR7 · 256 Bit", 10752],
  ["RTX 5070 Ti", 300, 5, 16, 750, 2, "GDDR7 · 256 Bit", 8960],
  ["RTX 5070", 250, 5, 16, 650, 2, "GDDR7 · 192 Bit", 6144],
  ["RTX 5060 Ti", 180, 5, 8, 600, 1, "GDDR7 · 128 Bit", 4608],
  ["RTX 5060", 145, 5, 8, 550, 1, "GDDR7 · 128 Bit", 3840],
  ["RTX 5050", 130, 5, 8, 550, 1, "GDDR6 · 128 Bit", 2560],
  ["RTX 4090", 450, 4, 16, 850, 3, "GDDR6X · 384 Bit", 16384],
  ["RTX 4080 Super", 320, 4, 16, 750, 3, "GDDR6X · 256 Bit", 10240],
  ["RTX 4080", 320, 4, 16, 750, 3, "GDDR6X · 256 Bit", 9728],
  ["RTX 4070 Ti Super", 285, 4, 16, 700, 2, "GDDR6X · 256 Bit", 8448],
  ["RTX 4070 Ti", 285, 4, 16, 700, 2, "GDDR6X · 192 Bit", 7680],
  ["RTX 4070 Super", 220, 4, 16, 650, 2, "GDDR6X · 192 Bit", 7168],
  ["RTX 4070", 200, 4, 16, 650, 2, "GDDR6X · 192 Bit", 5888],
  ["RTX 4060 Ti 16 GB", 165, 4, 8, 550, 1, "GDDR6 · 128 Bit", 4352],
  ["RTX 4060 Ti", 160, 4, 8, 550, 1, "GDDR6 · 128 Bit", 4352],
  ["RTX 4060", 115, 4, 8, 550, 1, "GDDR6 · 128 Bit", 3072],
  ["RTX 3090 Ti", 450, 4, 16, 850, 3, "GDDR6X · 384 Bit", 10752],
  ["RTX 3090", 350, 4, 16, 750, 2, "GDDR6X · 384 Bit", 10496],
  ["RTX 3080 Ti", 350, 4, 16, 750, 2, "GDDR6X · 384 Bit", 10240],
  ["RTX 3080 12 GB", 350, 4, 16, 750, 2, "GDDR6X · 384 Bit", 8960],
  ["RTX 3080", 320, 4, 16, 750, 2, "GDDR6X · 320 Bit", 8704],
  ["RTX 3070 Ti", 290, 4, 16, 750, 2, "GDDR6X · 256 Bit", 6144],
  ["RTX 3070", 220, 4, 16, 650, 2, "GDDR6 · 256 Bit", 5888],
  ["RTX 3060 Ti", 200, 4, 16, 600, 1, "GDDR6 · 256 Bit", 4864],
  ["RTX 3060 8 GB", 170, 4, 16, 550, 1, "GDDR6 · 128 Bit", 3584],
  ["RTX 3060", 170, 4, 16, 550, 1, "GDDR6 · 192 Bit", 3584],
  ["RTX 3050 6 GB", 70, 4, 8, 300, 0, "GDDR6 · 96 Bit", 2304],
  ["RTX 3050", 130, 4, 8, 550, 1, "GDDR6 · 128 Bit", 2560],
  ["RX 9070 XT", 304, 5, 16, 750, 0, "GDDR6 · 256 Bit", 4096],
  ["RX 9070 GRE", 220, 5, 16, 650, 0, "GDDR6 · 192 Bit", 3072],
  ["RX 9070", 220, 5, 16, 650, 0, "GDDR6 · 256 Bit", 3584],
  ["RX 9060 XT 8 GB", 150, 5, 16, 550, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 9060 XT", 160, 5, 16, 550, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 9060", 132, 5, 16, 0, 0, "GDDR6 · 128 Bit", 0],
  ["RX 9050", 92, 5, 16, 0, 0, "GDDR6", 0],
  ["RX 7900 XTX", 355, 4, 16, 800, 0, "GDDR6 · 384 Bit", 6144],
  ["RX 7900 XT", 315, 4, 16, 750, 0, "GDDR6 · 320 Bit", 5376],
  ["RX 7900 GRE", 260, 4, 16, 700, 0, "GDDR6 · 256 Bit", 5120],
  ["RX 7800 XT", 263, 4, 16, 700, 0, "GDDR6 · 256 Bit", 3840],
  ["RX 7700 XT", 245, 4, 16, 700, 0, "GDDR6 · 192 Bit", 3456],
  ["RX 7600 XT", 190, 4, 8, 600, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 7600", 165, 4, 8, 550, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 6950 XT", 335, 4, 16, 850, 0, "GDDR6 · 256 Bit", 5120],
  ["RX 6900 XT", 300, 4, 16, 850, 0, "GDDR6 · 256 Bit", 5120],
  ["RX 6800 XT", 300, 4, 16, 750, 0, "GDDR6 · 256 Bit", 4608],
  ["RX 6800", 250, 4, 16, 650, 0, "GDDR6 · 256 Bit", 3840],
  ["RX 6750 XT", 250, 4, 16, 650, 0, "GDDR6 · 192 Bit", 2560],
  ["RX 6700 XT", 230, 4, 16, 650, 0, "GDDR6 · 192 Bit", 2560],
  ["RX 6650 XT", 180, 4, 8, 500, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 6600 XT", 160, 4, 8, 500, 0, "GDDR6 · 128 Bit", 2048],
  ["RX 6600", 132, 4, 8, 450, 0, "GDDR6 · 128 Bit", 1792],
  ["RX 6500 XT", 107, 4, 4, 400, 0, "GDDR6 · 64 Bit", 1024],
  ["RX 6400", 53, 4, 4, 350, 0, "GDDR6 · 64 Bit", 768],
  ["RX 5700 XT", 225, 4, 16, 600, 0, "GDDR6 · 256 Bit", 2560],
  ["RX 5700", 180, 4, 16, 600, 0, "GDDR6 · 256 Bit", 2304],
  ["RX 5500 XT", 130, 4, 8, 450, 0, "GDDR6 · 128 Bit", 1408],
  ["RX 6700", 175, 4, 16, 550, 0, "GDDR6 · 160 Bit", 2304],
  ["RX 5600 XT", 150, 4, 16, 550, 0, "GDDR6 · 192 Bit", 2304],
  ["RX 580", 185, 3, 16, 500, 0, "GDDR5 · 256 Bit", 2304],
  ["RX 570", 150, 3, 16, 450, 0, "GDDR5 · 256 Bit", 2048],
  ["RX 560", 80, 3, 8, 400, 0, "GDDR5 · 128 Bit", 1024],
  ["RX 550", 50, 3, 8, 350, 0, "GDDR5 · 128 Bit", 512],
  ["RX 480", 150, 3, 16, 500, 0, "GDDR5 · 256 Bit", 2304],
  ["RX 470", 120, 3, 16, 450, 0, "GDDR5 · 256 Bit", 2048],
  ["RX 460", 75, 3, 8, 400, 0, "GDDR5 · 128 Bit", 896],
  ["Radeon VII", 300, 3, 16, 750, 0, "HBM2 · 4096 Bit", 3840],
  ["R9 Fury X", 275, 3, 16, 750, 0, "HBM · 4096 Bit", 4096],
  ["R9 Fury", 275, 3, 16, 750, 0, "HBM · 4096 Bit", 3584],
  ["R9 Nano", 175, 3, 16, 600, 0, "HBM · 4096 Bit", 4096],
  ["R9 390X", 275, 3, 16, 750, 0, "GDDR5 · 512 Bit", 2816],
  ["R9 390", 275, 3, 16, 750, 0, "GDDR5 · 512 Bit", 2560],
  ["R9 380X", 190, 3, 16, 500, 0, "GDDR5 · 256 Bit", 2048],
  ["R9 380", 190, 3, 16, 500, 0, "GDDR5 · 256 Bit", 1792],
  ["R9 290X", 290, 3, 16, 750, 0, "GDDR5 · 512 Bit", 2816],
  ["R9 290", 275, 3, 16, 750, 0, "GDDR5 · 512 Bit", 2560],
  ["R9 280X", 250, 3, 16, 750, 0, "GDDR5 · 384 Bit", 2048],
  ["RX 590", 225, 3, 16, 600, 0, "GDDR5 · 256 Bit", 2304],
  ["RX Vega 64", 295, 3, 16, 750, 0, "HBM2 · 2048 Bit", 4096],
  ["RX Vega 56", 210, 3, 16, 650, 0, "HBM2 · 2048 Bit", 3584],
  ["RTX 2080 Ti", 250, 3, 16, 650, 0, "GDDR6 · 352 Bit", 4352],
  ["RTX 2080 Super", 250, 3, 16, 650, 0, "GDDR6 · 256 Bit", 3072],
  ["RTX 2080", 215, 3, 16, 650, 0, "GDDR6 · 256 Bit", 2944],
  ["RTX 2070 Super", 215, 3, 16, 650, 0, "GDDR6 · 256 Bit", 2560],
  ["RTX 2070", 175, 3, 16, 550, 0, "GDDR6 · 256 Bit", 2304],
  ["RTX 2060 Super", 175, 3, 16, 550, 0, "GDDR6 · 256 Bit", 2176],
  ["RTX 2060 12 GB", 184, 3, 16, 500, 0, "GDDR6 · 192 Bit", 2176],
  ["RTX 2060", 160, 3, 16, 500, 0, "GDDR6 · 192 Bit", 1920],
  ["GTX 1660 Ti", 120, 3, 16, 450, 0, "GDDR6 · 192 Bit", 1536],
  ["GTX 1660 Super", 125, 3, 16, 450, 0, "GDDR6 · 192 Bit", 1408],
  ["GTX 1660", 120, 3, 16, 450, 0, "GDDR5 · 192 Bit", 1408],
  ["GTX 1650 Super", 100, 3, 16, 350, 0, "GDDR6 · 128 Bit", 1280],
  ["GTX 1650", 75, 3, 16, 300, 0, "GDDR5 · 128 Bit", 896],
  ["GTX 1630", 75, 3, 16, 300, 0, "GDDR6 · 64 Bit", 512],
  ["Titan RTX", 280, 3, 16, 650, 0, "GDDR6 · 384 Bit", 4608],
  ["Titan Xp", 250, 3, 16, 600, 0, "GDDR5X · 384 Bit", 3840],
  ["GTX 1080 Ti", 250, 3, 16, 600, 0, "GDDR5X · 352 Bit", 3584],
  ["GTX 1080", 180, 3, 16, 500, 0, "GDDR5X · 256 Bit", 2560],
  ["GTX 1070 Ti", 180, 3, 16, 500, 0, "GDDR5 · 256 Bit", 2432],
  ["GTX 1070", 150, 3, 16, 500, 0, "GDDR5 · 256 Bit", 1920],
  ["GTX 1060 3 GB", 120, 3, 16, 400, 0, "GDDR5 · 192 Bit", 1152],
  ["GTX 1060", 120, 3, 16, 400, 0, "GDDR5 · 192 Bit", 1280],
  ["GTX 1050 Ti", 75, 3, 16, 300, 0, "GDDR5 · 128 Bit", 768],
  ["GTX 1050", 75, 3, 16, 300, 0, "GDDR5 · 128 Bit", 640],
  ["GT 1030", 30, 3, 4, 300, 0, "GDDR5 · 64 Bit", 384],
  ["GTX 980 Ti", 250, 3, 16, 600, 0, "GDDR5 · 384 Bit", 2816],
  ["GTX 980", 165, 3, 16, 500, 0, "GDDR5 · 256 Bit", 2048],
  ["GTX 970", 145, 3, 16, 500, 0, "GDDR5 · 256 Bit", 1664],
  ["GTX 960", 120, 3, 16, 400, 0, "GDDR5 · 128 Bit", 1024],
  ["GTX 950", 90, 3, 16, 350, 0, "GDDR5 · 128 Bit", 768],
  ["GTX 780 Ti", 250, 3, 16, 600, 0, "GDDR5 · 384 Bit", 2880],
  ["GTX 780", 250, 3, 16, 600, 0, "GDDR5 · 384 Bit", 2304],
  ["GTX 770", 230, 3, 16, 600, 0, "GDDR5 · 256 Bit", 1536],
  ["GTX 760", 170, 3, 16, 500, 0, "GDDR5 · 256 Bit", 1152],
  ["GTX 750 Ti", 60, 3, 16, 300, 0, "GDDR5 · 128 Bit", 640],
  ["GTX 750", 55, 3, 16, 300, 0, "GDDR5 · 128 Bit", 512],
  ["GT 730", 38, 2, 8, 300, 0, "DDR3 · 64 Bit", 384],
  ["GT 710", 19, 2, 8, 300, 0, "DDR3 · 64 Bit", 192],
  ["Arc B580", 190, 4, 8, 0, 0, "GDDR6 · 192 Bit", 0],
  ["Arc B570", 150, 4, 8, 0, 0, "GDDR6 · 160 Bit", 0],
  ["Arc A580", 185, 4, 16, 0, 0, "GDDR6 · 256 Bit", 0],
  ["Arc A770", 225, 4, 16, 0, 0, "GDDR6 · 256 Bit", 0],
  ["Arc A750", 225, 4, 16, 0, 0, "GDDR6 · 256 Bit", 0],
  ["Arc A310", 75, 4, 8, 0, 0, "GDDR6 · 64 Bit", 0],
  ["Arc A380", 75, 4, 8, 0, 0, "GDDR6 · 96 Bit", 0],
  ["RTX PRO 4000 Blackwell SFF", 70, 5, 8, 0, 0, "GDDR7 ECC · 192 Bit", 8960],
  ["RTX PRO 6000 Blackwell Max-Q", 300, 5, 16, 0, 0, "GDDR7 ECC · 512 Bit", 24064],
  ["RTX PRO 6000 Blackwell", 600, 5, 16, 0, 0, "GDDR7 ECC · 512 Bit", 24064],
  ["RTX PRO 5000 Blackwell", 300, 5, 16, 0, 0, "GDDR7 ECC · 384 Bit", 14080],
  ["RTX PRO 4500 Blackwell", 200, 5, 16, 0, 0, "GDDR7 ECC · 256 Bit", 10496],
  ["RTX PRO 4000 Blackwell", 140, 5, 16, 0, 0, "GDDR7 ECC · 192 Bit", 8960],
  ["AI PRO R9700", 300, 5, 16, 0, 0, "GDDR6 · 256 Bit", 4096],
  ["PRO W7900", 295, 4, 16, 0, 0, "GDDR6 ECC · 384 Bit", 6144],
  ["PRO W7800", 260, 4, 16, 0, 0, "GDDR6 ECC · 256 Bit", 4480],
  ["PRO W7700", 190, 4, 16, 0, 0, "GDDR6 ECC · 256 Bit", 3072],
  ["PRO W7600", 130, 4, 8, 0, 0, "GDDR6 · 128 Bit", 2048],
  ["PRO W7500", 70, 4, 8, 0, 0, "GDDR6 · 128 Bit", 1792],
  ["RTX PRO 2000 Blackwell", 70, 5, 8, 0, 0, "GDDR7 ECC · 128 Bit", 4352],
  ["Arc Pro B70", 230, 5, 16, 0, 0, "GDDR6 · 256 Bit", 0],
  ["Arc Pro B50", 70, 5, 8, 0, 0, "GDDR6 · 128 Bit", 0],
  ["RTX 5000 Ada", 250, 4, 16, 0, 0, "GDDR6 ECC · 256 Bit", 12800],
  ["RTX 6000 Ada", 300, 4, 16, 0, 0, "GDDR6 ECC · 384 Bit", 18176],
  ["RTX 4000 Ada", 130, 4, 16, 0, 0, "GDDR6 ECC · 160 Bit", 6144],
  ["RTX 2000 Ada", 70, 4, 8, 0, 0, "GDDR6 ECC · 128 Bit", 2816],
  ["RTX A4000", 140, 4, 16, 0, 0, "GDDR6 ECC · 256 Bit", 6144],
  ["RTX A2000", 70, 4, 16, 0, 0, "GDDR6 ECC · 192 Bit", 3328],
];

/** Founders Edition: Länge und Dicke nach NVIDIA. */
const FOUNDERS: Record<string, [lengthMm: number, slots: number]> = {
  "RTX 3070": [242, 2],
  "RTX 3070 Ti": [267, 2],
  "RTX 3080": [285, 2],
  "RTX 3080 Ti": [285, 2],
  "RTX 3090 Ti": [313, 3],
  "RTX 4080": [304, 3],
  "RTX 3090": [313, 3],
  "RTX 4060 Ti": [244, 2],
  "RTX 4070": [244, 2],
  "RTX 4070 Super": [244, 2],
  "RTX 4080 Super": [304, 3],
  "RTX 4090": [304, 3],
};

export function enrichGpu(source: Gpu): Gpu {
  const founders = FOUNDERS[source.name.match(/(RTX .*) FE$/)?.[1] ?? ""];
  const part = founders ? { ...source, lengthMm: founders[0], slots: founders[1], guessed: undefined } : source;
  // Die Tabelle steht vom speziellen zum allgemeinen Namen, der erste Treffer gilt.
  const row = GPU_ROWS.find(([name]) => part.name.includes(name));
  if (!row) return { pcieGen: 3, ...part, ...looked(part) };
  const [, tbp, gen, lanes, psu, adapter, memory, shaders] = row;
  return {
    ...part,
    tdp: tbp,
    watt: tbp,
    pcieGen: gen,
    pcie: lanes,
    psuMin: psu || undefined,
    adapter8: adapter || undefined,
    memory,
    shaders: shaders || undefined,
    ...looked(part),
  };
}

/** Werte des genauen Modells, wo sie nachgeschlagen sind. */
function looked(part: Gpu): Partial<Gpu> {
  const model = GPU_MODELS[part.id];
  if (!model) return {};
  return {
    ...(model.name && { name: model.name }),
    ...(model.size && { lengthMm: model.size[0], slots: model.slots, guessed: undefined }),
    ...(model.price && { price: model.price, priceBasis: "beleg" as const }),
    ...(model.watts && { tdp: model.watts, watt: model.watts }),
    ...(model.pin8 && { pin8: model.pin8 }),
    ...(model.v12 !== undefined && { needsAtx3: true, adapter8: model.v12 || undefined }),
  };
}

export type Chipset = {
  /** Mindestens zugesagte PCIe-Generation am Grafiksteckplatz. */
  gpuGen: PcieGen;
  usbC: boolean;
  cpuOc: boolean;
  ramOc: boolean;
  year: number;
};

const CHIPSETS: Record<string, Chipset> = {
  A320: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: true, year: 2017 },
  X670: { gpuGen: 4, usbC: true, cpuOc: true, ramOc: true, year: 2022 },
  H110: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2015 },
  B150: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2015 },
  H170: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2015 },
  Z170: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2015 },
  B250: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2017 },
  H270: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2017 },
  Z270: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  H370: { gpuGen: 3, usbC: true, cpuOc: false, ramOc: false, year: 2018 },
  H470: { gpuGen: 3, usbC: true, cpuOc: false, ramOc: false, year: 2020 },
  H570: { gpuGen: 4, usbC: true, cpuOc: false, ramOc: true, year: 2021 },
  X99: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2014 },
  X399: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  Z97: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2014 },
  H97: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2014 },
  Z87: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2013 },
  B85: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2013 },
  H81: { gpuGen: 2, usbC: false, cpuOc: false, ramOc: false, year: 2013 },
  Z77: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2012 },
  B75: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2012 },
  Z68: { gpuGen: 2, usbC: false, cpuOc: true, ramOc: true, year: 2011 },
  P67: { gpuGen: 2, usbC: false, cpuOc: true, ramOc: true, year: 2011 },
  "990FX": { gpuGen: 2, usbC: false, cpuOc: true, ramOc: true, year: 2011 },
  "970": { gpuGen: 2, usbC: false, cpuOc: true, ramOc: true, year: 2011 },
  "760G": { gpuGen: 2, usbC: false, cpuOc: false, ramOc: false, year: 2011 },
  A520: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: true, year: 2020 },
  B550: { gpuGen: 4, usbC: false, cpuOc: true, ramOc: true, year: 2020 },
  X570: { gpuGen: 4, usbC: true, cpuOc: true, ramOc: true, year: 2019 },
  A620: { gpuGen: 4, usbC: false, cpuOc: false, ramOc: true, year: 2023 },
  B650: { gpuGen: 4, usbC: true, cpuOc: true, ramOc: true, year: 2022 },
  B650E: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2022 },
  X670E: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2022 },
  B850: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2025 },
  X870: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2024 },
  X870E: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2024 },
  B360: { gpuGen: 3, usbC: true, cpuOc: false, ramOc: false, year: 2018 },
  Z390: { gpuGen: 3, usbC: true, cpuOc: true, ramOc: true, year: 2018 },
  B450: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2018 },
  Z490: { gpuGen: 3, usbC: true, cpuOc: true, ramOc: true, year: 2020 },
  B560: { gpuGen: 4, usbC: true, cpuOc: false, ramOc: true, year: 2021 },
  Z590: { gpuGen: 4, usbC: true, cpuOc: true, ramOc: true, year: 2021 },
  H610: { gpuGen: 4, usbC: false, cpuOc: false, ramOc: false, year: 2022 },
  B760: { gpuGen: 4, usbC: true, cpuOc: false, ramOc: true, year: 2023 },
  Z790: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2022 },
  Z690: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2021 },
  H670: { gpuGen: 5, usbC: true, cpuOc: false, ramOc: true, year: 2022 },
  B660: { gpuGen: 4, usbC: true, cpuOc: false, ramOc: true, year: 2022 },
  B350: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  X370: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  X470: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2018 },
  H310: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2018 },
  B365: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2018 },
  Z370: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  H410: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2020 },
  B460: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2020 },
  H510: { gpuGen: 4, usbC: false, cpuOc: false, ramOc: false, year: 2021 },
  C422: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2017 },
  C622: { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2017 },
  X299: { gpuGen: 3, usbC: false, cpuOc: true, ramOc: true, year: 2017 },
  TRX40: { gpuGen: 4, usbC: true, cpuOc: true, ramOc: true, year: 2019 },
  TRX50: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2023 },
  WRX90: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2023 },
  W680: { gpuGen: 5, usbC: true, cpuOc: false, ramOc: false, year: 2022 },
  H810: { gpuGen: 4, usbC: false, cpuOc: false, ramOc: false, year: 2025 },
  C262: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2023 },
  C266: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2023 },
  C741: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2023 },
  B860: { gpuGen: 5, usbC: true, cpuOc: false, ramOc: true, year: 2025 },
  Z890: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2024 },
  W790: { gpuGen: 5, usbC: true, cpuOc: true, ramOc: true, year: 2023 },
  SP3: { gpuGen: 4, usbC: false, cpuOc: false, ramOc: false, year: 2019 },
  SP5: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2022 },
  SP6: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2023 },
  LGA4710: { gpuGen: 5, usbC: false, cpuOc: false, ramOc: false, year: 2025 },
  "Alder Lake-N": { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2023 },
  "Twin Lake": { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2025 },
};

export function chipset(board: Motherboard): Chipset {
  return CHIPSETS[board.chipset] ?? { gpuGen: 3, usbC: false, cpuOc: false, ramOc: false, year: 2020 };
}

/** Jahr, ab dem Boards diese CPU ab Werk kennen. 0 = der Katalog führt es über die BIOS-Liste des Boards. */
export function cpuYear(cpu: { name: string; family: CpuFamily; fresh?: boolean }): number {
  if (cpu.fresh || /Xeon 6377P/.test(cpu.name)) return 2026;
  // Die zweite Generation kam nach den Boards.
  if (cpu.family === "skw" || cpu.family === "xeon-sp") return /W-22\d\d| [456]2\d\d/.test(cpu.name) ? 2019 : 2017;
  if (/Xeon 63\d\dP/.test(cpu.name)) return 2025;
  if (cpu.family === "tr9" || cpu.family === "trp9") return 2025;
  if (cpu.family === "zen5" || /-14\d00/.test(cpu.name)) return 2024;
  if (/-13\d00/.test(cpu.name)) return 2023;
  // Vorgänger, die auf ihrem Sockel noch Nachfolger bekamen.
  if (cpu.family === "zen3") return 2020;
  if (cpu.family === "zen2") return 2019;
  if (/^Core i\d-7\d\d0K?$|G4560|G4600|G3930/.test(cpu.name)) return 2017;
  if (/-4(1[5-7]0|460|590|690K?|790K?)$|12[347]1 v3/.test(cpu.name)) return 2014;
  if (cpu.family === "snb" && /-3\d{3}|v2|G2020/.test(cpu.name)) return 2012;
  if (cpu.family === "hsx" && /-6| v4$/.test(cpu.name)) return 2016;
  return 0;
}
