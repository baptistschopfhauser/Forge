import type { Part, SlotKey } from "./types";

export type FacetOption = { id: string; label: string; test: (part: Part) => boolean };
export type FacetGroup = { key: string; label: string; options: FacetOption[] };

function opt(id: string, label: string, test: (part: Part) => boolean): FacetOption {
  return { id, label, test };
}

export function facetGroups(slot: SlotKey): FacetGroup[] {
  if (slot === "cpu") {
    return [
      { key: "socket", label: "Sockel", options: ["AM4", "AM5", "LGA1151", "LGA1200", "LGA1700", "LGA1851", "SP3", "SP5", "SP6", "LGA4677", "LGA4710"].map((id) => opt(id, id, (part) => part.category === "cpu" && part.socket === id)) },
      { key: "cores", label: "Kerne", options: [opt("6", "bis 6", (part) => part.category === "cpu" && part.cores <= 6), opt("8", "8", (part) => part.category === "cpu" && part.cores === 8), opt("16", "12–16", (part) => part.category === "cpu" && part.cores >= 12 && part.cores <= 16), opt("32", "24+", (part) => part.category === "cpu" && part.cores >= 24)] },
      { key: "igpu", label: "iGPU", options: [opt("ja", "mit iGPU", (part) => part.category === "cpu" && part.igpu), opt("nein", "ohne iGPU", (part) => part.category === "cpu" && !part.igpu)] },
      { key: "ecc", label: "ECC", options: [opt("ja", "ECC", (part) => part.category === "cpu" && part.ecc)] },
    ];
  }
  if (slot === "motherboard") {
    return [
      { key: "form", label: "Format", options: ["ITX", "mATX", "ATX", "EATX"].map((id) => opt(id, id, (part) => part.category === "motherboard" && part.form === id)) },
      { key: "mem", label: "RAM", options: [opt("DDR4", "DDR4", (part) => part.category === "motherboard" && part.memoryType === "DDR4"), opt("DDR5", "DDR5", (part) => part.category === "motherboard" && part.memoryType === "DDR5"), opt("RDIMM", "RDIMM", (part) => part.category === "motherboard" && part.dimm === "RDIMM"), opt("ECC", "ECC", (part) => part.category === "motherboard" && part.ecc !== "none")] },
      { key: "net", label: "Extra", options: [opt("wifi", "WLAN", (part) => part.category === "motherboard" && part.wifi), opt("ipmi", "IPMI", (part) => part.category === "motherboard" && part.ipmi)] },
    ];
  }
  if (slot === "memory") {
    return [
      { key: "type", label: "Typ", options: [opt("DDR4", "DDR4", (part) => part.category === "memory" && part.type === "DDR4"), opt("DDR5", "DDR5", (part) => part.category === "memory" && part.type === "DDR5"), opt("RDIMM", "RDIMM", (part) => part.category === "memory" && part.dimm === "RDIMM"), opt("SODIMM", "SO-DIMM", (part) => part.category === "memory" && part.dimm === "SO-DIMM"), opt("ECC", "ECC", (part) => part.category === "memory" && part.ecc)] },
      { key: "size", label: "Größe", options: [opt("32", "bis 32 GB", (part) => part.category === "memory" && part.sizeGb <= 32), opt("64", "64 GB", (part) => part.category === "memory" && part.sizeGb === 64), opt("128", "128 GB+", (part) => part.category === "memory" && part.sizeGb >= 128)] },
    ];
  }
  if (slot === "gpu") {
    return [
      { key: "vram", label: "VRAM", options: [opt("8", "bis 8 GB", (part) => part.category === "gpu" && part.vram <= 8), opt("12", "12–16 GB", (part) => part.category === "gpu" && part.vram >= 12 && part.vram <= 16), opt("24", "20 GB+", (part) => part.category === "gpu" && part.vram >= 20)] },
      { key: "len", label: "Länge", options: [opt("s", "bis 250 mm", (part) => part.category === "gpu" && part.lengthMm <= 250), opt("m", "251–320 mm", (part) => part.category === "gpu" && part.lengthMm > 250 && part.lengthMm <= 320), opt("l", "über 320 mm", (part) => part.category === "gpu" && part.lengthMm > 320)] },
      { key: "chip", label: "Chip", options: [opt("nvidia", "GeForce / RTX", (part) => part.category === "gpu" && /geforce|rtx/i.test(part.name)), opt("amd", "Radeon", (part) => part.category === "gpu" && /radeon/i.test(part.name)), opt("arc", "Arc", (part) => part.category === "gpu" && /arc/i.test(part.name))] },
    ];
  }
  if (slot === "storage") {
    return [
      { key: "kind", label: "Art", options: [opt("nvme", "NVMe", (part) => part.category === "storage" && part.iface === "NVMe"), opt("sata", "SATA", (part) => part.category === "storage" && part.iface === "SATA"), opt("sas", "SAS", (part) => part.category === "storage" && part.iface === "SAS"), opt("hdd", "HDD", (part) => part.category === "storage" && part.kind === "HDD")] },
      { key: "form", label: "Format", options: [opt("m2", "M.2", (part) => part.category === "storage" && part.form === "M.2"), opt("25", "2,5″", (part) => part.category === "storage" && part.form === "2.5"), opt("35", "3,5″", (part) => part.category === "storage" && part.form === "3.5")] },
      { key: "cap", label: "Kapazität", options: [opt("2", "bis 2 TB", (part) => part.category === "storage" && part.capacityGb <= 2000), opt("4", "4–8 TB", (part) => part.category === "storage" && part.capacityGb > 2000 && part.capacityGb <= 8000), opt("12", "über 8 TB", (part) => part.category === "storage" && part.capacityGb > 8000)] },
    ];
  }
  if (slot === "cooler") {
    return [
      { key: "kind", label: "Art", options: [opt("air", "Luft", (part) => part.category === "cooler" && part.kind === "air"), opt("aio", "AiO", (part) => part.category === "cooler" && part.kind === "aio")] },
      { key: "size", label: "Größe", options: [opt("low", "unter 80 mm", (part) => part.category === "cooler" && part.kind === "air" && (part.heightMm ?? 0) < 80), opt("240", "240 mm", (part) => part.category === "cooler" && part.radiatorMm === 240), opt("360", "360 mm", (part) => part.category === "cooler" && part.radiatorMm === 360), opt("420", "420 mm", (part) => part.category === "cooler" && part.radiatorMm === 420)] },
    ];
  }
  if (slot === "case") {
    return [
      { key: "style", label: "Art", options: ["gaming", "silent", "sff", "nas", "htpc", "open", "workstation", "rack"].map((id) => opt(id, id, (part) => part.category === "case" && part.style === id)) },
      { key: "form", label: "Board", options: [opt("ITX", "ITX", (part) => part.category === "case" && part.forms.includes("ITX") && part.forms.length === 1), opt("ATX", "mindestens ATX", (part) => part.category === "case" && part.forms.includes("ATX")), opt("EATX", "E-ATX", (part) => part.category === "case" && part.forms.includes("EATX"))] },
    ];
  }
  if (slot === "psu") {
    return [
      { key: "form", label: "Format", options: ["ATX", "SFX", "SFX-L", "1U", "2U", "CRPS", "Supermicro"].map((id) => opt(id, id, (part) => part.category === "psu" && part.form === id)) },
      { key: "watt", label: "Watt", options: [opt("650", "bis 650 W", (part) => part.category === "psu" && part.watts <= 650), opt("850", "750–850 W", (part) => part.category === "psu" && part.watts >= 750 && part.watts <= 850), opt("1000", "1000 W+", (part) => part.category === "psu" && part.watts >= 1000)] },
      { key: "atx3", label: "ATX 3", options: [opt("ja", "ATX 3", (part) => part.category === "psu" && part.atx3)] },
    ];
  }
  if (slot === "fans") {
    return [
      { key: "size", label: "Größe", options: [opt("120", "120 mm", (part) => part.category === "fan" && part.size === 120), opt("140", "140 mm", (part) => part.category === "fan" && part.size === 140)] },
      { key: "rgb", label: "Licht", options: [opt("rgb", "RGB", (part) => part.category === "fan" && part.rgb), opt("plain", "ohne RGB", (part) => part.category === "fan" && !part.rgb)] },
    ];
  }
  return [{ key: "kind", label: "Art", options: [opt("hba", "HBA", (part) => part.category === "expansion" && part.kind === "hba"), opt("nic", "Netzwerk", (part) => part.category === "expansion" && part.kind === "nic"), opt("capture", "Capture", (part) => part.category === "expansion" && part.kind === "capture")] }];
}

export function passesFacets(part: Part, slot: SlotKey, facets: Record<string, string>) {
  for (const group of facetGroups(slot)) {
    const picked = facets[group.key];
    if (!picked || picked === "alle") continue;
    const option = group.options.find((item) => item.id === picked);
    if (option && !option.test(part)) return false;
  }
  return true;
}

export function partWatts(part: Part) {
  if (part.category === "psu") return part.watts;
  return part.watt;
}
