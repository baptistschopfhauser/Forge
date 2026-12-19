import * as THREE from "three";
import { hole, type Kit, lettering, M, random, roundedRect, slot, type V3 } from "./kit";

export type CaseShape = "tower" | "dual" | "sandwich" | "console" | "column" | "open" | "nas" | "bench" | "rack";
export type CaseFront = "mesh" | "wood" | "solid" | "bays" | "glass" | "none";
export type CasePiece = "body" | "front" | "top" | "window" | "back";

export type CaseSpec = {
  kind: "case";
  piece: CasePiece;
  shape: CaseShape;
  /** Tiefe, Höhe, Breite. Die Front zeigt nach +x, das Fenster nach +z. */
  outer: V3;
  front: CaseFront;
  paint: string;
  wood: boolean;
  usbC: boolean;
  name: string;
  /** Steht das Board senkrecht, zeigt die Rückwand passende Ausschnitte. */
  board?: { top: number; z: number; depth: number; height: number; slots: number; covered: number };
  psu?: { y: number; z: number; h: number; w: number; l: number };
  /** Höhe der Netzteilabdeckung über dem Boden. */
  shroud?: number;
  /** Wo die Abdeckung vor einem Laufwerkskäfig endet. */
  shroudTo?: number;
  /** Mitte des Käfigs unter der Abdeckung, dort ist sie ausgeschnitten. */
  cageX?: number;
  /** Höhe des Zwischenbodens über den Laufwerken. */
  shelf?: number;
  /** Feste Seitenwand statt Glas, nur für die Außenansicht. */
  closed?: boolean;
  bays?: { columns: number; rows: number; cell: [number, number]; base: number; z?: number; standing: boolean; used: number };
};

export const FOOT = 12;
/** So tief sitzt der Rahmen hinter der Frontblende. */
export const FRONT_DEPTH = 38;
/** Flache Bauformen haben nur eine Blende statt einer Front mit Lüftern und Filter. */
const frontDepth = ({ shape }: CaseSpec) => (shape === "rack" || shape === "nas" || shape === "console" ? 8 : FRONT_DEPTH);

const light = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55;
const TURN_X: V3 = [0, -Math.PI / 2, 0];

/** Blech mit Lochfeld: Rahmen außen, gelochte Fläche innen. Liegt in der xy-Ebene. */
function grille(kit: Kit, paint: string, w: number, h: number, pos: V3, rot: V3, rim = 8, radius = 4, mesh = paint) {
  const frame = roundedRect(w, h, radius);
  frame.holes.push(new THREE.Path(roundedRect(w - rim * 2, h - rim * 2, Math.max(1, radius - 1)).getPoints(6).reverse()));
  kit.at(pos, rot, () => {
    kit.plate(M.paint(paint), frame, 3, [0, 0, -3], [0, 0, 0], 0.6);
    kit.add(M.perforated(mesh), new THREE.PlaneGeometry(w - rim * 2 + 1, h - rim * 2 + 1), [0, 0, -1.6]);
  });
}

function rearPanel(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const height = H - FOOT;
  const mid = FOOT / 2;
  const panel = roundedRect(W - 2, height, 3);
  const x = -D / 2 + 1.4;
  const { board, psu } = spec;
  if (board) {
    const cover = Math.min(100, W / 2 - 6 - (board.z + 8));
    const coverZ = board.z + 8 + cover / 2;
    const ioY = board.top - 84 - mid;
    slot(panel, board.z + 21, ioY, 46, 160);
    for (let index = 0; index < board.slots; index++) slot(panel, coverZ, board.top - 170 - index * 20.32 - mid, cover, 13);
    for (let index = 0; index < board.slots; index++) {
      if (index >= board.covered) kit.box(M.perforated("#3a4046"), [0.6, 13, cover], [x - 0.4, board.top - 170 - index * 20.32, coverZ]);
    }
    kit.box(M.metal("#8c949a", 0.4), [0.8, 158, 44], [x + 0.6, board.top - 84, board.z + 21]);
    const fanZ = Math.min(board.z + 106, W / 2 - 66);
    const fanY = board.top - 74;
    if (fanZ - 46 > board.z + 10 && fanY + 60 < H / 2) {
      hole(panel, fanZ + 2, fanY - mid, 54);
      kit.add(M.perforated(spec.paint), new THREE.CircleGeometry(55, 40), [x - 0.6, fanY, fanZ + 2], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
    }
  }
  if (psu) slot(panel, psu.z, psu.y - mid, psu.w - 8, psu.h - 8);
  kit.plate(M.paint(spec.paint), panel, 1.4, [x, mid, 0], TURN_X);
}

/** Knöpfe und Buchsen an der Vorderkante, Schrift nach oben. */
function frontIo(kit: Kit, spec: CaseSpec, pos: V3, rot: V3) {
  kit.at(pos, rot, () => {
    kit.box(M.plastic("#0c0e10"), [18, 2, 96], [0, 0, 0], 0.8);
    kit.cyl(M.metal("#7e878d", 0.3), 6, 2.4, [0, 0.8, -36], "y", 28);
    kit.cyl(M.glow("#dfe9e4", 1.2), 1.4, 2.6, [0, 0.9, -36], "y", 12);
    for (const z of [-16, 4]) kit.box(M.plastic("#2c69b8"), [6, 1, 13], [0, 0.9, z]);
    if (spec.usbC) kit.box(M.metal("#3e464c"), [3.2, 1, 9], [0, 0.9, 20], 0.4);
    kit.cyl(M.plastic("#020303"), 2, 1, [0, 0.9, 36], "y", 16);
  });
}

function drawFront(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const height = H - FOOT;
  const y = FOOT / 2;
  const face: V3 = [0, Math.PI / 2, 0];
  const paint = M.paint(spec.paint);
  const text = light(spec.paint) ? "#4a5258" : "#8d969c";
  const deep = frontDepth(spec);
  if (spec.shape === "rack") for (const side of [-1, 1]) {
    kit.box(paint, [3, height, 24], [D / 2 - 1.5, y, side * (W / 2 + 10)], 0.8);
    kit.path(M.metal("#8f989e", 0.35), [[D / 2, -H * 0.28, side * (W / 2 + 12)], [D / 2 + 26, -H * 0.24, side * (W / 2 + 12)], [D / 2 + 26, H * 0.24, side * (W / 2 + 12)], [D / 2, H * 0.28, side * (W / 2 + 12)]], 4);
  }
  if (spec.front === "glass") {
    kit.box(M.glass(), [4, height - 4, W - 4], [D / 2 - 2, y, 0], 1);
    kit.box(paint, [8, 10, W], [D / 2 - 4, -H / 2 + FOOT + 5, 0], 1);
    return;
  }
  if (spec.bays) {
    const { columns, rows, cell, base, z = 0, standing, used } = spec.bays;
    kit.box(paint, [3, height, W], [D / 2 - deep, y, 0], 1);
    for (let index = 0; index < columns * rows; index++) {
      const px = z + ((index % columns) - (columns - 1) / 2) * cell[0];
      const py = base + (Math.floor(index / columns) + 0.5) * cell[1];
      const [w, h] = [cell[0] - 2, cell[1] - 2];
      kit.box(M.plastic("#16191c"), [deep - 2, h, w], [D / 2 - deep / 2, py, px], 1.2);
      kit.box(M.perforated("#4a5258"), [0.4, standing ? h * 0.55 : h - 8, standing ? w - 8 : w * 0.55], [D / 2 - 0.8, standing ? py - h * 0.12 : py, standing ? px : px - w * 0.12]);
      kit.box(M.metal("#8f989e", 0.35), standing ? [3, 10, w - 8] : [3, h - 8, 9], standing ? [D / 2, py + h * 0.38, px] : [D / 2, py, px + w * 0.4], 1);
      // Stehende Einschübe füllen sich von der Fensterseite her.
      const order = standing ? index - (index % columns) + columns - 1 - (index % columns) : index;
      kit.box(M.glow(order < used ? "#7fe08a" : "#2b3136", order < used ? 1.6 : 0.1), [0.8, 2, 2], standing ? [D / 2 - 0.6, py - h / 2 + 7, px] : [D / 2 - 0.6, py + h * 0.2, px - w * 0.44]);
    }
    const above = base + rows * cell[1];
    for (const side of [-1, 1]) {
      const cheek = W / 2 - side * z - (columns * cell[0]) / 2;
      if (cheek > 8 && spec.shape !== "rack") kit.box(paint, [deep, above + H / 2 - FOOT, cheek], [D / 2 - deep / 2, (above - H / 2 + FOOT) / 2, side * (W / 2 - cheek / 2)], 1.2);
    }
    const below = base + H / 2 - FOOT;
    if (below > 30) grille(kit, spec.paint, columns * cell[0], below - 2, [D / 2, base - below / 2, z], face);
    const free = H / 2 - above - 4;
    if (free > 24) {
      if (spec.wood) for (let index = 0; index < Math.floor((W - 8) / 12); index++) kit.box(M.wood(), [9, free - 4, 9], [D / 2 - 4, above + free / 2 + 1, -W / 2 + 10 + index * 12], 1.6);
      else grille(kit, spec.paint, W - 4, free - 2, [D / 2, above + free / 2 + 2, 0], face);
    }
    return;
  }
  if (spec.front === "wood") {
    // Senkrechte Eichenlamellen vor dem Luftgitter.
    grille(kit, spec.paint, W, height, [D / 2 - 10, y, 0], face, 6, 3);
    const count = Math.floor((W - 20) / 14);
    for (let index = 0; index < count; index++) kit.box(M.wood(), [12, height - 8, 8.6], [D / 2 - 6, y, (index - (count - 1) / 2) * 14], 1.8);
    for (const side of [-1, 1]) kit.box(paint, [deep, height, 5], [D / 2 - deep / 2, y, side * (W / 2 - 2.5)], 1.4);
    kit.box(M.metal("#b08d57", 0.3), [1, 5, 26], [D / 2 + 0.2, -H / 2 + FOOT + 14, W * 0.28], 0.4);
    return;
  }
  for (const side of [-1, 1]) kit.box(paint, [deep, height, 4], [D / 2 - deep / 2, y, side * (W / 2 - 2)], 1.2);
  for (const side of [-1, 1]) kit.box(paint, [deep, 4, W - 4], [D / 2 - deep / 2, y + side * (height / 2 - 2), 0], 1.2);
  if (spec.front === "solid") {
    kit.plate(paint, roundedRect(W, height, 6), 4, [D / 2 - 4, y, 0], face, 1.4);
    if (spec.wood) kit.box(M.wood(), [5, 16, W - 1], [D / 2 - 2, -H / 2 + FOOT + height * 0.24, 0], 1.4);
    else for (const side of [-1, 1]) kit.box(M.perforated("#101214"), [12, height - 30, 0.6], [D / 2 - 14, y, side * (W / 2 + 0.2)]);
  } else {
    grille(kit, spec.paint, W, height, [D / 2, y, 0], face, 9, 5, light(spec.paint) ? spec.paint : "#59636a");
    kit.box(M.filter(), [0.6, height - 16, W - 16], [D / 2 - 7, y, 0]);
  }
  if (spec.shape === "console") {
    // Wohnzimmergehäuse: Blende in zwei Feldern, Tasten und Buchsen an der Vorderseite.
    kit.box(M.plastic("#050607"), [0.6, 1.2, W - 24], [D / 2 + 0.1, y + height * 0.16, 0]);
    frontIo(kit, spec, [D / 2 + 0.2, y - height * 0.2, W / 2 - 74], [0, 0, -Math.PI / 2]);
  }
  if (height > 200) kit.print(lettering(spec.name, text, { ratio: 8, weight: 600 }), 56, 7, [D / 2 + 0.2, -H / 2 + FOOT + 5, 0], face);
}

function drawTop(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const paint = M.paint(spec.paint);
  if (spec.shape === "rack" || spec.shape === "console") {
    // Beim Blick ins Innere liegt hier stattdessen eine Glasplatte, siehe drawWindow.
    if (!spec.closed) return;
    kit.box(paint, [D, 2, W], [0, H / 2 - 1, 0], 0.8);
    if (spec.shape === "console") grille(kit, spec.paint, D * 0.42, W * 0.36, [-D * 0.2, H / 2 + 0.6, W * 0.22], [-Math.PI / 2, 0, 0]);
    return;
  }
  const depth = D - (spec.front === "glass" ? 8 : frontDepth(spec));
  const x = -D / 2 + depth / 2;
  grille(kit, spec.paint, depth, W, [x, H / 2, 0], [-Math.PI / 2, 0, 0], 14, 4);
  kit.box(paint, [D - depth, 3, W], [D / 2 - (D - depth) / 2, H / 2 - 1.5, 0], 1);
  frontIo(kit, spec, [spec.front === "glass" ? D / 2 - 44 : D / 2 - 14, H / 2 + (spec.front === "glass" ? 0.2 : 0.4), spec.shape === "dual" ? -W * 0.18 : W * 0.08], [0, 0, 0]);
}

function drawBody(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const floor = -H / 2 + FOOT;
  const paint = M.paint(spec.paint);
  const deep = frontDepth(spec);
  const inner = D / 2 - deep;

  if (spec.shape === "bench" || spec.shape === "open") {
    const z = (spec.board?.z ?? -W / 2 + 20) - 9;
    const plate = roundedRect(D, H - FOOT, 10);
    if (spec.board) for (const py of [0.2, -0.05, -0.3]) slot(plate, Math.min(D / 2 - 16, -D / 2 + spec.board.depth + 30), H * py, 14, 60);
    kit.plate(paint, plate, 3, [0, FOOT / 2, z - 3], [0, 0, 0], 0.8);
    for (const side of [-1, 1]) {
      kit.box(M.paint("#22272b"), [26, FOOT, W], [side * D * 0.36, -H / 2 + FOOT / 2, 0], 3);
      kit.box(paint, [8, 60, 8], [side * D * 0.36, floor + 28, z - 8], 1.6);
    }
    if (spec.board) standoffs(kit, spec);
    return;
  }

  kit.box(paint, [D - 4, 2, W - 2], [-2, floor + 1, 0], 0.6);
  if (spec.shape !== "rack") for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    kit.box(M.plastic("#15181b"), [46, FOOT - 3, 24], [sx * (D / 2 - 42), -H / 2 + FOOT / 2 + 1.5, sz * (W / 2 - 24)], 3);
    kit.box(M.rubber(), [34, 3, 16], [sx * (D / 2 - 42), -H / 2 + 1.5, sz * (W / 2 - 24)], 1);
  }
  rearPanel(kit, spec);

  if (spec.shape === "rack" || spec.shape === "console") {
    for (const side of [-1, 1]) kit.box(paint, [D - 2, H - FOOT, 1.4], [-1, FOOT / 2, side * (W / 2 - 0.7)], 0.4);
    return;
  }
  /* Rahmen */
  for (const side of [-1, 1]) {
    kit.box(paint, [D - deep, 10, 8], [-deep / 2, H / 2 - 6, side * (W / 2 - 5)], 1.4);
    if (spec.front !== "glass") kit.box(paint, [10, H - FOOT, 8], [inner - 5, FOOT / 2, side * (W / 2 - 5)], 1.4);
  }
  if (spec.shelf !== undefined) kit.box(paint, [D - deep - 4, 1.6, W - 12], [-deep / 2, spec.shelf, 0], 0.4);
  if (spec.shape === "sandwich") {
    kit.box(paint, [D - 10, H - FOOT - 8, 2.4], [-4, FOOT / 2, spec.board ? spec.board.z - 9 : 0], 1);
    return;
  }
  if (!spec.board) return;
  /* Trägerblech mit Kabeldurchlässen */
  const { board } = spec;
  const right = -D / 2 + 6 + board.depth;
  const width = inner + D / 2 - 6;
  const tray = roundedRect(width, H - FOOT - 8, 2);
  const centre = -D / 2 + 4 + width / 2;
  const cutX = Math.min(right + 24, inner - 14);
  const trayZ = board.z - 9;
  if (cutX - 12 > right) for (const part of [0.14, 0.5, 0.84]) {
    const py = board.top - board.height * part;
    slot(tray, cutX - centre, py - FOOT / 2, 16, 58);
    kit.box(M.rubber(), [20, 62, 1.4], [cutX, py, trayZ + 0.4], 0.6);
    kit.box(M.plastic("#000000"), [10, 52, 1.6], [cutX, py, trayZ + 0.6]);
  }
  kit.plate(paint, tray, 1.2, [centre, FOOT / 2, trayZ - 1.2]);
  standoffs(kit, spec);
  if (spec.shape === "dual") kit.box(paint, [2, H - FOOT - 10, trayZ + W / 2], [D / 2 - 14, FOOT / 2, (trayZ - W / 2) / 2], 0.6);
  if (!spec.shroud) return;
  /* Netzteilabdeckung */
  const top = floor + spec.shroud;
  const span = (spec.shroudTo ?? inner) + D / 2 - 8;
  const px = -D / 2 + 4 + span / 2;
  kit.box(paint, [span, 1.6, W - 8], [px, top, 0], 0.6);
  for (let index = 0; index < 9; index++) kit.box(M.plastic("#050607"), [span * 0.3, 0.4, 3], [px + span * 0.24, top + 0.9, W * 0.1 + index * 7 - 28], 0.2);
  const side = roundedRect(span, spec.shroud - 2, 2);
  if (spec.psu) slot(side, -span / 2 + spec.psu.l / 2 + 18, 0, spec.psu.l + 24, spec.shroud - 34);
  if (spec.cageX !== undefined) slot(side, spec.cageX - px, 0, 116, spec.shroud - 12);
  kit.plate(paint, side, 1.4, [px, floor + spec.shroud / 2, W / 2 - 9], [0, 0, 0]);
  // Der Schriftzug sitzt im freien Stück zwischen Netzteil und Käfig.
  const from = spec.psu ? -D / 2 + spec.psu.l + 50 : -D / 2 + 20;
  const to = spec.cageX !== undefined ? spec.cageX - 64 : px + span / 2 - 10;
  const wide = Math.min(88, to - from);
  if (wide > 40) kit.print(lettering(spec.name, light(spec.paint) ? "#4a5258" : "#788187", { ratio: 8, weight: 600 }), wide, wide / 8, [(from + to) / 2, floor + spec.shroud / 2, W / 2 - 7.4]);
}

function standoffs(kit: Kit, spec: CaseSpec) {
  const board = spec.board!;
  const left = -spec.outer[0] / 2 + 6;
  for (const x of [left + 6.5, left + board.depth - 6.5]) for (const y of [board.top - 10, board.top - board.height + 10]) {
    kit.cyl(M.metal("#b08d57", 0.4), 2.6, 7.4, [x, y, board.z - 5.4], "z", 6);
  }
}

function drawWindow(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  if (spec.shape === "rack" || spec.shape === "console") {
    if (!spec.closed) kit.box(M.glass(), [D - 4, 3, W - 4], [0, H / 2 - 1.5, 0], 1);
    return;
  }
  const depth = D - (spec.front === "glass" ? 6 : frontDepth(spec));
  const x = -D / 2 + depth / 2;
  const h = H - FOOT;
  if (spec.shape === "sandwich") {
    for (const side of [-1, 1]) grille(kit, spec.paint, depth, h, [x, FOOT / 2, side * (W / 2)], [0, side > 0 ? 0 : Math.PI, 0], 12, 5);
    return;
  }
  if (spec.closed) {
    kit.box(M.paint(spec.paint), [depth, h, 2], [x, FOOT / 2, W / 2 - 1], 0.8);
    return;
  }
  kit.box(M.glass(), [depth, h, 3.4], [x, FOOT / 2, W / 2 - 1.7], 1);
  // Schwarzer Keramikrand, wie er bei Glasseiten die Klebekante verdeckt.
  const rim = M.gloss("#08090a");
  for (const side of [-1, 1]) {
    kit.box(rim, [depth, 8, 0.5], [x, FOOT / 2 + side * (h / 2 - 4), W / 2 - 3.6]);
    kit.box(rim, [8, h, 0.5], [x + side * (depth / 2 - 4), FOOT / 2, W / 2 - 3.6]);
  }
}

/** Rückwand: verschlossen für die Außenansicht. */
function drawBack(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  if (spec.shape === "open" || spec.shape === "bench" || spec.shape === "sandwich" || spec.shape === "rack") return;
  const next = random(spec.name);
  const depth = D - (spec.front === "glass" ? 10 : frontDepth(spec));
  kit.box(M.paint(spec.paint), [depth, H - FOOT, 1.6], [-D / 2 + depth / 2, FOOT / 2, -W / 2 + 0.8], 0.6);
  if (spec.shape === "dual") kit.box(M.perforated(spec.paint), [depth * 0.34, (H - FOOT) * (0.5 + next() * 0.2), 0.6], [D * 0.2, 0, -W / 2 - 0.2]);
}

export function drawCase(kit: Kit, spec: CaseSpec) {
  if (spec.piece === "body") drawBody(kit, spec);
  else if (spec.shape === "open" || spec.shape === "bench") {
    if (spec.piece === "window" && spec.shape === "open") kit.box(M.glass(), [spec.outer[0] - 20, spec.outer[1] - 40, 4], [0, 10, spec.outer[2] / 2 - 3], 1);
  } else if (spec.piece === "front") drawFront(kit, spec);
  else if (spec.piece === "top") drawTop(kit, spec);
  else if (spec.piece === "window") drawWindow(kit, spec);
  else drawBack(kit, spec);
}

