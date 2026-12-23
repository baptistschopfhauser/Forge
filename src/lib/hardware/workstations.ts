import { board, box, cooler, memory, psu } from "./library";
import type { Part } from "./types";

/*
 * Fertige Workstations, die es gebraucht komplett zu kaufen gibt. Mainboard, Gehäuse, Netzteil und Kühler gehören zusammen (`system`),
 * der Rest ist gewöhnliche Hardware. Preise geschätzt, für die Einzelteile aus einem solchen Rechner.
 * Außenmaße, Netzteile und Schächte nach Lenovo PSREF und HP QuickSpecs, Innenmaße und Kühlerhöhen geschätzt.
 */
const USED = { gone: "nur gebraucht", priceBasis: "trend", guessed: true } as const;
const P520 = { brand: "Lenovo", system: "p520", sourceUrl: "https://psrefstuff.lenovo.com/syspool/Sys/PDF/ThinkStation/ThinkStation_P520/ThinkStation_P520_Spec.html", ...USED } as const;
const Z8 = { brand: "HP", system: "z8g4", sourceUrl: "https://pcserverandparts.com/content/Spec%20Sheets/Workstations/HP/HP%20Z8%20G4/HP%20Z8%20G4%20Workstation%20QuickSpecs.pdf", ...USED } as const;

export const WORKSTATIONS: Part[] = [
  // Kleine gebrauchte Servermodule, wie sie in solchen Rechnern stecken.
  ...([[8, 1, 40], [16, 1, 90], [8, 4, 160], [16, 4, 360]] as const).map(([size, sticks, price]) => {
    const name = `${sticks > 1 ? `${sticks}×` : ""}${size} GB DDR4-2666 ECC RDIMM`;
    return memory({ id: `mem-samsung-${sticks}x${size}-ddr4-2666-rdimm`, brand: "Samsung", name, price, type: "DDR4", dimm: "RDIMM", sizeGb: size * sticks, sticks, speed: 2666, cas: 19, ecc: true, heightMm: 31.25, rgb: false, gone: "nur gebraucht", priceBasis: "trend" });
  }),

  board({
    ...P520, id: "mb-lenovo-p520", name: "ThinkStation P520 Board", price: 150, socket: "LGA2066", form: "ATX", chipset: "C422", memoryType: "DDR4", dimm: "RDIMM",
    memorySlots: 8, maxMemoryGb: 512, maxMemoryMHz: 2933, ecc: "required", m2: 2, sata: 6, pcie: [16, 16, 8, 4, 4], wifi: false, ipmi: false, vrm: "high", cpuWatts: 165, bios: ["skw"],
  }),
  box({
    ...P520, id: "case-lenovo-p520", name: "ThinkStation P520 Tower", price: 60, forms: ["ATX"], maxGpuMm: 312, maxGpuSlots: 2, maxCoolerMm: 150, radiators: [], psuForm: ["ATX"],
    drive35: 4, drive25: 4, mounts: [], style: "workstation", volumeL: 33, face: "mesh", outerMm: [165, 455, 446], included: [{ size: 120, count: 1 }, { size: 120, count: 1, rear: true }],
  }),
  cooler({ ...P520, id: "cooler-lenovo-p520", name: "ThinkStation P520 Heatsink", price: 20, kind: "air", sockets: ["LGA2066"], heightMm: 120, tdpRating: 165 }),
  ...([690, 900, 1000] as const).map((watts) => psu({
    ...P520, id: `psu-lenovo-p520-${watts}`, name: `ThinkStation P520 ${watts} W`, price: watts === 690 ? 50 : 80, watts, form: "ATX", lengthMm: 200, efficiency: "Platinum", modular: "non", atx3: false, pin8: 2,
  })),

  board({
    ...Z8, id: "mb-hp-z8-g4", name: "Z8 G4 Board", price: 250, socket: "LGA3647", cpus: 2, form: "EATX", outlineMm: [415, 387], chipset: "C622", memoryType: "DDR4", dimm: "RDIMM",
    memorySlots: 24, maxMemoryGb: 1536, maxMemoryMHz: 2933, ecc: "required", m2: 2, sata: 10, pcie: [16, 16, 16, 16, 8, 4, 4], wifi: false, ipmi: false, vrm: "extreme", cpuWatts: 205, bios: ["xeon-sp"],
  }),
  box({
    ...Z8, id: "case-hp-z8-g4", name: "Z8 G4 Tower", price: 100, forms: ["EATX"], maxGpuMm: 312, maxGpuSlots: 2, maxCoolerMm: 150, radiators: [], psuForm: ["ATX"],
    drive35: 4, drive25: 4, mounts: [], style: "workstation", volumeL: 53, face: "mesh", outerMm: [216, 551, 445], included: [{ size: 120, count: 1 }, { size: 120, count: 1, rear: true }],
  }),
  cooler({ ...Z8, id: "cooler-hp-z8-g4", name: "Z8 G4 Heatsinks (2×)", price: 40, kind: "air", sockets: ["LGA3647"], heightMm: 120, tdpRating: 205 }),
  ...([1125, 1450, 1700] as const).map((watts) => psu({
    ...Z8, id: `psu-hp-z8-g4-${watts}`, name: `Z8 G4 ${watts} W`, price: watts === 1125 ? 90 : 130, watts, form: "ATX", lengthMm: 250, efficiency: "Gold", modular: "non", atx3: false, pin8: 4,
  })),
];
