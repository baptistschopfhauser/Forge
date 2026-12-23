import { gpuPlugs, isWhite, lowProfile, sataOnly, WHITE } from "@/lib/hardware/facts";
import { measuredModel } from "@/lib/hardware/part-visuals";
import { ramLook } from "@/lib/hardware/specs";
import type { CasePart, Cooler, Cpu, Expansion, Fan, FormFactor, Gpu, LoopPart, Memory, Monitor, Motherboard, Psu, Storage } from "@/lib/hardware/types";
import type { BoardSpec, SocketKind } from "./board";
import { boardLook } from "./board-looks";
import { caseLook } from "./case-looks";
import { airLook, type AirSpec, airTowers } from "./coolers";
import { driveLook, type DriveSpec } from "./drives";
import { fanLook, type FanSpec } from "./fans";
import type { GpuDesign, GpuSpec } from "./gpu";
import type { V3 } from "./kit";
import type { LoopSpec } from "./loop";
import type { MonitorSpec } from "./monitor";
import type { CardSpec, CpuSpec } from "./parts";
import { psuLook, type PsuSpec } from "./psu";
import { ramDesign, type RamSpec } from "./ram";
import { loopLook, type PumpSpec, type RadSpec, radThick } from "./water";

/* Übersetzt Katalogteile in Bauanleitungen. Farben und Bauformen folgen der Produktreihe, Maße dem Katalog. */

export function boardSize(form: FormFactor | "SOLDERED", board?: Motherboard): { depth: number; height: number } {
  if (board?.outlineMm) return { depth: board.outlineMm[0], height: board.outlineMm[1] };
  if (form === "ITX" || form === "SOLDERED") return { depth: 170, height: 170 };
  if (form === "mATX") return { depth: 244, height: 244 };
  if (form === "EATX") return { depth: 330, height: 305 };
  return { depth: 244, height: 305 };
}

export function boardSpec(board: Motherboard | undefined, form: FormFactor): BoardSpec {
  const size = boardSize(form, board);
  if (!board) {
    return { kind: "board", name: form, brand: "", chipset: form, ...size, socket: "AM5", dimms: form === "ITX" ? 2 : 4, sodimm: false, m2: 1, sata: 4, pcie: [16], wifi: false, ipmi: false, tier: "entry", skin: "dark", look: "plain" };
  }
  // Workstation-Boards sind trotz Fernwartung schwarz.
  const server = (board.ipmi && !/\bWS\b/.test(board.name)) || ["Supermicro", "ASRock Rack", "CWWK", "Topton"].includes(board.brand);
  return {
    kind: "board", name: board.name, brand: board.brand, chipset: board.chipset, ...size,
    socket: board.socket as SocketKind, dual: board.cpus === 2 || undefined, dimms: board.memorySlots, sodimm: board.dimm === "SO-DIMM",
    m2: board.m2, sata: board.sata, pcie: board.pcie, wifi: board.wifi, ipmi: board.ipmi, tier: board.vrm,
    skin: server ? "green" : isWhite(board) ? "white" : "dark",
    look: server ? "plain" : boardLook(`${board.brand} ${board.name}`),
  };
}

export const cpuSpec = (cpu: Cpu): CpuSpec => ({ kind: "cpu", socket: cpu.socket, name: cpu.name, brand: cpu.brand });

/** Produktreihe am Namen erkannt, der erste Treffer gilt. Marken ohne eigene Zeile bekommen die schlichte Karte. */
const GPU_DESIGN: [RegExp, GpuDesign][] = [
  [/astral/i, "astral"], [/strix/i, "strix"], [/\btuf\b/i, "tuf"], [/asus.*prime/i, "prime"], [/asus/i, "dual"], [/suprim/i, "suprim"], [/vanguard/i, "vanguard"],
  [/gaming trio/i, "trio5"], [/gaming x|trio/i, "trio"], [/msi/i, "ventus"],
  [/aorus/i, "aorus"], [/eagle/i, "eagle"], [/\baero\b/i, "aero"], [/gigabyte.*gaming/i, "gaming"], [/gigabyte/i, "windforce"],
  [/amp extreme|trinity/i, "amp"], [/zotac.*solid/i, "solid"], [/zotac/i, "edge"], [/gamerock/i, "gamerock"], [/phoenix/i, "phoenix"], [/palit|gainward/i, "ghost"],
  [/inno3d/i, "x3"], [/epic-x/i, "epic"], [/pny/i, "verto"], [/nitro/i, "nitro"], [/\bpure\b/i, "pure"], [/pulse|sapphire/i, "pulse"],
  [/red devil/i, "devil"], [/hellhound/i, "hellhound"], [/reaper/i, "reaper"], [/quicksilver/i, "quicksilver"], [/powercolor/i, "fighter"], [/mercury/i, "mercury"], [/\bmerc\b/i, "merc"], [/xfx/i, "swift"],
  [/taichi|oc formula/i, "taichi"], [/steel legend/i, "steel"], [/asrock/i, "challenger"], [/sparkle/i, "titan"], [/bifrost/i, "bifrost"], [/\barc\b/i, "arc"],
  [/evga/i, "plain"], [/rtx 50\d\d/i, "fe50"], [/rtx (30|40)[89]0/i, "fe40"], [/rtx (30|40)\d\d/i, "fe30"], [/rtx 20\d\d/i, "fe20"], [/gtx 10[678]0/i, "fe10"],
  [/rx (5[78]0|5600)/i, "plain"], [/radeon/i, "radeon"],
];

/** Kurze Aufschrift: die Baureihe, wie sie auf dem Teil steht. */
const loopWord = ({ brand }: LoopPart) => brand.toUpperCase();
const METAL = (name: string) => (WHITE.test(name) ? "#e4e7e6" : /silver|nickel/i.test(name) ? "#c3c9cc" : "#16191c");

export function blockSpec(part: LoopPart, tint?: string): Extract<LoopSpec, { kind: "cpublock" }> {
  return { kind: "cpublock", tone: /plexi/i.test(part.name) ? "#c3c9cc" : METAL(part.name), word: loopWord(part), clear: part.clear, rgb: part.rgb, tint };
}
export function reservoirSpec(part: LoopPart, tint?: string): Extract<LoopSpec, { kind: "reservoir" }> {
  return { kind: "reservoir", height: part.heightMm ?? 200, flat: /flt|flat/i.test(part.name) || undefined, tone: METAL(part.name), word: loopWord(part), clear: part.clear, rgb: part.rgb, tint };
}
export function loopRadSpec(part: LoopPart, fans: { size: 120 | 140; count: number }, bare = true): RadSpec {
  return { kind: "radiator", length: fans.count * fans.size + 37, width: fans.size + 4, thick: part.thickMm ?? 30, fans: fans.count, fan: fans.size, look: "alphacool", white: WHITE.test(part.name) || undefined, rpm: 1500, bare };
}
/** Ein Teil für sich, wie es im Karton liegt. */
export function loopSpec(part: LoopPart): LoopSpec | RadSpec {
  const hard = part.bore === "16" || undefined;
  switch (part.kind) {
    case "cpublock": return blockSpec(part);
    case "pump": return reservoirSpec(part);
    case "radiator": { const size = (part.radiatorMm ?? 0) % 140 ? 120 : 140; return loopRadSpec(part, { size, count: (part.radiatorMm ?? size) / size }); }
    case "tube": return { kind: "coil", hard, clear: part.clear };
    case "fitting": return { kind: "fittings", count: part.count ?? 1, metal: METAL(part.name), hard };
    default: return { kind: "bottle", word: loopWord(part), tint: part.tint };
  }
}

export function gpuSpec(gpu: Gpu, tint?: string): GpuSpec {
  const low = lowProfile(gpu);
  const pro = (/\bpro\b|\bada\b|\bquadro\b|\bA\d{4}\b|blower|turbo/i.test(gpu.name) && gpu.brand === "NVIDIA") || /arc pro|radeon (ai )?pro/i.test(gpu.name);
  const known = measuredModel(gpu)?.dimensionsMm;
  const height = known?.[2] ?? (low ? 69 : pro ? 112 : gpu.lengthMm >= 310 ? 140 : gpu.lengthMm >= 270 ? 130 : 120);
  const size: V3 = [gpu.lengthMm, (!gpu.block && known?.[1]) || gpu.slots * 20.32 - 2, height];
  const plugs = gpuPlugs(gpu);
  const design: GpuDesign = pro ? (gpu.brand === "Intel" ? "arcpro" : gpu.brand === "AMD" ? "radeonpro" : /PRO 6000 Blackwell$/.test(gpu.name) ? "fe50" : "blower") : low ? "plain" : GPU_DESIGN.find(([pattern]) => pattern.test(`${gpu.brand} ${gpu.name}`))?.[1] ?? "plain";
  return {
    kind: "gpu", size, design, low: (low && !pro) || undefined, white: isWhite(gpu) || undefined,
    fans: low ? (gpu.lengthMm > 165 && gpu.slots > 1 ? 3 : 1) : gpu.lengthMm > 280 || (gpu.lengthMm > 260 && design === "windforce") ? 3 : gpu.lengthMm > 190 ? 2 : 1,
    chip: /radeon|\brx\b/i.test(gpu.name) ? "RADEON" : /\barc\b/i.test(gpu.name) ? "INTEL ARC" : /geforce|\brtx \d{4}|gtx/i.test(gpu.name) ? "GEFORCE RTX" : "RTX",
    model: /\b(?:RTX|GTX|RX)\s?\d{3,4}(?:\s(?:Ti|Super|XTX?|GRE)\b)*/i.exec(gpu.name)?.[0] ?? gpu.name,
    badge: `${gpu.brand} ${gpu.name.replace(/^(GeForce|Radeon|Arc)\s+/i, "").replace(/\s*\d+ ?GB/i, "")}`.toUpperCase(),
    plug: plugs.v12 ? "12v" : plugs.pin8 ? "pin8" : "none",
    plugs: plugs.v12 || plugs.pin8,
    lanes: 16, slots: gpu.slots,
    block: gpu.block && { word: loopWord(gpu.block), tint },
  };
}

export function ramSpec(memory: Memory): RamSpec {
  const look = ramLook(memory);
  const bare = look === "so" ? "so" : look === "bare" ? "dimm" : undefined;
  const design = ramDesign(`${memory.brand} ${memory.name}`);
  // Ohne eigenen Entwurf steht die Baureihe auf dem Blech, etwa „SNIPER X“.
  const series = memory.name.replace(/\s+(\d+\s?[x×]\s?)?\d+\s?GB.*$/i, "");
  return {
    kind: "ram", bare, look: design, white: WHITE.test(memory.name) || undefined, ddr: memory.type,
    length: bare === "so" ? 69.6 : 133.35, height: bare === "so" ? 30 : bare ? Math.min(memory.heightMm, 31.3) : memory.heightMm,
    rgb: memory.rgb, label: bare ? `${memory.brand} ${memory.name}`.toUpperCase() : design === "plain" ? `${memory.brand}|${series}`.toUpperCase() : "",
    chips: bare === "so" ? 4 : memory.dimm === "RDIMM" ? 10 : memory.ecc ? 9 : 8,
  };
}

export function airSpec(cooler: Cooler): AirSpec {
  const z = cooler.heightMm ?? 120;
  const { name } = cooler;
  const known = measuredModel(cooler)?.dimensionsMm;
  const server = cooler.brand === "Dynatron" || cooler.brand === "Supermicro";
  const look = airLook(`${cooler.brand} ${name}`);
  const flat = z < 90;
  const tall = !flat && airTowers(look) === 2;
  const wide = /d15|u14s|c14|dark rock (pro|elite)|silver soul|assassin iv|fortis|royal pretor/i.test(name);
  // Serverkühler: lange Seite quer zum Luftstrom, schmal genug für den Platz zwischen den Speicherbänken.
  const size: V3 = known ? [known[2], known[0], z]
    : server ? (cooler.sockets.some((socket) => /^(SP|LGA4)/.test(socket)) ? [82, 118, z] : [78, 107, z])
    : /nh-d9/i.test(name) ? [130, 95, z]
    : flat ? (/l12|120|shuriken|is-/i.test(name) ? [120, 120, z] : [95, 95, z])
      : tall ? [wide ? 150 : 128, wide ? 150 : 125, z] : look === "c14" ? [140, 140, z] : [look === "u12a" ? 112 : wide ? 80 : 77, wide ? 150 : 123, z];
  return {
    kind: "air", look, low: flat || undefined, server: (server && flat) || undefined, white: WHITE.test(name) || undefined,
    // Für zwei Türme muss die Tiefe Lüfter und Lamellen aufnehmen.
    size: tall ? [Math.max(size[0], 130), size[1], z] : size,
  };
}

export function aioSpec(cooler: Cooler, fans: { size: 120 | 140; count: number }): { pump: PumpSpec; rad: RadSpec } {
  const white = WHITE.test(cooler.name) || undefined;
  const look = loopLook(`${cooler.brand} ${cooler.name}`);
  const word = look === "plain" ? cooler.brand.toUpperCase() : undefined;
  return {
    pump: { kind: "pump", look, white, word },
    rad: { kind: "radiator", length: fans.count * fans.size + 37, width: fans.size, thick: radThick(look), fans: fans.count, fan: fans.size, look, white, rpm: 1500, word },
  };
}

const GRADE: Record<Psu["efficiency"], string> = { Standard: "#8a9296", Silver: "#b9c3c8", Bronze: "#a8703f", Gold: "#c9a24a", Platinum: "#a9bcc6", Titanium: "#7d8c97" };

export function psuSize(psu: Pick<Psu, "form" | "lengthMm" | "faceMm">): V3 {
  if (psu.faceMm) return [psu.lengthMm, ...psu.faceMm];
  return psu.form === "CRPS" ? [psu.lengthMm, 40, 73.5] : psu.form === "ATX" ? [psu.lengthMm, 86, 150] : [psu.lengthMm, 63.5, 125];
}

/** So steht das Modell auf der Seite: „RMe 850W“ ist dort RM850e. */
const printed = ({ brand, name, watts }: Psu) => {
  const line = name.replace(/\s*\d{3,4} ?W$/, "");
  if (brand === "Corsair" && line !== name) return `${line.slice(0, 2)}${watts}${line.slice(2) || (line === "HX" ? "i" : "")}`;
  return /^(SX|DA|SP|C)$/.test(line) ? `${line}${watts}` : line === "V SFX" ? `V${watts} SFX GOLD` : /^M[AP]G A-G/.test(line) ? line.replace("-", `${watts}`) : brand === "Corsair" ? name : name.toUpperCase();
};

export function psuSpec(psu: Psu): PsuSpec {
  const server = !/^(ATX|SFX)/.test(psu.form);
  return {
    kind: "psu", size: psuSize(psu), look: psuLook(`${psu.brand} ${psu.name}`), brand: psu.brand, watts: psu.watts, label: server ? `${psu.brand} ${psu.name.replace(/^\d× /, "")}` : printed(psu),
    grade: `80 PLUS${psu.efficiency === "Standard" ? "" : ` ${psu.efficiency.toUpperCase()}`}`, modular: psu.modular !== "non", white: WHITE.test(psu.name) || undefined,
    accent: GRADE[psu.efficiency], crps: server, modules: psu.modules ?? 1, fixed: !psu.modules && (psu.form === "1U" || psu.form === "2U"), atx3: psu.atx3,
  };
}

export function driveSpec(drive: Storage): DriveSpec {
  const kind = drive.form === "3.5" ? "hdd" : drive.form === "2.5" ? "ssd" : "m2";
  const [name, model] = drive.name.split(" · ");
  const size = /\s*([\d.,]+ ?[TG]B)\b/;
  const u2 = kind === "ssd" && drive.iface === "NVMe";
  const heatsink = kind === "m2" && /kühlkörper|heatsink|\bhs\b/i.test(drive.name);
  return {
    kind, look: driveLook(kind, `${drive.brand} ${drive.name}`), brand: drive.brand, model,
    label: name.replace(size, "").trim(), capacity: (name.match(size)?.[1] ?? "").replace(".", ","),
    size: kind === "hdd" ? [147, 26.1, 101.85] : kind === "ssd" ? [100, u2 ? 15 : 7, 69.85] : [80, heatsink ? 8.2 : 2.4, 22],
    u2: u2 || undefined, heatsink: heatsink || undefined,
  };
}

export function fanSpec(fan: Fan): FanSpec {
  const name = `${fan.brand} ${fan.name}`;
  return { kind: "fan", size: fan.size, depth: /slim/i.test(name) ? 15 : /T30/.test(name) ? 30 : /UNI (TL|P28)/.test(name) ? 28 : 25, rpm: fan.rpm, look: fanLook(name), white: WHITE.test(name) || undefined };
}

const CARD_LENGTH: Record<Expansion["kind"], number> = { hba: 156, nic: 140, capture: 121, sound: 148, wifi: 92, usb: 104, m2: 118 };

const ACCENT: [RegExp, string][] = [[/rog|msi|aoc|zowie/i, "#d8324a"], [/tuf|iiyama/i, "#e8a020"], [/alienware|aorus|gigabyte/i, "#2ea6d8"], [/lg|asrock/i, "#a64ad8"], [/ktc/i, "#39b98a"]];
export function monitorSpec({ brand, name, inch, px, hz, curve }: Monitor): MonitorSpec {
  const gaming = hz >= 144;
  return { kind: "monitor", inch, px, hz, curve, brand, name, foot: gaming ? (/Samsung|Gigabyte/.test(brand) ? "plate" : "legs") : brand === "LG" ? "disc" : "plate",
    accent: ACCENT.find(([pattern]) => pattern.test(`${brand} ${name}`))?.[1] ?? "#4c8dff", white: isWhite({ name }) || undefined };
}

export function cardSpec(card: Expansion): CardSpec {
  const { name } = card;
  const eight = /9[56]\d\d/.test(name);
  const count = Number(/^(\d)×/.exec(card.ports)?.[1] ?? 1);
  const ports: CardSpec["ports"] = card.kind === "capture" ? { type: "hdmi", count: 2 } : card.kind === "hba" || card.kind === "m2" ? { type: "sfp", count: 0 }
    : card.kind === "sound" ? { type: "jack", count: 5 } : card.kind === "wifi" ? { type: "sma", count: 2 } : card.kind === "usb" ? { type: /USB-C/.test(card.ports) ? "usbc" : "usb", count }
    : /DA2|connectx/i.test(name) ? { type: "sfp", count: 2 } : { type: "rj45", count: Number(/-T(\d)/.exec(name)?.[1] ?? 1) };
  return { kind: "card", type: card.kind, dark: !/^(hba|nic)$/.test(card.kind) || /ASUS|TP-Link|Marvell|StarTech/i.test(card.brand) || undefined, ports, sata: sataOnly(card) ? card.extraSata : undefined, sas: sataOnly(card) ? 0 : (/16i/.test(name) ? 16 : 8) / (eight ? 8 : 4), lanes: card.pcie, label: card.name, modules: card.extraM2, hooded: card.kind === "capture" || (card.extraM2 ?? 0) > 2 || /AE-\d|Z SE/.test(name) || undefined, size: [sataOnly(card) ? 96 : CARD_LENGTH[card.kind] * ((card.extraM2 ?? 0) > 2 ? 1.75 : 1), 18.4, card.kind === "sound" || (card.extraM2 ?? 0) > 2 ? 106 : 69] };
}

/** Außenmaß als Tiefe, Höhe, Breite. Ohne Herstellerangabe aus Volumen und Freigängen geschätzt. */
/** Die Front, wie sie wirklich gebaut ist. Im Katalog steht nur eine grobe Einteilung. */
export const faceOf = (box?: CasePart) => box && (caseLook(`${box.brand} ${box.name}`).front ?? box.face);

export function caseOuter(box: CasePart): V3 {
  // In den Glassäulen steht das Board quer zur Front, gezeichnet wird es immer zum Fenster hin.
  if (box.outerMm && box.silhouette === "column" && faceOf(box) === "glass") return [box.outerMm[0], box.outerMm[2], box.outerMm[1]];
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
  // Ein 420er-Radiator steht vorn hochkant, so ein Gehäuse ist entsprechend höher.
  const height = Math.max(tallest + (shape === "dual" ? 150 : atxPsu ? 150 : 122), shape === "tower" && box.radiators.includes(420) ? 520 : 0);
  return [clamp(litres / (width * height), box.maxGpuMm + 20, box.maxGpuMm + 110), height, width];
}
