import { NEW_BY, getPart } from "./catalog";
import { checkBuild, resolve } from "./compatibility";
import { CURRENT, isWhite, resolutionOf } from "./facts";
import { install } from "./mutate";
import { GRADES } from "./specs";
import type { Build, Cpu, Part, Resolution, SlotKey } from "./types";

type Game = {
  id: string; name: string;
  /** Bilder pro Sekunde in 1080p bei höchsten Details mit der schnellsten Grafikkarte und mit dem schnellsten Spieleprozessor. */
  gpu: number; cpu: number;
  /** Wettkampfspiele laufen so schnell, dass sie eine eigene Skala brauchen. */
  fast?: boolean;
  rt?: boolean;
  /** Ohne DLSS, FSR oder XeSS. */
  plain?: boolean;
  /** Vom Spiel fest begrenzt. */
  cap?: number;
};

// GTA V, Battlefield 6, Red Dead 2, Hogwarts Legacy, Forza und Flight Simulator sind an veröffentlichte Werte angeglichen
// (emarque.co, wccftech.com, technical.city, checkfps.io, pcbuildhelper.com), der Rest ist aus Erfahrungswerten geschätzt.
export const GAMES: Game[] = [
  { id: "cs", name: "CS2", gpu: 480, cpu: 620, fast: true, plain: true },
  { id: "va", name: "Valorant", gpu: 900, cpu: 720, fast: true, plain: true },
  { id: "ll", name: "League of Legends", gpu: 850, cpu: 480, fast: true, plain: true },
  { id: "fn", name: "Fortnite", gpu: 310, cpu: 480, fast: true, rt: true },
  { id: "mc", name: "Minecraft", gpu: 800, cpu: 420, fast: true, plain: true },
  { id: "cp", name: "Cyberpunk 2077", gpu: 175, cpu: 230, rt: true },
  { id: "gt", name: "GTA V Enhanced", gpu: 370, cpu: 340, rt: true },
  { id: "bf", name: "Battlefield 6", gpu: 200, cpu: 290 },
  { id: "rd", name: "Red Dead Redemption 2", gpu: 235, cpu: 230 },
  { id: "bg", name: "Baldur's Gate 3", gpu: 160, cpu: 240 },
  { id: "hd", name: "Helldivers 2", gpu: 190, cpu: 260 },
  { id: "hl", name: "Hogwarts Legacy", gpu: 200, cpu: 190, rt: true },
  { id: "fh", name: "Forza Horizon 6", gpu: 190, cpu: 260, rt: true },
  { id: "er", name: "Elden Ring", gpu: 200, cpu: 170, rt: true, plain: true, cap: 60 },
  { id: "wk", name: "Black Myth: Wukong", gpu: 130, cpu: 200, rt: true },
  { id: "mh", name: "Monster Hunter Wilds", gpu: 140, cpu: 170, rt: true },
  { id: "fs", name: "Flight Simulator 2024", gpu: 145, cpu: 130, rt: true },
  { id: "aw", name: "Alan Wake 2", gpu: 118, cpu: 190, rt: true },
];

const RES_GPU: Record<Resolution, number> = { "1080": 1, "1440": 0.71, "4k": 0.4 };
const PIXELS: Record<Resolution, number> = { "1080": 1920 * 1080, "1440": 2560 * 1440, "4k": 3840 * 2160 };
const RES_CPU: Record<Resolution, number> = { "1080": 1, "1440": 0.9, "4k": 0.82 };

function softMin(gpuFps: number, cpuFps: number) {
  const k = 0.045;
  return -Math.log(Math.exp(-k * gpuFps) + Math.exp(-k * cpuFps)) / k;
}

export type FpsMode = { rt?: boolean; upscale?: "off" | "qual" | "balance" };

export function fpsTable(build: Build, mode: FpsMode = {}) {
  const resolved = resolve(build);
  const chip = resolved.board?.integrated
    ? { score: resolved.board.integrated.score, igpu: resolved.board.integrated.igpu, igpuTier: resolved.board.integrated.igpuTier, name: resolved.board.integrated.name }
    : resolved.cpu;
  const tier = resolved.gpu?.tier ?? (chip?.igpu ? chip.igpuTier : 0);
  const source = resolved.gpu?.name ?? (chip?.igpu ? `${chip.name} iGPU` : null);
  if (!tier || !source || !chip) return { source, rows: [] as { id: string; name: string; fps: number; fast?: boolean; limit: "cpu" | "gpu" | "cap" }[] };
  const vram = resolved.gpu?.vram ?? 0;
  // Ein breiter Monitor hat mehr Pixel als das Maß, nach dem gerechnet wird. Die Bildrate sinkt etwas langsamer als die Pixelzahl steigt.
  const { monitor } = resolved;
  const wide = monitor && resolutionOf(monitor) === build.resolution ? (PIXELS[build.resolution] / (monitor.px[0] * monitor.px[1])) ** 0.8 : 1;
  const rt = mode.rt && resolved.gpu ? (/radeon|\brx\b/i.test(resolved.gpu.name) ? 0.58 : /arc/i.test(resolved.gpu.name) ? 0.48 : 0.66) : 1;
  const up = mode.upscale === "qual" && resolved.gpu ? 1.32 : mode.upscale === "balance" && resolved.gpu ? 1.55 : 1;
  const rows = GAMES.map((game) => {
    let gpuFps = (tier / 100) * game.gpu * RES_GPU[build.resolution] * wide * (game.rt ? rt : 1) * (game.plain ? 1 : up);
    if (resolved.gpu && build.resolution === "4k" && vram < 16 && mode.upscale !== "balance") gpuFps *= vram < 10 ? 0.52 : 0.76;
    if (resolved.gpu && build.resolution === "1440" && vram < 8) gpuFps *= 0.74;
    if (resolved.gpu && build.resolution === "1080" && vram <= 6) gpuFps *= 0.86;
    const cpuFps = (chip.score / 100) * game.cpu * RES_CPU[build.resolution];
    const fps = Math.max(8, Math.round(softMin(gpuFps, cpuFps)));
    const limit = game.cap && fps >= game.cap ? "cap" as const : cpuFps < gpuFps ? "cpu" as const : "gpu" as const;
    return { id: game.id, name: game.name, fast: game.fast, fps: Math.min(fps, game.cap ?? fps), limit };
  });
  return { source, rows };
}

/** Mittlere Bildrate über alle Spiele, 0 ohne Grafikausgabe. */
export function typicalFps(build: Build) {
  const fps = fpsTable(build).rows.filter((row) => row.limit !== "cap").map((row) => row.fps).sort((a, b) => a - b);
  return fps[Math.floor(fps.length / 2)] ?? 0;
}

/** Welche Sprachmodelle in 4 Bit in den Grafikspeicher passen: ab GB, Milliarden Parameter. */
const LLM = [[90, 120], [48, 70], [24, 32], [16, 20], [12, 14], [8, 8]] as const;

/** Leistung mit allen Kernen, 100 ist ein Ryzen 9 9950X. Im Spielewert stecken die Kerne nicht. */
export function coreScore({ cores, threads, brand, socket }: Pick<Cpu, "cores" | "threads" | "brand" | "socket">) {
  // Hybride Intel-Chips haben Hyper-Threading nur auf den schnellen Kernen oder gar nicht.
  const hybrid = brand === "Intel" && threads < cores * 2 && cores >= 10;
  const fast = threads - cores;
  const work = hybrid ? (fast ? fast * 1.25 + (cores - fast) * 0.7 : cores * 0.87) : cores + fast * 0.25;
  // shortcut: Tempo je Kern nur nach Plattform und Kernzahl, genauer erst mit Messwerten je Prozessor.
  const era = /^(AM5|LGA1851|LGA1700|sTR5|SP5|SP6)$/.test(socket) ? 1 : /^(AM4|sTRX4|SP3|LGA1200|LGA4677|LGA4710)$/.test(socket) ? 0.72 : 0.58;
  return (work / 20) * 100 * era * Math.min(1, (16 / cores) ** 0.2);
}

export function workTable(build: Build): { id: string; name: string; score: number; note?: string }[] {
  const resolved = resolve(build);
  const chip = resolved.board?.integrated ?? resolved.cpu;
  if (!chip) return [];
  const gpu = resolved.gpu?.tier ?? (chip.igpuTier ?? 0);
  const cpu = chip.score;
  const count = resolved.board?.cpus ?? 1;
  const many = resolved.cpu && !resolved.board?.integrated ? coreScore({ ...resolved.cpu, cores: resolved.cpu.cores * count, threads: resolved.cpu.threads * count }) : cpu;
  const vram = resolved.gpu?.vram ?? 0;
  const model = LLM.find(([need]) => vram >= need);
  return [
    { id: "blend", name: "Blender", score: Math.round(gpu * 0.72 + cpu * 0.28) },
    { id: "cut", name: "Videoschnitt", score: Math.round(gpu * 0.45 + cpu * 0.55) },
    { id: "photo", name: "Fotobearbeitung", score: Math.round(gpu * 0.15 + cpu * 0.85) },
    { id: "engine", name: "Unreal Engine", score: Math.round(gpu * 0.5 + many * 0.5) },
    { id: "code", name: "Kompilieren", score: Math.round(many) },
    ...(model ? [{ id: "ai", name: "Lokale KI", score: Math.round(gpu * Math.min(1, vram / 24)), note: `Sprachmodelle bis rund ${model[1]} Mrd. Parameter` }] : []),
  ];
}

/** Womit zwei Rechner verglichen werden. Die KI-Zeile fehlt bei wenig Grafikspeicher und würde das Mittel verschieben. */
export const powerValues = (build: Build) => (build.profile === "creator" ? workTable(build).filter((row) => row.id !== "ai").map((row) => row.score) : fpsTable(build).rows.map((row) => row.fps));

function sameClass(current: Part, next: Part) {
  if (current.category !== next.category || (isWhite(current) && !isWhite(next))) return false;
  if (current.category === "gpu" && next.category === "gpu") return next.tier >= current.tier && (CURRENT.test(next.name) || !CURRENT.test(current.name));
  if (current.category === "cpu" && next.category === "cpu") return next.score >= current.score && (!/EPYC|Xeon/.test(current.name) || next.cores >= current.cores);
  if (current.category === "memory" && next.category === "memory") return next.sizeGb >= current.sizeGb && next.speed >= current.speed * 0.9 && (next.ecc || !current.ecc);
  if (current.category === "psu" && next.category === "psu") return next.watts >= current.watts * 0.85 && GRADES.indexOf(next.efficiency) >= Math.min(GRADES.indexOf("Gold"), GRADES.indexOf(current.efficiency)) && (next.atx3 || !current.atx3);
  if (current.category === "cooler" && next.category === "cooler") return next.kind === current.kind && next.tdpRating >= current.tdpRating * 0.9;
  if (current.category === "storage" && next.category === "storage") return next.capacityGb >= current.capacityGb && next.iface === current.iface;
  if (current.category === "motherboard" && next.category === "motherboard") {
    return next.form === current.form && next.chipset === current.chipset && next.m2 >= current.m2 && (next.wifi || !current.wifi) && (next.ipmi || !current.ipmi) && next.vrm === current.vrm;
  }
  if (current.category === "case" && next.category === "case") {
    // Ein Rackgehäuse darf weder mehr Höheneinheiten brauchen noch Netzteil oder Backplane verlieren.
    const rack = current.style !== "rack" || ((next.outerMm?.[2] ?? Infinity) <= (current.outerMm?.[2] ?? 0) + 5 && (!!next.psuId || !current.psuId) && (!!next.expander || !current.expander));
    return rack && next.style === current.style && next.maxGpuMm >= current.maxGpuMm * 0.9;
  }
  return true;
}

const SQUEEZE: SlotKey[] = ["psu", "cooler", "case", "memory", "motherboard", "cpu", "gpu"];

function cheaperSwap(build: Build, slot: SlotKey, current: Part): Part | undefined {
  if (build.owned?.includes(current.id)) return undefined;
  const serious = (next: Build) => checkBuild(next).filter((finding) => finding.severity === "block" || finding.severity === "warn");
  const before = serious(build);
  if (before.some((finding) => finding.severity === "block")) return undefined;
  const pool = NEW_BY[current.category]
    .filter((part) => part.id !== current.id && part.price < current.price - 10 && sameClass(current, part))
    .sort((a, b) => a.price - b.price);
  for (const part of pool) {
    // Sparen darf keinen neuen Hinweis kosten.
    if (serious(install(build, slot, part.id, current.id)).length <= before.length) return part;
  }
  return undefined;
}

export type Swap = { slot: SlotKey; from: Part; to: Part; count: number };

export function squeezePlan(build: Build, slots = SQUEEZE): { swaps: Swap[]; saved: number } {
  let cursor = build;
  const swaps: Swap[] = [];
  for (const slot of slots) {
    const held = [build.parts[slot] ?? []].flat();
    for (const id of new Set(held)) {
      const from = getPart(id);
      const to = from && cheaperSwap(cursor, slot, from);
      if (!to) continue;
      swaps.push({ slot, from, to, count: held.filter((item) => item === id).length });
      cursor = install(cursor, slot, to.id, id);
    }
  }
  const saved = swaps.reduce((sum, swap) => sum + (swap.from.price - swap.to.price) * swap.count, 0);
  return { swaps, saved };
}

export function closerDeals(part: Part): Part[] {
  return NEW_BY[part.category]
    .filter((item) => item.id !== part.id && item.price < part.price && item.price >= part.price * 0.6 && kin(part, item))
    .sort((a, b) => b.price - a.price)
    .slice(0, 2);
}

function kin(current: Part, next: Part) {
  if (current.category === "gpu" && next.category === "gpu") return Math.abs(current.tier - next.tier) <= 18;
  if (current.category === "cpu" && next.category === "cpu") return current.socket === next.socket && Math.abs(current.score - next.score) <= current.score * 0.2;
  if (current.category === "psu" && next.category === "psu") return current.form === next.form && Math.abs(current.watts - next.watts) <= 150;
  if (current.category === "memory" && next.category === "memory") return current.type === next.type && current.dimm === next.dimm && current.sizeGb === next.sizeGb;
  if (current.category === "case" && next.category === "case") return current.style === next.style;
  if (current.category === "cooler" && next.category === "cooler") return current.kind === next.kind;
  return current.brand === next.brand;
}

export function partIds(build: Build): string[] {
  const { cpu, motherboard, memory, gpu, cooler, case: box, psu, storage, fans, loop, expansion, monitor } = build.parts;
  const board = getPart(motherboard);
  // Boards mit zwei Sockeln tragen den gewählten Prozessor zweimal.
  const second = board?.category === "motherboard" && board.cpus === 2 ? cpu : undefined;
  return [cpu, second, motherboard, ...memory, gpu, cooler, box, psu, ...storage, ...fans, ...loop, ...expansion, monitor].filter((id): id is string => !!id);
}

/** Nutzbarer Platz der Festplatten je Verbund. Jede Platte zählt nur so groß wie die kleinste. */
export function raidTable(drives: { capacityGb: number }[]) {
  const count = drives.length;
  if (count < 2) return [];
  const size = Math.min(...drives.map((drive) => drive.capacityGb));
  return [
    { id: "mirror", name: "Spiegel", usable: Math.floor(count / 2) * size, loss: "1 Platte je Paar" },
    ...(count >= 3 ? [{ id: "one", name: "RAID 5 / RAID-Z1", usable: (count - 1) * size, loss: "1 Platte" }] : []),
    ...(count >= 4 ? [{ id: "two", name: "RAID 6 / RAID-Z2", usable: (count - 2) * size, loss: "2 Platten" }] : []),
  ];
}

/** Was noch zu kaufen ist. Vorhandene Teile zählen null. */
export function totalPrice(build: Build) {
  return partIds(build).reduce((sum, id) => sum + (build.owned?.includes(id) ? 0 : (getPart(id)?.price ?? 0)), 0);
}
