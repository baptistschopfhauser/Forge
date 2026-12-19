import { gpuPlugs, lowProfile, sataOnly } from "@/lib/hardware/facts";
import { measuredModel } from "@/lib/hardware/part-visuals";
import { chipAccent } from "@/lib/hardware/paint";
import { ramLook } from "@/lib/hardware/specs";
import type { CasePart, Cooler, Cpu, Expansion, Fan, FormFactor, Gpu, Memory, Motherboard, Psu, Storage } from "@/lib/hardware/types";
import type { BoardSpec, SocketKind } from "./board";
import { C, type V3 } from "./kit";
import type { AirSpec, CardSpec, CpuSpec, DriveSpec, FanSpec, GpuSpec, PsuSpec, PumpSpec, RadSpec, RamSpec, RamStyle } from "./parts";

/* Übersetzt Katalogteile in Bauanleitungen. Farben und Bauformen folgen der Produktreihe, Maße dem Katalog. */

const WHITE = /weiß|white|\bwht\b|snow|\bice\b|arctic white/i;

export function boardSize(form: FormFactor | "SOLDERED", board?: Motherboard): { depth: number; height: number } {
  if (board?.outlineMm) return { depth: board.outlineMm[0], height: board.outlineMm[1] };
  if (form === "ITX" || form === "SOLDERED") return { depth: 170, height: 170 };
  if (form === "mATX") return { depth: 244, height: 244 };
  if (form === "EATX") return { depth: 330, height: 305 };
  return { depth: 244, height: 305 };
}

const BOARD_ACCENT: Record<string, string> = { ASUS: "#e0433d", MSI: "#d8343f", Gigabyte: "#f0762b", ASRock: "#39c2c9" };

export function boardSpec(board: Motherboard | undefined, form: FormFactor): BoardSpec {
  const size = boardSize(form, board);
  if (!board) {
    return { kind: "board", name: form, brand: "", chipset: form, ...size, socket: "AM5", dimms: form === "ITX" ? 2 : 4, sodimm: false, m2: 1, sata: 4, pcie: [16], wifi: false, ipmi: false, tier: "entry", skin: "dark", accent: "#9aa4aa" };
  }
  const server = board.ipmi || ["Supermicro", "ASRock Rack", "CWWK", "Topton"].includes(board.brand);
  return {
    kind: "board", name: board.name, brand: board.brand, chipset: board.chipset, ...size,
    socket: board.socket as SocketKind, dimms: board.memorySlots, sodimm: board.dimm === "SO-DIMM",
    m2: board.m2, sata: board.sata, pcie: board.pcie, wifi: board.wifi, ipmi: board.ipmi, tier: board.vrm,
    skin: server ? "green" : WHITE.test(board.name) ? "white" : "dark",
    accent: BOARD_ACCENT[board.brand] ?? "#c6f54e",
  };
}

export const cpuSpec = (cpu: Cpu): CpuSpec => ({ kind: "cpu", socket: cpu.socket, name: cpu.name, brand: cpu.brand });

const ROUND = ["Zotac", "Sapphire", "XFX"];
const MOTIF: Record<string, GpuSpec["motif"]> = {
  ASUS: "bars", MSI: "chevron", Gigabyte: "ring", Zotac: "ring", Palit: "crystal", Gainward: "crystal", Inno3D: "slats", XFX: "slats", Sapphire: "bars", PowerColor: "chevron", Sparkle: "slats",
};
const WIDE = ["Gigabyte", "Palit", "Gainward", "Inno3D", "PNY"];

export function gpuSpec(gpu: Gpu): GpuSpec {
  const low = lowProfile(gpu);
  const reference = /founders|\bFE\b/i.test(gpu.name) || (gpu.brand === "AMD" || (gpu.brand === "Intel" && /limited/i.test(gpu.name)));
  const pro = /\bpro\b|\bada\b|\bA\d{4}\b|blower|turbo/i.test(gpu.name) && gpu.brand === "NVIDIA";
  const known = measuredModel(gpu)?.dimensionsMm;
  const height = known?.[2] ?? (low ? 69 : pro ? 112 : gpu.lengthMm >= 310 ? 140 : gpu.lengthMm >= 270 ? 130 : 120);
  const size: V3 = [gpu.lengthMm, known?.[1] ?? gpu.slots * 20.32 - 2, height];
  const plugs = gpuPlugs(gpu);
  const white = WHITE.test(gpu.name) && !/rx|radeon/i.test(gpu.brand) && !/Pure$/.test(gpu.name);
  const pale = white || (gpu.brand === "Sapphire" && /pure/i.test(gpu.name));
  return {
    kind: "gpu", size, motif: MOTIF[gpu.brand] ?? "spoiler",
    look: pro ? "blower" : low ? "lp" : reference ? (gpu.brand === "NVIDIA" ? "fe" : "reference") : ROUND.includes(gpu.brand) ? "round" : WIDE.includes(gpu.brand) ? "wide" : "angular",
    fans: low ? (gpu.lengthMm > 165 ? 3 : 1) : reference ? (gpu.lengthMm > 280 && gpu.brand === "AMD" ? 3 : 2) : gpu.lengthMm > 280 || (gpu.lengthMm > 260 && /windforce/i.test(gpu.name)) ? 3 : gpu.lengthMm > 190 ? 2 : 1,
    chip: /radeon|\brx\b/i.test(gpu.name) ? "RADEON" : /\barc\b/i.test(gpu.name) ? "INTEL ARC" : /geforce|\brtx \d{4}|gtx/i.test(gpu.name) ? "GEFORCE RTX" : "RTX",
    badge: `${gpu.brand} ${gpu.name.replace(/^(GeForce|Radeon|Arc)\s+/i, "").replace(/\s*\d+ ?GB/i, "")}`.toUpperCase(),
    body: pale ? C.white : gpu.brand === "PowerColor" && /red devil/i.test(gpu.name) ? "#241a1b" : "#22272b",
    trim: pale ? "#b9c0c4" : reference ? "#6d757a" : "#6c757b",
    accent: chipAccent(gpu.name),
    plug: plugs.v12 ? "12v" : plugs.pin8 ? "pin8" : "none",
    plugs: plugs.v12 || plugs.pin8,
    lanes: 16, slots: gpu.slots,
  };
}

const RAM_STYLE: [RegExp, RamStyle][] = [
  [/corsair/i, "vent"], [/trident/i, "ridge"], [/g\.skill/i, "wedge"], [/kingston/i, "chisel"], [/crucial/i, "facet"], [/t-create/i, "flat"], [/teamgroup/i, "split"], [/patriot/i, "viper"],
];

export function ramSpec(memory: Memory): RamSpec {
  const look = ramLook(memory);
  const white = WHITE.test(memory.name);
  return {
    kind: "ram", look, style: RAM_STYLE.find(([pattern]) => pattern.test(`${memory.brand} ${memory.name}`))?.[1] ?? "flat", length: look === "so" ? 69.6 : 133.35, height: look === "so" ? 30 : look === "bare" ? Math.min(memory.heightMm, 31.3) : memory.heightMm,
    color: white ? C.white : /silver|silber|aegis|vengeance/i.test(memory.name) ? "#737c82" : "#434b51",
    rgb: memory.rgb, label: `${memory.brand} ${memory.name}`.replace(/\s\d+ ?GB.*$/, "").toUpperCase(),
    chips: look === "so" ? 4 : memory.dimm === "RDIMM" ? 10 : memory.ecc ? 9 : 8,
  };
}

const DUAL = /d15|d12|nh-d9|peerless|phantom|dark rock pro|ak620|ag620|assassin iv|fuma|se-207|ma824|silver soul|u12a/i;

export function airSpec(cooler: Cooler): AirSpec {
  const z = cooler.heightMm ?? 120;
  const { brand, name } = cooler;
  const flat = z < 90;
  const known = measuredModel(cooler)?.dimensionsMm;
  const server = brand === "Dynatron" || brand === "Supermicro";
  const towers = !flat && DUAL.test(name) && !/u12a/i.test(name) ? 2 : 1;
  const wide = /d15|u14s|silent|royal|dark rock pro/i.test(name);
  // Serverkühler: lange Seite quer zum Luftstrom, schmal genug für den Platz zwischen den Speicherbänken.
  const size: V3 = known ? [known[2], known[0], z]
    : server ? (cooler.sockets.some((socket) => /^(SP|LGA4)/.test(socket)) ? [82, 118, z] : [78, 107, z])
    : /nh-d9/i.test(name) ? [130, 95, z]
    : flat ? (/l12|120|shuriken|is-67/i.test(name) ? [120, 120, z] : [95, 95, z])
      : towers === 2 ? [wide ? 150 : 128, wide ? 150 : 125, z] : [wide ? 80 : 77, wide ? 150 : 123, z];
  const noctua = brand === "Noctua" && !/chromax/i.test(name);
  const black = brand === "be quiet!" || /black|stealth|halo|digital/i.test(name) || cooler.paint === "#1a1a1a";
  const white = WHITE.test(name);
  return {
    kind: "air", low: flat, server: (server && flat) || undefined, towers, name: `${brand} ${name}`.toUpperCase(),
    // Für zwei Türme muss die Tiefe Lüfter und Lamellen aufnehmen.
    size: towers === 2 ? [Math.max(size[0], 130), size[1], z] : size,
    fans: /\bnh-p1\b/i.test(name) ? 0 : towers === 2 && !/d15s|d12l/i.test(name) ? 2 : /u12a/i.test(name) ? 2 : 1,
    fin: black ? "#1c2023" : white ? C.white : C.alu,
    frame: noctua ? "#c9b08a" : white ? C.white : "#1b1f22",
    blade: noctua ? "#6f4a38" : white ? "#f1f3f3" : "#2a3035",
    cap: brand === "be quiet!" || brand === "Deepcool" || /hyper|ma824|freezer/i.test(name) ? (white ? C.white : "#191d20") : undefined,
    rgb: /halo|rgb|argb/i.test(name),
  };
}

const PUMP_HEAD: [RegExp, PumpSpec["head"]][] = [
  [/arctic/i, "vrm"], [/kraken elite|mystique|notte/i, "screen"], [/corsair|thermalright|ls\d|silent loop/i, "square"],
];

export function aioSpec(cooler: Cooler, fans: { size: 120 | 140; count: number }): { pump: PumpSpec; rad: RadSpec } {
  const white = WHITE.test(cooler.name);
  const color = white ? C.white : "#16191c";
  const rgb = /elite|rgb|trinity|titan|inf|ls\d|mystique|prism|notte|nucleus|lumen/i.test(cooler.name);
  const accent = cooler.brand === "NZXT" ? "#b79bff" : cooler.brand === "Corsair" ? "#7fd4ff" : "#8fe3c8";
  return {
    pump: { kind: "pump", head: PUMP_HEAD.find(([pattern]) => pattern.test(`${cooler.brand} ${cooler.name}`))?.[1] ?? "round", color, accent, label: cooler.brand.toUpperCase() },
    rad: {
      kind: "radiator", length: fans.count * fans.size + 37, width: fans.size, thick: /Liquid Freezer/i.test(cooler.name) ? 38 : 27,
      fans: fans.count, fan: fans.size, rgb, color, accent, rpm: 1500,
    },
  };
}

const GRADE: Record<Psu["efficiency"], string> = { Standard: "#8a9296", Silver: "#b9c3c8", Bronze: "#a8703f", Gold: "#c9a24a", Platinum: "#a9bcc6", Titanium: "#7d8c97" };

export function psuSize(psu: Pick<Psu, "form" | "lengthMm" | "faceMm">): V3 {
  if (psu.faceMm) return [psu.lengthMm, ...psu.faceMm];
  return psu.form === "CRPS" ? [psu.lengthMm, 40, 73.5] : psu.form === "ATX" ? [psu.lengthMm, 86, 150] : [psu.lengthMm, 63.5, 125];
}

const PSU_LOOK: Record<string, Pick<PsuSpec, "grille" | "art">> = {
  Corsair: { grille: "holes", art: "block" }, Seasonic: { grille: "holes", art: "line" }, NZXT: { grille: "holes", art: "block" }, "Lian Li": { grille: "holes", art: "line" },
  MSI: { grille: "slats", art: "stripes" }, ASUS: { grille: "slats", art: "stripes" }, "Cooler Master": { grille: "holes", art: "stripes" },
  Thermaltake: { grille: "rings", art: "block" }, FSP: { grille: "rings", art: "stripes" },
};

export function psuSpec(psu: Psu): PsuSpec {
  const server = !/^(ATX|SFX)/.test(psu.form);
  return {
    kind: "psu", size: psuSize(psu), watts: psu.watts, label: server ? `${psu.brand} ${psu.name.replace(/^\d× /, "")}` : `${psu.brand} ${psu.name}`.replace(/[\s-]*\d{3,4} ?W?\b.*$/, "").toUpperCase(),
    grade: `80 PLUS${psu.efficiency === "Standard" ? "" : ` ${psu.efficiency}`}${psu.atx3 ? " · ATX 3" : ""}`, modular: psu.modular !== "non",
    color: WHITE.test(psu.name) ? C.white : "#1a1e21", accent: GRADE[psu.efficiency], crps: server, modules: psu.modules ?? 1, fixed: !psu.modules && (psu.form === "1U" || psu.form === "2U"), atx3: psu.atx3, ...(PSU_LOOK[psu.brand] ?? { grille: "rings", art: "line" }),
  };
}

/** Farbe der Baureihe, sonst die der Marke. */
const DRIVE_ACCENT: [RegExp, string][] = [
  [/WD.*\b(red)\b/i, "#b3202c"], [/WD.*\bblue\b/i, "#1f6fc4"], [/WD.*\bblack\b/i, "#1d2023"], [/WD.*\bgold\b/i, "#a8822e"], [/ultrastar/i, "#2f3b48"],
  [/ironwolf/i, "#a3303a"], [/exos/i, "#2d6b57"], [/n300/i, "#b3202c"], [/toshiba mg/i, "#3a4a5c"],
  [/samsung/i, "#2f6fe0"], [/seagate/i, "#4c8f3c"], [/crucial|micron/i, "#2f8fd8"], [/kingston|toshiba|^wd/i, "#c8102e"], [/corsair/i, "#c9a83a"], [/intel/i, "#0b6bcb"],
];

/** Aufkleber und Akzent der M.2-Baureihen. */
const M2_LOOK: [RegExp, string, string][] = [
  [/990 evo/i, "#131722", "#7a6cf0"], [/samsung/i, "#111315", "#d8402f"], [/wd.*blue/i, "#17467f", "#8fccff"], [/^wd/i, "#0f1011", "#e07b2c"],
  [/p310/i, "#1a2b48", "#4fb0f2"], [/firecuda/i, "#1a1512", "#e2672b"], [/hynix/i, "#22170e", "#e8a13f"], [/solidigm/i, "#281c49", "#a98bff"], [/lexar/i, "#101c33", "#4b8df0"],
];

export function driveSpec(drive: Storage): DriveSpec {
  const full = `${drive.brand} ${drive.name}`;
  const accent = DRIVE_ACCENT.find(([pattern]) => pattern.test(full))?.[1] ?? "#6d767c";
  const [name, model] = drive.name.split(" · ");
  const size = /\s*([\d.,]+ ?[TG]B)\b/;
  const label = { brand: drive.brand, label: name.replace(size, "").trim(), capacity: (name.match(size)?.[1] ?? "").replace(".", ","), model, accent };
  if (drive.form === "3.5") return { kind: "hdd", size: [147, 26.1, 101.85], color: "#9aa1a5", ...label };
  if (drive.form === "2.5") {
    const u2 = drive.iface === "NVMe";
    const shell = u2 ? "#aab1b6" : /mx500|sa510|a400/i.test(drive.name) ? "#8d969d" : undefined;
    return { kind: "ssd", size: [100, u2 ? 15 : 7, 69.85], color: /wd.*blue/i.test(full) ? "#17467f" : "#1d2124", shell, ...label };
  }
  const look = M2_LOOK.find(([pattern]) => pattern.test(full));
  const heatsink = /kühlkörper|heatsink|\bhs\b/i.test(drive.name);
  return { kind: "m2", size: [80, heatsink ? 8.2 : 2.4, 22], heatsink, ...label, color: heatsink ? "#23282c" : (look?.[1] ?? "#15181a"), accent: look?.[2] ?? accent };
}

export function fanSpec(fan: Fan): FanSpec {
  const depth = /slim/i.test(fan.name) ? 15 : /T30/.test(fan.name) ? 30 : 25;
  const noctua = fan.brand === "Noctua" && !/chromax|redux/i.test(fan.name);
  const white = WHITE.test(fan.name) || fan.paint === "#f3f3f1";
  return {
    kind: "fan", size: fan.size, depth, rpm: fan.rpm, rgb: fan.rgb,
    frame: noctua ? "#c9b08a" : white ? C.white : /redux/i.test(fan.name) ? "#8b949a" : "#191d20",
    blade: noctua ? "#6f4a38" : white ? "#f1f3f3" : fan.brand === "Arctic" ? "#e9ebea" : "#2a3035",
    pads: noctua ? "#6f4a38" : undefined,
    // Blattzahl und Außenring nach Baureihe, sonst nach Größe.
    blades: fan.brand === "Arctic" ? 5 : fan.brand === "Noctua" ? 9 : /silent wings|t30|m25|momentum|rs1/i.test(fan.name) ? 7 : undefined,
    ring: /max|rs1|f120|f140/i.test(fan.name),
    glow: /uni sl|qx|ql|light wings/i.test(fan.name) ? "frame" : "ring",
  };
}

export function cardSpec(card: Expansion): CardSpec {
  const { name } = card;
  const eight = /9[56]\d\d/.test(name);
  const ports: CardSpec["ports"] = card.kind === "capture" ? { type: "hdmi", count: 2 } : card.kind === "hba" ? { type: "sfp", count: 0 }
    : /DA2|connectx/i.test(name) ? { type: "sfp", count: 2 } : { type: "rj45", count: Number(/-T(\d)/.exec(name)?.[1] ?? 1) };
  return { kind: "card", type: card.kind, dark: /ASUS|TP-Link|Marvell|StarTech/i.test(card.brand) || undefined, ports, sata: sataOnly(card) ? card.extraSata : undefined, sas: sataOnly(card) ? 0 : (/16i/.test(name) ? 16 : 8) / (eight ? 8 : 4), lanes: card.pcie, label: card.name, size: [sataOnly(card) ? 96 : card.kind === "hba" ? 156 : card.kind === "nic" ? 140 : 121, 18.4, card.kind === "capture" ? 69 : 69] };
}

/** Außenmaß als Tiefe, Höhe, Breite. Ohne Herstellerangabe aus Volumen und Freigängen geschätzt. */
export function caseOuter(box: CasePart): V3 {
  if (box.outerMm) return [box.outerMm[1], box.outerMm[2], box.outerMm[0]];
  const litres = box.volumeL * 1e6;
  const clamp = (value: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, value)));
  const tallest = box.forms.some((form) => form === "ATX" || form === "EATX") ? 305 : box.forms.includes("mATX") ? 244 : 170;
  const shape = box.silhouette ?? "tower";
  if (shape === "sandwich") return [box.maxGpuMm + 26, clamp(litres / ((box.maxGpuMm + 26) * (box.maxCoolerMm + 82)), 206, 360), box.maxCoolerMm + 82];
  if (shape === "console") return [Math.max(box.maxGpuMm + 60, 330), box.maxCoolerMm + 26, 350];
  if (shape === "column") return [Math.max(tallest + 30, 270), clamp(litres / (300 * (box.maxCoolerMm + 88)), box.maxGpuMm + 78, 600), Math.max(196, box.maxCoolerMm + 88)];
  const width = box.maxCoolerMm + (shape === "dual" ? 118 : shape === "open" ? 110 : 52);
  const atxPsu = box.psuForm.includes("ATX");
  const height = tallest + (shape === "dual" ? 150 : atxPsu ? 150 : 122);
  return [clamp(litres / (width * height), box.maxGpuMm + 20, box.maxGpuMm + 110), height, width];
}
