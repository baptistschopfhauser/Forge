import type { Resolved } from "./resolve";
import { activeCpu } from "./resolve";
import type { Gpu, Psu, SlotKey } from "./types";

export type Load = "idle" | "game" | "full";
export type PowerRow = { slot: SlotKey; label: string } & Record<Load, number>;

/*
 * Lastspitzen der Grafikkarte, gemessen von Igor's Lab an einer RTX 5090 mit 575 W:
 * 738 W über 10 ms und 901 W unter 1 ms. Kleinere Karten springen schwächer.
 */
const SPIKE_10MS = 738 / 575;
const SPIKE_1MS = 901 / 575;

export function gpuSpikes(gpu: Gpu): { ms10: number; ms1: number } {
  const share = Math.min(1, gpu.tdp / 300);
  return {
    ms10: Math.round(gpu.tdp * (1 + (SPIKE_10MS - 1) * share)),
    ms1: Math.round(gpu.tdp * (1 + (SPIKE_1MS - 1) * share)),
  };
}

/** Was ein Netzteil über der Nennleistung kurz aushält. ATX 3: 160 % für 10 ms, 200 % für 100 µs. */
export function psuExcursion(psu: Psu): { ms10: number; ms1: number } {
  return psu.atx3 ? { ms10: psu.watts * 1.6, ms1: psu.watts * 1.8 } : { ms10: psu.watts * 1.1, ms1: psu.watts * 1.3 };
}

/** Anlaufstrom einer 3,5-Zoll-Platte, rund 2 A auf 12 V. */
const SPIN_UP = 25;

export function powerDraw(resolved: Resolved) {
  const rows: PowerRow[] = [];
  const add = (slot: SlotKey, label: string, idle: number, game: number, full: number) => {
    rows.push({ slot, label, idle: Math.round(idle * 10) / 10, game: Math.round(game), full: Math.round(full) });
  };
  const chip = activeCpu(resolved);
  const { board, memory, gpu, cooler, box } = resolved;
  if (chip) {
    const server = /^(SP|LGA4|LGA3647)/.test(chip.socket ?? "");
    const chiplet = chip.socket === "AM5" || /X3D|00X$|50X$/.test(chip.name);
    const idle = chip.tdp <= 35 ? 2 : server ? chip.tdp * 0.35 : chiplet ? 22 : 9;
    const count = board?.cpus ?? 1;
    add("cpu", count > 1 ? `${count}× ${chip.name}` : chip.name, idle * count, Math.max(idle, gpu ? chip.maxW * 0.55 : chip.maxW * 0.35) * count, chip.maxW * count);
  }
  if (board) {
    const small = !!board.integrated;
    add("motherboard", "Mainboard", small ? 5 : board.ipmi ? 18 : 12, small ? 8 : board.watt * 0.7, small ? 12 : board.watt);
  }
  if (memory) add("memory", `RAM ${memory.sticks}×`, memory.sticks * 1.2, memory.watt * 0.7, memory.watt);
  if (gpu) add("gpu", gpu.name, 6 + gpu.tdp * 0.035, gpu.tdp, gpu.tdp);
  for (const drive of resolved.storage) {
    if (drive.kind === "HDD") add("storage", drive.name, 5, 6, drive.watt);
    else add("storage", drive.name, 0.6, 2, drive.watt);
  }
  if (cooler) add("cooler", cooler.kind === "aio" ? "Pumpe und Radiatorlüfter" : "CPU-Lüfter", cooler.watt * 0.5, cooler.watt * 0.8, cooler.watt);
  for (const item of resolved.fans) add("fans", item.name, item.watt * 0.3, item.watt * 0.6, item.watt);
  // Lüfter im Rackgehäuse drehen weit schneller als im Tower, unter Last rund 8 W je Stück.
  const blowers = box?.style === "rack" ? (box.included ?? []).reduce((sum, item) => sum + item.count, 0) : 0;
  if (blowers) add("fans", "Gehäuselüfter", blowers * 2, blowers * 3, blowers * 8);
  for (const part of resolved.loop) if (part.watt) add("loop", part.name, part.watt * 0.5, part.watt * 0.8, part.watt);
  for (const card of resolved.expansion) add("expansion", card.name, card.watt * 0.7, card.watt, card.watt);

  const sum = (load: Load) => Math.round(rows.reduce((total, row) => total + row[load], 0));
  const full = sum("full");
  const rest = full - (gpu?.tdp ?? 0);
  const spikes = gpu ? gpuSpikes(gpu) : { ms10: 0, ms1: 0 };
  const disks = resolved.storage.filter((drive) => drive.kind === "HDD").length;
  return {
    rows,
    idle: sum("idle"),
    game: sum("game"),
    /** Dauerlast, wenn Prozessor und Grafikkarte gleichzeitig voll arbeiten. */
    watts: full,
    peak: rest + spikes.ms10,
    peak1ms: rest + spikes.ms1,
    spinUp: disks ? sum("idle") + disks * (SPIN_UP - 5) : 0,
  };
}

export type Draw = ReturnType<typeof powerDraw>;

/** Wirkungsgrad bei 10, 20, 50 und 100 % Last nach 80 PLUS 230 V EU. Nur Titanium nennt den 10-%-Punkt, der Rest ist geschätzt. */
const CURVES: Record<Psu["efficiency"], [number, number, number, number]> = {
  Standard: [0.76, 0.82, 0.85, 0.82],
  Bronze: [0.78, 0.85, 0.88, 0.85],
  Silver: [0.81, 0.87, 0.9, 0.87],
  Gold: [0.84, 0.9, 0.92, 0.89],
  Platinum: [0.87, 0.92, 0.94, 0.9],
  Titanium: [0.9, 0.93, 0.95, 0.91],
};
const LOADS = [0.1, 0.2, 0.5, 1];

export function efficiency(psu: Psu, watts: number): number {
  const curve = CURVES[psu.efficiency];
  const load = Math.max(0, watts / psu.watts);
  if (load <= LOADS[0]) return Math.max(0.5, curve[0] - (LOADS[0] - load) * 2.2);
  const upper = LOADS.findIndex((point) => load <= point);
  if (upper < 0) return curve[3];
  const share = (load - LOADS[upper - 1]) / (LOADS[upper] - LOADS[upper - 1]);
  return curve[upper - 1] + (curve[upper] - curve[upper - 1]) * share;
}

/** Leistung an der Steckdose. Ohne gewähltes Netzteil rechnet es mit 88 %. */
export function wallWatts(watts: number, psu?: Psu): number {
  return watts / (psu ? efficiency(psu, watts) : 0.88);
}

export type Energy = { cent: number; idleHours: number; gameHours: number; fullHours: number };

/** 37 ct/kWh: BDEW-Haushaltsdurchschnitt, Herbst 2026. */
export const DEFAULT_ENERGY: Energy = { cent: 37, idleHours: 3, gameHours: 2, fullHours: 0.5 };
export const SERVER_ENERGY: Energy = { cent: 37, idleHours: 22, gameHours: 0, fullHours: 2 };

export function yearlyCost(draw: Pick<Draw, "idle" | "game" | "watts">, psu: Psu | undefined, energy: Energy) {
  const wattHours =
    wallWatts(draw.idle, psu) * energy.idleHours + wallWatts(draw.game, psu) * energy.gameHours + wallWatts(draw.watts, psu) * energy.fullHours;
  const kwh = (wattHours * 365) / 1000;
  return { kwh: Math.round(kwh), eur: Math.round((kwh * energy.cent) / 100) };
}

/** Kleinstes übliches Netzteil, das die Dauerlast mit 25 % Luft und die Empfehlung des Grafikkartenherstellers erfüllt. */
export function advisedPsu(draw: Pick<Draw, "watts" | "peak">, gpu?: Gpu): number {
  const need = Math.max(draw.watts * 1.25, draw.peak, gpu?.psuMin ?? 0);
  return [300, 450, 550, 650, 750, 850, 1000, 1200, 1300, 1600].find((watts) => watts >= need) ?? 2000;
}

/** Was ein Kubikmeter Luft je Stunde bei einem Grad Erwärmung an Watt mitnimmt. */
export const AIR_WATT = 0.335;
