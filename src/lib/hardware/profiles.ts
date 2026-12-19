import type { ProfileId, SlotKey } from "./types";

export type Profile = {
  id: ProfileId;
  label: string;
  kicker: string;
  text: string;
};

export const PROFILES: Profile[] = [
  {
    id: "gaming",
    label: "Gaming-PC",
    kicker: "Desktop",
    text: "Volle Plattform mit eigener Grafikkarte, Tower oder Midi.",
  },
  {
    id: "creator",
    label: "Workstation",
    kicker: "Arbeit",
    text: "Viel RAM, starke GPU, ECC sobald das Board es hergibt.",
  },
  {
    id: "sff",
    label: "Kompakt / SFF",
    kicker: "Klein",
    text: "Mini-ITX, SFX-Netzteile, enge Kühlerhöhen und kurze GPUs.",
  },
  {
    id: "homeserver",
    label: "Homeserver",
    kicker: "Homelab",
    text: "Für Container, virtuelle Maschinen, Medien und Dienste im Heimnetz.",
  },
  {
    id: "server",
    label: "Rackserver",
    kicker: "19-Zoll-Rack",
    text: "EPYC und Xeon, ECC-RDIMMs, IPMI, HBA und Netzwerk für den Rack-Einbau.",
  },
  {
    id: "nas",
    label: "NAS",
    kicker: "Schächte",
    text: "Laufwerksschächte, SATA, HBA und ECC. Kopflos ist erlaubt.",
  },
  {
    id: "htpc",
    label: "Wohnzimmer",
    kicker: "Flach",
    text: "Niedrige Gehäuse, Low-Profile, iGPU oder schmale Karte.",
  },
  {
    id: "bench",
    label: "Open Bench",
    kicker: "Offen",
    text: "Testbench ohne die engen Limits eines geschlossenen Towers.",
  },
];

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
