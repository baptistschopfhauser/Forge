import * as THREE from "three";
import type { Spec } from "@/lib/models";
import { type BoardSpec, boardMap, hasM2Covers, m2Places, pcieSlots } from "@/lib/models/board";
import { type CasePiece, type CaseSpec, FOOT, FRONT_DEPTH } from "@/lib/models/case";
import { gpuPorts, plugPlace } from "@/lib/models/gpu";
import type { FanSpec } from "@/lib/models/fans";
import type { V3 } from "@/lib/models/kit";
import { BLOCK_PORTS, reservoirPorts } from "@/lib/models/loop";
import { CAGE, CPU_SEAT } from "@/lib/models/parts";
import { caseLook } from "@/lib/models/case-looks";
import { aioSpec, airSpec, blockSpec, boardSize, boardSpec, cardSpec, caseOuter, cpuSpec, driveSpec, faceOf, fanSpec, gpuSpec, loopRadSpec, loopSpec, monitorSpec, psuSize, psuSpec, ramSpec, reservoirSpec } from "@/lib/models/spec";
import { PUMP_PORTS, radiatorFan, radiatorPorts } from "@/lib/models/water";
import { radiatorFans, radiatorSide, radiatorSides } from "./cases";
import { getPart } from "./catalog";
import { slotCovers } from "./facts";
import { loopState } from "./loop";
import { brandPaint } from "./paint";
import { rackGrid } from "./rack";
import type { Resolved } from "./resolve";
import { mm } from "./specs";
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
  /** Katalogteil, das man an dieser Stelle tauschen kann. */
  part?: string;
  /** Wohin Lüfter blasen und ob die Luft dabei das Gehäuse verlässt. */
  air?: { to: V3; out: boolean };
  tone: Tone;
  ghost?: boolean;
  piece?: CasePiece;
  /** Nur bei Kabeln: was sie verbinden. */
  wire?: "atx" | "eps" | "gpu" | "panel" | "usb" | "audio" | "sata";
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

/** Ein Gehäuselüfter, der noch einen Platz sucht. Ohne `fan` liegt er dem Gehäuse bei. */
type Loose = { fan?: Fan; size: number; note: string; order?: Side[] };
/** Wo ein beiliegender Lüfter ab Werk sitzt. */
const FACTORY = (rear?: boolean): Side[] | undefined => (rear === undefined ? undefined : rear ? ["rear", "top"] : ["front", "side", "bottom", "top"]);

class Rig {
  readonly items: RigItem[] = [];
  private marks: Marks;
  readonly loose: Loose[];
  /** Seiten, an denen ein Radiator des eigenen Kreislaufs sitzt. */
  readonly busy = new Set<Side>();

  constructor(readonly resolved: Resolved, findings: Finding[], readonly small = false) {
    this.marks = new Map();
    this.loose = [
      ...(resolved.box?.included ?? []).flatMap((entry) => Array.from({ length: entry.count }, () => ({ size: entry.size, note: `Gehäuselüfter ${entry.size} mm · mitgeliefert`, order: FACTORY(entry.rear) }))),
      ...resolved.fans.flatMap((fan) => Array.from({ length: fan.pack }, () => ({ fan, size: fan.size, note: title(fan) }))),
    ];
    for (const { id, severity } of findings) if (severity === "block" || severity === "warn") this.marks.set(id, severity);
  }

  tone(...ids: string[]): Tone {
    const found = ids.map((id) => this.marks.get(id));
    return found.includes("block") ? "bad" : found.includes("warn") ? "warn" : "ok";
  }

  add(item: Omit<RigItem, "key" | "tone" | "lift"> & Partial<Pick<RigItem, "tone" | "lift">>) {
    this.items.push({ tone: "ok", lift: [0, 0, 0], ...item, key: `${item.slot}-${this.items.length}` });
  }

  cable(wire: RigItem["wire"], points: V3[], wires: [number, number], across: V3, over: V3, radius = 1.5) {
    this.add({ slot: "cable", wire, spec: { kind: "loom", points, wires, across, over, radius }, matrix: new THREE.Matrix4() });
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

type Mounted = { spec: BoardSpec; frame: Frame; pump?: Frame; gpu?: Frame; block?: Frame };

const waterTint = ({ loop }: Resolved) => loop.find((part) => part.kind === "fluid")?.tint;

/** `origin` ist die Mitte der Platine auf ihrer Oberfläche. */
function mountBoard(rig: Rig, origin: V3, rot: V3, options: { cardFrame?: Frame; riser?: (size: V3) => Frame } = {}): Mounted {
  const { resolved } = rig;
  const { board, cpu, kits, cooler, gpu } = resolved;
  const own = boardSpec(board, boardForm(resolved));
  const spec = own.socket === "SOLDERED" && cooler ? { ...own, bare: true } : own;
  const base = frame(origin, rot);
  const up = direction(base, [0, 0, 1]);
  const map = boardMap(spec);
  const result: Mounted = { spec, frame: base };
  rig.add({
    slot: "motherboard", spec, matrix: base, ghost: !board, lift: up.map((value) => value * -10) as V3,
    part: board?.id, name: board ? `${title(board)} · ${board.form} · ${board.socket}` : undefined, tone: board ? rig.tone("form", "socket", "bios", "eps") : "ok",
  });

  if (cpu && spec.socket !== "SOLDERED") {
    for (const [x, y] of map.sockets) rig.add({ slot: "cpu", spec: cpuSpec(cpu), matrix: frame([x, y, 3.6], [0, 0, 0], base), lift: up.map((value) => value * 60) as V3, part: cpu.id, name: title(cpu), tone: rig.tone("socket", "bios") });
  }

  const sticks = kits.flatMap((kit) => Array.from({ length: kit.sticks }, () => kit));
  if (sticks.length) {
    const total = map.dimm.length;
    sticks.forEach((kit, index) => {
      // Erst der zweite und vierte Steckplatz, dann die übrigen. Servermodule verteilen sich gleichmäßig auf die Kanäle.
      const place = index >= total ? index : total <= 4 ? ([1, 3, 0, 2].filter((item) => item < total)[index]) : Math.floor((index * total) / Math.min(total, sticks.length));
      const last = map.dimm[total - 1];
      const [x, y] = map.dimm[place] ?? [last[0] + (place - total + 1) * 10, last[1]];
      rig.add({
        slot: "memory", spec: ramSpec(kit), matrix: frame([x, y, 2.6], [0, 0, 0], base), lift: up.map((value) => value * 90) as V3,
        part: kit.id, name: `${title(kit)} · ${kit.sticks} × ${kit.sizeGb / kit.sticks} GB · ${mm(kit.heightMm)} hoch`, tone: place >= total ? "bad" : rig.tone("ram-clearance", "ram-type", "ram-dimm", "ram-mix-type", "ram-mix-speed", "ram-mix-size", "ram-mix-kit"),
      });
    });
  }

  const seat: V3 = [map.cpu[0], map.cpu[1], spec.socket === "SOLDERED" ? 2.4 : CPU_SEAT];
  if (cooler?.kind === "air") {
    const air = airSpec(cooler);
    for (const [x, y] of map.sockets) rig.add({
      slot: "cooler", spec: air, matrix: frame([x, y, seat[2]], [0, 0, 0], base), lift: up.map((value) => value * 130) as V3,
      part: cooler.id, name: `${title(cooler)} · ${mm(cooler.heightMm)} hoch`, tone: rig.tone("cooler-height", "cooler-tight", "cooler-socket", "ram-clearance", "gpu-cooler-split", "cooler-tdp"),
    });
  } else if (cooler?.kind === "aio") {
    const fans = radiatorFans(cooler.radiatorMm ?? 240) ?? { size: 120 as const, count: 2 };
    result.pump = frame(seat, [0, 0, 0], base);
    rig.add({ slot: "cooler", spec: aioSpec(cooler, fans).pump, matrix: result.pump, lift: up.map((value) => value * 80) as V3, part: cooler.id, name: `${title(cooler)} · Pumpe`, tone: rig.tone("cooler-socket", "cooler-tdp") });
  }

  const block = resolved.loop.find((part) => part.kind === "cpublock");
  if (block && !cooler) {
    result.block = frame(seat, [0, 0, 0], base);
    rig.add({ slot: "loop", spec: blockSpec(block, waterTint(resolved)), matrix: result.block, lift: up.map((value) => value * 80) as V3, part: block.id, name: title(block), tone: rig.tone("loop-socket", "loop-soldered") });
  }

  const drives = resolved.storage.filter((drive) => drive.form === "M.2");
  const places = m2Places(spec);
  drives.forEach((drive, index) => {
    // Unter der Abdeckung des Boards ersetzt deren Blech den Kühlkörper der SSD.
    const covered = index > 0 && hasM2Covers(spec) && index < places.length;
    const last = places.at(-1) ?? [0, map.bottom + 40];
    const [x, y] = places[index] ?? [last[0], last[1] - 24 * (index - places.length + 1)];
    const own = driveSpec(drive);
    const m2 = covered && own.heatsink ? { ...own, heatsink: false, size: [80, 2.4, 22] as V3 } : own;
    rig.add({
      slot: "storage", spec: m2, matrix: frame([x, y, 3 + m2.size[1] / 2], [Math.PI / 2, 0, 0], base), lift: up.map((value) => value * 30) as V3,
      part: drive.id, name: `${title(drive)} · M.2 2280`, tone: board && index >= board.m2 ? "bad" : "ok",
    });
  });

  const connectors = pcieSlots(spec);
  const slotFrame = (y: number, size: V3) => frame([map.left - 3 + size[0] / 2, y - size[1] / 2 + 4.2, 3 + size[2] / 2], [0, 0, 0], base);
  let free = map.slots.map((_, index) => index).filter((index) => index >= 0);
  if (gpu) {
    const card = gpuSpec(gpu, waterTint(resolved));
    const main = connectors[0]?.index ?? 0;
    result.gpu = options.cardFrame ?? options.riser?.(card.size) ?? slotFrame(map.slots[main], card.size);
    rig.add({
      slot: "gpu", spec: card, matrix: result.gpu, lift: direction(result.gpu, [0, -0.35, 1]).map((value) => value * 120) as V3,
      part: gpu.id, name: `${title(gpu)} · ${gpu.block ? `mit ${gpu.block.name}` : `${gpu.lengthMm} mm · ${gpu.slots.toLocaleString("de")} Slots`}`,
      tone: rig.tone("gpu-length", "gpu-height", "gpu-slots", "gpu-terra-spine", "gpu-cooler-split", "gpu-tight", "gpu-rad", "pcie-cover"),
    });
    if (!options.cardFrame) free = free.filter((index) => index < main || index >= main + Math.ceil(gpu.slots));
  }
  const open = connectors.filter((slot) => free.includes(slot.index));
  resolved.expansion.forEach((card, index) => {
    const drawn = cardSpec(card);
    const y = open[index]?.y ?? map.slots[free.at(-1 - index) ?? map.slots.length - 1] - 20.32 * Math.max(0, index - free.length + 1);
    rig.add({ slot: "expansion", spec: drawn, matrix: options.riser?.(drawn.size) ?? slotFrame(y, drawn.size), lift: direction(base, [0, -0.2, 1]).map((value) => value * 100) as V3, part: card.id, name: title(card), tone: open[index] ? rig.tone(card.id) : "bad" });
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
  rig.cable("atx", [at(right - 6, atx, 9), at(right - 4, atx, 22), at(right + 8, atx, 27), at(right + 20, atx, 18), at(right + 24, atx, drop)], [12, 2], direction(base, [0, 1, 0]), direction(base, [1, 0, 0]), 1.9);
  const eps = map.left + (small ? 36 : 34);
  for (let index = 0; index < (spec.tier === "high" || spec.tier === "extreme" ? 2 : 1); index++) {
    const x = eps + index * 22;
    rig.cable("eps", [at(x, map.top - 6, 9), at(x, map.top - 4, 19), at(x, map.top + 6, 20), at(x, map.top + 11, 10), at(x, map.top + 12, drop)], [4, 2], direction(base, [1, 0, 0]), direction(base, [0, 1, 0]), 1.9);
  }
  if (!rig.small) return;
  // Die dünnen Kabel zeigt nur die Bauanleitung, sonst würden sie das Bild füllen.
  const { left, bottom, top } = map;
  const below = (wire: RigItem["wire"], x: number, wires: [number, number], radius: number) =>
    rig.cable(wire, [at(x, bottom + 5, 8), at(x, bottom + 3, 20), at(x, bottom - 5, 20), at(x, bottom - 9, 10), at(x, bottom - 10, drop)], wires, direction(base, [1, 0, 0]), direction(base, [0, 1, 0]), radius);
  const aside = (wire: RigItem["wire"], y: number, z: number, wires: [number, number], radius: number) =>
    rig.cable(wire, [at(right - 4, y, z), at(right + 8, y, z + 5), at(right + 17, y, z + 4), at(right + 22, y, drop)], wires, direction(base, [0, 1, 0]), direction(base, [1, 0, 0]), radius);
  below("audio", left + 40, [5, 2], 0.9);
  below("panel", left + 40 + (Math.floor((spec.depth - 60) / 22) - 1) * 22, [5, 2], 0.9);
  aside("usb", small ? bottom + 16 : top - 176, 9, [1, 1], 3.6);
  const wired = rig.resolved.storage.filter((drive) => drive.iface === "SATA" && drive.form !== "M.2").length;
  for (let index = 0; index < Math.min(wired, spec.sata, small ? 6 : 10); index++) aside("sata", bottom + 34 + Math.floor(index / 2) * 17, 2.6 + (index % 2) * 4.6, [4, 1], 1);
}

/** Kabel von der Grafikkarte zu einem Zielpunkt, meist dem Durchlass in der Netzteilabdeckung. */
function wireGpu(rig: Rig, mounted: Mounted, target: V3) {
  const { gpu, psu } = rig.resolved;
  if (!gpu || !psu || !mounted.gpu) return;
  const card = gpuSpec(gpu);
  if (card.plug === "none") return;
  const [, T, H] = card.size;
  const wide = card.plug === "12v";
  const w = wide ? 21 : 18.5;
  const start = plugPlace(card);
  const outward = direction(mounted.gpu, [0, 0, 1]);
  for (let index = 0; index < card.plugs; index++) {
    const x = start + ((card.plugs - 1) / 2 - index) * (w + 3);
    const at = (dx: number, dy: number, dz: number) => point(mounted.gpu!, [x + dx, T / 2 - 8.7 + dy, H / 2 + dz]);
    const bend = at(4, -2, 17);
    const end: V3 = [target[0] + index * 24, target[1], target[2]];
    const middle: V3 = [(bend[0] * 2 + end[0]) / 3 + outward[0] * 4, (bend[1] + end[1]) / 2, (bend[2] * 2 + end[2]) / 3 + outward[2] * 3];
    rig.cable("gpu", [at(0, 0, -4), at(0, 0, 9), bend, middle, end], wide ? [6, 2] : [4, 2], direction(mounted.gpu, [1, 0, 0]), direction(mounted.gpu, [0, 1, 0]), wide ? 1.55 : 1.9);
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
  /** Säulen und liegende Gehäuse: An dieser Wand sitzt der Radiator, wenn er an die Seite gehört. */
  stand?: "front" | "rear" | "top";
};

/** Dreht ein liegendes Teil (Lüfter unten) so, dass die Lüfter in den Innenraum zeigen. */
function radiatorFrame(side: Side, room: Room, length: number, width: number, thick: number): Frame {
  const gap = thick / 2 + 3;
  const midX = (room.x0 + room.x1) / 2;
  const midY = (room.y0 + room.y1) / 2;
  // Vorn brauchen die Schlauchanschlüsse Platz.
  const alongX = Math.max(room.x0 + length / 2, Math.min(midX, room.x1 - length / 2 - 34));
  if (side === "top") return frame([alongX, room.y1 - gap, room.zMid]);
  if (side === "bottom") return frame([alongX, room.y0 + gap + 26, room.zMid]);
  if (side === "front") return frame([room.x1 - gap, Math.max(room.y1 - length / 2 - 16, Math.min(midY - 40, Math.max(0, room.y1 - length / 2))), room.zMid], [0, 0, -Math.PI / 2]);
  if (side === "rear" && length > room.y1 - room.y0) return turned([room.x0 + gap, midY, room.z1 - length / 2 - 6], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]);
  if (side === "rear") return frame([room.x0 + gap, room.y1 - length / 2 - (room.stand ? 48 : 14), room.zMid], [0, 0, Math.PI / 2]);
  const spot = room.side ?? { x: room.x1 - width / 2 - 8, y: Math.min(midY, room.y1 - length / 2 - 4), z: room.z0 };
  // Im niedrigen Gehäuse liegt der Radiator quer am Halter hinter dem Fenster.
  if (length > room.y1 * 2) return frame([alongX, room.y1 - width / 2 - 6, room.z1 - gap], [Math.PI / 2, 0, 0]);
  return turned([spot.x, spot.y, spot.z + gap], [0, Math.PI / 2, 0], [0, 0, -Math.PI / 2]);
}

/** Fertige Wasserkühlung und eigener Kreislauf. Gibt die Seite zurück, an der die fertige sitzt. */
function mountRadiator(rig: Rig, mounted: Mounted, room: Room): Side | undefined {
  const side = mountAio(rig, mounted, room);
  mountLoop(rig, mounted, room);
  return side;
}

const RAD_LIFT: Record<Side, V3> = { top: [0, 90, 0], bottom: [0, -60, 0], front: [110, 0, 0], rear: [-90, 0, 0], side: [0, 0, -60] };

type Port = { at: V3; out: V3 };
/** Pumpe, Radiatoren und die Schläuche dazwischen. Was noch fehlt, wird übersprungen. */
function mountLoop(rig: Rig, mounted: Mounted, room: Room) {
  const { resolved } = rig;
  const { loop, gpu, box } = resolved;
  if (!loop.length) return;
  const { pumps, radiators, tubes, fittings, sides } = loopState(resolved);
  const tint = waterTint(resolved);
  const world = (matrix: Frame, { at, out }: Port): Port => ({ at: point(matrix, at), out: direction(matrix, out) });
  const stops: [Port, Port][] = [];
  // Platz, den die Grafikkarte belegt. Pumpe und Schläuche weichen ihr aus.
  const size = gpu && gpuSpec(gpu).size;
  const card = size && mounted.gpu ? new THREE.Box3(new THREE.Vector3(...size).multiplyScalar(-0.5), new THREE.Vector3(...size).multiplyScalar(0.5)).applyMatrix4(mounted.gpu) : undefined;

  const deep: Partial<Record<Side, number>> = {};
  const rads = radiators.flatMap((part, index) => {
    const chosen = sides[index] ?? (box ? undefined : (["top", "front"] as const)[index]);
    const fans = radiatorFans(part.radiatorMm ?? 0);
    if (!chosen || !fans) return [];
    const side = (chosen === "side" && room.stand) || chosen;
    const spec = loopRadSpec(part, fans);
    const matrix = radiatorFrame(side, room, spec.length, spec.width, spec.thick);
    rig.busy.add(chosen);
    deep[side] = spec.thick + 28;
    rig.add({ slot: "loop", spec, matrix, lift: RAD_LIFT[side], part: part.id, name: `${title(part)} · ${part.thickMm} mm dick`, tone: rig.tone("loop-radiator", "loop-thick", "gpu-rad") });
    for (let place = 0; place < fans.count; place++) {
      // Gekaufte Lüfter zuerst, dann die aus dem Gehäuse.
      const at = [rig.loose.findIndex((item) => item.fan && item.size === fans.size), rig.loose.findIndex((item) => item.size === fans.size)].find((index) => index >= 0);
      if (at === undefined) break;
      const [own] = rig.loose.splice(at, 1);
      rig.add({ slot: "loop", spec: looseSpec(own, box), matrix: frame(radiatorFan(spec, place), [Math.PI / 2, 0, 0], matrix), lift: RAD_LIFT[side].map((value) => value * 0.4) as V3, part: own.fan?.id, air: AIR[side], name: `${own.note} · am Radiator` });
    }
    const [a, b] = radiatorPorts(spec, chosen === "bottom" ? 1 : -1).map((port) => world(matrix, port));
    return [[a, b] as [Port, Port]];
  });

  const [pump] = pumps;
  // Vor dem Behälter ist Platz für die Rohre.
  let plane = -Infinity;
  if (pump) {
    const spec = reservoirSpec(pump, tint);
    const edge = point(mounted.frame, [boardMap(mounted.spec).right, 0, 0])[0];
    const end = room.x1 - (deep.front ?? 0) - 44;
    let x = Math.min(end, Math.max(edge + 48, end - 66));
    let [low, high] = [room.y0 + (deep.bottom ?? 0) + 2, room.y1 - (deep.top ?? 0) - 4];
    if (card && x - 42 < card.max.x) {
      // Neben die Karte, sonst darunter, sonst darüber.
      if (card.max.x + 44 <= end) x = card.max.x + 44;
      else if (spec.height <= card.min.y - low || card.min.y - low > high - card.max.y) high = card.min.y - 4;
      else low = card.max.y + 14;
    }
    const height = Math.min(spec.height, high - low);
    // In sehr kleinen Gehäusen ist kein Platz, dann fehlt sie im Modell.
    if (height < Math.min(spec.height, 110)) return;
    const deepZ = Math.min(room.zMid + 12, room.z1 - 58);
    const matrix = frame([x, low, deepZ]);
    plane = deepZ + 56;
    rig.add({ slot: "loop", spec: { ...spec, height }, matrix, lift: [60, 0, 70], part: pump.id, name: `${title(pump)} · ${mm(pump.heightMm)} hoch` });
    const [a, b] = reservoirPorts(spec.flat).map((port) => world(matrix, port));
    stops.push([a, b]);
  }
  if (gpu?.block && mounted.gpu) {
    const [a, b] = gpuPorts(gpuSpec(gpu)).map((port) => world(mounted.gpu!, port));
    stops.push([a, b]);
  }
  if (mounted.block) {
    const [a, b] = BLOCK_PORTS.map((port) => world(mounted.block!, port));
    stops.push([a, b]);
  }
  stops.push(...rads);

  const [tube] = tubes;
  if (!tube || stops.length < 2) return;
  const hard = tube.bore === "16" || undefined;
  const metal = fittings.length ? (/white/i.test(fittings[0].name) ? "#e4e7e6" : /nickel/i.test(fittings[0].name) ? "#c3c9cc" : "#16191c") : "#16191c";
  const away = (a: V3, b: V3) => Math.hypot(...a.map((value, axis) => value - b[axis]));
  let from = stops[0][1];
  for (let index = 1; index <= stops.length; index++) {
    const last = index === stops.length;
    const [near, far] = last ? [stops[0][0], stops[0][1]] : away(from.at, stops[index][0].at) <= away(from.at, stops[index][1].at) ? stops[index] : [stops[index][1], stops[index][0]];
    const points = hard ? pipeRoute(from, near, 30 + (index % 3) * 20, plane + (index % 2) * 20, room, card) : hoseRoute(from, near, room, card);
    rig.add({ slot: "loop", spec: { kind: "tubing", points, ends: [from.out, near.out], metal, hard, clear: tube.clear, tint: tube.clear ? tint : undefined }, matrix: new THREE.Matrix4(), part: tube.id, name: title(tube), tone: rig.tone("loop-bore") });
    from = far;
  }
}

const within = ([x, y, z]: V3, room: Room): V3 => [Math.min(Math.max(x, room.x0 + 10), room.x1 - 10), Math.min(Math.max(y, room.y0 + 10), room.y1 - 10), Math.min(Math.max(z, room.z0 + 10), room.z1 - 10)];
/** Läuft die Leitung an der Karte vorbei nach unten, dann vor ihr. So weit nach vorn muss sie. */
const infront = ({ at: a }: Port, { at: b }: Port, room: Room, card?: THREE.Box3) => {
  const middle = card && (card.min.y + card.max.y) / 2;
  return card && middle !== undefined && (a[1] - middle) * (b[1] - middle) < 0 && Math.min(a[0], b[0]) < card.max.x + 10 ? Math.min(card.max.z + 12, room.z1 - 10) : undefined;
};

/** Ein Schlauch verlässt den Anschluss gerade und läuft dann im Bogen zum nächsten. */
function hoseRoute(from: Port, to: Port, room: Room, card?: THREE.Box3): V3[] {
  const far = Math.hypot(...from.at.map((value, axis) => value - to.at[axis]));
  const handle = ({ at, out }: Port) => {
    // Nicht weiter, als in dieser Richtung Platz ist: Die Kurve kommt bis auf drei Viertel an den Griff heran.
    const wall = out.map((value, axis) => (value > 0.5 ? [room.x1, room.y1, room.z1][axis] - at[axis] : value < -0.5 ? at[axis] - [room.x0, room.y0, room.z0][axis] : Infinity));
    const reach = Math.max(24, Math.min(Math.max(60, far * 0.55), (Math.min(...wall) - 10) / 0.75));
    return new THREE.Vector3(...at).addScaledVector(new THREE.Vector3(...out), reach);
  };
  const front = infront(from, to, room, card);
  return new THREE.CubicBezierCurve3(new THREE.Vector3(...from.at), handle(from), handle(to), new THREE.Vector3(...to.at)).getPoints(14).map(({ x, y, z }, index): V3 => {
    if (!index || index === 14) return [x, y, z];
    const near = front === undefined ? 0 : THREE.MathUtils.smoothstep(100 - Math.max(card!.min.y - y, y - card!.max.y, 0), 0, 70);
    return within([x, y, Math.max(z, z + ((front ?? z) - z) * near)], room);
  });
}

/** Rohre laufen nur entlang der Achsen, quer und hoch in der Ebene `plane` hinter dem Fenster. */
function pipeRoute(from: Port, to: Port, far: number, plane: number, room: Room, card?: THREE.Box3): V3[] {
  const [a, b] = [from, to].map(({ at, out }) => within(at.map((value, axis) => value + out[axis] * far) as V3, room));
  const z = Math.max(a[2], b[2], infront(from, to, room, card) ?? -Infinity, Math.min(plane, room.z1 - 10));
  const route: V3[] = [from.at, a, [a[0], a[1], z], [b[0], a[1], z], [b[0], b[1], z], b, to.at];
  // Ohne Punkte, an denen sich nichts ändert, und ohne solche mitten auf einer Geraden.
  const steps = route.filter((item, index) => !index || Math.hypot(...item.map((value, axis) => value - route[index - 1][axis])) > 1);
  return steps.filter((item, index) => {
    if (!index || index === steps.length - 1) return true;
    const [before, after] = [steps[index - 1], steps[index + 1]].map((other) => new THREE.Vector3(...other).sub(new THREE.Vector3(...item)).normalize());
    return before.dot(after) > -0.999;
  });
}

function mountAio(rig: Rig, mounted: Mounted, room: Room): Side | undefined {
  const { cooler, box, radiatorSide: wanted } = rig.resolved;
  if (cooler?.kind !== "aio" || !mounted.pump) return undefined;
  const mm = cooler.radiatorMm ?? 240;
  const { rad } = aioSpec(cooler, radiatorFans(mm) ?? { size: 120, count: 2 });
  const chosen = (box && radiatorSide(box, mm, wanted)) ?? (box ? radiatorSides(box, mm).sides[0] : undefined) ?? "top";
  const side = (chosen === "side" && room.stand) || chosen;
  const matrix = radiatorFrame(side, room, rad.length, rad.width, rad.thick);
  rig.add({
    slot: "cooler", spec: rad, matrix, lift: RAD_LIFT[side],
    part: cooler.id, air: AIR[side], name: `${title(cooler)} · ${mm} mm`, tone: rig.tone("radiator", "gpu-rad"),
  });
  for (const [index, port] of PUMP_PORTS.entries()) {
    const from = point(mounted.pump, port);
    const fromOut = point(mounted.pump, [port[0] + 34, port[1] * 1.5, port[2] + 12]);
    const end: V3 = [rad.length / 2 + 12, 0, (index ? 1 : -1) * 17];
    const to = point(matrix, end);
    const toOut = point(matrix, [end[0] + 26, -8, end[2]]);
    toOut[0] = Math.min(toOut[0], room.x1 - 8);
    const lift = direction(mounted.frame, [0, 0, 1]);
    const middle = fromOut.map((value, axis) => (value + toOut[axis]) / 2 + lift[axis] * (18 + index * 8)) as V3;
    rig.add({ slot: "cooler", spec: { kind: "hose", points: [from, fromOut, middle, toOut, to] }, matrix: new THREE.Matrix4(), part: cooler.id, name: `${title(cooler)} · Schläuche` });
  }
  return side;
}

/** Üblicher Luftweg: vorn, unten und seitlich hinein, hinten und oben hinaus. */
const AIR: Record<Side, RigItem["air"]> = {
  front: { to: [-1, 0, 0], out: false }, bottom: { to: [0, 1, 0], out: false }, side: { to: [0, 0, 1], out: false }, rear: { to: [-1, 0, 0], out: true }, top: { to: [0, 1, 0], out: true },
};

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
  add("rear", room.rear ? 1 : 0, () => frame([room.rear![0], room.rear![1], Math.min(room.rear![2], room.z1 - size / 2 - 7)], INTAKE_X));
  add("front", Math.min(3, column), (index) => frame([room.x1 + 12.5, room.y1 - 8 - step / 2 - index * step, Math.min(room.zMid, room.z1 - size / 2 - 4)], INTAKE_X));
  add("side", room.side ? Math.min(3, column) : 0, (index) => frame([room.side!.x, room.side!.y + step - index * step, room.side!.z + 14], [0, Math.PI, 0]));
  add("bottom", Math.min(3, row), (index) => frame([room.x1 - 8 - step / 2 - index * step, room.y0 + 14, room.zMid], VERTICAL));
  add("top", Math.min(3, row), (index) => frame([room.x0 + 22 + step / 2 + index * step, room.y1 - 14, room.zMid], VERTICAL));
  return spots;
}

/** Mitgelieferte Lüfter kommen meist vom Gehäusehersteller. */
const BOX_FANS: Partial<Record<string, FanSpec["look"]>> = { Fractal: "aspect", NZXT: "nzxt", Corsair: "corsair", "be quiet!": "pure-wings", Phanteks: "phanteks", Deepcool: "deepcool", "Lian Li": "uni-p28", HAVN: "plain", Hyte: "plain", Montech: "plain", "Cooler Master": "master", Silverstone: "slimmer", Supermicro: "server", "Inter-Tech": "server" };

const looseSpec = (item: Loose, box?: CasePart): FanSpec => (item.fan ? fanSpec(item.fan) : { kind: "fan", size: item.size, rpm: 900, look: BOX_FANS[box!.brand] ?? "plain" });

function mountFans(rig: Rig, room: Room, sides: Side[], blocked: Side | undefined) {
  const { box } = rig.resolved;
  const usable = sides.filter((side) => side !== blocked && !rig.busy.has(side));
  const taken = new Map<Side, number>();
  for (const item of rig.loose) {
    const large = item.size > 140;
    const rank = (side: Side) => (item.order?.indexOf(side) ?? 0) >>> 0;
    const spots = fanSpots(room, item.size, usable).filter((spot) => !(spot.side === "rear" && large)).sort((a, b) => rank(a.side) - rank(b.side));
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
      slot: "fans", spec: looseSpec(item, box),
      matrix: next.matrix, lift: out[next.side], part: item.fan?.id, air: AIR[next.side], name: item.note, tone: item.fan ? rig.tone("fans") : "ok",
    });
  }
}

/* ---------- Laufwerke und Netzteil ---------- */

const BAY = 30;
const DRIVE_LIFT: V3 = [60, -20, 0];
const byForm = ({ storage }: Resolved, form: "3.5" | "2.5") => storage.filter((drive) => drive.form === form);

/** `wired`: so weit hängen die Kabel herunter, 0 an einer Backplane. */
function mountDisks(rig: Rig, spots: (index: number) => Frame, form: "3.5" | "2.5", limit: number, wired: (index: number) => number = () => 4) {
  byForm(rig.resolved, form).forEach((drive, index) => {
    rig.add({
      slot: "storage", spec: { ...driveSpec(drive), wired: drive.iface === "NVMe" ? 0 : wired(index) }, matrix: spots(index), lift: DRIVE_LIFT,
      part: drive.id, name: title(drive), tone: rig.resolved.box && index >= limit ? "bad" : "ok",
    });
  });
}

type Cage = { matrix: Frame; rows: number };

/** Käfige für 3,5-Zoll-Laufwerke, der Reihe nach gefüllt. `flip` füllt sie vom letzten Einschub her. */
function mountCages(rig: Rig, cages: Cage[], options: { pitch?: number; backplane?: boolean; wired?: number; flip?: boolean } = {}) {
  const { pitch = BAY, backplane = false, wired = 30, flip = false } = options;
  const { box } = rig.resolved;
  const bays = cages.flatMap((cage) => Array.from({ length: cage.rows }, (_, row) => ({ cage, row: flip ? cage.rows - 1 - row : row })));
  const count = byForm(rig.resolved, "3.5").length;
  for (const { matrix, rows } of cages) {
    rig.add({ slot: "case", spec: { kind: "cage", rows, pitch, color: "#2b3035", backplane }, matrix, lift: DRIVE_LIFT, name: `Laufwerkskäfig · ${Math.min(count, bays.length)} von ${bays.length} Einschüben belegt` });
  }
  const bayOf = (index: number) => bays[Math.min(index, bays.length - 1)];
  mountDisks(rig, (index) => {
    const { cage, row } = bayOf(index);
    return frame([0, (row + 0.5) * pitch + 1 + Math.max(0, index - bays.length + 1) * BAY, 0], [0, 0, 0], cage.matrix);
  }, "3.5", box?.drive35 ?? Infinity, (index) => (backplane ? 0 : Math.min(wired, 8 + bayOf(index).row * pitch)));
}

function mountPsu(rig: Rig, matrix: Frame, lift: V3 = [-90, 0, 0]) {
  const { psu } = rig.resolved;
  if (psu) rig.add({ slot: "psu", spec: psuSpec(psu), matrix, lift, part: psu.id, name: `${title(psu)} · ${psu.form} · ${psu.lengthMm} mm${psu.modules ? " · redundant" : ""}`, tone: rig.tone("psu-length", "psu-form", "psu-watt", "psu-peak") });
}

const psuDims = ({ psu, box }: Resolved): V3 => psuSize(psu ?? { form: box?.psuForm[0] ?? "ATX", lengthMm: box?.psuForm[0]?.startsWith("SFX") ? 100 : 160 });

/* ---------- Gehäuse ---------- */

function mountCase(rig: Rig, spec: Omit<CaseSpec, "kind" | "piece" | "name" | "paint" | "wood" | "usbC" | "front" | "brand">, closed: boolean) {
  const { box } = rig.resolved;
  const base = {
    kind: "case" as const, ...spec, brand: box?.brand ?? "", name: box?.name ?? "", outside: closed || undefined, paint: box?.paint ?? brandPaint(box?.brand ?? ""), wood: box?.trim === "wood", usbC: box?.frontUsbC !== false,
    front: faceOf(box) ?? ("none" as const), closed: closed && !hasWindow(box),
  };
  const lifts: Record<CasePiece, V3> = { body: [0, 0, 0], front: [190, 0, 0], top: [0, 170, 0], window: [0, 0, 230], back: [0, 0, -80] };
  for (const piece of ["body", "front", "top", "window", ...(closed ? ["back" as const] : [])] as const) {
    rig.add({ slot: "case", piece, spec: { ...base, piece }, matrix: new THREE.Matrix4(), lift: lifts[piece], part: piece === "body" ? box?.id : undefined, name: piece === "body" && box ? title(box) : undefined });
  }
}

/** Glasseite oder Blech: Schallgedämmte Gehäuse, NAS und Racks sind geschlossen. */
function hasWindow(box?: CasePart) {
  if (!box) return true;
  const { side } = caseLook(title(box));
  if (side === "glass" || side === "window") return true;
  return !(side || faceOf(box) === "solid" || box.style === "nas" || box.style === "rack" || box.style === "htpc" || box.silhouette === "sandwich");
}

/* ---------- Bauformen ---------- */

const coveredSlots = ({ gpu }: Resolved) => (gpu ? Math.ceil(gpu.slots) + 1 : 0);

function layoutTower(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const { box } = resolved;
  const shape = box?.silhouette === "open" ? "open" : box ? (box.silhouette === "dual" || box.id === "node804" ? "dual" : "tower") : "bench";
  const dual = shape === "dual";
  const free = shape === "open" || shape === "bench";
  const glass = faceOf(box) === "glass";
  const look = caseLook(box ? title(box) : "");
  const size = boardSize(boardForm(resolved), resolved.board);
  const tallest = boardSize(largestForm(box, boardForm(resolved))).height;
  const outer: V3 = box ? caseOuter(box) : [Math.max(size.depth + 90, (resolved.gpu?.lengthMm ?? 250) + 40), size.height + 180, 230];
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const psu = psuDims(resolved);
  const atx = (box?.psuForm ?? ["ATX"]).includes("ATX");
  const shroud = !dual && !free && atx && H - tallest - FOOT > 102 ? Math.min(112, H - tallest - FOOT - 10) : 0;
  const front = glass ? D / 2 - 8 : D / 2 - (free ? 0 : FRONT_DEPTH);
  // Der Kühlerfreiraum zählt ab Prozessor, nicht ab Platine. Eine stehende Karte braucht auch dann 142 mm, wenn nur flache Kühler passen.
  const maxCooler = box?.maxCoolerMm ?? Math.max(165, resolved.cooler?.heightMm ?? 0);
  const boardZ = dual && box?.id === "node804" ? 12 : Math.max(-W / 2 + (dual ? 78 : 14), W / 2 - 6 - Math.max(maxCooler, 142) - CPU_SEAT);
  const top = dual ? Math.min(H / 2 - 64, floor + 34 + tallest) : shroud ? Math.min(H / 2 - 18, floor + shroud + 12 + tallest) : H / 2 - (free ? 24 : 22);
  const left = -D / 2 + 6;
  const psuY = shroud ? floor + 3 + psu[1] / 2 : floor + 12 + psu[1] / 2;
  const disks = byForm(resolved, "3.5").length;
  const bayFront = box?.face === "bays";
  // Im Tower liegen die Laufwerke quer hinter der Front: Griff zum Fenster, Kabel zum Trägerblech.
  const corner = glass ? (look.cut ?? look.round ?? 0) : 0;
  const cageX = (shroud ? Math.min(front, D / 2 - FRONT_DEPTH) : front) - corner - 10 - CAGE.width / 2;
  const under = shroud && !bayFront && box && -D / 2 + 23 + psu[0] < cageX - 64 ? Math.min(box.drive35, Math.floor((shroud - 10) / BAY)) : 0;

  mountCase(rig, {
    shape, outer, shroud: shroud || undefined, cageX: under ? cageX : undefined, shroudTo: bayFront ? D / 2 - FRONT_DEPTH - CAGE.depth - 14 : undefined,
    board: { top, z: boardZ, depth: size.depth, height: size.height, slots: box ? Math.min(slotCovers(box), Math.floor((top - floor - 165) / 20.32)) : 7, covered: coveredSlots(resolved) },
    psu: shroud ? { y: psuY, z: -W / 2 + 12 + psu[2] / 2, h: psu[1], w: psu[2], l: psu[0] } : dual ? { y: floor + 14 + psu[2] / 2, z: Math.max(-W / 2 + psu[1] / 2 + 4, -W / 2 + 46), h: psu[2], w: psu[1], l: psu[0] } : undefined,
    bays: box?.face === "bays" ? { columns: 1, rows: Math.min(box.drive35, Math.floor((H - FOOT - 20) / 31)), cell: [Math.min(W - 16, 150), 31], base: floor + 8, standing: false, used: disks } : undefined,
  }, closed);
  if (closed && !hasWindow(box)) return { items: rig.items, outer, shape, hasWindow: false };

  const zMid = Math.min((boardZ + W / 2) / 2 + 6, W / 2 - 68);
  const room: Room = {
    // Vor einer schrägen Glasecke rücken die Lüfter nach hinten.
    x0: -D / 2 + 4, x1: front - (glass ? (look.cut ? look.cut - 16 : look.round ? 6 : 0) : 0), y0: floor + shroud + 4, y1: H / 2 - 6, z0: boardZ, z1: W / 2, zMid,
    rear: [-D / 2 + 17, top - 74, Math.max(zMid, W / 2 - 66)],
    side: dual || (glass && front - left - size.depth > 150) ? { x: front - 66, y: (floor + H / 2) / 2 + 4, z: boardZ - 8 } : undefined,
  };
  const mounted = closed ? undefined : mountBoard(rig, [left + size.depth / 2, top - size.height / 2, boardZ], [0, 0, 0]);
  const side = mounted && mountRadiator(rig, mounted, room);
  if (!free) {
    const known = box?.sides ? (Object.keys(box.sides) as Side[]) : undefined;
    const usual: Side[] = box?.face === "bays" ? ["rear", "top"] : dual ? ["rear", "side", "bottom", "top"] : glass ? ["rear", "side", "top"] : ["rear", "front", "top"];
    mountFans(rig, room, (known ?? usual).filter((entry) => (entry !== "front" || !glass || !!known) && (entry !== "bottom" || !shroud)), side);
  }

  if (!mounted) return { items: rig.items, outer, shape, hasWindow: true };

  // Ist das Gehäuse kaum tiefer als das Board, hängt das Netzteil über dem Board, darunter bleibt nur Platz für flache Kühler.
  const overBoard = D < size.depth + 40;
  // Unter einem Radiator im Deckel rutscht das Netzteil nach unten, solange die Karte davor endet.
  const below = (side === "top" || rig.busy.has("top")) && left + (resolved.gpu?.lengthMm ?? 0) < front - psu[1] - 40 ? 60 : 0;
  if (dual) mountPsu(rig, frame([-D / 2 + 4 + psu[0] / 2, floor + 14 + psu[2] / 2, Math.max(-W / 2 + psu[1] / 2 + 4, -W / 2 + 46)], [Math.PI / 2, 0, 0]));
  else if (shroud) mountPsu(rig, frame([-D / 2 + 3 + psu[0] / 2, psuY, -W / 2 + 12 + psu[2] / 2]));
  else if (free) mountPsu(rig, frame([D / 2 - psu[0] / 2 - 12, floor + psu[1] / 2 + 8, boardZ - 16 - psu[2] / 2]), [0, 0, -70]);
  else if (overBoard) mountPsu(rig, frame([-D / 2 + 4 + psu[0] / 2, H / 2 - 12 - psu[2] / 2, W / 2 - 8 - psu[1] / 2], [Math.PI / 2, 0, 0]));
  else mountPsu(rig, frame([front - psu[1] / 2 - 34, H / 2 - 18 - psu[2] / 2 - below, boardZ + psu[0] / 2 + 4], [Math.PI / 2, 0, Math.PI / 2]), [60, 0, 60]);

  if (!overBoard) wireBoard(rig, mounted);
  if (shroud) wireGpu(rig, mounted, [left + size.depth + 18, floor + shroud, W / 2 - 46]);
  else wireGpu(rig, mounted, [Math.min(front - 20, left + size.depth + 26), top - 190, boardZ - 10]);

  const across = (y: number, z = W / 2 - 20 - CAGE.depth / 2, x = cageX) => frame([x, y, z], [0, -Math.PI / 2, 0]);
  if (bayFront) {
    const rows = Math.min(box!.drive35, Math.floor((H - FOOT - 20) / 31));
    mountCages(rig, [{ matrix: frame([D / 2 - FRONT_DEPTH - 4 - CAGE.depth / 2, floor + 9, 0]), rows }], { pitch: 31, backplane: true });
  } else if (dual) {
    // Zweite Kammer hinter dem Board: Laufwerke hochkant, im Node 804 von der Decke hängend.
    const hanging = box!.id === "node804";
    const rows = Math.max(1, Math.min(4, Math.floor((boardZ - 15 + W / 2) / BAY)));
    // An der schrägen Ecke rücken die Laufwerke nach hinten und über das Netzteil.
    const slant = look.strip === "slant" ? boardZ - 9 + W / 2 : 0;
    const low = floor + 12 + (slant ? psu[2] + 12 : 0);
    const high = hanging ? 1 : Math.max(1, Math.floor((H / 2 - 12 - low) / 112));
    const groups = Math.ceil(Math.max(box!.drive35, disks) / rows);
    mountCages(rig, Array.from({ length: groups }, (_, index) => ({
      rows, matrix: frame([D / 2 - 22 - slant - CAGE.depth / 2 - Math.floor(index / high) * 158, hanging ? H / 2 - 14 - CAGE.width / 2 : low + CAGE.width / 2 + (index % high) * 112, -W / 2 + 5], [Math.PI / 2, 0, 0]),
    })), { wired: 10 });
  } else {
    const above = disks - under;
    mountCages(rig, [
      ...(under ? [{ matrix: across(floor + 4), rows: under }] : []),
      ...(above > 0 ? [{ matrix: free ? across(floor + 4, boardZ + 24 + CAGE.depth / 2, D / 2 - 70) : across(floor + (shroud ? shroud + 3 : 4)), rows: above }] : []),
    ]);
  }
  // Flache Laufwerke liegen auf der Netzteilabdeckung, sonst stecken sie hinter dem Trägerblech.
  mountDisks(rig, (index) => (shroud && !look.bare
    ? frame([left + 72 + (index % 2) * 108, floor + shroud + 6 + Math.floor(index / 2) * 11, W / 2 - 52])
    : frame([dual ? D / 2 - 80 : left + 80 + (index % 2) * 110, dual && box!.id === "node804" ? floor + 46 + index * 76 : top - 50 - Math.floor(dual ? index : index / 2) * 76, boardZ - 15], [Math.PI / 2, 0, 0])), "2.5", box?.drive25 ?? Infinity, () => (shroud ? 4 : 2));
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
  const riser = box.maxGpuSlots <= 3 && H < 130 && !box.lowProfile;
  const cardFrame = card && riser ? frame([-D / 2 + 4 + card[0] / 2, floor + 4 + card[1] / 2, W / 2 - 10 - card[2] / 2], [Math.PI, 0, 0]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, boardY, mid], FLAT, { cardFrame });
  const psu = psuDims(resolved);
  // Ist davor kein Platz mehr, steht das Netzteil neben dem Board.
  const beside = D < size.depth + psu[0] + 20;
  mountPsu(rig, frame([D / 2 - 14 - psu[0] / 2, floor + 4 + psu[1] / 2, (beside ? 1 : -1) * (W / 2 - 10 - psu[2] / 2)]), [80, 40, 0]);
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - 12, y0: floor, y1: H / 2 - 4, z0: -W / 2, z1: W / 2, zMid: riser ? W / 2 - 74 : 0, stand: "top" };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, { ...room, y1: H / 2 - 4 }, ["top"], side);
  wireBoard(rig, mounted, { trayDrop: -4 });
  const disks = byForm(resolved, "3.5").length;
  const rows = Math.max(box.drive35 && disks ? Math.min(box.drive35, Math.floor((H - 30) / BAY)) : 0, disks);
  if (rows) mountCages(rig, [{ matrix: frame([D / 2 - 14 - CAGE.depth / 2, floor + 4, W / 2 - 8 - CAGE.width / 2]), rows }]);
  mountDisks(rig, (index) => frame([D / 2 - 70, floor + 8 + index * 11, W / 2 - (rows ? CAGE.width + 48 : 60)]), "2.5", box.drive25);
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
  // Die Karte steht senkrecht, ihre Blende zeigt nach unten. In schmalen Säulen wie dem Mood sitzt sie hinter dem Board.
  const behind = D < size.depth + 110 && faceOf(box) !== "glass" && box.maxCoolerMm < 120;
  const card = resolved.gpu && gpuSpec(resolved.gpu).size;
  const cardFrame = card && behind ? turned([0, H / 2 - 20 - card[0] / 2, boardZ - 12 - card[1] / 2], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]) : card ? frame([Math.min(D / 2 - FRONT_DEPTH - 8 - card[1] / 2, -D / 2 + 12 + size.depth + card[1] / 2), floor + 12 + card[0] / 2, boardZ + 6 + card[2] / 2], [0, 0, Math.PI / 2]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, top - size.height / 2, boardZ], [0, 0, 0], { cardFrame });
  mountPsu(rig, frame([-D / 2 + 4 + psu[0] / 2, floor + 6 + psu[1] / 2, Math.min(boardZ, W / 2 - 8 - psu[2]) + psu[2] / 2]));
  const room: Room = { x0: -D / 2 + 4, x1: D / 2 - FRONT_DEPTH, y0: floor, y1: H / 2 - 6, z0: boardZ, z1: W / 2, zMid: Math.min(0, W / 2 - 66), stand: faceOf(box) === "glass" ? "rear" : "front" };
  // Am Glas entlang, damit der Radiator über den Anschlüssen des Boards bleibt.
  const side = mountRadiator(rig, mounted, faceOf(box) === "glass" ? { ...room, zMid: W / 2 - 78 } : room);
  mountFans(rig, room, faceOf(box) === "glass" ? ["top"] : ["top", "front"], side);
  wireBoard(rig, mounted);
  const disks = byForm(resolved, "3.5").length;
  if (disks) mountCages(rig, [{ matrix: frame([-D / 2 + 90, floor + psu[1] + 10, boardZ + 64]), rows: Math.max(box.drive35, disks) }]);
  const shelf = floor + psu[1] + 20 + (disks ? Math.max(box.drive35, disks) * BAY : 0);
  mountDisks(rig, (index) => frame([-D / 2 + 70, shelf + index * 10, boardZ + 40]), "2.5", box.drive25);
  return { items: rig.items, outer, shape: "column", hasWindow: hasWindow(box) };
}

function layoutNas(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  const disks = byForm(resolved, "3.5").length;
  const columns = Math.min(box.drive35, Math.max(1, Math.floor((W - 12) / 27.5)));
  const rows = Math.max(1, Math.ceil(box.drive35 / columns));
  const tall = rows * 108 + 60 < H - FOOT;
  const cellHeight = tall ? 108 : (H - FOOT - 60) / rows;
  const cell: [number, number] = [Math.min(38, (W - 12) / columns), cellHeight];
  const base = floor + 6;
  // Das Board liegt auf einem Zwischenboden über den Platten. Reicht die Höhe darüber nicht für den Kühler, liegt es unten und die Platten hängen vorn von der Decke.
  const shelf = base + rows * cellHeight + 8;
  const hanging = H / 2 - shelf < Math.max(box.maxCoolerMm, box.lowProfile ? 0 : 122);
  // Mit Wechselschächten in der Front rücken die hängenden Platten zur Seite, daneben steht die Karte auf voller Höhe.
  const aside = hanging && box.face === "bays";
  const boardY = hanging ? floor + 9 : shelf;
  if (aside) cell[0] = 27.5;
  const bayZ = aside ? -W / 2 + 6 + (columns * cell[0]) / 2 : 0;
  const cageX = D / 2 - 14 - CAGE.depth / 2;
  mountCase(rig, { shape: "nas", outer, shelf: hanging ? undefined : shelf - 7, bays: box.face === "bays" ? { columns, rows, cell, base: aside ? H / 2 - 8 - rows * cellHeight : base, z: bayZ, standing: true, used: disks } : undefined }, closed);
  if (closed) return { items: rig.items, outer, shape: "nas", hasWindow: false };
  mountCages(rig, Array.from({ length: rows }, (_, row) => ({
    rows: columns, matrix: frame([cageX, hanging ? H / 2 - 8 - CAGE.width / 2 : base + (row + 0.5) * cellHeight, bayZ - (columns / 2) * cell[0]], [Math.PI / 2, 0, 0]),
  })), { pitch: cell[0], backplane: box.face === "bays", wired: 10, flip: true });
  // Bei ITX sitzt der Steckplatz am Rand, die Karte ragt über das Board hinaus.
  const beyond = W / 2 - size.height / 2;
  const mounted = mountBoard(rig, [-D / 2 + 6 + size.depth / 2, boardY, Math.min(aside ? W : 0, Math.max(2 - beyond, beyond - (size.height < 200 ? 56 : 8)))], FLAT);
  const psu = psuDims(resolved);
  const beside = D - size.depth > psu[0] + 24;
  mountPsu(rig, hanging
    ? frame([D / 2 - 12 - psu[0] / 2, floor + 2 + psu[1] / 2, -W / 2 + 8 + psu[2] / 2])
    : beside
      ? frame([D / 2 - 16 - psu[0] / 2, shelf + psu[1] / 2, 0])
      // Die Karte steht auf der Fensterseite, mit Karte rückt das Netzteil nach drüben.
      : frame([D / 2 - 20 - psu[0] / 2, H / 2 - 6 - psu[1] / 2, (resolved.gpu ? -1 : 1) * (W / 2 - 8 - psu[2] / 2)]), [40, 80, 0]);
  const room: Room = {
    x0: -D / 2 + 4, x1: D / 2 - 20, y0: floor, y1: H / 2 - 4, z0: -W / 2, z1: W / 2, zMid: 0,
    rear: [-D / 2 + 17, hanging ? H / 2 - 76 : Math.max(floor + 64, base + rows * 54), hanging ? (aside ? 70 - W / 2 : W / 2 - 70) : 0],
  };
  const side = mountRadiator(rig, mounted, room);
  mountFans(rig, room, hanging ? ["rear"] : ["rear", "top"], side);
  mountDisks(rig, (index) => frame([D / 2 - 70, (hanging ? floor + 92 : shelf) + 6 + index * 10, W / 2 - 44]), "2.5", box.drive25 + Math.max(0, box.drive35 - disks));
  return { items: rig.items, outer, shape: "nas", hasWindow: false };
}

function layoutRack(rig: Rig, closed: boolean): RigLayout {
  const { resolved } = rig;
  const box = resolved.box!;
  const outer = caseOuter(box);
  const [D, H, W] = outer;
  const floor = -H / 2 + FOOT;
  const size = boardSize(boardForm(resolved), resolved.board);
  // Ohne 3,5-Zoll-Schacht stecken vorn kleine Laufwerke, ab zwei Höheneinheiten hochkant.
  const slim = !box.drive35 && box.drive25 > 0;
  const standing = slim && H > 60;
  const { columns, rows } = slim ? { columns: Math.min(box.drive25, Math.floor((W - 20) / (standing ? 17 : 76))), rows: 1 } : rackGrid(box.drive35, H, W);
  const cell: [number, number] = [slim && !standing ? 76 : (W - 20) / columns, (H - FOOT - 6) / rows];
  const across = (index: number) => ((index % columns) - (columns - 1) / 2) * cell[0];
  mountCase(rig, {
    shape: "rack", outer,
    ...(box.face === "bays" && { bays: { columns, rows, cell, base: floor + 3, standing, used: byForm(resolved, slim ? "2.5" : "3.5").length } }),
  }, closed);
  if (closed) return { items: rig.items, outer, shape: "rack", hasWindow: false };
  const front = columns * rows;
  // Mit 36 Schächten liegen zwölf hinten unter dem Board.
  const deck = box.drive35 - front >= 8 ? floor + 78 : floor;
  if (deck > floor) for (let index = 0; index < 4; index++) {
    rig.add({ slot: "case", spec: { kind: "cage", rows: 3, pitch: 25, color: "#2b3035", backplane: true }, matrix: frame([-D / 2 + CAGE.depth / 2 + 4, floor + 1, (index - 1.5) * ((W - 8) / 4)], [0, Math.PI, 0]), name: "Schächte an der Rückseite" });
  }
  const lies = H < 50 ? ([L, T, width]: V3) => frame([-D / 2 + 5 + L / 2, H / 2 - 4 - T / 2, -W / 2 + 185 + width / 2]) : undefined;
  const mounted = mountBoard(rig, [-D / 2 + 8 + size.depth / 2, deck + 10, -W / 2 + 14 + size.height / 2], FLAT, { riser: lies });
  const psu = psuDims(resolved);
  // In vier Höheneinheiten steht ein ATX-Netzteil hochkant neben dem Board, der Lüfter zeigt nach innen.
  const upright = (resolved.psu?.form ?? box.psuForm[0]) === "ATX" && H > 160;
  const [high, broad] = upright ? [psu[2], psu[1]] : [psu[1], psu[2]];
  // Wo die Breite nicht für beide reicht, hängt es über der Kante des Boards.
  const overlaps = size.height + broad + 20 > W;
  mountPsu(rig, frame([-D / 2 + 5 + psu[0] / 2, (overlaps ? H / 2 - 3 - high : Math.min(deck + 5, H / 2 - 3 - high)) + high / 2, W / 2 - 6 - broad / 2], upright ? [Math.PI / 2, 0, 0] : [0, 0, 0]));
  mountDisks(rig, (index) => {
    const rest = index - front;
    if (rest < 0) return frame([D / 2 - 12 - 74, floor + 3 + (Math.floor(index / columns) + 0.5) * cell[1], across(index)]);
    if (deck > floor) return frame([-D / 2 + 80, floor + 2 + (Math.floor(rest / 4) + 0.5) * 25, ((rest % 4) - 1.5) * ((W - 8) / 4)], [0, Math.PI, 0]);
    return frame([D / 2 - 250, floor + 18 + rest * 28, W / 2 - 62]);
  }, "3.5", box.drive35, () => 0);
  mountDisks(rig, (index) => {
    if (slim && index < columns) return frame([D / 2 - 12 - 50, floor + 3 + cell[1] / 2, across(index)], standing ? [Math.PI / 2, 0, 0] : [0, 0, 0]);
    return frame([D / 2 - (slim ? 160 : 250), floor + 8 + index * 9, W / 2 - 50]);
  }, "2.5", box.drive25, () => 0);
  // Die Lüfterwand trennt Laufwerke und Board.
  const wall = box.mounts.reduce((sum, mount) => sum + mount.spots, 0);
  const supplied = (back: boolean) => (box.included ?? []).filter((item) => !!item.rear === back).flatMap((item) =>
    Array.from({ length: item.count }, () => ({ spec: { kind: "fan" as const, size: item.size, depth: 38, rpm: 3000, look: "server" as const }, name: `Gehäuselüfter ${item.size} mm · mitgeliefert` })));
  const bought = resolved.fans.flatMap((fan) => Array.from({ length: fan.pack }, () => ({ spec: fanSpec(fan), name: title(fan), part: fan.id }))).slice(0, wall);
  // Gewählte Lüfter ersetzen die in der Wand.
  const pool = bought.length ? bought : supplied(false);
  const fit = (size: number) => Math.min(size, H - FOOT - 8);
  const step = pool.length ? Math.min(126, fit(pool[0].spec.size) + 6) : 1;
  const row = Math.max(1, Math.min(pool.length, Math.floor((W - 8) / step)));
  pool.forEach(({ spec, name, ...own }, index) => {
    const size = fit(spec.size);
    const level = Math.floor(index / row);
    const inRow = Math.min(row, pool.length - level * row);
    rig.add({
      slot: "fans", spec: { ...spec, size }, name, part: "part" in own ? own.part : undefined, air: AIR.front, lift: [0, 90, 0],
      matrix: frame([D / 2 - (slim ? 140 : 196), floor + 4 + size / 2 + level * (size + 2), ((index % row) - (inRow - 1) / 2) * Math.min(126, (W - 10) / inRow)], INTAKE_X),
    });
  });
  // Hinten sitzen die Lüfter über den Anschlüssen des Boards.
  supplied(true).forEach(({ spec, name }, index) => rig.add({
    slot: "fans", spec: { ...spec, size: Math.min(spec.size, H - FOOT - 62), depth: 25 }, name, air: AIR.rear, lift: [-60, 0, 0],
    matrix: frame([-D / 2 + 16, H / 2 - 5 - Math.min(spec.size, H - FOOT - 62) / 2, -W / 2 + 60 + index * (spec.size + 6)], INTAKE_X),
  }));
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

/** `small` legt auch die dünnen Kabel, die man beim Zusammenbauen steckt. */
export const layoutRig = (resolved: Resolved, findings: Finding[], small = false) => layout(new Rig(resolved, findings, small), false);

/** Ein einzelnes Teil für die Detailansicht, bei Gehäusen geschlossen von außen. */
export function layoutPart(part: Part): RigItem[] {
  const empty: Resolved = { kits: [], storage: [], fans: [], loop: [], expansion: [] };
  if (part.category === "case") return layout(new Rig({ ...empty, box: part }, []), true).items;
  const rig = new Rig(empty, []);
  const alone = (slot: SlotKey, spec: Spec, matrix = new THREE.Matrix4()) => rig.add({ slot, spec, matrix });
  switch (part.category) {
    case "cpu": alone("cpu", cpuSpec(part), frame([0, 0, 0], FLAT)); break;
    case "motherboard": alone("motherboard", { ...boardSpec(part, part.form), alone: true }, frame([0, 0, 0], [-1.15, 0, 0])); break;
    case "gpu": alone("gpu", gpuSpec(part), frame([0, 0, 0], [-Math.PI / 2 - 0.35, 0, 0])); break;
    case "psu": alone("psu", psuSpec(part)); break;
    case "storage": alone("storage", driveSpec(part)); break;
    case "expansion": alone("expansion", cardSpec(part), frame([0, 0, 0], [-Math.PI / 2 - 0.35, 0, 0])); break;
    case "loop": {
      const card = getPart(part.cards?.[0]);
      if (card?.category === "gpu") {
        const spec = gpuSpec({ ...card, block: part, lengthMm: part.lengthMm ?? 240, slots: 2 });
        alone("loop", { ...spec, badge: part.name.toUpperCase(), block: { ...spec.block!, alone: true } }, frame([0, 0, 0], [-Math.PI / 2 - 0.35, 0, 0]));
      } else {
        const standing = part.kind === "cpublock" ? frame([0, 0, 0], FLAT) : part.kind === "radiator" ? turned([0, 0, 0], [-Math.PI / 2, 0, 0], [0, 0, 0]) : undefined;
        alone("loop", loopSpec(part), standing);
      }
      break;
    }
    case "fan": alone("fans", fanSpec(part)); break;
    case "monitor": alone("monitor", monitorSpec(part)); break;
    case "memory": {
      const spec = ramSpec(part);
      for (let index = 0; index < Math.min(part.sticks, 4); index++) alone("memory", spec, turned([index * 5, 0, index * -20], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0]));
      break;
    }
    case "cooler": {
      if (part.kind === "air") { alone("cooler", airSpec(part), frame([0, 0, 0], FLAT)); break; }
      const { pump, rad } = aioSpec(part, radiatorFans(part.radiatorMm ?? 240) ?? { size: 120, count: 2 });
      const standing = turned([0, rad.width / 2, 0], [-Math.PI / 2, 0, 0], [0, 0, 0]);
      const head = frame([rad.length / 2 - 40, 0, 150], FLAT);
      alone("cooler", rad, standing);
      alone("cooler", pump, head);
      for (const [index, port] of PUMP_PORTS.entries()) {
        const end: V3 = [rad.length / 2 + 12, 0, (index ? 1 : -1) * 17];
        alone("cooler", { kind: "hose", points: [point(head, port), point(head, [port[0] + 50, port[1] * 1.6, port[2] + 10]), [rad.length / 2 + 110 + index * 8, rad.width * 0.4, 80], point(standing, [end[0] + 50, 0, end[2]]), point(standing, end)] });
      }
    }
  }
  return rig.items;
}
