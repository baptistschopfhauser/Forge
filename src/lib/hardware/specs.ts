import { SIDE_LABEL } from "./cases";
import { chipset } from "./chips";
import { caseUsbC, gpuPlugs } from "./facts";
import type { Part } from "./types";

export function eur(value: number) {
  return new Intl.NumberFormat("de-AT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

/** Höhen haben oft eine Nachkommastelle, im Deutschen mit Komma. */
export const mm = (value = 0) => `${value.toLocaleString("de-DE")} mm`;
const ghz = (value: number) => value.toLocaleString("de-DE", { minimumFractionDigits: 1 });

export function tb(gb: number) {
  if (gb >= 1000) {
    const tbValue = gb / 1000;
    return `${tbValue.toLocaleString("de", { maximumFractionDigits: 2 })} TB`;
  }
  return `${gb} GB`;
}

export function ramLook(part: Extract<Part, { category: "memory" }>): "fins" | "plate" | "bare" | "so" {
  if (part.dimm === "SO-DIMM") return "so";
  if (part.ecc) return "bare";
  if (part.type === "DDR4" && !part.rgb) return "fins";
  return "plate";
}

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
    case "expansion":
      return `${part.ports} · PCIe x${part.pcie}${part.extraSata ? ` · +${part.extraSata} SATA` : ""}`;
  }
}

export function specRows(part: Part): [string, string][] {
  switch (part.category) {
    case "cpu":
      return [
        ["Sockel", part.socket],
        ["Kerne", `${part.cores} / ${part.threads}`],
        ...(part.boostGhz ? [["Takt", `${part.baseGhz ? `${ghz(part.baseGhz)} bis ` : "bis "}${ghz(part.boostGhz)} GHz`] as [string, string]] : []),
        ...(part.l3Mb ? [["L3-Cache", `${part.l3Mb} MB`] as [string, string]] : []),
        ["Nennleistung", `${part.tdp} W`],
        ["Dauerlimit", `${part.watt} W`],
        ...(part.pcieGen ? [["PCIe", `${part.pcieGen}.0 · x${part.gpuLanes} zur Grafikkarte`] as [string, string]] : []),
        ["Speicher", part.ramNative ? Object.entries(part.ramNative).map(([type, speed]) => `${type}-${speed?.[0]}`).join(", ") : part.mem.join(", ")],
        ["ECC", part.ecc ? "unterstützt" : "nein"],
        ["iGPU", part.igpu ? "ja" : "nein"],
      ];
    case "motherboard":
      return [
        ["Sockel", part.integrated ? part.integrated.name : part.socket],
        ["Format", part.form],
        ["Chipsatz", part.chipset],
        ["RAM", `${part.memoryType} ${part.dimm} · ${part.memorySlots} Slots · ${part.maxMemoryGb} GB`],
        ["ECC", { none: "nein", optional: "möglich", required: "Pflicht" }[part.ecc]],
        ["M.2 / SATA", `${part.m2} / ${part.sata}`],
        ["PCIe", part.pcie.length ? `${chipset(part).gpuGen}.0 · ${part.pcie.map((slot) => `x${slot}`).join(", ")}` : "—"],
        ["WLAN", part.wifi ? "ja" : "nein"],
        ["IPMI", part.ipmi ? "ja" : "nein"],
        ...(part.cpuWatts ? [["Prozessoren bis", `${part.cpuWatts} W TDP`] as [string, string]] : []),
        ["Spannungswandler", { entry: "Einstieg", mid: "Mittelklasse", high: "stark", extreme: "sehr stark" }[part.vrm]],
      ];
    case "memory":
      return [
        ["Kit", `${part.sizeGb} GB (${part.sticks}×)`],
        ["Typ", `${part.type} ${part.dimm}`],
        ["Takt", `${part.speed} CL${part.cas}`],
        ["Höhe", `${mm(part.heightMm)}`],
        ["Profil", ramLookLabel(part)],
        ["ECC", part.ecc ? "ja" : "nein"],
      ];
    case "gpu":
      return [
        ["Grafikspeicher", `${part.vram} GB${part.memory ? ` ${part.memory}` : ""}`],
        ...(part.shaders ? [["Recheneinheiten", part.shaders.toLocaleString("de-DE")] as [string, string]] : []),
        ["Länge", `${part.lengthMm} mm`],
        ["Dicke", `${part.slots} Slot`],
        ["Leistungsaufnahme", `${part.tdp} W`],
        ["Stromstecker", part.needsAtx3 ? "12V-2x6" : gpuPlugs(part).pin8 ? `${gpuPlugs(part).pin8}× 8-Pin` : "keiner"],
        ...(part.psuMin ? [["Netzteil", `ab ${part.psuMin} W empfohlen`] as [string, string]] : []),
        ["PCIe", `${part.pcieGen ?? 4}.0 · x${part.pcie}`],
      ];
    case "storage":
      return [
        ["Art", part.kind],
        ["Kapazität", tb(part.capacityGb)],
        ["Bauform", part.form === "M.2" ? "M.2" : part.form === "2.5" ? "2,5″" : "3,5″"],
        ["Schnittstelle", part.iface],
        ...(part.seqRead ? [["Lesen", `${part.seqRead} MB/s`] as [string, string]] : []),
      ];
    case "cooler":
      return [
        ["Art", part.kind === "aio" ? "AiO" : "Luft"],
        ["Limit", part.kind === "aio" ? `${part.radiatorMm} mm` : `${mm(part.heightMm)}`],
        ["TDP", `${part.tdpRating} W`],
        ["Sockel", part.sockets.join(", ")],
        ["RAM-Freigang", part.ramClearanceMm ? `${mm(part.ramClearanceMm)}` : "—"],
      ];
    case "case":
      return [
        ["Formate", part.forms.join(", ")],
        ["GPU", `${part.maxGpuMm} mm · ${part.maxGpuSlots} Slot`],
        ["Kühler", `${mm(part.maxCoolerMm)}`],
        ...(part.outerMm ? [["Außenmaß B × T × H", `${part.outerMm.join(" × ")} mm`] as [string, string]] : []),
        ...(part.sides
          ? Object.entries(part.sides).flatMap(([side, spot]): [string, string][] =>
              spot.rads?.length ? [[`Radiator ${SIDE_LABEL[side as keyof typeof SIDE_LABEL]}`, `bis ${Math.max(...spot.rads)} mm`]] : [])
          : [["Radiatoren", part.radiators.length ? `${part.radiators.join(", ")} mm` : "keine"] as [string, string]]),
        ["Netzteil", `${part.psuForm.join("/")}${part.maxPsuMm ? ` · max ${part.maxPsuMm} mm` : ""}${part.psuId ? " · liegt bei" : ""}`],
        ["Schächte", part.drive25 > 0 ? `${part.drive35 ? `${part.drive35}× 3,5″ · ` : ""}${part.drive25}× 2,5″` : `${part.drive35}× 3,5″ oder 2,5″`],
        ...(part.expander ? [["Backplane", "SAS-Expander, braucht eine HBA-Karte"] as [string, string]] : []),
        ["Lüfterplätze", part.mounts.map((mount) => `${mount.spots}× ${mount.size} mm`).join(" oder ")],
        ...(part.included ? [["Mitgeliefert", part.included.map((item) => `${item.count}× ${item.size} mm`).join(", ") || "keine Lüfter"] as [string, string]] : []),
        ["USB-C vorn", caseUsbC(part) ? "ja" : "nein"],
        ["Volumen", `${part.volumeL} L`],
      ];
    case "psu":
      return [
        ["Leistung", part.modules ? `${part.watts} W je Modul, ${part.modules} Module, eines genügt` : `${part.watts} W`],
        ["Format", `${part.form} · ${part.lengthMm} mm`],
        ["Effizienz", part.efficiency],
        ["Kabel", part.form === "CRPS" || part.form === "Supermicro" ? "am Stromverteiler des Gehäuses" : { full: "voll modular", semi: "teilmodular", non: "fest" }[part.modular]],
        ["ATX 3 mit 12V-2x6", part.atx3 ? "ja" : "nein"],
      ];
    case "fan":
      return [
        ["Maß", `${part.size} mm`],
        ["Pack", `${part.pack}`],
        ["Drehzahl", `${part.rpm}`],
        ["RGB", part.rgb ? "ja" : "nein"],
      ];
    case "expansion":
      return [
        ["Art", part.kind],
        ["PCIe", `x${part.pcie}`],
        ["Ports", part.ports],
        ["Extra-SATA", part.extraSata ? `${part.extraSata}` : "—"],
      ];
  }
}
