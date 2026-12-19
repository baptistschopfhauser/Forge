import * as THREE from "three";
import type { Spec } from "@/lib/models";
import { type BoardSpec, boardMap, hasM2Covers, m2Places, pcieSlots } from "@/lib/models/board";
import { type CasePiece, type CaseSpec, FOOT, FRONT_DEPTH } from "@/lib/models/case";
import type { V3 } from "@/lib/models/kit";
import { CPU_SEAT, PUMP_PORTS } from "@/lib/models/parts";
import { aioSpec, airSpec, boardSize, boardSpec, cardSpec, caseOuter, cpuSpec, driveSpec, fanSpec, gpuSpec, psuSize, psuSpec, ramSpec } from "@/lib/models/spec";
import { radiatorSide, radiatorSides } from "./cases";
import { radiatorFans } from "./compatibility";
import { slotCovers } from "./facts";
import { brandPaint } from "./paint";
import { rackGrid } from "./rack";
import type { Resolved } from "./resolve";
import type { CasePart, Fan, Finding, FormFactor, Part, Side, SlotKey } from "./types";

/*
 * Welt in Millimetern: +x ist die Front, +y oben, +z die Fensterseite.
 * So steht ein üblicher Tower, wenn man durch die linke Seitenscheibe hineinschaut.
 */

export type Tone = "ok" | "warn" | "bad";

export type RigItem = {
  key: string;
  slot: SlotKey | "cable";
  spec: Spec;
  matrix: THREE.Matrix4;
  name?: string;
  tone: Tone;
  ghost?: boolean;
  piece?: CasePiece;
  /** Richtung, in die das Teil beim Auseinanderziehen wandert. */
  lift: V3;
};

export type RigLayout = { items: RigItem[]; outer: V3; shape: CaseSpec["shape"]; hasWindow: boolean };
export type RigFocus = "all" | "motherboard" | "gpu" | "psu" | "cooler" | "storage";

type Marks = Map<string, "block" | "warn">;
type Frame = THREE.Matrix4;

const ONE = new THREE.Vector3(1, 1, 1);
const FLAT: V3 = [-Math.PI / 2, 0, 0];

function frame(pos: V3, rot: V3 = [0, 0, 0], parent?: Frame): Frame {
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), ONE);
  return parent ? parent.clone().multiply(matrix) : matrix;
}

const point = (matrix: Frame, local: V3): V3 => new THREE.Vector3(...local).applyMatrix4(matrix).toArray();
const direction = (matrix: Frame, local: V3): V3 => new THREE.Vector3(...local).transformDirection(matrix).toArray();

/** Achsen nacheinander drehen: erst `first`, dann `second`. */
function turned(pos: V3, second: V3, first: V3): Frame {
  return frame(pos, second).multiply(frame([0, 0, 0], first));
}

class Rig {
  readonly items: RigItem[] = [];
  private marks: Marks;

  constructor(readonly resolved: Resolved, findings: Finding[]) {
    this.marks = new Map();
    for (const { id, severity } of findings) if (severity === "block" || severity === "warn") this.marks.set(id, severity);
  }

  tone(...ids: string[]): Tone {
    const found = ids.map((id) => this.marks.get(id));
    return found.includes("block") ? "bad" : found.includes("warn") ? "warn" : "ok";
  }

  add(item: Omit<RigItem, "key" | "tone" | "lift"> & Partial<Pick<RigItem, "tone" | "lift">>) {
    this.items.push({ tone: "ok", lift: [0, 0, 0], ...item, key: `${item.slot}-${this.items.length}` });
  }

  cable(points: V3[], wires: [number, number], across: V3, over: V3, radius = 1.5) {
    this.add({ slot: "cable", spec: { kind: "loom", points, wires, across, over, radius }, matrix: new THREE.Matrix4() });
  }
}

const title = (part: { brand: string; name: string }) => `${part.brand} ${part.name}`;

function largestForm(box: CasePart | undefined, fallback: FormFactor): FormFactor {
  return (["EATX", "ATX", "mATX", "ITX"] as const).find((form) => box?.forms.includes(form)) ?? fallback;
}

function boardForm({ box, board }: Resolved): FormFactor {
  if (board) return board.form;
  return largestForm(box, "ATX") === "EATX" ? "ATX" : largestForm(box, "ATX");
}

/* ---------- Mainboard und alles, was darauf steckt ---------- */

type Mounted = { spec: BoardSpec; frame: Frame; pump?: Frame; gpu?: Frame };

/** `origin` ist die Mitte der Platine auf ihrer Oberfläche. */
function mountBoard(rig: Rig, origin: V3, rot: V3, options: { cardFrame?: Frame } = {}): Mounted {
  const { resolved } = rig;
  const { board, cpu, memory, cooler, gpu } = resolved;
  const spec = boardSpec(board, boardForm(resolved));
  const base = frame(origin, rot);
  const up = direction(base, [0, 0, 1]);
  const map = boardMap(spec);
  const result: Mounted = { spec, frame: base };
  rig.add({
    slot: "motherboard", spec, matrix: base, ghost: !board, lift: up.map((value) => value * -10) as V3,
    name: board ? `${title(board)} · ${board.form} · ${board.socket}` : undefined, tone: board ? rig.tone("form", "socket", "bios", "eps") : "ok",
  });

  if (cpu && spec.socket !== "SOLDERED") {
    rig.add({ slot: "cpu", spec: cpuSpec(cpu), matrix: frame([map.cpu[0], map.cpu[1], 3.6], [0, 0, 0], base), lift: up.map((value) => value * 60) as V3, name: title(cpu), tone: rig.tone("socket", "bios") });
  }

  if (memory) {
    const stick = ramSpec(memory);
    const count = memory.sticks;
    const total = map.dimm.length;
    for (let index = 0; index < count; index++) {
      // Zwei Riegel gehören in den zweiten und vierten Steckplatz.
      const place = count >= total ? index : count === 2 && total === 4 ? index * 2 + 1 : count === 1 && total >= 2 ? 1 : Math.floor((index * total) / count);
      const last = map.dimm[total - 1];
      const [x, y] = map.dimm[place] ?? [last[0] + (place - total + 1) * 10, last[1]];
      rig.add({
        slot: "memory", spec: stick, matrix: frame([x, y, 2.6], [0, 0, 0], base), lift: up.map((value) => value * 90) as V3,
        name: `${title(memory)} · ${count} × ${memory.heightMm} mm hoch`, tone: place >= total ? "bad" : rig.tone("ram-clearance", "ram-type", "ram-dimm", "ram-slots"),
      });
    }
  }

  const seat: V3 = [map.cpu[0], map.cpu[1], spec.socket === "SOLDERED" ? 2.4 : CPU_SEAT];
  if (cooler?.kind === "air") {
    const air = airSpec(cooler);
    rig.add({
      slot: "cooler", spec: air, matrix: frame(seat, [0, 0, 0], base), lift: up.map((value) => value * 130) as V3,
      name: `${title(cooler)} · ${cooler.heightMm} mm hoch`, tone: rig.tone("cooler-height", "cooler-tight", "cooler-socket", "ram-clearance", "cooler-tdp"),
    });
  } else if (cooler?.kind === "aio") {
    const fans = radiatorFans(cooler.radiatorMm ?? 240) ?? { size: 120 as const, count: 2 };
    result.pump = frame(seat, [0, 0, 0], base);
    rig.add({ slot: "cooler", spec: aioSpec(cooler, fans).pump, matrix: result.pump, lift: up.map((value) => value * 80) as V3, name: `${title(cooler)} · Pumpe`, tone: rig.tone("cooler-socket", "cooler-tdp") });
  }

  const drives = resolved.storage.filter((drive) => drive.form === "M.2");
  const places = m2Places(spec);
  drives.forEach((drive, index) => {
    const hidden = index > 0 && hasM2Covers(spec) && index < places.length;
    if (hidden) return;
    const last = places.at(-1) ?? [0, map.bottom + 40];
    const [x, y] = places[index] ?? [last[0], last[1] - 24 * (index - places.length + 1)];
    const m2 = driveSpec(drive);
    rig.add({
      slot: "storage", spec: m2, matrix: frame([x, y, 3 + m2.size[1] / 2], [Math.PI / 2, 0, 0], base), lift: up.map((value) => value * 30) as V3,
      name: `${title(drive)} · M.2 2280`, tone: board && index >= board.m2 ? "bad" : "ok",
    });
  });

  const connectors = pcieSlots(spec);
  const slotFrame = (y: number, size: V3) => frame([map.left - 3 + size[0] / 2, y - size[1] / 2 + 4.2, 3 + size[2] / 2], [0, 0, 0], base);
  let free = map.slots.map((_, index) => index).filter((index) => index >= 0);
  if (gpu) {
    const card = gpuSpec(gpu);
    const main = connectors[0]?.index ?? 0;
    result.gpu = options.cardFrame ?? slotFrame(map.slots[main], card.size);
    rig.add({
      slot: "gpu", spec: card, matrix: result.gpu, lift: direction(result.gpu, [0, -0.35, 1]).map((value) => value * 120) as V3,
      name: `${title(gpu)} · ${gpu.lengthMm} mm · ${gpu.slots.toLocaleString("de")} Slots`,
      tone: rig.tone("gpu-length", "gpu-slots", "gpu-terra-spine", "gpu-tight", "gpu-rad", "pcie-cover"),
    });
    if (!options.cardFrame) free = free.filter((index) => index < main || index >= main + Math.ceil(gpu.slots));
  }
  const open = connectors.filter((slot) => free.includes(slot.index));
  resolved.expansion.forEach((card, index) => {
    const drawn = cardSpec(card);
    const y = open[index]?.y ?? map.slots[free.at(-1 - index) ?? map.slots.length - 1] - 20.32 * Math.max(0, index - free.length + 1);
    rig.add({ slot: "expansion", spec: drawn, matrix: slotFrame(y, drawn.size), lift: direction(base, [0, -0.2, 1]).map((value) => value * 100) as V3, name: title(card), tone: open[index] ? rig.tone(card.id) : "bad" });
  });
  return result;
}

/* ---------- Kabel ---------- */

function wireBoard(rig: Rig, mounted: Mounted, options: { trayDrop?: number } = {}) {
  const { board, psu } = rig.resolved;
  if (!board || !psu || board.socket === "SOLDERED") return;
  const { spec, frame: base } = mounted;
  const map = boardMap(spec);
  const small = spec.depth < 200;
  const drop = options.trayDrop ?? -12;
  const at = (x: number, y: number, z: number) => point(base, [x, y, z]);
  const right = map.right;
  const atx = small ? map.top - 108 : map.top - 128;
  rig.cable([at(right - 6, atx, 9), at(right - 4, atx, 22), at(right + 8, atx, 27), at(right + 20, atx, 18), at(right + 24, atx, drop)], [12, 2], direction(base, [0, 1, 0]), direction(base, [1, 0, 0]), 1.9);
  const eps = map.left + (small ? 36 : 34);
  for (let index = 0; index < (spec.tier === "high" || spec.tier === "extreme" ? 2 : 1); index++) {
    const x = eps + index * 22;
    rig.cable([at(x, map.top - 6, 9), at(x, map.top - 4, 19), at(x, map.top + 6, 20), at(x, map.top + 11, 10), at(x, map.top + 12, drop)], [4, 2], direction(base, [1, 0, 0]), direction(base, [0, 1, 0]), 1.9);
  }
}

/** Kabel von der Grafikkarte zu einem Zielpunkt, meist dem Durchlass in der Netzteilabdeckung. */
function wireGpu(rig: Rig, mounted: Mounted, target: V3) {
  const { gpu, psu } = rig.resolved;
  if (!gpu || !psu || !mounted.gpu) return;
  const card = gpuSpec(gpu);
  if (card.plug === "none") return;
  const [L, T, H] = card.size;
  const open = L > 255 && card.look !== "blower";
  const wide = card.plug === "12v";
  const w = wide ? 21 : 18.5;
  const start = card.look === "lp" ? L / 2 - 20 : L * (open ? 0.1 : 0.24);
  const outward = direction(mounted.gpu, [0, 0, 1]);
  for (let index = 0; index < card.plugs; index++) {
    const x = start + ((card.plugs - 1) / 2 - index) * (w + 3);
    const at = (dx: number, dy: number, dz: number) => point(mounted.gpu!, [x + dx, T / 2 - 8.7 + dy, H / 2 + dz]);
    const bend = at(4, -2, 17);
    const end: V3 = [target[0] + index * 24, target[1], target[2]];
    const middle: V3 = [(bend[0] * 2 + end[0]) / 3 + outward[0] * 4, (bend[1] + end[1]) / 2, (bend[2] * 2 + end[2]) / 3 + outward[2] * 3];
    rig.cable([at(0, 0, -4), at(0, 0, 9), bend, middle, end], wide ? [6, 2] : [4, 2], direction(mounted.gpu, [1, 0, 0]), direction(mounted.gpu, [0, 1, 0]), wide ? 1.55 : 1.9);
  }
}

/* ---------- Radiator und Lüfter ---------- */

type Room = {
  x0: number; x1: number; y0: number; y1: number; z0: number; z1: number;
  /** Mitte des Raums vor dem Board. */
  zMid: number;
  /** Lage der Seitenlüfter, zum Beispiel neben dem Board im O11. */
  side?: { x: number; y: number; z: number };
  rear?: V3;
};

/** Dreht ein liegendes Teil (Lüfter unten) so, dass die Lüfter in den Innenraum zeigen. */
function radiatorFrame(side: Side, room: Room, length: number, width: number, thick: number): Frame {
  const gap = thick / 2 + 3;
  const midX = (room.x0 + room.x1) / 2;
  const midY = (room.y0 + room.y1) / 2;
  if (side === "top") return frame([midX, room.y1 - gap, room.zMid]);
  if (side === "bottom") return frame([midX, room.y0 + gap + 26, room.zMid]);
  if (side === "front") return frame([room.x1 - gap, Math.max(room.y1 - length / 2 - 16, midY - 40), room.zMid], [0, 0, -Math.PI / 2]);
  if (side === "rear") return frame([room.x0 + gap, room.y1 - length / 2 - 14, room.zMid], [0, 0, Math.PI / 2]);
  const spot = room.side ?? { x: room.x1 - width / 2 - 8, y: midY, z: room.z0 };
  return turned([spot.x, spot.y, spot.z + gap], [0, Math.PI / 2, 0], [0, 0, -Math.PI / 2]);
}

function mountRadiator(rig: Rig, mounted: Mounted, room: Room): Side | undefined {
  const { cooler, box, radiatorSide: wanted } = rig.resolved;
  if (cooler?.kind !== "aio" || !mounted.pump) return undefined;
  const mm = cooler.radiatorMm ?? 240;
  const { rad } = aioSpec(cooler, radiatorFans(mm) ?? { size: 120, count: 2 });
  const side = (box && radiatorSide(box, mm, wanted)) ?? (box ? radiatorSides(box, mm).sides[0] : undefined) ?? "top";
  const matrix = radiatorFrame(side, room, rad.length, rad.width, rad.thick);
  rig.add({
    slot: "cooler", spec: rad, matrix, lift: side === "top" ? [0, 90, 0] : side === "bottom" ? [0, -60, 0] : side === "front" ? [110, 0, 0] : side === "rear" ? [-90, 0, 0] : [0, 0, -60],
    name: `${title(cooler)} · ${mm} mm`, tone: rig.tone("radiator", "gpu-rad"),
  });
  for (const [index, port] of PUMP_PORTS.entries()) {
    const from = point(mounted.pump, port);
    const fromOut = point(mounted.pump, [port[0] + 34, port[1] * 1.5, port[2] + 12]);
    const end: V3 = [rad.length / 2 + 12, 0, (index ? 1 : -1) * 17];
    const to = point(matrix, end);
    const toOut = point(matrix, [end[0] + 26, -8, end[2]]);
    const lift = direction(mounted.frame, [0, 0, 1]);
    const middle = fromOut.map((value, axis) => (value + toOut[axis]) / 2 + lift[axis] * (18 + index * 8)) as V3;
    rig.add({ slot: "cooler", spec: { kind: "hose", points: [from, fromOut, middle, toOut, to] }, matrix: new THREE.Matrix4(), name: `${title(cooler)} · Schläuche` });
  }
  return side;
}

type FanSpot = { side: Side; matrix: Frame; size?: number };
const INTAKE_X: V3 = [0, Math.PI / 2, 0];
const VERTICAL: V3 = [Math.PI / 2, 0, 0];

/** Alle Plätze, an denen Lüfter üblicherweise sitzen, in der Reihenfolge, in der man sie bestückt. */
function fanSpots(room: Room, size: number, sides: Side[]): FanSpot[] {
  const spots: FanSpot[] = [];
  const step = size + 2;
  const column = Math.max(1, Math.floor((room.y1 - room.y0 - 6) / step));
  const row = Math.max(1, Math.floor((room.x1 - room.x0 - 30) / step));
  const add = (side: Side, count: number, make: (index: number) => Frame) => {
    if (sides.includes(side)) for (let index = 0; index < count; index++) spots.push({ side, matrix: make(index) });
  };
  add("rear", room.rear ? 1 : 0, () => frame(room.rear!, INTAKE_X));
  add("front", Math.min(3, column), (index) => frame([room.x1 + 12.5, room.y1 - 8 - step / 2 - index * step, room.zMid], INTAKE_X));
  add("side", room.side ? Math.min(3, column) : 0, (index) => frame([room.side!.x, room.side!.y + step - index * step, room.side!.z + 14], [0, Math.PI, 0]));
  add("bottom", Math.min(3, row), (index) => frame([room.x1 - 8 - step / 2 - index * step, room.y0 + 14, room.zMid], VERTICAL));
  add("top", Math.min(3, row), (index) => frame([room.x0 + 22 + step / 2 + index * step, room.y1 - 14, room.zMid], VERTICAL));
  return spots;
}

function mountFans(rig: Rig, room: Room, sides: Side[], blocked: Side | undefined) {
  const { box, fans } = rig.resolved;
  const pool: { fan?: Fan; size: number; note: string }[] = [
    ...(box?.included ?? []).flatMap((entry) => Array.from({ length: entry.count }, () => ({ size: entry.size, note: `Gehäuselüfter ${entry.size} mm · mitgeliefert` }))),
    ...fans.flatMap((fan) => Array.from({ length: fan.pack }, () => ({ fan, size: fan.size, note: title(fan) }))),
  ];
  const usable = sides.filter((side) => side !== blocked);
  const taken = new Map<Side, number>();
  for (const item of pool) {
    const large = item.size > 140;
    const spots = fanSpots(room, item.size, usable).filter((spot) => !(spot.side === "rear" && large));
    const limit = (side: Side) => {
      const facts = box?.sides?.[side]?.fans;
      return facts && !large ? (facts[item.size as 120 | 140] ?? facts[120] ?? 0) : 9;
    };
    const next = spots.find((spot) => {
      const used = taken.get(spot.side) ?? 0;
      return used < limit(spot.side) && spots.filter((other) => other.side === spot.side).indexOf(spot) === used;
    });
    if (!next) continue;
    taken.set(next.side, (taken.get(next.side) ?? 0) + 1);
    const out: Record<Side, V3> = { front: [70, 0, 0], rear: [-60, 0, 0], top: [0, 60, 0], bottom: [0, -50, 0], side: [0, 0, -50] };
    rig.add({
      slot: "fans", spec: item.fan ? fanSpec(item.fan) : { kind: "fan", size: item.size, rpm: 900, rgb: false, frame: "#191d20", blade: "#2a3035" },
      matrix: next.matrix, lift: out[next.side], name: item.note, tone: item.fan ? rig.tone("fans") : "ok",
    });
  }
}

/* ---------- Laufwerke und Netzteil ---------- */

function mountDisks(rig: Rig, spots: (index: number) => Frame, form: "3.5" | "2.5", limit: number) {
  rig.resolved.storage.filter((drive) => drive.form === form).forEach((drive, index) => {
    rig.add({ slot: "storage", spec: driveSpec(drive), matrix: spots(index), lift: [60, -20, 0], name: title(drive), tone: rig.resolved.box && index >= limit ? "bad" : "ok" });
  });
}

function mountPsu(rig: Rig, matrix: Frame, lift: V3 = [-90, 0, 0]) {
  const { psu } = rig.resolved;
  if (psu) rig.add({ slot: "psu", spec: psuSpec(psu), matrix, lift, name: `${title(psu)} · ${psu.form} · ${psu.lengthMm} mm`, tone: rig.tone("psu-length", "psu-form", "psu-watt", "psu-peak") });
}

const psuDims = ({ psu, box }: Resolved): V3 => psuSize(psu ?? { form: box?.psuForm[0] ?? "ATX", lengthMm: box?.psuForm[0]?.startsWith("SFX") ? 100 : 160 });

/* ---------- Gehäuse ---------- */

function mountCase(rig: Rig, spec: Omit<CaseSpec, "kind" | "piece" | "name" | "paint" | "wood" | "usbC" | "front">, closed: boolean) {
  const { box } = rig.resolved;
  const base = {
    kind: "case" as const, ...spec, name: box?.name ?? "", paint: box?.paint ?? brandPaint(box?.brand ?? ""), wood: box?.trim === "wood", usbC: box?.frontUsbC !== false,
    front: box?.face ?? ("none" as const), closed: closed && !hasWindow(box),
  };
  const lifts: Record<CasePiece, V3> = { body: [0, 0, 0], front: [190, 0, 0], top: [0, 170, 0], window: [0, 0, 230], back: [0, 0, -80] };
  for (const piece of ["body", "front", "top", "window", ...(closed ? ["back" as const] : [])] as const) {
    rig.add({ slot: "case", piece, spec: { ...base, piece }, matrix: new THREE.Matrix4(), lift: lifts[piece], name: piece === "body" && box ? title(box) : undefined });
  }
}

/** Glasseite oder Blech: Schallgedämmte Gehäuse, NAS und Racks sind geschlossen. */
function hasWindow(box?: CasePart) {
  if (!box) return true;
  return !(box.face === "solid" || box.style === "nas" || box.style === "rack" || box.style === "htpc" || box.silhouette === "sandwich");
}

/* ---------- Bauformen ---------- */

const coveredSlots = ({ gpu }: Resolved) => (gpu ? Math.ceil(gpu.slots) + 1 : 0);

function layoutTower(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const { box } = resolved;
  const shape = box?.silhouette === "open" ? "open" : box ? (box.silhouette === "dual" || box.id === "node804" ? "dual" : "tower") : "bench";
  const dual = shape === "dual";
  const free = shape === "open" || shape === "bench";
  const size = boardSize(boardForm(resolved), resolved.board);
  const tallest = boardSize(largestForm(box, boardForm(resolved))).height;
  const outer: V3 = box ? caseOuter(box) : [Math.max(size.depth + 90, (resolved.gpu?.lengthMm ?? 250) + 40), size.height + 180, 230];
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const psu = psuDims(resolved);
  const atx = (box?.psuForm ?? ["ATX"]).includes("ATX");
  const shroud = !dual && !free && atx && H - tallest - FOOT > 102 ? Math.min(112, H - tallest - FOOT - 10) : 0;
  const front = box?.face === "glass" ? D / 2 - 8 : D / 2 - (free ? 0 : FRONT_DEPTH);
  // Der Kühlerfreiraum zählt ab Prozessor, nicht ab Platine.
  const maxCooler = box?.maxCoolerMm ?? Math.max(165, resolved.cooler?.heightMm ?? 0);
  const boardZ = dual && box?.id === "node804" ? 12 : Math.max(-W / 2 + (dual ? 78 : 14), W / 2 - 6 - maxCooler - CPU_SEAT);
  const top = dual ? Math.min(H / 2 - 64, floor + 34 + tallest) : shroud ? Math.min(H / 2 - 18, floor + shroud + 12 + tallest) : H / 2 - (free ? 24 : 22);
  const left = -D / 2 + 6;
  const psuY = shroud ? floor + 3 + psu[1] / 2 : floor + 12 + psu[1] / 2;

  mountCase(rig, {
    shape, outer, shroud: shroud || undefined,
    board: { top, z: boardZ, depth: size.depth, height: size.height, slots: box ? Math.min(slotCovers(box), Math.floor((top - floor - 165) / 20.32)) : 7, covered: coveredSlots(resolved) },
    psu: shroud ? { y: psuY, z: -W / 2 + 12 + psu[2] / 2, h: psu[1], w: psu[2], l: psu[0] } : undefined,
    bays: box?.face === "bays" ? { columns: 1, rows: Math.min(box.drive35, Math.floor((H - FOOT - 20) / 31)), cell: [Math.min(W - 16, 150), 31], base: floor + 8, standing: false, used: resolved.storage.filter((drive) => drive.form === "3.5").length } : undefined,
  }, closed);
  if (closed) return { items: rig.items, outer, shape, hasWindow: hasWindow(box) };

  const mounted = mountBoard(rig, [left + size.depth / 2, top - size.height / 2, boardZ], [0, 0, 0]);
  const zMid = Math.min((boardZ + W / 2) / 2 + 6, W / 2 - 68);
  const room: Room = {
    x0: -D / 2 + 4, x1: front, y0: floor + shroud + 4, y1: H / 2 - 6, z0: boardZ, z1: W / 2, zMid,
    rear: [-D / 2 + 17, top - 74, Math.max(zMid, W / 2 - 66)],
    side: dual ? { x: front - 66, y: (floor + H / 2) / 2 + 4, z: boardZ - 8 } : undefined,
  };
  const side = mountRadiator(rig, mounted, room);
  if (!free) {
    const known = box?.sides ? (Object.keys(box.sides) as Side[]) : undefined;
    const usual: Side[] = box?.face === "bays" ? ["rear", "top"] : dual ? ["rear", "side", "bottom", "top"] : ["rear", "front", "top"];
    mountFans(rig, room, (known ?? usual).filter((entry) => (entry !== "front" || box?.face !== "glass") && (entry !== "bottom" || !shroud)), side);
  }

  if (dual) mountPsu(rig, frame([-D / 2 + 4 + psu[0] / 2, floor + 14 + psu[2] / 2, Math.max(-W / 2 + psu[1] / 2 + 4, -W / 2 + 46)], [Math.PI / 2, 0, 0]));
  else if (shroud) mountPsu(rig, frame([-D / 2 + 3 + psu[0] / 2, psuY, -W / 2 + 12 + psu[2] / 2]));
  else if (free) mountPsu(rig, frame([D / 2 - psu[0] / 2 - 12, floor + psu[1] / 2 + 8, boardZ - 10 - psu[2] / 2]), [0, 0, -70]);
  else mountPsu(rig, frame([front - psu[1] / 2 - 34, H / 2 - 18 - psu[2] / 2, boardZ + psu[0] / 2 + 4], [Math.PI / 2, 0, Math.PI / 2]), [60, 0, 60]);

  wireBoard(rig, mounted);
  if (shroud) wireGpu(rig, mounted, [left + size.depth + 18, floor + shroud, W / 2 - 46]);
  else wireGpu(rig, mounted, [Math.min(front - 20, left + size.depth + 26), top - 190, boardZ - 10]);

  const bays = box?.drive35 ?? 4;
  if (box?.face === "bays") mountDisks(rig, (index) => frame([D / 2 - 100, floor + 24 + index * 31, 0], [0, 0, 0]), "3.5", bays);
  else if (dual) mountDisks(rig, (index) => frame([D / 2 - 92 - Math.floor(index / 8) * 160, floor + 70 + (index % 8) * 32, (boardZ - W / 2) / 2 - 4]), "3.5", bays);
  else {
    // Zwei Laufwerke passen unter die Abdeckung, weitere stapeln sich vorn.
    const under = shroud ? Math.max(1, Math.floor((shroud - 8) / 31)) : 0;
    mountDisks(rig, (index) => frame(index < under
      ? [front - 90, floor + 20 + index * 31, -W / 2 + 70]
      : [front - 88, floor + shroud + 24 + (index - under) * 31, boardZ + 58]), "3.5", bays);
  }
  mountDisks(rig, (index) => (shroud
    ? frame([left + size.depth * 0.62 + (index % 2) * 108, floor + shroud + 6 + Math.floor(index / 2) * 11, W / 2 - 52])
    : frame([front - 70, floor + 60 + index * 12, boardZ - 16], [0, 0, 0])), "2.5", box?.drive25 ?? 4);
  return { items: rig.items, outer, shape, hasWindow: hasWindow(box) };
}

function layoutSandwich(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize("ITX", resolved.board);
  const boardZ = W / 2 - 6 - box.maxCoolerMm - CPU_SEAT;
  const top = H / 2 - 10;
  mountCase(rig, { shape: "sandwich", outer, board: { top, z: boardZ, depth: size.depth, height: size.height, slots: 0, covered: 0 } }, closed);
  if (closed) return { items: rig.items, outer, shape: "sandwich", hasWindow: false };
  // Die Karte hängt an einem Riser auf der Rückseite der Trennwand, die Lüfter zeigen nach außen.
  const card = resolved.gpu && gpuSpec(resolved.gpu).size;
  const cardFrame = card ? frame([-D / 2 + 4 + card[0] / 2, floor + 8 + card[2] / 2, boardZ - 12 - card[1] / 2], [Math.PI / 2, 0, 0]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, top - size.height / 2, boardZ], [0, 0, 0], { cardFrame });
  const psu = psuDims(resolved);
  const frontX = D / 2 - FRONT_DEPTH;
  mountPsu(rig, frame([frontX - psu[0] / 2 - 4, floor + 10 + psu[2] / 2, boardZ + 4 + psu[1] / 2], [-Math.PI / 2, 0, 0]), [80, 0, 40]);
  const room: Room = { x0: -D / 2 + 4, x1: frontX, y0: floor, y1: H / 2 - 4, z0: boardZ, z1: W / 2, zMid: 0 };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, room, ["top", "bottom"], side);
  wireBoard(rig, mounted);
  mountDisks(rig, (index) => frame([frontX - 55, top - 40 - index * 12, boardZ + 14 + index], [0, 0, 0]), "2.5", box.drive25);
  mountDisks(rig, (index) => frame([frontX - 80, floor + 30 + index * 32, 0]), "3.5", box.drive35);
  return { items: rig.items, outer, shape: "sandwich", hasWindow: false };
}

function layoutConsole(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const real = caseOuter(box);
  // Ridge und Node 202 führt der Hersteller stehend, hier liegen sie.
  const outer: V3 = box.outerMm ? [box.outerMm[1], Math.min(box.outerMm[0], box.outerMm[2]), Math.max(box.outerMm[0], box.outerMm[2])] : real;
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  mountCase(rig, { shape: "console", outer }, closed);
  if (closed) return { items: rig.items, outer, shape: "console", hasWindow: false };
  const boardY = floor + 9;
  const mid = -W / 2 + 12 + size.height / 2;
  const card = resolved.gpu && gpuSpec(resolved.gpu).size;
  const riser = box.maxGpuSlots <= 3 && H < 130;
  const cardFrame = card && riser ? frame([-D / 2 + 4 + card[0] / 2, floor + 4 + card[1] / 2, W / 2 - 10 - card[2] / 2], [Math.PI, 0, 0]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, boardY, mid], FLAT, { cardFrame });
  const psu = psuDims(resolved);
  mountPsu(rig, frame([D / 2 - 14 - psu[0] / 2, floor + 4 + psu[1] / 2, -W / 2 + 10 + psu[2] / 2]), [80, 40, 0]);
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - 12, y0: floor, y1: H / 2 - 4, z0: -W / 2, z1: W / 2, zMid: riser ? W / 2 - 74 : 0 };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, { ...room, y1: H / 2 - 4 }, ["top"], side);
  wireBoard(rig, mounted, { trayDrop: -4 });
  mountDisks(rig, (index) => frame([D / 2 - 70, floor + 8 + index * 11, W / 2 - 60]), "2.5", box.drive25);
  mountDisks(rig, (index) => frame([D / 2 - 90, floor + 20 + index * 30, W / 2 - 64]), "3.5", box.drive35);
  return { items: rig.items, outer, shape: "console", hasWindow: false };
}

function layoutColumn(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  const psu = psuDims(resolved);
  const boardZ = Math.max(-W / 2 + 14, W / 2 - 6 - box.maxCoolerMm - CPU_SEAT);
  const top = H / 2 - 64;
  mountCase(rig, { shape: "column", outer, board: { top, z: boardZ, depth: size.depth, height: size.height, slots: 0, covered: 0 } }, closed);
  if (closed) return { items: rig.items, outer, shape: "column", hasWindow: hasWindow(box) };
  // Die Karte steht senkrecht, ihre Blende zeigt nach unten.
  const card = resolved.gpu && gpuSpec(resolved.gpu).size;
  const cardFrame = card ? frame([Math.min(D / 2 - FRONT_DEPTH - 8 - card[1] / 2, -D / 2 + 12 + size.depth + card[1] / 2), floor + 12 + card[0] / 2, boardZ + 6 + card[2] / 2], [0, 0, Math.PI / 2]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, top - size.height / 2, boardZ], [0, 0, 0], { cardFrame });
  mountPsu(rig, frame([-D / 2 + 4 + psu[0] / 2, floor + 6 + psu[1] / 2, boardZ + psu[2] / 2]));
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - FRONT_DEPTH, y0: floor, y1: H / 2 - 6, z0: boardZ, z1: W / 2, zMid: Math.min(0, W / 2 - 66) };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, room, ["top", "front"], side);
  wireBoard(rig, mounted);
  mountDisks(rig, (index) => frame([-D / 2 + 70, floor + psu[1] + 20 + index * 10, boardZ + 40]), "2.5", box.drive25);
  mountDisks(rig, (index) => frame([-D / 2 + 90, floor + psu[1] + 30 + index * 30, boardZ + 60]), "3.5", box.drive35);
  return { items: rig.items, outer, shape: "column", hasWindow: hasWindow(box) };
}

function layoutNas(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  const disks = resolved.storage.filter((drive) => drive.form === "3.5").length;
  const columns = Math.min(box.drive35, Math.max(1, Math.floor((W - 16) / 31)));
  const rows = Math.max(1, Math.ceil(box.drive35 / columns));
  const tall = rows * 108 + 60 < H - FOOT;
  const cellHeight = tall ? 108 : (H - FOOT - 60) / rows;
  const cell: [number, number] = [Math.min(38, (W - 12) / columns), cellHeight];
  const base = floor + 6;
  // Das Board liegt auf einem Zwischenboden über den Platten.
  const shelf = base + rows * cellHeight + 8;
  mountCase(rig, { shape: "nas", outer, shelf: shelf - 7, bays: box.face === "bays" ? { columns, rows, cell, base, standing: true, used: disks } : undefined }, closed);
  if (closed) return { items: rig.items, outer, shape: "nas", hasWindow: false };
  mountDisks(rig, (index) => frame([D / 2 - 14 - 74, base + (Math.floor(index / columns) + 0.5) * cellHeight, ((index % columns) - (columns - 1) / 2) * cell[0]], [Math.PI / 2, 0, 0]), "3.5", box.drive35);
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, shelf, Math.min(0, W / 2 - size.height / 2 - 8)], FLAT);
  const psu = psuDims(resolved);
  const beside = D - size.depth > psu[0] + 24;
  mountPsu(rig, beside
    ? frame([D / 2 - 16 - psu[0] / 2, shelf + psu[1] / 2, 0])
    : frame([D / 2 - 20 - psu[0] / 2, H / 2 - 6 - psu[1] / 2, W / 2 - 8 - psu[2] / 2]), [40, 80, 0]);
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - 20, y0: floor, y1: H / 2 - 4, z0: -W / 2, z1: W / 2, zMid: 0, rear: [-D / 2 + 17, Math.max(floor + 64, base + rows * 54), 0] };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, room, ["rear", "top"], side);
  mountDisks(rig, (index) => frame([D / 2 - 70, shelf + 6 + index * 10, W / 2 - 44]), "2.5", box.drive25 + Math.max(0, box.drive35 - disks));
  return { items: rig.items, outer, shape: "nas", hasWindow: false };
}

function layoutRack(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  const { columns, rows } = rackGrid(box.drive35, H, W);
  const cell: [number, number] = [(W - 20) / columns, (H - FOOT - 6) / rows];
  mountCase(rig, { shape: "rack", outer, bays: { columns, rows, cell, base: floor + 3, standing: false, used: resolved.storage.filter((drive) => drive.form === "3.5").length } }, closed);
  if (closed) return { items: rig.items, outer, shape: "rack", hasWindow: false };
  const mounted = mountBoard(rig, [-D / 2 + 8 + size.depth / 2, floor + 10, -W / 2 + 14 + size.height / 2], FLAT);
  const psu = psuDims(resolved);
  mountPsu(rig, frame([-D / 2 + 5 + psu[0] / 2, floor + 5 + psu[1] / 2, W / 2 - 6 - psu[2] / 2]));
  mountDisks(rig, (index) => frame([D / 2 - 12 - 74, floor + 3 + (Math.floor(index / columns) + 0.5) * cell[1], ((index % columns) - (columns - 1) / 2) * cell[0]]), "3.5", box.drive35);
  mountDisks(rig, (index) => frame([D / 2 - 250, floor + 8 + index * 9, W / 2 - 50]), "2.5", box.drive25);
  // Die Lüfterwand trennt Laufwerke und Board.
  const wall = box.mounts.reduce((sum, mount) => sum + mount.spots, 0);
  const pool = resolved.fans.flatMap((fan) => Array.from({ length: fan.pack }, () => fan)).slice(0, wall);
  pool.forEach((fan, index) => {
    const spec = fanSpec(fan);
    rig.add({
      slot: "fans", spec: { ...spec, size: Math.min(spec.size, H - FOOT - 8) }, name: title(fan), lift: [0, 90, 0],
      matrix: frame([D / 2 - 196, floor + 4 + Math.min(spec.size, H - FOOT - 8) / 2, (index - (pool.length - 1) / 2) * Math.min(126, (W - 10) / pool.length)], INTAKE_X),
    });
  });
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - 210, y0: floor, y1: H / 2 - 4, z0: -W / 2, z1: W / 2, zMid: 0 };
  mountRadiator(rig, mounted, room);
  wireBoard(rig, mounted, { trayDrop: -2 });
  return { items: rig.items, outer, shape: "rack", hasWindow: false };
}

function layout(rig: Rig, closed: boolean): RigLayout {
  const { box } = rig.resolved;
  if (box?.id === "node804") return layoutTower(rig, closed);
  switch (box?.silhouette) {
    case "sandwich": return layoutSandwich(rig, closed);
    case "console": return layoutConsole(rig, closed);
    case "column": return layoutColumn(rig, closed);
    case "nas": return layoutNas(rig, closed);
    case "rack": return layoutRack(rig, closed);
    default: return layoutTower(rig, closed);
  }
}

export const layoutRig = (resolved: Resolved, findings: Finding[]) => layout(new Rig(resolved, findings), false);

/** Ein einzelnes Teil für die Detailansicht, bei Gehäusen geschlossen von außen. */
export function layoutPart(part: Part): RigItem[] {
  const empty: Resolved = { storage: [], fans: [], expansion: [] };
  if (part.category === "case") return layout(new Rig({ ...empty, box: part }, []), true).items;
  const rig = new Rig(empty, []);
  const alone = (slot: SlotKey, spec: Spec, matrix = new THREE.Matrix4()) => rig.add({ slot, spec, matrix });
  switch (part.category) {
    case "cpu": alone("cpu", cpuSpec(part), frame([0, 0, 0], FLAT)); break;
    case "motherboard": alone("motherboard", boardSpec(part, part.form), frame([0, 0, 0], [-1.15, 0, 0])); break;
    case "gpu": alone("gpu", gpuSpec(part), frame([0, 0, 0], [-Math.PI / 2 - 0.35, 0, 0])); break;
    case "psu": alone("psu", psuSpec(part)); break;
    case "storage": alone("storage", driveSpec(part)); break;
    case "expansion": alone("expansion", cardSpec(part), frame([0, 0, 0], [-Math.PI / 2 - 0.35, 0, 0])); break;
    case "fan": alone("fans", fanSpec(part)); break;
    case "memory": {
      const spec = ramSpec(part);
      for (let index = 0; index < Math.min(part.sticks, 4); index++) alone("memory", spec, turned([index * 5, 0, index * -20], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0]));
      break;
    }
    case "cooler": {
      if (part.kind === "air") { alone("cooler", airSpec(part), frame([0, 0, 0], FLAT)); break; }
      const { pump, rad } = aioSpec(part, radiatorFans(part.radiatorMm ?? 240) ?? { size: 120, count: 2 });
      const standing = turned([0, rad.width / 2, 0], [Math.PI / 2, 0, 0], [0, 0, 0]);
      const head = frame([rad.length / 2 - 40, 0, 150], FLAT);
      alone("cooler", rad, standing);
      alone("cooler", pump, head);
      for (const [index, port] of PUMP_PORTS.entries()) {
        const end: V3 = [rad.length / 2 + 12, 0, (index ? -1 : 1) * 17];
        alone("cooler", { kind: "hose", points: [point(head, port), point(head, [port[0] + 50, port[1] * 1.6, port[2] + 10]), [rad.length / 2 + 110 + index * 8, rad.width * 0.4, 80], point(standing, [end[0] + 50, 0, end[2]]), point(standing, end)] });
      }
    }
  }
  return rig.items;
}
