import * as THREE from "three";
import { HE, isWalled, type Cabinet, type RackUnit } from "@/lib/hardware/racks";
import { drawFan } from "./fans";
import { decal, type Kit, lettering, M, random, roundedRect, slot, textWidthFont, type V3 } from "./kit";

/** Frontebene der Schienen ist x = 0, die unterste Höheneinheit beginnt bei y = 0. */
export type CabinetSpec = {
  kind: "cabinet";
  piece: "body" | "side" | "door";
  style: Cabinet["style"];
  units: number;
  /** Breite, Tiefe, Höhe. */
  outer: V3;
  /** Abstand der hinteren Schienen. */
  rear: number;
  door?: Cabinet["door"];
  vents?: boolean;
  paint: string;
};

/** Frontplatte liegt auf x = 0, y und z sind mittig. */
export type UnitSpec = { kind: "unit" } & Pick<RackUnit, "u" | "paint" | "rj45" | "sfp" | "poe" | "bays" | "sockets" | "brush" | "brand" | "fans" | "roof" | "vented" | "rings"> & { type: RackUnit["kind"]; depth: number; cords: number; label: string; long?: number };

const FRONT: V3 = [0, Math.PI / 2, 0];
const REAR: V3 = [0, -Math.PI / 2, 0];
const PLATE = 482;
const BODY = 436;
const HOLE_Z = 232.5;
const STEEL = "#9aa3a9";

const isLight = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;

/** Wie weit der Schrank vor den Schienen steht und wo er unten endet. */
export function cabinetBase({ style, units, outer }: Pick<CabinetSpec, "style" | "units" | "outer">) {
  const spare = outer[2] - units * HE;
  return { front: style === "floor" ? 82 : style === "wall" ? 74 : 4, low: style === "frame" ? -spare + 22 : style === "floor" ? -spare * 0.62 : -spare / 2 };
}

/** Mitte der Lüfteröffnung im Dach, von vorn nach hinten gemessen. */
export function roofX(spec: Pick<CabinetSpec, "style" | "units" | "outer">) {
  const { front } = cabinetBase(spec);
  const [lid, back] = [front - 18, front - spec.outer[1]];
  return (lid + back) / 2 - (spec.style === "floor" ? (lid - back) * 0.12 : 0);
}

/** Feld aus Lüftungsschlitzen auf einem Blech. */
function louvres(kit: Kit, paint: string, w: number, h: number, pos: V3, rot: V3) {
  kit.at(pos, rot, () => {
    kit.box(M.plastic("#060708"), [w, h, 0.4], [0, 0, 0]);
    kit.add(M.pierced("slit", paint), new THREE.PlaneGeometry(w, h), [0, 0, 0.5]);
  });
}

/* ---------- Schrank ---------- */

function numbers(units: number) {
  const step = 44;
  return decal(`rack-he-${units}`, 48, units * step, (context, w) => {
    context.fillStyle = "#dfe4e7";
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (let unit = 1; unit <= units; unit++) {
      textWidthFont(context, String(unit), w - 8, 26, 600);
      context.fillText(String(unit), w / 2, (units - unit + 0.5) * step);
      context.fillRect(4, (units - unit) * step, w - 8, 1.5);
    }
  });
}

/** Zwei Lochschienen. Vorn stehen die Höheneinheiten daneben. */
function rails(kit: Kit, units: number, x: number, front: boolean) {
  const height = units * HE;
  const sign = front ? 1 : -1;
  for (const side of [-1, 1]) {
    kit.box(M.metal("#767f86", 0.5), [2.5, height, 36], [x - sign * 1.25, height / 2, side * 240], 0.4);
    kit.box(M.metal("#6a737a", 0.5), [26, height, 2.5], [x - sign * 13, height / 2, side * 257], 0.4);
    for (let unit = 0; unit < units; unit++) for (const y of [6.35, 22.2, 38.1]) kit.box(M.plastic("#090a0b"), [0.5, 9.5, 9.5], [x + sign * 0.1, unit * HE + y, side * HOLE_Z]);
    if (front) kit.print(numbers(units), 12, height, [x + 0.5, height / 2, side * 250], FRONT);
  }
}

function castors(kit: Kit, spots: [number, number][], low: number, drop: number) {
  for (const [x, z] of spots) {
    kit.box(M.metal("#8d969d", 0.4), [34, 4, 34], [x, low + drop - 2, z], 1);
    kit.box(M.metal("#8d969d", 0.4), [26, drop * 0.5, 22], [x, low + drop * 0.7, z], 2);
    kit.cyl(M.rubber(), drop * 0.4, 16, [x, low + drop * 0.4, z], "z", 24);
  }
}

function drawDoor(kit: Kit, { outer: [W, , H], door, paint, style }: CabinetSpec) {
  // Das Scharnier ist der Ursprung, die Tür reicht nach +z.
  const sheet = M.paint(paint);
  const rim = door === "glass" ? 42 : 34;
  const shape = roundedRect(W - 6, H - 8, 4);
  slot(shape, 0, 0, W - 6 - rim * 2, H - 8 - rim * 2);
  kit.plate(sheet, shape, 16, [0, H / 2, W / 2], FRONT, 1.2);
  const [w, h] = [W - 4 - rim * 2, H - 6 - rim * 2];
  if (door === "glass") kit.box(M.glass(), [4, h, w], [8, H / 2, W / 2]);
  else {
    kit.add(M.perforated("#2b3136"), new THREE.PlaneGeometry(w, h), [9, H / 2, W / 2], new THREE.Quaternion().setFromEuler(new THREE.Euler(...FRONT)));
    if (style === "floor") for (const z of [0.36, 0.64]) kit.box(sheet, [6, h, 10], [6, H / 2, W * z], 0.6);
  }
  kit.box(M.plastic("#0d0f11"), [12, 120, 22], [18, H * 0.52, W - rim / 2 - 2], 4);
  kit.cyl(M.metal("#b5bcc1", 0.3), 5, 5, [25, H * 0.52 + 38, W - rim / 2 - 2], "x", 20);
}

export function drawCabinet(kit: Kit, spec: CabinetSpec) {
  const { piece, style, units, outer: [W, D, H], rear, paint } = spec;
  const { front, low } = cabinetBase(spec);
  const sheet = M.paint(paint);
  const back = front - D;
  const mid = low + H / 2;
  if (piece === "door") return drawDoor(kit, spec);

  if (style === "frame" || style === "wallframe") {
    const tall = units * HE + 30;
    const centre = units * HE / 2;
    const depth = rear + 8;
    rails(kit, units, 0, true);
    rails(kit, units, -rear, false);
    for (const side of [-1, 1]) {
      for (const x of [-22, -rear + 22]) {
        kit.box(sheet, [42, tall, 3], [x, centre, side * 262], 0.8);
        kit.box(sheet, [3, tall, 30], [x + (x > -rear / 2 ? -20 : 20), centre, side * 247], 0.8);
      }
      for (const y of [-10, units * HE + 10]) kit.box(sheet, [depth, 34, 3], [-rear / 2, y, side * 264], 0.8);
      if (units > 20) kit.box(sheet, [depth, 34, 3], [-rear / 2, centre, side * 264], 0.8);
    }
    for (const x of [-22, -rear + 22]) for (const y of [-12, units * HE + 12]) kit.box(sheet, [42, 4, 528], [x, y, 0], 0.8);
    if (style === "frame") castors(kit, [[-26, -238], [-26, 238], [-rear + 26, -238], [-rear + 26, 238]], low, -low - 14);
    else for (const y of [10, units * HE - 10]) kit.box(sheet, [4, 44, 560], [-rear - 4, y, 0], 0.8);
    return;
  }

  if (piece === "side") {
    const depth = D - 70;
    // Netzwerkschränke haben hinten eine geschlossene Stahltür, Serverschränke eine gelochte.
    if (isWalled(spec)) {
      kit.box(sheet, [4, H - 70, W - 36], [back + 4, mid + 14, 0], 1.4);
      kit.cyl(M.metal("#b5bcc1", 0.3), 9, 6, [back, mid, W / 2 - 46], "x", 20);
    } else kit.add(M.perforated(isLight(paint) ? paint : "#3a4248"), new THREE.PlaneGeometry(W - 56, H - 90), [back + 4, mid + 14, 0], new THREE.Quaternion().setFromEuler(new THREE.Euler(...REAR)));
    kit.box(sheet, [depth, H - 60, 2], [front - D / 2 - 6, mid, W / 2 - 2], 1);
    kit.box(sheet, [depth - 60, H - 130, 2], [front - D / 2 - 6, mid, W / 2 - 0.4], 1);
    for (const x of [-0.3, 0.3]) kit.cyl(M.metal(STEEL, 0.35), 8, 2, [front - D / 2 + x * depth, low + H - 70, W / 2 + 0.8], "z", 20);
    if (style === "wall") louvres(kit, paint, depth * 0.5, 44, [front - D / 2 - 6, low + 74, W / 2 + 0.8], [0, 0, 0]);
    return;
  }

  // Boden, Deckel, Ecksäulen und Rückwand. Vorn bleibt Platz für die Tür.
  const lid = front - 18;
  const plate = roundedRect(lid - back, W, 3);
  const wall = style === "wall";
  const holes = spec.vents && !wall ? [-0.24, 0.24] : [];
  for (const z of holes) slot(plate, style === "floor" ? -(lid - back) * 0.12 : 0, W * z, (lid - back) * 0.34, W * 0.3);
  const lie: V3 = [-Math.PI / 2, 0, 0];
  const centreX = (lid + back) / 2;
  // Am Wandgehäuse sind es zwei Felder aus Schlitzen, darüber passt der Dachlüfter. Dahinter liegt die Kabeleinführung.
  if (wall) {
    for (const z of [-67, 67]) for (let row = 0; row < 8; row++) slot(plate, roofX(spec) - centreX + (row - 3.5) * 14, z, 7, 108);
    kit.box(sheet, [64, 3, 250], [back + 62, low + H + 1, 0], 1.2);
    kit.box(M.rubber(), [18, 1, 200], [back + 62, low + H + 2.8, 0], 0.4);
  }
  kit.plate(sheet, plate, 24, [centreX, low + H - 24, 0], lie, 1);
  // Ohne Schlitze deckt ein Blech den vorbereiteten Platz für Dachlüfter ab.
  if (!spec.vents && style === "floor") kit.box(sheet, [(lid - back) * 0.4, 5, W * 0.74], [roofX(spec), low + H + 2, 0], 1.4);
  for (const z of holes) kit.add(M.perforated(paint), new THREE.PlaneGeometry((lid - back) * 0.35, W * 0.31), [centreX - (style === "floor" ? (lid - back) * 0.12 : 0), low + H - 4, W * z], new THREE.Quaternion().setFromEuler(new THREE.Euler(...lie)));
  kit.box(sheet, [lid - back, 24, W], [centreX, low + (style === "floor" ? 40 : 12), 0], 1);
  // Hinter der Glastür kommt die Luft nur durch den Boden vor den Schienen herein.
  if (spec.door === "glass") for (const up of [-1, 1]) louvres(kit, paint, 34, W - 150, [front * 0.45, low + (style === "floor" ? 40 : 12) + up * 12.4, 0], [(-up * Math.PI) / 2, 0, 0]);
  for (const x of [lid - 16, back + 16]) for (const side of [-1, 1]) kit.box(sheet, [32, H - (style === "floor" ? 28 : 0), 28], [x, mid + (style === "floor" ? 14 : 0), side * (W / 2 - 14)], 1.4);
  if (style === "floor" && spec.door === "glass") {
    for (const x of [lid - 60, back + 60]) for (const side of [-1, 1]) {
      kit.cyl(M.plastic("#15181b"), 24, 9, [x, low + 4.5, side * (W / 2 - 60)], "y", 28);
      kit.cyl(M.metal("#aab2b7", 0.35), 7, 24, [x, low + 18, side * (W / 2 - 60)], "y", 16);
    }
  } else if (style === "floor") {
    castors(kit, [[lid - 60, -W / 2 + 60], [lid - 60, W / 2 - 60], [back + 60, -W / 2 + 60], [back + 60, W / 2 - 60]], low, 30);
  } else kit.box(sheet, [2, H - 20, W - 20], [back + 2, mid, 0], 1);
  kit.box(sheet, [D - 70, H - 60, 2], [front - D / 2 - 6, mid, -W / 2 + 2], 1);
  if (wall) louvres(kit, paint, (D - 70) * 0.5, 44, [front - D / 2 - 6, low + 74, -W / 2 + 0.6], [0, Math.PI, 0]);
  // Traversen, an denen die Schienen hängen.
  for (const side of [-1, 1]) for (const share of units > 20 ? [0.03, 0.5, 0.97] : [0.06, 0.94]) kit.box(M.metal("#7c858b", 0.5), [lid - back - 40, 30, 2.5], [centreX, units * HE * share, side * (W / 2 - 30)], 0.6);
  rails(kit, units, 0, true);
  rails(kit, units, -rear, false);
}

/* ---------- Geräte ---------- */

/** Einschub einer Festplatte mit Griff und Leuchte. */
function tray(kit: Kit, w: number, h: number, y: number, z: number, lit: boolean) {
  kit.box(M.plastic("#1b1f22"), [5, h - 2, w - 2], [3.4, y, z], 1);
  kit.box(M.perforated("#59636a"), [0.4, h - 8, w * 0.56], [6.1, y, z + w * 0.1]);
  kit.box(M.metal("#8f989e", 0.35), [2.4, h - 7, 8], [6.4, y, z - w * 0.38], 0.8);
  kit.box(M.glow(lit ? "#7fe08a" : "#2b3136", lit ? 1.6 : 0.1), [0.8, 1.8, 1.8], [6.2, y + h * 0.2, z + w * 0.43]);
}

function trays(kit: Kit, bays: number, h: number, left: number, right: number) {
  // 19 Zoll fassen vier 3,5-Zoll-Platten nebeneinander.
  const columns = 4;
  const rows = Math.ceil(bays / columns);
  const [w, height] = [(left - right) / columns, (h - 5) / rows];
  for (let index = 0; index < bays; index++) tray(kit, w, height, ((rows - 1) / 2 - Math.floor(index / columns)) * height, left - (index % columns + 0.5) * w, true);
}

/** Breite der SFP-Schächte samt Abstand zu den Buchsen daneben. */
function sfpWidth(count: number) {
  const columns = Math.ceil(count / 2);
  return columns ? columns * 16.4 + Math.floor((columns - 1) / 6) * 4.5 + 6 : 0;
}

/** Buchsen in zwei Reihen, rechts beginnend. Gibt den linken Rand zurück. */
function jacks(kit: Kit, count: number, right: number, type: "rj45" | "sfp", h: number, seed: string) {
  const [w, pitch] = type === "rj45" ? [11.8, 13.9] : [14, 16.4];
  const rows = count > 1 ? 2 : 1;
  const next = random(seed + type);
  let z = right;
  for (let index = 0; index < count; index++) {
    const column = Math.floor(index / rows);
    z = right + pitch / 2 + column * pitch + Math.floor(column / 6) * 4.5;
    const y = rows === 1 ? -7 : (index % 2 ? -1 : 1) * 7.2 * Math.min(1, h / 43) - 1;
    kit.box(M.metal(type === "rj45" ? "#868f95" : "#c0c7cb", 0.4), [1, type === "rj45" ? 11 : 11.6, w + 1.4], [2.9, y, z], 0.4);
    kit.box(M.plastic("#07080a"), [0.5, type === "rj45" ? 9 : 8.8, w], [3.3, y, z]);
    if (next() < 0.7) kit.box(M.glow(next() < 0.8 ? "#7fe08a" : "#e6b15a", 1.5), [0.5, 1.3, 2.2], [3.5, y + (index % 2 && rows > 1 ? -4.2 : 4.2) * 1.55, z + w * 0.3]);
  }
  return z + pitch / 2 + 6;
}

function sockets(kit: Kit, spec: NonNullable<RackUnit["sockets"]>, x: number, y: number, from: number, pitch: number, facing: 1 | -1) {
  for (let index = 0; index < spec.count; index++) {
    const z = from - index * pitch;
    if (spec.type === "Schuko") {
      kit.cyl(M.plastic("#2b3034"), 20, 4, [x + facing * 1.5, y, z], "x", 36);
      kit.cyl(M.plastic("#0d0f11"), 17.6, 1, [x + facing * 3.4, y, z], "x", 36);
      for (const side of [-1, 1]) {
        kit.cyl(M.metal("#c9a45c", 0.3), 2.6, 0.8, [x + facing * 4, y, z + side * 9.5], "x", 14);
        kit.box(M.metal("#b5bcc1", 0.3), [1.4, 3, 5], [x + facing * 4, y + side * 15.4, z], 0.5);
      }
    } else {
      kit.box(M.plastic("#2b3034"), [3, 25, 30], [x + facing * 1, y, z], 1.6);
      kit.box(M.plastic("#050607"), [0.8, 17, 24], [x + facing * 2.5, y, z], 2);
      for (const side of [-1, 0, 1]) kit.box(M.metal("#b5bcc1", 0.3), [0.6, 5, 1.8], [x + facing * 3, y + (side ? -2 : 3), z + side * 7]);
    }
  }
}

/** Wo ein Patchkabel steckt, gemessen von der Mitte der Frontplatte. */
export function portOf(spec: Pick<UnitSpec, "type" | "sfp">, index: number): V3 {
  if (spec.type === "patch") return [4, -4, 199 - index * 17.3];
  const column = Math.floor(index / 2);
  return [4, (index % 2 ? -1 : 1) * 7.2 - 1, -BODY / 2 + 10 + sfpWidth(spec.sfp ?? 0) + 6.95 + column * 13.9 + Math.floor(column / 6) * 4.5];
}

export function drawPatch(kit: Kit, from: V3, to: V3, color: string) {
  const reach = 26 + Math.min(34, Math.abs(from[1] - to[1]) * 0.3 + Math.abs(from[2] - to[2]) * 0.1);
  for (const [x, y, z] of [from, to]) kit.box(M.plastic(color), [15, 8, 10], [x + 5, y, z], 1.2);
  const middle: V3 = [from[0] + reach, (from[1] + to[1]) / 2 - 6, (from[2] + to[2]) / 2];
  kit.path(M.plastic(color), [[from[0] + 10, from[1], from[2]], [from[0] + reach * 0.7, from[1] - 2, from[2]], middle, [to[0] + reach * 0.7, to[1] + 2, to[2]], [to[0] + 10, to[1], to[2]]], 2.6, 20, 8);
}

/** Netzkabel hinten: vom Gerät nach außen und an der Leiste entlang. */
export function drawPower(kit: Kit, from: V3, to: V3, color: string) {
  const cord = M.plastic(color);
  for (const [x, y, z] of [from, to]) kit.box(cord, [26, 15, 21], [x - 12, y, z], 3);
  const behind = Math.min(from[0], to[0]) - 46;
  kit.path(cord, [[from[0] - 24, from[1], from[2]], [(from[0] + behind) / 2 - 20, from[1] - 10, from[2] + (to[2] - from[2]) * 0.25], [behind, from[1] + (to[1] - from[1]) * 0.35 - 8, to[2] - Math.sign(to[2]) * 26], [behind, to[1] - 4, to[2] - Math.sign(to[2]) * 8], [to[0] - 24, to[1], to[2]]], 4, 22, 8);
}

/** Mitten der Buchsen auf einer senkrechten Leiste, gemessen von ihrer Mitte. Große Buchsen sitzen zwischen den kleinen. */
export function stripSpots({ long, sockets: spec }: { long: number; sockets: NonNullable<RackUnit["sockets"]> }) {
  const { count, type, c19 = 0 } = spec;
  const width = { small: type === "Schuko" ? 46 : 31, big: 40 };
  const every = c19 ? Math.ceil(count / c19) : Infinity;
  const order = Array.from({ length: count }, (_, index) => [...((index + 1) % every === 0 || (c19 && index === count - 1 && count % every) ? [{ big: false }, { big: true }] : [{ big: false }])]).flat();
  const length = order.reduce((sum, { big }) => sum + (big ? width.big : width.small), 0);
  const gap = Math.min(8, (long - 110 - length) / order.length);
  let at = (length + gap * order.length) / 2 - 18;
  return order.map(({ big }) => {
    const own = (big ? width.big : width.small) + gap;
    at -= own;
    return { big, at: at + own / 2 };
  });
}

/** Rückseite: Blech, Lüfter, Anschlüsse und Netzteile. */
function back(kit: Kit, { type, u, depth, cords, paint }: UnitSpec, h: number) {
  const side = BODY / 2;
  const wall = -depth - 1;
  const steel = type === "server" || type === "nas" || type === "ups";
  if (steel) kit.box(M.metal("#767f85", 0.55), [1.5, h - 3, BODY - 4], [wall, 0, 0], 0.4);
  const dark = M.plastic("#0b0d0f");
  for (let index = 0; index < cords; index++) {
    const z = side - 34 - index * 62;
    if (type === "server") {
      kit.box(M.metal("#aab2b7", 0.4), [3, Math.min(h - 5, 40), 58], [wall - 1, 0, z], 1);
      kit.box(M.perforated("#23282d"), [0.6, Math.min(h - 12, 32), 24], [wall - 2.8, 0, z + 14]);
      kit.box(M.glow("#7fe08a", 1.4), [0.8, 2.4, 2.4], [wall - 2.8, 14, z - 22]);
    }
    kit.box(dark, [3, 21, 28], [wall - 1.6, 0, z - 13], 1.5);
  }
  if (!steel) {
    kit.cyl(M.metal(isLight(paint) ? "#8d969d" : "#59636a", 0.4), 3, 1.5, [wall + 0.4, 0, side - 96], "x", 16);
    return;
  }
  // Gerade so große Lüfter, wie die Bauhöhe zulässt. Server blasen durch Schlitze über den Steckkarten.
  const size = u === 1 ? 36 : 74;
  const fans = type === "server" ? 0 : type === "ups" ? 1 : 2;
  for (let index = 0; index < fans; index++) {
    const z = type === "ups" ? -side + 54 : 46 - index * (size + 18);
    kit.cyl(dark, size / 2, 1.6, [wall - 0.3, 0, z], "x", 40);
    for (const ring of [0.92, 0.66, 0.4]) kit.tube(M.metal("#b5bcc1", 0.35), (size / 2) * ring, (size / 2) * ring - 1.2, 1.4, [wall - 1.6, 0, z], "x", 40);
    kit.cyl(M.metal("#b5bcc1", 0.35), size * 0.12, 1.4, [wall - 1.6, 0, z], "x", 20);
  }
  if (type === "ups") return;
  const low = u === 1 ? -6 : -h / 2 + 15;
  for (let index = 0; index < 4; index++) {
    kit.box(M.metal("#c0c7cb", 0.35), [1.4, 12.5, 14.5], [wall - 0.6, low, -side + 70 + index * 18], 0.4);
    kit.box(dark, [0.8, 9, 11.6], [wall - 1.4, low, -side + 70 + index * 18]);
  }
  for (let index = 0; index < 2; index++) kit.box(M.plastic("#2c6fd1"), [1.6, 5.5, 13], [wall - 0.8, low - 3 + index * 8, -side + 48], 0.4);
  if (type === "server") {
    for (let index = 0; index < 3; index++) {
      if (u > 1) kit.box(M.perforated("#23282d"), [0.6, 24, 96], [wall - 1, h / 2 - 20, -side + 70 + index * 108]);
      else kit.box(M.perforated("#23282d"), [0.6, 26, 40], [wall - 1, 2, -side + 170 + index * 48]);
    }
  }
}

/** Lüfter liegend nebeneinander, sie blasen nach oben. */
function fanBed(kit: Kit, count: number, size: number, columns: number, x: number, y: number) {
  const rows = Math.ceil(count / columns);
  const steel = M.metal("#b5bcc1", 0.35);
  for (let index = 0; index < count; index++) {
    const spot: V3 = [x - (Math.floor(index / columns) - (rows - 1) / 2) * (size + 10), y, ((index % columns) - (columns - 1) / 2) * (size + 14)];
    kit.at(spot, [Math.PI / 2, 0, 0], () => drawFan(kit, { kind: "fan", look: "server", size, depth: 25, rpm: 2300 }));
    for (const ring of [0.9, 0.66, 0.42, 0.2]) kit.tube(steel, (size / 2) * ring, (size / 2) * ring - 1.3, 1.3, [spot[0], y + 15, spot[2]], "y", 40);
    for (const turn of [0, Math.PI / 2]) kit.box(steel, [size * 0.94, 1.2, 1.6], [spot[0], y + 14.4, spot[2]], 0, [0, turn + Math.PI / 4, 0]);
  }
}

/** Dachlüfter: flache Wanne mit Lüftern, dazu Schalter und Thermostat an der Vorderkante. */
function drawRoof(kit: Kit, { fans = 2, paint, brand }: UnitSpec) {
  const columns = fans > 4 ? 3 : 2;
  const [deep, wide] = [Math.ceil(fans / columns) * 130 + 34, columns * 134 + 52];
  const sheet = M.paint(paint);
  const top = roundedRect(deep, wide, 5);
  for (let index = 0; index < fans; index++) slot(top, ((Math.floor(index / columns)) - (Math.ceil(fans / columns) - 1) / 2) * 130, ((index % columns) - (columns - 1) / 2) * 134, 116, 116);
  kit.plate(sheet, top, 2, [0, 31, 0], [-Math.PI / 2, 0, 0], 0.4);
  for (const side of [-1, 1]) {
    kit.box(sheet, [deep, 32, 2], [0, 16, side * (wide / 2 - 1)], 0.6);
    kit.box(sheet, [2, 32, wide], [side * (deep / 2 - 1), 16, 0], 0.6);
  }
  fanBed(kit, fans, 120, columns, 0, 18);
  kit.box(M.plastic("#0d0f11"), [2, 18, 26], [deep / 2 + 1, 17, -wide / 2 + 40], 1);
  kit.box(M.glow("#7fe08a", 1.2), [1.4, 8, 10], [deep / 2 + 2.2, 17, -wide / 2 + 40], 0.8);
  kit.cyl(M.plastic("#d9dddd"), 9, 5, [deep / 2 + 2, 17, -wide / 2 + 76], "x", 24);
  kit.print(lettering(brand, isLight(paint) ? "#3b444a" : "#b8c0c5", { ratio: 5, weight: 700 }), 50, 10, [deep / 2 + 0.4, 17, wide / 2 - 44], FRONT);
}

export function drawUnit(kit: Kit, spec: UnitSpec) {
  const { type, u, depth, paint, brand, label } = spec;
  if (spec.roof) return drawRoof(kit, spec);
  const h = u * HE - 1;
  const sheet = M.paint(paint);
  const ink = isLight(paint) ? "#3b444a" : "#b8c0c5";
  const screws = (inset = 6.3) => {
    for (const side of [-1, 1]) for (const y of u === 1 ? [-15.9, 15.9] : [-h / 2 + inset, h / 2 - inset]) {
      kit.cyl(M.metal("#aab2b7", 0.32), 4.4, 2, [3.2, y, side * HOLE_Z], "x", 18);
      kit.box(M.plastic("#15181b"), [0.4, 1, 5], [4.3, y, side * HOLE_Z]);
    }
  };

  if (!u) {
    // Liegt entlang z, die Buchsen zeigen nach +x. Im Rack steht sie hochkant.
    const long = spec.long!;
    const wide = depth > 58 ? 45 : 52;
    kit.box(M.brushed("#24292d"), [depth - 6, wide, long], [-depth / 2 + 1, 0, 0], 3);
    for (const { big, at } of stripSpots({ long, sockets: spec.sockets! })) {
      if (!big) { sockets(kit, { ...spec.sockets!, count: 1 }, -1.6, 0, at, 0, 1); continue; }
      kit.box(M.plastic("#3a4248"), [3, 30, 37], [-0.6, 0, at], 1.6);
      kit.box(M.plastic("#050607"), [0.8, 23, 31], [0.9, 0, at], 2);
      for (const side of [-1, 0, 1]) kit.box(M.metal("#b5bcc1", 0.3), [0.6, 2, 7], [1.4, side * 6, at + (side ? -3 : 4)]);
    }
    for (const side of [-1, 1]) {
      kit.box(M.plastic("#0f1113"), [depth - 4, wide + 1.5, 10], [-depth / 2 + 1, 0, side * (long / 2 - 5)], 2);
      kit.box(M.metal("#aab2b7", 0.35), [2.5, 18, 26], [-depth + 2, 0, side * (long / 2 + 10)], 1);
    }
    kit.print(lettering(brand, "#d5dade", { ratio: 5, weight: 700 }), 34, 7, [-1.4, 0, long / 2 - 32], FRONT);
    kit.path(M.rubber(), [[-depth / 2, 0, -long / 2], [-depth / 2, 0, -long / 2 - 30], [-depth / 2 - 14, -6, -long / 2 - 62]], 5.5, 12, 10);
    return;
  }

  if (type === "shelf") {
    kit.box(sheet, [2.5, 24, PLATE], [1.25, -h / 2 + 12, 0], 0.8);
    for (const side of [-1, 1]) {
      kit.box(sheet, [2.5, h, 22], [1.25, 0, side * 230], 0.8);
      kit.plate(sheet, new THREE.Shape([[0, -h / 2], [0, h / 2], [-depth, -h / 2 + 18], [-depth, -h / 2]].map(([x, y]) => new THREE.Vector2(x, y))), 2, [0, 0, side * 219 - 1]);
    }
    const plate = roundedRect(depth, BODY, 2);
    for (let row = 0; row < 7; row++) for (const z of [-0.36, -0.12, 0.12, 0.36]) slot(plate, (row / 6 - 0.5) * (depth - 60), z * BODY, 14, BODY * 0.19);
    kit.plate(sheet, plate, 2, [-depth / 2, -h / 2, 0], [-Math.PI / 2, 0, 0]);
    return screws();
  }

  const face = roundedRect(PLATE, h, 2);
  if (spec.brush) slot(face, 0, 0, 396, 22);
  if (spec.vented) for (let index = 0; index < 22; index++) slot(face, (index - 10.5) * 19, 0, 9, h - 16);
  kit.plate(sheet, face, 2.5, [0, 0, 0], FRONT, 0.5);
  screws();
  if (type === "panel") {
    for (let index = 0; index < (spec.rings ?? 0); index++) {
      const z = (index - (spec.rings! - 1) / 2) * (400 / spec.rings!);
      const tall = u > 1 ? 80 : 38;
      const ring = roundedRect(64, tall, 8);
      ring.holes.push(new THREE.Path(roundedRect(58, tall - 6, 6).getPoints(6).reverse()));
      kit.plate(M.plastic("#15181b"), ring, u > 1 ? 14 : 20, [34, 0, z - 8]);
    }
    if (spec.brush) for (let index = 0; index < 130; index++) kit.box(M.rubber(), [3, 23, 1.8], [-1 - (index % 3), 0, -195 + index * 3], 0, [((index % 5) - 2) * 0.03, 0, 0]);
    return;
  }
  if (type === "fan") {
    // Einschub mit liegenden Lüftern, vorn Schalter und Temperaturanzeige.
    const count = spec.fans ?? 2;
    const plate = roundedRect(depth, BODY, 2);
    const columns = Math.min(3, count), rows = Math.ceil(count / columns);
    const x = -Math.max(rows * 65 + 12, depth * 0.5);
    for (let index = 0; index < count; index++) slot(plate, x + depth / 2 - (Math.floor(index / columns) - (rows - 1) / 2) * 130, ((index % columns) - (columns - 1) / 2) * 134, 114, 114);
    kit.plate(sheet, plate, 2, [-depth / 2, 8, 0], [-Math.PI / 2, 0, 0], 0.4);
    for (const side of [-1, 1]) kit.box(sheet, [depth, 34, 2], [-depth / 2, -5, side * (BODY / 2 - 1)], 0.6);
    fanBed(kit, count, 120, columns, x, -5);
    kit.box(M.gloss("#050607"), [1.4, 20, 46], [2.8, 0, 168], 1.4);
    kit.print(lettering("24 °C", "#7fe08a", { ratio: 3 }), 33, 11, [3.7, 0, 168], FRONT);
    for (const step of [0, 1]) kit.cyl(M.plastic("#3a4248"), 4.6, 2, [3.4, 0, 128 - step * 16], "x", 20);
    return kit.print(lettering(brand, ink, { ratio: 6, weight: 700 }), 54, 9, [2.8, 0, -168], FRONT);
  }
  if (type === "console") {
    // Eingeschoben: flache Schublade, der Bildschirm liegt zugeklappt über der Tastatur.
    kit.box(sheet, [depth, 6, BODY], [-depth / 2, -h / 2 + 5, 0], 1);
    kit.box(M.gloss("#0a0c0e"), [400, 14, BODY - 14], [-214, 6, 0], 3);
    kit.box(M.plastic("#24292d"), [180, 9, BODY - 40], [-110, -9, 0], 2);
    for (const side of [-1, 1]) {
      kit.box(M.metal("#8f989e", 0.4), [depth, 30, 3], [-depth / 2, 0, side * (BODY / 2 + 1)], 0.6);
      kit.box(M.plastic("#3a4248"), [8, 18, 46], [6, 0, side * 190], 3);
    }
    kit.box(M.plastic("#15181b"), [16, 12, 190], [9, 0, 0], 4);
    for (const [index, color] of ["#7fe08a", "#6fb7ff"].entries()) kit.box(M.glow(color, 1.4), [0.8, 2.4, 7], [3, 8, 130 - index * 14]);
    return kit.print(lettering(brand, ink, { ratio: 6, weight: 700 }), 54, 9, [2.8, 0, -140], FRONT);
  }
  if (type === "pdu") {
    kit.box(M.brushed("#3a4045"), [depth, h - 1, BODY], [-depth / 2 + 2.6, 0, 0], 1.2);
    const pitch = spec.sockets!.type === "Schuko" ? 46 : 35;
    sockets(kit, spec.sockets!, 2.6, 0, ((spec.sockets!.count - 1) / 2) * pitch - 16, pitch, 1);
    kit.box(M.plastic("#101214"), [3, 26, 18], [3.6, 0, 203], 1.4);
    kit.box(M.glow("#ff5a48", 1), [2, 20, 12], [4.8, 0, 203], 1);
    return;
  }

  const side = BODY / 2;
  if (type === "patch") {
    kit.box(sheet, [depth * 0.5, 2, BODY], [-depth * 0.25, -h / 2 + 2, 0], 0.4);
    for (let index = 0; index < (spec.rj45 ?? 0); index++) {
      const z = 199 - index * 17.3;
      kit.box(M.plastic("#16191c"), [20, 19, 15], [-6, -3, z], 0.8);
      kit.box(M.plastic("#050607"), [0.6, 9.5, 11.8], [4.2, -4, z]);
      kit.box(M.metal("#c9a45c", 0.35), [0.7, 1.2, 8.5], [4.3, -0.6, z]);
    }
    kit.box(M.plastic("#e8eae8"), [0.6, 6.5, 414], [2.8, 14, 0]);
    return kit.print(decal("patch-24", 1656, 26, (context, w, height) => {
      context.fillStyle = "#23282d";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = '600 20px Outfit, "Segoe UI", system-ui, sans-serif';
      for (let index = 0; index < 24; index++) context.fillText(String(index + 1), ((index * 17.3 + 8) / 414) * w, height / 2 + 1);
    }), 414, 6.5, [3.3, 14, 0], FRONT);
  }

  // Gehäuse dahinter, seitlich und oben belüftet.
  kit.box(sheet, [depth, h - 1.5, BODY], [-depth / 2, 0, 0], 1);
  const slits = Math.min(16, Math.floor(depth / 18));
  for (const wall of [-1, 1]) for (let index = 0; index < slits; index++) kit.box(M.plastic("#07080a"), [4, h - 18, 0.5], [-34 - index * 9, 0, wall * (side + 0.1)]);
  back(kit, spec, h);

  if (type === "ups") {
    const slats = Math.floor((h - 14) / 7);
    kit.box(M.plastic("#0f1113"), [10, h - 3, BODY - 6], [6, 0, 0], 3);
    for (let index = 0; index < slats; index++) kit.box(M.plastic("#272c30"), [2, 3, 250], [11.2, (index - (slats - 1) / 2) * 7, -70], 0.8);
    kit.box(M.gloss("#050607"), [1.4, Math.min(h - 10, 56), 96], [11.4, 0, 132], 2);
    kit.box(M.glow("#9fd8ff", 0.9), [0.6, Math.min(h - 22, 30), 56], [12.3, u > 1 ? 6 : 0, 140], 1);
    kit.print(lettering("100 %", "#0b2230", { ratio: 3 }), 42, 14, [12.8, u > 1 ? 6 : 0, 140], FRONT);
    for (const step of [-1, 0, 1]) kit.cyl(M.plastic("#3a4248"), 4, 1.4, [12.4, u > 1 ? -19 : step * 10, u > 1 ? 140 + step * 16 : 98], "x", 18);
    kit.print(lettering(brand, "#d5dade", { ratio: 4, weight: 700 }), 44, 11, [11.2, 0, 196], [0, Math.PI / 2, Math.PI / 2]);
    sockets(kit, spec.sockets!, -depth - 1.4, u > 1 ? 14 : 0, 176, 34, -1);
    if (u > 1) kit.box(M.plastic("#0b0d0f"), [3, 21, 28], [-depth - 2.6, -20, 176], 1.5);
    return;
  }

  if (type === "server" || type === "nas") {
    if (type === "server") {
      for (const wall of [-1, 1]) kit.box(M.plastic("#24292d"), [26, h - 2, 26], [12, 0, wall * 227], 3);
      kit.cyl(M.glow("#7fe08a", 1.5), 4.5, 1.2, [25.4, h / 2 - 12, 227], "x", 20);
      trays(kit, spec.bays ?? 8, h, 212, -212);
      kit.print(lettering(brand, "#c8ced2", { ratio: 4, weight: 700 }), 18, 4.5, [25.4, -h / 2 + 8, -227], FRONT);
    } else {
      // Bedienfeld links, daneben die Einschübe.
      kit.box(M.plastic(isLight(paint) ? "#aab1b6" : "#101315"), [5, h - 3, 30], [3, 0, 202], 1);
      kit.cyl(M.metal("#8f989e", 0.3), 4.6, 2, [6, h / 2 - 13, 202], "x", 20);
      for (const [index, color] of ["#6fb7ff", "#7fe08a", "#7fe08a"].entries()) kit.box(M.glow(color, 1.5), [0.8, 2, 4], [5.8, h / 2 - 22 - index * 5, 202]);
      trays(kit, spec.bays ?? 4, h, 184, -214);
      kit.print(lettering(brand, ink, { ratio: 5, weight: 600 }), 22, 4.4, [5.8, -h / 2 + 6, 202], FRONT);
    }
    return;
  }

  // Switch und Gateway: Anzeige links, Buchsen rechts.
  let edge = jacks(kit, spec.sfp ?? 0, -side + 10, "sfp", h, label);
  edge = jacks(kit, spec.rj45 ?? 0, edge, "rj45", h, label);
  if (type === "gateway") for (let index = 0; index < (spec.bays ?? 0); index++) tray(kit, 104, 27, -1, edge + 58 + index * 106, true);
  if (brand === "Ubiquiti") {
    kit.box(M.gloss("#07090b"), [1.2, 27, 27], [2.8, 0, 196], 3);
    kit.box(M.glow("#4c8dff", 1.1), [0.4, 13, 13], [3.5, 0, 196], 3);
  } else {
    kit.print(lettering(brand, ink, { ratio: 5, weight: 700 }), 46, 9, [2.8, 8, 184], FRONT);
    kit.print(lettering(label, ink, { ratio: 12, weight: 500 }), 60, 5, [2.8, -5, 178], FRONT);
  }
}
