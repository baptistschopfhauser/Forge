import type { ProfileId, SlotKey } from "./types";

export type Profile = {
  id: ProfileId;
  label: string;
  text: string;
  /** Reihenfolge der Teile: zuerst, was den Rest bestimmt. */
  order: SlotKey[];
};

const DESKTOP: SlotKey[] = ["cpu", "cooler", "motherboard", "memory", "gpu", "storage", "case", "fans", "psu", "expansion"];
/** Im kleinen Gehäuse entscheidet dessen Platz über alles andere. */
const COMPACT: SlotKey[] = ["case", "motherboard", "cpu", "cooler", "gpu", "memory", "storage", "psu", "fans", "expansion"];

export const PROFILES: Profile[] = [
  { id: "gaming", label: "Gaming-PC", text: "Grafikkarte und Prozessor passend zu Monitor und Budget.", order: DESKTOP },
  { id: "creator", label: "Workstation", text: "Viele Kerne, viel Arbeitsspeicher und eine Grafikkarte zum Rendern.", order: DESKTOP },
  { id: "sff", label: "Kompakt / SFF", text: "Mini-ITX auf wenig Raum. Das Gehäuse entscheidet, was hineinpasst.", order: COMPACT },
  { id: "homeserver", label: "Homeserver", text: "Ein einzelner, sparsamer Rechner, der rund um die Uhr für Container, Medien und Dienste läuft.", order: ["motherboard", "cpu", "cooler", "memory", "storage", "case", "psu", "fans", "expansion", "gpu"] },
  { id: "server", label: "Rackserver", text: "Erst das Rack, dann Server, Speicher, Netzwerk und USV, bis es voll ist.", order: ["case", "motherboard", "cpu", "cooler", "memory", "storage", "expansion", "psu", "fans", "gpu"] },
  { id: "nas", label: "NAS", text: "Viele Festplatten in einem Gehäuse. Forge rechnet aus, was davon im Verbund nutzbar bleibt.", order: ["case", "storage", "motherboard", "cpu", "cooler", "memory", "expansion", "psu", "fans", "gpu"] },
  { id: "htpc", label: "Wohnzimmer", text: "Flach und leise genug für das Regal unter dem Fernseher.", order: COMPACT },
  { id: "bench", label: "Open Bench", text: "Offener Aufbau zum Testen, ohne die Grenzen eines Gehäuses.", order: DESKTOP },
];

export const profileOf = (id: ProfileId) => PROFILES.find((profile) => profile.id === id) ?? PROFILES[0];

export function isHeadlessProfile(profile: ProfileId) {
  return profile === "nas" || profile === "homeserver" || profile === "server";
}

export function isProfile(value: string): value is ProfileId {
  return PROFILES.some((profile) => profile.id === value);
}

export const SLOT_LABEL: Record<SlotKey, string> = {
  cpu: "Prozessor",
  motherboard: "Mainboard",
  memory: "Arbeitsspeicher",
  gpu: "Grafikkarte",
  cooler: "Kühlung",
  case: "Gehäuse",
  psu: "Netzteil",
  storage: "Laufwerke",
  fans: "Gehäuselüfter",
  expansion: "Erweiterung",
};

export const CHECK_LIST: { title: string; detail: string }[] = [
  { title: "Sockel", detail: "CPU und Board müssen denselben Sockel haben. Verlötete Boards ersetzen die CPU." },
  { title: "Speicher", detail: "DDR-Generation passend zur CPU, UDIMM oder SO-DIMM, Riegelzahl, Kapazität, ECC, Dual-Channel und Vier-Riegel-Takt." },
  { title: "Format", detail: "ITX, mATX, ATX und E-ATX nur in Gehäusen, die das Format wirklich aufnehmen." },
  { title: "Grafikkarte", detail: "Länge, Slot-Dicke und ein freier Slot. Dicke Karten verdecken Nachbarslots. Ein Front-Radiator kürzt die nutzbare Länge." },
  { title: "Kühlung", detail: "Sockel, Kühlerhöhe, Radiatorgröße, Lüfterplätze die der Radiator belegt, TDP und RAM-Freigang." },
  { title: "Netzteil", detail: "Form, Baulänge, Watt gegen die Spitze, 12V-2x6 und die Zahl der 8-Pin-Stecker." },
  { title: "Lanes und Front", detail: "Ältere Boards drosseln neue Karten. Ein zweites M.2 kann den Slot auf x8 ziehen. USB-C vorn braucht den Header." },
  { title: "Laufwerke", detail: "M.2-Plätze, SATA- und SAS-Anschlüsse inklusive HBA, 2,5-Zoll und 3,5-Zoll-Schächte." },
  { title: "Karten", detail: "HBA, 10GbE und Capture brauchen einen Slot, den die GPU nicht zudeckt — elektrisch und mechanisch." },
  { title: "Board-Grenzen", detail: "VRM gegen die CPU-Last und BIOS-Stand für neuere Generationen." },
  { title: "Bild oder Kopf", detail: "Spiel- und Wohnzimmer-Builds brauchen einen Ausgang. Ein NAS darf kopflos sein." },
];
