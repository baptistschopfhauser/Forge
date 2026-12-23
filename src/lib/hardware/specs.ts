import { SIDE_LABEL } from "./cases";
import { chipset } from "./chips";
import { caseUsbC, gpuPlugs } from "./facts";
import type { Expansion, LoopPart, Part, Psu } from "./types";

const EURO = new Intl.NumberFormat("de-AT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export const eur = (value: number) => EURO.format(value);

/** Höhen haben oft eine Nachkommastelle, im Deutschen mit Komma. */
export const mm = (value = 0) => `${value.toLocaleString("de-DE")} mm`;
const ghz = (value: number) => value.toLocaleString("de-DE", { minimumFractionDigits: 1 });

const inches = (value: number) => `${value.toLocaleString("de-DE")}″`;

export const GRADES: Psu["efficiency"][] = ["Standard", "Bronze", "Silver", "Gold", "Platinum", "Titanium"];

export const CARD_KIND: Record<Expansion["kind"], string> = {
  hba: "Speichercontroller", nic: "Netzwerk", wifi: "WLAN", sound: "Soundkarte", usb: "USB", m2: "M.2-Adapter", capture: "Videoaufnahme",
};

export const LOOP_KIND: Record<LoopPart["kind"], string> = {
  cpublock: "Block für den Prozessor", gpublock: "Block für die Grafikkarte", pump: "Pumpe mit Behälter", radiator: "Radiator", tube: "Schlauch oder Rohr", fitting: "Anschlussstücke", fluid: "Kühlmittel",
};
export const BORE: Record<NonNullable<LoopPart["bore"]>, string> = { "16/10": "Schlauch 16/10 mm", "16": "festes Rohr 16 mm" };

export function tb(gb: number) {
  if (gb >= 1000) {
    const tbValue = gb / 1000;
    return `${tbValue.toLocaleString("de", { maximumFractionDigits: 2 })} TB`;
  }
  return `${gb} GB`;
}

/** Module ohne Kühlblech: Chiphersteller, Büro- und Serverware. */
const BARE = /^(samsung|sk hynix|micron) |udimm|valueram|adata premier|g\.skill value|mushkin essentials/i;

export function ramLook(part: Extract<Part, { category: "memory" }>): "fins" | "plate" | "bare" | "so" {
  if (part.dimm === "SO-DIMM") return "so";
  if (part.ecc || BARE.test(`${part.brand} ${part.name}`)) return "bare";
  if (part.type === "DDR4" && !part.rgb) return "fins";
  return "plate";
}

/** Suche im Preisvergleich, dort stehen auch Bestand und Lieferzeit. */
export const geizhals = ({ brand, name }: Pick<Part, "brand" | "name">) => `https://geizhals.eu/?fs=${encodeURIComponent(`${brand} ${name}`)}`;

export function ramLookLabel(part: Extract<Part, { category: "memory" }>) {
  const look = ramLook(part);
  if (look === "so") return "SO-DIMM";
  if (look === "bare") return "Platine mit Chips";
  if (look === "fins") return "Kühlrippen";
  return "Metallplatte";
}

export function blurb(part: Part): string {
  return part.gone ? `${facts(part)} · ${part.gone}` : facts(part);
}

function facts(part: Part): string {
  switch (part.category) {
    case "cpu":
      return `${part.cores}C/${part.threads}T · ${part.socket} · ${part.tdp} W${part.igpu ? " · iGPU" : ""}`;
    case "motherboard":
      return part.integrated
        ? `${part.integrated.name} verlötet · ${part.form} · ${part.memoryType} ${part.dimm}`
        : `${part.socket} · ${part.form} · ${part.chipset} · ${part.memoryType}`;
    case "memory":
      return `${part.sizeGb} GB · ${part.sticks}× · ${part.type} ${part.dimm} · ${part.speed} · ${mm(part.heightMm)}`;
    case "gpu":
      return `${part.vram} GB · ${part.lengthMm} mm · ${part.slots} Slot · ${part.tdp} W`;
    case "storage":
      return `${part.kind} · ${tb(part.capacityGb)} · ${part.form === "M.2" ? "M.2" : part.form === "2.5" ? "2,5″" : "3,5″"} · ${part.iface}`;
    case "cooler":
      return part.kind === "aio" ? `AiO ${part.radiatorMm} mm · bis ${part.tdpRating} W` : `Luft ${mm(part.heightMm)} · bis ${part.tdpRating} W`;
    case "case":
      return `${part.forms.join("/")} · GPU ${part.maxGpuMm} mm · Kühler ${mm(part.maxCoolerMm)} · ${part.drive35 ? `${part.drive35}× 3,5″` : `${part.drive25}× 2,5″`}${part.psuId ? " · mit Netzteil" : ""}`;
    case "psu":
      return `${part.modules ? `${part.modules}× ` : ""}${part.watts} W · ${part.form} · ${part.lengthMm} mm · ${part.efficiency}${part.atx3 ? " · ATX 3" : ""}`;
    case "fan":
      return `${part.size} mm · ${part.pack}× · ${part.rpm} U/min${part.rgb ? " · RGB" : ""}`;
    case "loop":
      return [
        LOOP_KIND[part.kind], part.sockets?.join(", "), part.cards && `${part.cards.length === 1 ? "1 Karte" : `${part.cards.length} Karten`} im Katalog`,
        part.radiatorMm && `${part.radiatorMm} mm`, part.thickMm && `${part.thickMm} mm dick`, part.ml && (part.ml >= 1000 ? `${part.ml / 1000} l` : `${part.ml} ml`), part.bore && BORE[part.bore], part.count && `${part.count} Stück`,
      ].filter(Boolean).join(" · ");
    case "expansion":
      return `${part.ports} · PCIe x${part.pcie}${part.extraSata ? ` · +${part.extraSata} SATA` : ""}`;
    case "monitor":
      return `${inches(part.inch)} · ${part.px.join(" × ")} · ${part.hz} Hz · ${part.panel}${part.curve ? " · gebogen" : ""}`;
  }
}

/** Zeile im Datenblatt. `good` steht nur, wo sich sagen lässt, was besser ist: je größer, desto besser. */
export type Row = [label: string, value: string, good?: number];

export function specRows(part: Part): Row[] {
  switch (part.category) {
    case "cpu":
      return [
        ["Sockel", part.socket],
        ["Kerne", `${part.cores} / ${part.threads}`, part.cores * 1000 + part.threads],
        ...(part.boostGhz ? [["Takt", `${part.baseGhz ? `${ghz(part.baseGhz)} bis ` : "bis "}${ghz(part.boostGhz)} GHz`, part.boostGhz] as Row] : []),
        ...(part.l3Mb ? [["L3-Cache", `${part.l3Mb} MB`, part.l3Mb] as Row] : []),
        ["Nennleistung", `${part.tdp} W`, -part.tdp],
        ["Dauerlimit", `${part.watt} W`, -part.watt],
        ...(part.pcieGen ? [["PCIe", `${part.pcieGen}.0 · x${part.gpuLanes} zur Grafikkarte`, part.pcieGen] as Row] : []),
        ["Speicher", part.ramNative ? Object.entries(part.ramNative).map(([type, speed]) => `${type}-${speed?.[0]}`).join(", ") : part.mem.join(", ")],
        ["ECC", part.ecc ? "unterstützt" : "nein", Number(part.ecc)],
        ["iGPU", part.igpu ? "ja" : "nein", Number(part.igpu)],
      ];
    case "motherboard":
      return [
        ["Sockel", part.integrated ? part.integrated.name : part.socket],
        ["Format", part.form],
        ["Chipsatz", part.chipset],
        ["RAM", `${part.memoryType} ${part.dimm} · ${part.memorySlots} Slots · ${part.maxMemoryGb} GB`, part.maxMemoryGb],
        ["ECC", { none: "nein", optional: "möglich", required: "Pflicht" }[part.ecc]],
        ["M.2 / SATA", `${part.m2} / ${part.sata}`, part.m2 * 100 + part.sata],
        ["PCIe", part.pcie.length ? `${chipset(part).gpuGen}.0 · ${part.pcie.map((slot) => `x${slot}`).join(", ")}` : "—"],
        ["WLAN", part.wifi ? "ja" : "nein", Number(part.wifi)],
        ["IPMI", part.ipmi ? "ja" : "nein"],
        ...(part.cpuWatts ? [["Prozessoren bis", `${part.cpuWatts} W TDP`] as Row] : []),
        ["Spannungswandler", { entry: "Einstieg", mid: "Mittelklasse", high: "stark", extreme: "sehr stark" }[part.vrm], ["entry", "mid", "high", "extreme"].indexOf(part.vrm)],
      ];
    case "memory":
      return [
        ["Kit", `${part.sizeGb} GB (${part.sticks}×)`, part.sizeGb],
        ["Typ", `${part.type} ${part.dimm}`],
        ["Takt", `${part.speed} CL${part.cas}`, part.speed - part.cas],
        ["Höhe", `${mm(part.heightMm)}`, -part.heightMm],
        ["Profil", ramLookLabel(part)],
        ["ECC", part.ecc ? "ja" : "nein"],
      ];
    case "gpu":
      return [
        ["Grafikspeicher", `${part.vram} GB${part.memory ? ` ${part.memory}` : ""}`, part.vram],
        ...(part.shaders ? [["Recheneinheiten", part.shaders.toLocaleString("de-DE")] as Row] : []),
        ["Länge", `${part.lengthMm} mm`, -part.lengthMm],
        ["Dicke", `${part.slots} Slot`, -part.slots],
        ["Leistungsaufnahme", `${part.tdp} W`, -part.tdp],
        ["Stromstecker", part.needsAtx3 ? "12V-2x6" : gpuPlugs(part).pin8 ? `${gpuPlugs(part).pin8}× 8-Pin` : "keiner"],
        ...(part.psuMin ? [["Netzteil", `ab ${part.psuMin} W empfohlen`] as Row] : []),
        ["PCIe", `${part.pcieGen ?? 4}.0 · x${part.pcie}`],
      ];
    case "storage":
      return [
        ["Art", part.kind],
        ["Kapazität", tb(part.capacityGb), part.capacityGb],
        ["Bauform", part.form === "M.2" ? "M.2" : part.form === "2.5" ? "2,5″" : "3,5″"],
        ["Schnittstelle", part.iface],
        ...(part.seqRead ? [["Lesen", `${part.seqRead} MB/s`, part.seqRead] as Row] : []),
      ];
    case "cooler":
      return [
        ["Art", part.kind === "aio" ? "AiO" : "Luft"],
        ["Limit", part.kind === "aio" ? `${part.radiatorMm} mm` : `${mm(part.heightMm)}`],
        ["TDP", `${part.tdpRating} W`, part.tdpRating],
        ["Sockel", part.sockets.join(", ")],
        ["RAM-Freigang", part.ramClearanceMm ? `${mm(part.ramClearanceMm)}` : "—"],
      ];
    case "case":
      return [
        ["Formate", part.forms.join(", ")],
        ["GPU", `${part.maxGpuMm} mm · ${part.maxGpuSlots} Slot`, part.maxGpuMm],
        ["Kühler", `${mm(part.maxCoolerMm)}`, part.maxCoolerMm],
        ...(part.outerMm ? [["Außenmaß B × T × H", `${part.outerMm.join(" × ")} mm`] as Row] : []),
        ...(part.sides
          ? Object.entries(part.sides).flatMap(([side, spot]): Row[] =>
              spot.rads?.length ? [[`Radiator ${SIDE_LABEL[side as keyof typeof SIDE_LABEL]}`, `bis ${Math.max(...spot.rads)} mm`] as Row] : [])
          : [["Radiatoren", part.radiators.length ? `${part.radiators.join(", ")} mm` : "keine"] as Row]),
        ["Netzteil", `${part.psuForm.join("/")}${part.maxPsuMm ? ` · max ${part.maxPsuMm} mm` : ""}${part.psuId ? " · liegt bei" : ""}`],
        ["Schächte", part.drive25 > 0 ? `${part.drive35 ? `${part.drive35}× 3,5″ · ` : ""}${part.drive25}× 2,5″` : `${part.drive35}× 3,5″ oder 2,5″`],
        ...(part.expander ? [["Backplane", "SAS-Expander, braucht eine HBA-Karte"] as Row] : []),
        ["Lüfterplätze", part.mounts.map((mount) => `${mount.spots}× ${mount.size} mm`).join(" oder ")],
        ...(part.included ? [["Mitgeliefert", part.included.map((item) => `${item.count}× ${item.size} mm`).join(", ") || "keine Lüfter"] as Row] : []),
        ["USB-C vorn", caseUsbC(part) ? "ja" : "nein", Number(caseUsbC(part))],
        ["Volumen", `${part.volumeL} L`],
      ];
    case "psu":
      return [
        ["Leistung", part.modules ? `${part.watts} W je Modul, ${part.modules} Module, eines genügt` : `${part.watts} W`, part.watts],
        ["Format", `${part.form} · ${part.lengthMm} mm`],
        ["Effizienz", part.efficiency, GRADES.indexOf(part.efficiency)],
        ["Kabel", part.form === "CRPS" || part.form === "Supermicro" ? "am Stromverteiler des Gehäuses" : { full: "voll modular", semi: "teilmodular", non: "fest" }[part.modular]],
        ["ATX 3 mit 12V-2x6", part.atx3 ? "ja" : "nein", Number(part.atx3)],
      ];
    case "fan":
      return [
        ["Maß", `${part.size} mm`],
        ["Pack", `${part.pack}`, part.pack],
        ["Drehzahl", `${part.rpm}`],
        ["RGB", part.rgb ? "ja" : "nein"],
      ];
    case "loop":
      return [
        ["Art", LOOP_KIND[part.kind]],
        ...(part.sockets ? [["Sockel", part.sockets.join(", ")] as Row] : []),
        ...(part.radiatorMm ? [["Größe", `${part.radiatorMm} mm`, part.radiatorMm] as Row] : []),
        ...(part.thickMm ? [["Dicke", `${part.thickMm} mm, mit Lüftern ${part.thickMm + 25} mm`] as Row] : []),
        ...(part.lengthMm ? [["Länge", `${part.lengthMm} mm`, -part.lengthMm] as Row] : []),
        ...(part.heightMm ? [["Höhe", `${part.guessed ? "etwa " : ""}${part.heightMm} mm`] as Row] : []),
        ...(part.ml ? [["Inhalt", `${part.guessed ? "etwa " : ""}${part.ml} ml`, part.ml] as Row] : []),
        ...(part.bore ? [["Passt zu", BORE[part.bore]] as Row] : []),
        ...(part.count ? [["Pack", `${part.count}`, part.count] as Row] : []),
        ...(part.watt ? [["Verbrauch", `etwa ${part.watt} W`, -part.watt] as Row] : []),
      ];
    case "expansion":
      return [
        ["Art", CARD_KIND[part.kind]],
        ["PCIe", `x${part.pcie}`],
        ["Ports", part.ports],
        ["Extra-SATA", part.extraSata ? `${part.extraSata}` : "—", part.extraSata],
        ["Extra-M.2", part.extraM2 ? `${part.extraM2}` : "—", part.extraM2 ?? 0],
        ...(part.only ? [["Plattform", `nur ${part.only}`] as Row] : []),
      ];
    case "monitor":
      return [
        ["Größe", inches(part.inch)],
        ["Auflösung", part.px.join(" × "), part.px[0] * part.px[1]],
        ["Bildrate", `${part.hz} Hz`, part.hz],
        ["Panel", part.panel],
        ["Form", part.curve ? `gebogen, ${part.curve}R` : "flach"],
        ["Verbrauch", `etwa ${part.watt} W`, -part.watt],
      ];
  }
}
