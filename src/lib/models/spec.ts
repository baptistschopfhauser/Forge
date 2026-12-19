import { gpuPlugs } from "@/lib/hardware/facts";
import { measuredModel } from "@/lib/hardware/part-visuals";
import { chipAccent } from "@/lib/hardware/paint";
import { ramLook } from "@/lib/hardware/specs";
import type { CasePart, Cooler, Cpu, Expansion, Fan, FormFactor, Gpu, Memory, Motherboard, Psu, Storage } from "@/lib/hardware/types";
import type { BoardSpec, SocketKind } from "./board";
import { C, type V3 } from "./kit";
import type { AirSpec, CardSpec, CpuSpec, DriveSpec, FanSpec, GpuSpec, PsuSpec, PumpSpec, RadSpec, RamSpec } from "./parts";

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
const WIDE = ["Gigabyte", "Palit", "Gainward", "Inno3D", "PNY"];

export function gpuSpec(gpu: Gpu): GpuSpec {
  const low = /low profile|\bLP\b/i.test(gpu.name) || (gpu.slots <= 2 && gpu.lengthMm <= 185);
  const reference = /founders|\bFE\b/i.test(gpu.name) || (gpu.brand === "AMD" || (gpu.brand === "Intel" && /limited/i.test(gpu.name)));
  const pro = /\bpro\b|\bada\b|\bA\d{4}\b|blower|turbo/i.test(gpu.name) && gpu.brand === "NVIDIA";
  const known = measuredModel(gpu)?.dimensionsMm;
  const height = known?.[2] ?? (low ? 69 : pro ? 112 : gpu.lengthMm >= 310 ? 140 : gpu.lengthMm >= 270 ? 130 : 120);
  const size: V3 = [gpu.lengthMm, known?.[1] ?? gpu.slots * 20.32 - 2, height];
  const plugs = gpuPlugs(gpu);
  const white = WHITE.test(gpu.name) && !/rx|radeon/i.test(gpu.brand) && !/Pure$/.test(gpu.name);
  const pale = white || (gpu.brand === "Sapphire" && /pure/i.test(gpu.name));
  return {
    kind: "gpu", size,
    look: pro ? "blower" : low ? "lp" : reference ? "fe" : ROUND.includes(gpu.brand) ? "round" : WIDE.includes(gpu.brand) ? "wide" : "angular",
    fans: low ? (gpu.lengthMm > 165 ? 3 : 1) : reference ? (gpu.lengthMm > 280 && gpu.brand === "AMD" ? 3 : 2) : gpu.lengthMm > 275 ? 3 : gpu.lengthMm > 190 ? 2 : 1,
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

export function ramSpec(memory: Memory): RamSpec {
  const look = ramLook(memory);
  const white = WHITE.test(memory.name);
  return {
    kind: "ram", look, length: look === "so" ? 69.6 : 133.35, height: look === "so" ? 30 : look === "bare" ? Math.min(memory.heightMm, 31.3) : memory.heightMm,
    color: white ? C.white : /silver|silber|aegis|vengeance/i.test(memory.name) ? "#737c82" : "#434b51",
    rgb: memory.rgb, label: `${memory.brand} ${memory.name}`.replace(/\s\d+ ?GB.*$/, "").toUpperCase(),
    chips: look === "so" ? 4 : memory.dimm === "RDIMM" ? 10 : memory.ecc ? 9 : 8, accent: "#8fd8ff",
  };
}

const DUAL = /d15|d12|peerless|phantom|dark rock pro|ak620|ag620|assassin iv|fuma|se-207|ma824|silver soul|u12a/i;

export function airSpec(cooler: Cooler): AirSpec {
  const z = cooler.heightMm ?? 120;
  const { brand, name } = cooler;
  const flat = z < 90;
  const known = measuredModel(cooler)?.dimensionsMm;
  const server = brand === "Dynatron" || brand === "Supermicro";
  const towers = !flat && DUAL.test(name) && !/u12a/i.test(name) ? 2 : 1;
  const wide = /d15|u14s|silent|royal|dark rock pro/i.test(name);
  const size: V3 = known ? [known[2], known[0], z]
    : flat ? (server ? [92, 78, z] : /l12|120|shuriken|is-67/i.test(name) ? [120, 120, z] : [95, 95, z])
      : towers === 2 ? [wide ? 150 : 128, wide ? 150 : 125, z] : [wide ? 80 : 77, wide ? 150 : 123, z];
  const noctua = brand === "Noctua" && !/chromax/i.test(name);
  const black = brand === "be quiet!" || /black|stealth|halo|digital/i.test(name) || cooler.paint === "#1a1a1a";
  const white = WHITE.test(name);
  return {
    kind: "air", low: flat, towers, name: `${brand} ${name}`.toUpperCase(),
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

export function aioSpec(cooler: Cooler, fans: { size: 120 | 140; count: number }): { pump: PumpSpec; rad: RadSpec } {
  const white = WHITE.test(cooler.name);
  const color = white ? C.white : "#16191c";
  const rgb = /elite|rgb|trinity|titan|inf|ls\d|mystique|prism|notte|nucleus|lumen/i.test(cooler.name);
  const accent = cooler.brand === "NZXT" ? "#b79bff" : cooler.brand === "Corsair" ? "#7fd4ff" : "#8fe3c8";
  return {
    pump: { kind: "pump", color, accent, label: cooler.brand.toUpperCase() },
    rad: {
      kind: "radiator", length: fans.count * fans.size + 37, width: fans.size, thick: /Liquid Freezer/i.test(cooler.name) ? 38 : 27,
      fans: fans.count, fan: fans.size, rgb, color, accent, rpm: 1500,
    },
  };
}

const GRADE: Record<Psu["efficiency"], string> = { Bronze: "#a8703f", Gold: "#c9a24a", Platinum: "#a9bcc6", Titanium: "#7d8c97" };

export function psuSize(psu: Pick<Psu, "form" | "lengthMm">): V3 {
  return psu.form === "CRPS" ? [psu.lengthMm, 40, 73.5] : psu.form === "ATX" ? [psu.lengthMm, 86, 150] : [psu.lengthMm, 63.5, 125];
}

export function psuSpec(psu: Psu): PsuSpec {
  return {
    kind: "psu", size: psuSize(psu), watts: psu.watts, label: `${psu.brand} ${psu.name}`.replace(/\s*\d{3,4} ?W?\b.*$/, "").toUpperCase(),
    grade: `80 PLUS ${psu.efficiency}${psu.atx3 ? " · ATX 3" : ""}`, modular: psu.modular !== "non",
    color: WHITE.test(psu.name) ? C.white : "#1a1e21", accent: GRADE[psu.efficiency], crps: psu.form === "CRPS", atx3: psu.atx3,
  };
}

const DRIVE_ACCENT: Record<string, string> = { Samsung: "#2f6fe0", WD: "#c8102e", Seagate: "#5aa845", Crucial: "#2f8fd8", Kingston: "#d0202e", Toshiba: "#d0202e", Corsair: "#e8c547", Intel: "#0b6bcb", Micron: "#2f8fd8" };

export function driveSpec(drive: Storage): DriveSpec {
  const accent = DRIVE_ACCENT[drive.brand] ?? "#8d969c";
  const label = { brand: drive.brand, label: drive.name, accent };
  if (drive.form === "3.5") return { kind: "hdd", size: [147, 26.1, 101.85], color: "#9aa1a5", ...label };
  if (drive.form === "2.5") return { kind: "ssd", size: [100, drive.iface === "NVMe" ? 15 : 7, 69.85], color: "#1d2124", ...label };
  const heatsink = /kühlkörper|heatsink|\bhs\b/i.test(drive.name);
  return { kind: "m2", size: [80, heatsink ? 8.2 : 2.4, 22], color: heatsink ? "#23282c" : "#15181a", heatsink, ...label };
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
  };
}

export function cardSpec(card: Expansion): CardSpec {
  return { kind: "card", type: card.kind, lanes: card.pcie, label: card.name, size: [card.kind === "hba" ? 156 : card.kind === "nic" ? 140 : 121, 18.4, card.kind === "capture" ? 69 : 69] };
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
