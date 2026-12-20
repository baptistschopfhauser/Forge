import { partWatts } from "./facets";
import { popularity } from "./popular";
import { GRADES } from "./specs";
import type { Part, SlotKey } from "./types";

/** `rank`: kleinster Wert zuerst. Ohne Wert zählt nur der Preis. */
type Sort = { id: string; label: string; rank?: (part: Part) => number };

const of = <C extends Part["category"]>(category: C, rank: (part: Extract<Part, { category: C }>) => number) =>
  (part: Part) => (part.category === category ? rank(part as Extract<Part, { category: C }>) : 0);

const price: Sort[] = [{ id: "asc", label: "Günstigste zuerst" }, { id: "desc", label: "Teuerste zuerst", rank: (part) => -part.price }];
const watt: Sort = { id: "watt", label: "Sparsamste zuerst", rank: partWatts };

const BEST: Record<SlotKey, Sort[]> = {
  cpu: [
    { id: "value", label: "Beste Preis-Leistung", rank: of("cpu", (part) => part.price / part.score) },
    { id: "power", label: "Beste Leistung", rank: of("cpu", (part) => -part.score) },
    { id: "cores", label: "Meiste Kerne", rank: of("cpu", (part) => -part.cores) }, watt,
  ],
  gpu: [
    { id: "value", label: "Beste Preis-Leistung", rank: of("gpu", (part) => part.price / part.tier) },
    { id: "power", label: "Beste Leistung", rank: of("gpu", (part) => -part.tier) },
    { id: "vram", label: "Meister Grafikspeicher", rank: of("gpu", (part) => -part.vram) }, watt,
    { id: "small", label: "Kürzeste Karte", rank: of("gpu", (part) => part.lengthMm) },
  ],
  memory: [
    { id: "value", label: "Günstigste je GB", rank: of("memory", (part) => part.price / part.sizeGb) },
    { id: "size", label: "Meister Arbeitsspeicher", rank: of("memory", (part) => -part.sizeGb) },
    { id: "power", label: "Schnellster Speicher", rank: of("memory", (part) => -part.speed + part.cas / 100) },
  ],
  storage: [
    { id: "value", label: "Günstigste je TB", rank: of("storage", (part) => part.price / part.capacityGb) },
    { id: "size", label: "Meister Speicher", rank: of("storage", (part) => -part.capacityGb) },
    // Ohne Angabe zählt, was die Schnittstelle üblicherweise schafft.
    { id: "power", label: "Schnellster Speicher", rank: of("storage", (part) => -(part.seqRead ?? (part.kind === "HDD" ? 250 : part.iface === "NVMe" ? 3500 : 550))) },
  ],
  psu: [
    { id: "value", label: "Günstigste je Watt", rank: of("psu", (part) => part.price / (part.watts * (part.modules ?? 1))) },
    { id: "power", label: "Meiste Watt", rank: of("psu", (part) => -part.watts) },
    { id: "grade", label: "Höchste Effizienz", rank: of("psu", (part) => -GRADES.indexOf(part.efficiency)) },
  ],
  cooler: [
    { id: "value", label: "Beste Preis-Leistung", rank: of("cooler", (part) => part.price / part.tdpRating) },
    { id: "power", label: "Stärkste Kühlung", rank: of("cooler", (part) => -part.tdpRating) },
    { id: "small", label: "Flachster Kühler", rank: of("cooler", (part) => part.heightMm ?? 999) },
  ],
  motherboard: [
    { id: "power", label: "Beste Ausstattung", rank: of("motherboard", (part) => -(["entry", "mid", "high", "extreme"].indexOf(part.vrm) * 10 + part.m2 * 2 + part.sata / 4 + Number(part.wifi))) },
  ],
  case: [
    { id: "size", label: "Meister Platz", rank: of("case", (part) => -part.volumeL) },
    { id: "small", label: "Kleinstes Gehäuse", rank: of("case", (part) => part.volumeL) },
  ],
  fans: [
    { id: "value", label: "Günstigste je Lüfter", rank: of("fan", (part) => part.price / part.pack) },
    { id: "quiet", label: "Leiseste zuerst", rank: of("fan", (part) => part.rpm) },
    { id: "power", label: "Meiste Luft", rank: of("fan", (part) => -part.rpm * part.size ** 2) },
  ],
  loop: [
    { id: "size", label: "Größter Radiator", rank: of("loop", (part) => -(part.radiatorMm ?? 0) * (part.thickMm ?? 0)) },
  ],
  expansion: [],
  monitor: [
    { id: "hz", label: "Höchste Bildrate", rank: of("monitor", (part) => -part.hz) },
    { id: "size", label: "Größtes Bild", rank: of("monitor", (part) => -part.inch) },
    { id: "power", label: "Schärfstes Bild", rank: of("monitor", (part) => -Math.hypot(...part.px) / part.inch) },
  ],
};

const popular: Sort = {
  id: "popular", label: "Beliebte zuerst",
  rank: (part) => popularity(part, (category) => { const slot = category === "fan" ? "fans" : category; return compareParts(slot, firstSort(slot)); }),
};

/** Auswahl je Teileart. Ohne Teileart bleibt, was für alle gilt. */
export const sortsFor = (slot?: SlotKey): Sort[] => [popular, ...(slot ? BEST[slot] : [watt]), ...price, { id: "name", label: "Name A–Z" }];

/** Voreinstellung: so viel wie möglich fürs Geld, wo sich das messen lässt. */
export const firstSort = (slot: SlotKey) => (BEST[slot].some((sort) => sort.id === "value") ? "value" : "asc");

/** Was es nicht neu zu kaufen gibt, steht in jeder Rangliste hinten. */
export function compareParts(slot: SlotKey | undefined, id: string) {
  const sorts = sortsFor(slot);
  const { rank } = sorts.find((sort) => sort.id === id) ?? sorts[0];
  if (id === "name") return (a: Part, b: Part) => a.name.localeCompare(b.name, "de");
  return (a: Part, b: Part) => Number(!!a.gone) - Number(!!b.gone) || (rank ? rank(a) - rank(b) : 0) || a.price - b.price;
}
