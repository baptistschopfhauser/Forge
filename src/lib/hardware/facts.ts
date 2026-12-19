import { chipset } from "./chips";
import { measuredModel } from "./part-visuals";
import type { CasePart, Check, Gpu, Motherboard, Part, Psu } from "./types";

export type Basis = NonNullable<Check["basis"]>;
export const BASIS_LABEL: Record<Basis, string> = {
  norm: "Norm oder Faustregel",
  hersteller: "Herstellerangabe",
  katalog: "Katalogwert ohne Beleg",
  schaetzung: "Schätzmaß",
};

/** Wie belastbar die Maße und Werte eines Teils sind. Das schwächste Teil bestimmt die Prüfung. */
export function partBasis(...parts: (Part | undefined)[]): Basis {
  const known = parts.filter((part): part is Part => !!part);
  if (known.some((part) => part.guessed)) return "schaetzung";
  return known.every((part) => part.sourceUrl || measuredModel(part)) ? "hersteller" : "katalog";
}

/** Stromstecker der Karte selbst: 75 W kommen aus dem Slot, 150 W je 8-Pin, bis 600 W über 12V-2x6. */
export function gpuPlugs(gpu: Gpu): { v12: number; pin8: number } {
  if (gpu.needsAtx3) return { v12: 1, pin8: 0 };
  if (gpu.tdp <= 75) return { v12: 0, pin8: 0 };
  return { v12: 0, pin8: Math.ceil((gpu.tdp - 60) / 150) };
}

export function slotCovers(box: CasePart): number {
  if (box.slotCovers) return box.slotCovers;
  if (box.forms.includes("ATX") || box.forms.includes("EATX")) return 7;
  if (box.forms.includes("mATX")) return Math.max(4, Math.ceil(box.maxGpuSlots));
  return Math.max(2, Math.ceil(box.maxGpuSlots));
}

export function psuLeads(psu: Psu): { v12: number; v12Watts: number; pin8: number; eps: number; sata: number } {
  const full = psu.watts >= 1000 ? 6 : psu.watts >= 850 ? 4 : psu.watts >= 650 ? 3 : psu.watts >= 450 ? 2 : 1;
  const v12 = psu.atx3 && psu.watts >= 650 ? 1 : 0;
  return {
    v12,
    v12Watts: !v12 ? 0 : psu.watts >= 1000 ? 600 : psu.watts >= 750 ? 450 : 300,
    pin8: psu.modular === "non" ? Math.min(full, 2) : full,
    eps: psu.watts >= 750 ? 2 : 1,
    sata: psu.modular === "non" ? 4 : psu.watts >= 750 ? 12 : 8,
  };
}

export function boardEps(board: Motherboard): number {
  if (board.vrm === "extreme" || board.vrm === "high") return 2;
  return board.socket === "SP5" || board.socket === "SP3" || board.socket === "LGA4677" ? 2 : 1;
}

export function boardUsbC(board: Motherboard): boolean {
  return chipset(board).usbC;
}

export function caseUsbC(box: CasePart): boolean {
  if (box.frontUsbC !== undefined) return box.frontUsbC;
  if (box.style === "rack" || box.style === "nas" || box.silhouette === "rack" || box.silhouette === "nas") return false;
  return box.volumeL >= 18;
}

/** Nutzbare Bandbreite in GB/s. */
export function pcieSpeed(gen: 3 | 4 | 5, lanes: number) {
  return Math.round({ 3: 0.985, 4: 1.969, 5: 3.938 }[gen] * lanes);
}

export function partGrams(part: Part): number {
  switch (part.category) {
    case "cpu":
      return 50;
    case "motherboard":
      return part.form === "ITX" ? 500 : part.form === "EATX" ? 1400 : 900;
    case "memory":
      return part.sticks * (part.ecc ? 30 : 45);
    case "gpu":
      return Math.round(700 + part.slots * 280 + part.lengthMm * 1.2);
    case "storage":
      return part.form === "3.5" ? 680 : part.form === "2.5" ? 50 : 8;
    case "cooler":
      return part.kind === "aio" ? 1100 : 700;
    case "case":
      // Rackgehäuse: dickeres Blech, Schienenaufnahme und Backplanes.
      return Math.round(part.volumeL * (part.style === "rack" ? 280 : 140));
    case "psu":
      return part.form === "ATX" ? 1600 : part.form === "CRPS" ? 900 : 800;
    case "fan":
      return part.pack * (part.size === 140 ? 180 : 140);
    case "expansion":
      return 80;
  }
}
