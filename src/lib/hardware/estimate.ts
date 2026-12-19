import { PARTS_BY, getPart } from "./catalog";
import { checkBuild, resolve } from "./compatibility";
import { install } from "./mutate";
import type { Build, Part, Resolution, SlotKey } from "./types";

const GAMES = [
  { id: "cp", name: "Cyberpunk 2077", gpu: 175, cpu: 230 },
  { id: "cs", name: "CS2", gpu: 480, cpu: 620 },
  { id: "aw", name: "Alan Wake 2", gpu: 118, cpu: 190 },
  { id: "wk", name: "Black Myth: Wukong", gpu: 130, cpu: 200 },
  { id: "fn", name: "Fortnite", gpu: 310, cpu: 480 },
  { id: "bg", name: "Baldur's Gate 3", gpu: 160, cpu: 240 },
  { id: "hd", name: "Helldivers 2", gpu: 190, cpu: 260 },
] as const;

const RES_GPU: Record<Resolution, number> = { "1080": 1, "1440": 0.71, "4k": 0.4 };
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
  if (!tier || !source || !chip) return { source, rows: [] as { id: string; name: string; fps: number; limit: "cpu" | "gpu" }[] };
  const vram = resolved.gpu?.vram ?? 0;
  const rt = mode.rt && resolved.gpu ? (/radeon|\brx\b/i.test(resolved.gpu.name) ? 0.58 : /arc/i.test(resolved.gpu.name) ? 0.48 : 0.66) : 1;
  const up = mode.upscale === "qual" && resolved.gpu ? 1.32 : mode.upscale === "balance" && resolved.gpu ? 1.55 : 1;
  const rows = GAMES.map((game) => {
    let gpuFps = (tier / 100) * game.gpu * RES_GPU[build.resolution] * rt * up;
    if (resolved.gpu && build.resolution === "4k" && vram < 16 && mode.upscale !== "balance") gpuFps *= vram < 10 ? 0.52 : 0.76;
    if (resolved.gpu && build.resolution === "1440" && vram < 8) gpuFps *= 0.74;
    if (resolved.gpu && build.resolution === "1080" && vram <= 6) gpuFps *= 0.86;
    const cpuFps = (chip.score / 100) * game.cpu * RES_CPU[build.resolution];
    return { id: game.id, name: game.name, fps: Math.max(8, Math.round(softMin(gpuFps, cpuFps))), limit: cpuFps < gpuFps ? ("cpu" as const) : ("gpu" as const) };
  });
  return { source, rows };
}

export function workTable(build: Build) {
  const resolved = resolve(build);
  const chip = resolved.board?.integrated ?? resolved.cpu;
  if (!chip) return [];
  const gpu = resolved.gpu?.tier ?? (chip.igpuTier ?? 0);
  const cpu = chip.score;
  return [
    { id: "blend", name: "Blender", score: Math.round(gpu * 0.72 + cpu * 0.28) },
    { id: "cut", name: "Videoschnitt", score: Math.round(gpu * 0.45 + cpu * 0.55) },
    { id: "code", name: "Kompilieren", score: Math.round(cpu) },
  ];
}

function sameClass(current: Part, next: Part) {
  if (current.category !== next.category) return false;
  if (current.category === "gpu" && next.category === "gpu") return next.tier >= current.tier;
  if (current.category === "cpu" && next.category === "cpu") return next.score >= current.score && (!/EPYC|Xeon/.test(current.name) || next.cores >= current.cores);
  if (current.category === "memory" && next.category === "memory") return next.sizeGb >= current.sizeGb && next.speed >= current.speed * 0.9 && (next.ecc || !current.ecc);
  if (current.category === "psu" && next.category === "psu") return next.watts >= current.watts * 0.85;
  if (current.category === "cooler" && next.category === "cooler") return next.tdpRating >= current.tdpRating * 0.9;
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
  const pool = PARTS_BY[current.category]
    .filter((part) => part.id !== current.id && part.price < current.price - 10 && sameClass(current, part))
    .sort((a, b) => a.price - b.price);
  for (const part of pool) {
    // Sparen darf keinen neuen Hinweis kosten.
    if (serious(install(build, slot, part.id, current.id)).length <= before.length) return part;
  }
  return undefined;
}

export type Swap = { slot: SlotKey; from: Part; to: Part; count: number };

export function squeezePlan(build: Build): { swaps: Swap[]; saved: number } {
  let cursor = build;
  const swaps: Swap[] = [];
  for (const slot of SQUEEZE) {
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
  return PARTS_BY[part.category]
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
  const { cpu, motherboard, memory, gpu, cooler, case: box, psu, storage, fans, expansion } = build.parts;
  return [cpu, motherboard, ...memory, gpu, cooler, box, psu, ...storage, ...fans, ...expansion].filter((id): id is string => !!id);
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
