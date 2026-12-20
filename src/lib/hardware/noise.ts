import { diskLine } from "./facts";
import type { Load } from "./power";
import { activeCpu, type Resolved } from "./resolve";
import type { Gpu, Part, Storage } from "./types";

/**
 * Schalldruck in 1 m Abstand, dB(A). Alles geschätzt, kein Hersteller misst einen ganzen Rechner.
 * Anker: 120-mm-Lüfter mit 1800 U/min um 23 dB(A), Seagate Exos und IronWolf Pro 28 im Leerlauf und 32 beim Zugriff,
 * RTX 5090 und RX 9070 XT mit großem Kühler 33 bis 36, RTX 5080 FE mit zwei Slots 40 (TechPowerUp, LanOC).
 */
export type NoiseRow = { label: string; count: number } & Record<Load, number>;

const LOADS: Load[] = ["idle", "game", "full"];
/** Zwei gleich laute Quellen sind zusammen 3 dB lauter. */
export const addLevels = (levels: number[]) => {
  const power = levels.reduce((sum, level) => sum + (level > 0 ? 10 ** (level / 10) : 0), 0);
  return power ? 10 * Math.log10(power) : 0;
};
/** Nach den Lüftergesetzen: Drehzahl hoch fünf, Durchmesser hoch sieben. */
const fan = (size: number, rpm: number) => Math.max(0, 23 + 55 * Math.log10(rpm / 1800) + 70 * Math.log10(size / 120));
/** Eingebaute Lüfter in Rackgehäusen, nach Größe. */
const blower = (size: number, load: Load) => (size <= 60 ? { idle: 45, game: 50, full: 59 } : size <= 92 ? { idle: 34, game: 39, full: 49 } : { idle: 22, game: 26, full: 33 })[load];
const disk = (drive: Storage, load: Load) => (load === "idle" ? 28 : 32) - (/red plus|\bblue\b|barracuda/i.test(drive.name) && drive.capacityGb <= 8000 ? 4 : 0) - (diskLine(drive).label === "Rechenzentrum" ? 0 : 1);

/** Grafikkarte unter Volllast. Dünne Karten mit viel Abwärme drehen höher. */
const card = (gpu: Gpu) => 30 + 9 * Math.log10(gpu.tdp / 100) + (gpu.slots < 2.5 && gpu.tdp > 220 ? 4 : 0);

/** Für die Suche nach „leise“: langsame Lüfter, gedämmte Gehäuse, Kühler mit Reserve, Karten mit wenig Abwärme. */
export function isQuiet(part: Part) {
  if (/silent|quiet/i.test(part.name)) return true;
  if (part.category === "fan") return fan(part.size, part.rpm * 0.8) < 17;
  if (part.category === "case") return part.style === "silent";
  if (part.category === "cooler") return part.tdpRating >= 240;
  return part.category === "gpu" && card(part) < 34;
}

export function noise(resolved: Resolved) {
  const { cooler, gpu, psu, box, fans, storage } = resolved;
  const rows: NoiseRow[] = [];
  const add = (label: string, count: number, level: (load: Load) => number) => {
    const [idle, game, full] = LOADS.map((load) => { const one = Math.max(0, level(load)); return one ? one + 10 * Math.log10(count) : 0; });
    if (full) rows.push({ label, count, idle, game, full });
  };
  const chip = activeCpu(resolved);
  const rack = box?.style === "rack";

  if (cooler && chip) {
    // Der Lüfter dreht so schnell, wie es die Abwärme im Verhältnis zur Kühlleistung verlangt.
    const share = (load: Load) => Math.min(1, Math.max(0.35, ((load === "idle" ? 0.1 : load === "game" ? 0.55 : 1) * chip.maxW) / cooler.tdpRating));
    if (cooler.kind === "aio") add("Wasserkühlung", 1, (load) => addLevels([21, 33 + 55 * Math.log10(share(load))]));
    else add("CPU-Kühler", 1, (load) => (rack && (cooler.heightMm ?? 0) <= 70 ? 46 : (cooler.heightMm ?? 160) <= 75 ? 37 : 31) + 55 * Math.log10(share(load)));
  }
  // Im Leerlauf stehen die Lüfter aktueller Karten still.
  const pumps = resolved.loop.filter((part) => part.kind === "pump").length;
  if (pumps) add("Wasserpumpe", pumps, (load) => (load === "idle" ? 17 : 22));
  if (gpu && !gpu.block) add("Grafikkarte", 1, (load) => (load === "idle" ? 0 : card(gpu) - (load === "game" ? 1 : 0)));
  const speed = { idle: 0.4, game: 0.6, full: 0.8 };
  const single = fans.reduce((sum, item) => sum + item.pack, 0);
  if (single) add("Gehäuselüfter", 1, (load) => addLevels(fans.map((item) => fan(item.size, item.rpm * speed[load]) + 10 * Math.log10(item.pack))));
  for (const item of box?.included ?? []) add(`Eingebaute ${item.size}-mm-Lüfter`, item.count, (load) => (rack ? blower(item.size, load) : fan(item.size, 1200 * (speed[load] + 0.2))));
  const drives = storage.filter((drive) => drive.kind === "HDD");
  if (drives.length) add(drives.length === 1 ? "Festplatte" : `${drives.length} Festplatten`, 1, (load) => addLevels(drives.map((drive) => disk(drive, load))));
  if (psu) {
    const draw = (gpu?.tdp ?? 0) + (chip?.maxW ?? 0);
    // Redundante Netzteile haben winzige Lüfter, andere stehen bei kleiner Last oft still.
    if (psu.modules) add("Netzteile", 1, (load) => ({ idle: 42, game: 45, full: 50 })[load]);
    else add("Netzteil", 1, (load) => { const share = (draw * (load === "idle" ? 0.15 : load === "game" ? 0.7 : 1)) / psu.watts; return share < 0.3 ? 0 : 14 + 22 * Math.min(1, share) + (psu.form === "ATX" ? 0 : 4); });
  }
  const sum = (load: Load) => Math.round(addLevels(rows.map((row) => row[load])));
  return { rows: rows.sort((a, b) => b.full - a.full), idle: sum("idle"), game: sum("game"), full: sum("full") };
}

/** In Worten. Im ruhigen Schlafzimmer sind es rund 20 dB(A), ein Gespräch liegt bei 55. */
export function noiseWord(level: number) {
  if (level < 20) return "kaum hörbar";
  if (level < 28) return "sehr leise";
  if (level < 34) return "leise";
  if (level < 40) return "deutlich hörbar";
  if (level < 48) return "laut";
  return "nichts für Wohnräume";
}
