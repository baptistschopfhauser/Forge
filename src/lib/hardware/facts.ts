import { chipset } from "./chips";
import { measuredModel } from "./part-visuals";
import type { Resolved } from "./resolve";
import type { CasePart, Check, Expansion, Gpu, Motherboard, Part, Psu, Storage } from "./types";

export type Basis = NonNullable<Check["basis"]>;
export const BASIS_LABEL: Record<Basis, string> = {
  norm: "Norm oder Faustregel",
  hersteller: "Herstellerangabe",
  handel: "Test oder Händlerangabe",
  katalog: "Katalogwert ohne Beleg",
  schaetzung: "Schätzmaß",
};

/** Wie belastbar die Maße und Werte eines Teils sind. Das schwächste Teil bestimmt die Prüfung. */
export function partBasis(...parts: (Part | undefined)[]): Basis {
  const known = parts.filter((part): part is Part => !!part);
  if (known.some((part) => part.guessed)) return "schaetzung";
  if (!known.every((part) => part.sourceUrl || measuredModel(part))) return "katalog";
  return known.some((part) => measuredModel(part)?.retail) ? "handel" : "hersteller";
}

/** Stromstecker der Karte selbst: 75 W kommen aus dem Slot, 150 W je 8-Pin, bis 600 W über 12V-2x6. */
export function gpuPlugs(gpu: Gpu): { v12: number; pin8: number } {
  if (gpu.needsAtx3) return { v12: 1, pin8: 0 };
  if (gpu.tdp <= 75) return { v12: 0, pin8: 0 };
  return { v12: 0, pin8: gpu.pin8 ?? Math.ceil((gpu.tdp - 60) / 150) };
}

/** Karten mit halber Höhe. Alles bis 185 mm im Katalog ist so gebaut. */
export const lowProfile = (gpu: Gpu) => /low profile|\bLP\b/i.test(gpu.name) || (gpu.slots <= 2 && gpu.lengthMm <= 185);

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
  return /^(SP|LGA4)/.test(board.socket) ? 2 : 1;
}

export function boardUsbC(board: Motherboard): boolean {
  return chipset(board).usbC;
}

export function caseUsbC(box: CasePart): boolean {
  if (box.frontUsbC !== undefined) return box.frontUsbC;
  if (box.style === "rack" || box.style === "nas" || box.silhouette === "rack" || box.silhouette === "nas") return false;
  return box.volumeL >= 18;
}

/**
 * Wofür der Hersteller eine Festplatte baut. `bays`: größtes NAS laut Datenblatt, offen bei Rechenzentrumsplatten.
 * Überlappende Spuren (SMR): Seagate nennt sie für alle Barracuda bis 8 TB, WD für einen Teil der Blue.
 * https://www.seagate.com/products/cmr-smr-list/
 */
export function diskLine(drive: Storage): { label: string; desktop: boolean; bays?: number; smr?: "immer" | "je nach Modell" } {
  if (/barracuda/i.test(drive.name)) return { label: "Desktop", desktop: true, smr: "immer" };
  if (/\bblue\b/i.test(drive.name)) return { label: "Desktop", desktop: true, smr: "je nach Modell" };
  if (/\bblack\b/i.test(drive.name)) return { label: "Desktop", desktop: true };
  if (/ironwolf pro|red pro/i.test(drive.name)) return { label: "NAS", desktop: false, bays: 24 };
  if (/ironwolf|red plus/i.test(drive.name)) return { label: "NAS", desktop: false, bays: 8 };
  return { label: /n300/i.test(drive.name) ? "NAS" : "Rechenzentrum", desktop: false };
}

/** Reine SATA-Karte: einfache Kabel statt Verteiler, spricht weder SAS-Laufwerke noch einen Expander an. */
export const sataOnly = (card: Expansion) => card.kind === "hba" && !/SAS/i.test(card.ports);

/** Interner Anschluss eines HBA und wie viele Laufwerke ein Verteilerkabel daran versorgt. */
export function hbaPlug(card: Expansion): { plug: string; drives: number } {
  if (/^9[56]/.test(card.name)) return { plug: "SFF-8654", drives: 8 };
  return { plug: /^92/.test(card.name) ? "SFF-8087" : "SFF-8643", drives: 4 };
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
      return Math.round(part.kg ? part.kg * 1000 : part.volumeL * (part.style === "rack" ? 280 : 140));
    case "psu":
      if (part.modules) return 900 * part.modules;
      return { ATX: 1600, "1U": 1300, "2U": 1700, CRPS: 900, Supermicro: 900, SFX: 800, "SFX-L": 800 }[part.form];
    case "fan":
      return part.pack * (part.size === 140 ? 180 : 140);
    case "expansion":
      return 80;
  }
}

/** Gewicht des fertigen Rechners. */
export function rigGrams({ cpu, board, memory, gpu, cooler, box, psu, storage, fans, expansion }: Resolved): number {
  return [cpu, board, memory, gpu, cooler, box, psu, ...storage, ...fans, ...expansion].reduce((sum, part) => sum + (part ? partGrams(part) : 0), 0);
}
