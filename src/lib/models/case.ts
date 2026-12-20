import * as THREE from "three";
import { drawFace, drawFill, frameOf, isLight, meshTone, panelScreen, piercedTone } from "./case-fills";
import { type CaseLook, caseLook, type Inlet } from "./case-looks";
import { hole, type Kit, lettering, M, polygon, random, roundedRect, slot, type V3 } from "./kit";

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
  brand: string;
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
  /** Außenansicht ohne Bauteile: Türen sind zu, Blenden sitzen. */
  outside?: boolean;
  bays?: { columns: number; rows: number; cell: [number, number]; base: number; z?: number; standing: boolean; used: number };
};

export const FOOT = 12;
/** So tief sitzt der Rahmen hinter der Frontblende. */
export const FRONT_DEPTH = 38;
/** Flache Bauformen haben nur eine Blende statt einer Front mit Lüftern und Filter. */
const frontDepth = ({ shape }: CaseSpec) => (shape === "rack" || shape === "nas" || shape === "console" ? 8 : FRONT_DEPTH);

const SLOPE = Math.SQRT2;
const lookOf = (spec: CaseSpec) => caseLook(`${spec.brand} ${spec.name}`);

const CLOSED: CaseLook["face"][] = ["solid", "brushed", "door", "pane", "wood"];
/** Wo vorn Luft hineinkommt. Hinter einer Glasecke sitzen keine Lüfter, dort zieht sie nur unten herein. */
export function caseInlets(spec: CaseSpec): Inlet[] {
  const { air, face, zones } = lookOf(spec);
  if (air) return air;
  if (spec.front === "glass") return ["bottom"];
  return CLOSED.includes(face ?? (spec.front === "solid" && !zones ? "solid" : undefined)) ? ["sides"] : ["face"];
}
/** Luft kommt auch durch die Seitenwand, wie bei vielen kleinen Gehäusen. */
export const breathesSideways = (spec: CaseSpec) => !["glass", "window", "solid", "crease", undefined].includes(lookOf(spec).side);
/** Seitenwand aus Blech, Stoff oder Gitter. Glas und Fenster zeichnet `drawWindow`. */
const panelOf = ({ side }: CaseLook) => (side === "glass" || side === "window" ? undefined : side);

/** Breite des Streifens vor der zweiten Kammer. */
const stripWidth = (spec: CaseSpec, look: CaseLook) => (spec.front === "glass" && look.strip && spec.board ? Math.min(spec.outer[2] * 0.45, Math.max(16, spec.board.z - 9 + spec.outer[2] / 2)) : 0);

/** Ecken des Grundrisses: vorn am Fenster schräg oder rund, vorn an der zweiten Kammer schräg. */
function corners(spec: CaseSpec, look: CaseLook) {
  if (spec.front !== "glass") return { cut: 0, round: 0, back: 0 };
  return { cut: look.cut ?? 0, round: look.round ?? 0, back: look.strip === "slant" ? stripWidth(spec, look) : 0 };
}

/** Grundriss von oben, x nach vorn und y vom Fenster weg. */
function footprint(spec: CaseSpec, look: CaseLook, inset = 0) {
  const { cut, round, back } = corners(spec, look);
  const [x, y] = [spec.outer[0] / 2 - inset, spec.outer[2] / 2 - inset];
  const shape = new THREE.Shape().moveTo(-x, -y);
  if (round) {
    const r = Math.max(2, round - inset);
    shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  } else if (cut) shape.lineTo(x - cut + inset * 0.59, -y).lineTo(x, -y + cut - inset * 0.59);
  else shape.lineTo(x, -y);
  if (back) shape.lineTo(x, y - back + inset * 0.59).lineTo(x - back + inset * 0.59, y);
  else shape.lineTo(x, y);
  return shape.lineTo(-x, y);
}

/** Eine Wand entlang des Grundrisses, `from` schneidet die Front an der Seite der zweiten Kammer ab. */
function wall(kit: Kit, spec: CaseSpec, look: CaseLook, material: THREE.Material, part: "front" | "window" | "corner" | "slant", y: number, height: number, { thick = 3.4, from = 0 } = {}) {
  const [D, , W] = spec.outer;
  const { cut, round, back } = corners(spec, look);
  const corner = cut || round;
  if (part === "front") kit.box(material, [thick, height, W - corner - from], [D / 2 - thick / 2, y, (from - corner) / 2], 0.6);
  else if (part === "window") kit.box(material, [D - corner, height, thick], [-corner / 2, y, W / 2 - thick / 2], 0.6);
  else if (part === "slant") {
    if (back) kit.box(material, [thick, height, back * SLOPE], [D / 2 - back / 2 - thick * 0.35, y, -W / 2 + back / 2 + thick * 0.35], 0.6, [0, Math.PI / 4, 0]);
  } else if (cut) kit.box(material, [thick, height, cut * SLOPE], [D / 2 - cut / 2 - thick * 0.35, y, W / 2 - cut / 2 - thick * 0.35], 0.6, [0, -Math.PI / 4, 0]);
  else if (round) for (const r of [round, round - thick]) kit.add(material, new THREE.CylinderGeometry(r, r, height, 18, 1, true, 0, Math.PI / 2), [D / 2 - round, y, W / 2 - round]);
}

const FACE_FRONT: V3 = [0, Math.PI / 2, 0];
const LYING: V3 = [-Math.PI / 2, 0, 0];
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
    // Die Öffnung für die Anschlüsse endet vor dem ersten Steckplatz, sonst laufen die Ausschnitte ineinander.
    slot(panel, board.z + 21, board.top - 81 - mid, 46, 154);
    for (let index = 0; index < board.slots; index++) slot(panel, coverZ, board.top - 170 - index * 20.32 - mid, cover, 13);
    for (let index = 0; index < board.slots; index++) {
      if (index >= board.covered) kit.box(M.perforated("#3a4046"), [0.6, 13, cover], [x - 0.4, board.top - 170 - index * 20.32, coverZ]);
    }
    kit.box(M.metal("#8c949a", 0.4), [0.8, 152, 44], [x + 0.6, board.top - 81, board.z + 21]);
    const fanZ = Math.min(board.z + 106, W / 2 - 66);
    const fanY = board.top - 74;
    const fanR = Math.min(54, fanZ + 2 - (board.z + 48));
    if (fanR > 34 && fanY + 60 < H / 2) {
      hole(panel, fanZ + 2, fanY - mid, fanR);
      kit.add(M.pierced("hex", spec.paint), new THREE.CircleGeometry(fanR + 1, 40), [x - 0.6, fanY, fanZ + 2], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
    }
    /* Lüftungsschlitze neben den Steckplätzen und über dem Netzteil der zweiten Kammer */
    const vent = (z0: number, z1: number, y0: number, y1: number) => {
      if (z1 - z0 < 18 || y1 - y0 < 30) return;
      const [z, y] = [(z0 + z1) / 2, (y0 + y1) / 2];
      slot(panel, z, y - mid, z1 - z0, y1 - y0);
      kit.at([x - 0.6, y, z], FACE_FRONT, () => kit.add(M.pierced("slit", spec.paint), new THREE.PlaneGeometry(z1 - z0 + 1, y1 - y0 + 1)));
    };
    if (board.slots) vent(coverZ + cover / 2 + 7, W / 2 - 14, board.top - 170 - (board.slots - 1) * 20.32 - 6, board.top - 164);
    if (spec.shape === "dual" && psu) vent(-W / 2 + 14, board.z - 16, psu.y + psu.h / 2 + 12, H / 2 - 24);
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

function drawGlassFront(kit: Kit, spec: CaseSpec, look: CaseLook) {
  const [D, H, W] = spec.outer;
  const { base = 10, cap = 0, strip } = look;
  const frame = M.paint(look.frame ?? spec.paint);
  const width = stripWidth(spec, look);
  const [low, high] = [-H / 2 + FOOT + base, H / 2 - cap - 3];
  const [y, height] = [(low + high) / 2, high - low];
  const { cut, round } = corners(spec, look);
  wall(kit, spec, look, M.glass(), "front", y, height, { from: strip === "glass" ? 0 : width });
  wall(kit, spec, look, M.glass(), "corner", y, height);
  for (const [at, band] of [[low - base / 2, base], [H / 2 - 3 - cap / 2, cap]]) if (band) for (const part of ["front", "corner", "slant"] as const) wall(kit, spec, look, frame, part, at, band, { thick: part === "corner" && round ? 3 : 5, from: part === "front" ? corners(spec, look).back : 0 });
  if (look.glowBase) wall(kit, spec, look, M.rgb(), "front", low + 1.5, 3, { thick: 5.6 });
  if (look.screen && cut) kit.at([D / 2 - cut / 2 + 0.3, y, W / 2 - cut / 2 + 0.3], [0, Math.PI / 4, 0], () => {
    kit.box(M.gloss("#05070a"), [cut * SLOPE - 3, height - 4, 1.6], [0, 0, -0.6], 0.6);
    kit.print(panelScreen(cut * SLOPE - 9, height - 14), cut * SLOPE - 9, height - 14, [0, 0, 0.4]);
  });
  // Kante zwischen Glas und Streifen.
  if (width) kit.at([D / 2, y, -W / 2 + width / 2], FACE_FRONT, () => {
    const paint = M.paint(spec.paint);
    const panel = (inset = 0) => kit.plate(paint, roundedRect(width, height, 1), 3, [0, 0, -3 - inset], [0, 0, 0], 0.5);
    if (strip === "glass") panel(9);
    else if (strip === "slant") kit.at([-0.5, 0, -width / 2 + 1], [0, Math.PI / 4, 0], () => {
      frameOf(kit, width * SLOPE, height, paint, 8, 2);
      drawFill(kit, "mesh", width * SLOPE - 15, height - 15, { paint: spec.paint });
    });
    else if (strip === "mesh" || strip === "triangle" || strip === "slit") {
      const rim = Math.min(9, width * 0.16);
      frameOf(kit, width, height, paint, rim, 2);
      drawFill(kit, strip, width - rim * 2 + 1, height - rim * 2 + 1, { paint: spec.paint });
    } else if (strip === "wood") kit.plate(M.wood(look.timber), roundedRect(width, height, 1), 3, [0, 0, -3], [0, 0, 0], 0.5);
    else if (strip === "panels") for (let index = 0; index < 4; index++) kit.plate(paint, roundedRect(width, height / 4 - 1.6, 1), 3, [0, (index - 1.5) * (height / 4), -3], [0, 0, 0], 0.5);
    else panel();
    if (strip === "line") kit.box(M.rgb(), [3, height, 1.4], [-width / 2 + 4, 0, 0.2]);
    if (strip === "bars") for (let index = 0; index < 5; index++) kit.box(M.rgb(), [width * 0.07, height - 6, 2], [-width / 2 + width * (0.14 + index * 0.13), 0, 0.2], 0.6);
    const word = look.word ?? spec.brand.toUpperCase();
    if (word && strip !== "slant" && width > 34) kit.print(lettering(word, isLight(spec.paint) ? "#4a5258" : "#8d969c", { ratio: 8, weight: 600 }), Math.min(44, width * 0.7), Math.min(44, width * 0.7) / 8, [strip === "bars" ? width * 0.1 : 0, -height / 2 + 9, 0.3]);
  });
  if (look.io === "base") frontIo(kit, spec, [D / 2 + 0.2, low - base / 2, (width - cut - round) / 2 - 8], [0, 0, -Math.PI / 2]);
}

function drawFront(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const look = lookOf(spec);
  const height = H - FOOT;
  const y = FOOT / 2;
  const face = FACE_FRONT;
  const paint = M.paint(spec.paint);
  const deep = frontDepth(spec);
  if (spec.shape === "rack") for (const side of [-1, 1]) {
    kit.box(paint, [3, height, 24], [D / 2 - 1.5, y, side * (W / 2 + 10)], 0.8);
    kit.path(M.metal("#8f989e", 0.35), [[D / 2, -H * 0.28, side * (W / 2 + 12)], [D / 2 + 26, -H * 0.24, side * (W / 2 + 12)], [D / 2 + 26, H * 0.24, side * (W / 2 + 12)], [D / 2, H * 0.28, side * (W / 2 + 12)]], 4);
  }
  if (spec.front === "glass") return drawGlassFront(kit, spec, look);
  // Außen betrachtet ist die Tür vor den Laufwerken zu.
  if (spec.bays && !(spec.outside && look.zones)) {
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
      const fill = look.zones?.[0][0] ?? "mesh";
      if (fill === "mesh") grille(kit, spec.paint, W - 4, free - 2, [D / 2, above + free / 2 + 2, 0], face);
      else kit.at([D / 2, above + free / 2 + 2, 0], face, () => drawFill(kit, fill, W - 4, free - 2, { paint: spec.paint, timber: look.timber }));
    }
    return;
  }
  // Ring zwischen Front und Gehäuse, er folgt den runden Ecken der Blende.
  if (deep > 8) {
    const radius = look.radius ?? 5;
    const ring = roundedRect(W, height, radius);
    ring.holes.push(new THREE.Path(roundedRect(W - 8, height - 8, Math.max(1, radius - 4)).getPoints(6).reverse()));
    kit.plate(paint, ring, deep - 4, [D / 2 - deep, y, 0], face);
  } else for (const side of [-1, 1]) {
    kit.box(paint, [deep, height, 4], [D / 2 - deep / 2 - 2, y, side * (W / 2 - 2)], 1.2);
    kit.box(paint, [deep, 4, W - 4], [D / 2 - deep / 2 - 2, y + side * (height / 2 - 2), 0], 1.2);
  }
  const usual: CaseLook["face"] = spec.front === "wood" ? "woodslats" : spec.front === "solid" ? "solid" : "mesh";
  kit.at([D / 2, y, 0], face, () => drawFace(kit, W, height, { face: usual, ...look }, spec));
  if (deep > 8) {
    // Schlitze im Rand hinter der Blende, dort kommt die Luft herein.
    const inlets = caseInlets(spec);
    const slots = M.pierced("slit", meshTone(spec.paint));
    const dark = M.plastic("#060708");
    const strip = (size: [number, number], pos: V3, rot: V3) => kit.at(pos, rot, () => {
      kit.box(dark, [size[0] + 2, size[1] + 2, 0.4], [0, 0, 0]);
      kit.add(slots, new THREE.PlaneGeometry(...size), [0, 0, 0.5]);
    });
    if (inlets.includes("sides")) for (const side of [-1, 1]) strip([14, height - 34], [D / 2 - 15, y, side * W / 2], [0, side > 0 ? 0 : Math.PI, 0]);
    if (inlets.includes("right")) strip([22, height - 40], [D / 2 - 21, y, -W / 2], [0, Math.PI, 0]);
    if (inlets.includes("bottom")) strip([22, W - 40], [D / 2 - 18, -H / 2 + FOOT, 0], [Math.PI / 2, 0, 0]);
    if (inlets.includes("top")) strip([14, W - 40], [D / 2 - 18, H / 2, 0], [-Math.PI / 2, 0, 0]);
    // Blenden der Laufwerksschächte, oben beginnend.
    for (let index = 0; index < (look.odd ?? 0); index++) {
      const py = H / 2 - (look.io === "front" ? 44 : 34) - index * 42.6;
      kit.box(M.plastic(isLight(spec.paint) ? "#e3e6e6" : "#1d2124"), [4, 41, 148], [D / 2 + 0.6, py, 0], 1);
      if (look.face === "mesh") kit.box(M.perforated(meshTone(spec.paint)), [0.4, 31, 136], [D / 2 + 2.7, py, 0]);
    }
  }
  if (spec.shape === "console") {
    // Wohnzimmergehäuse: Blende in zwei Feldern, Tasten und Buchsen an der Vorderseite.
    kit.box(M.plastic("#050607"), [0.6, 1.2, W - 24], [D / 2 + 0.1, y + height * 0.16, 0]);
    frontIo(kit, spec, [D / 2 + 0.2, y - height * 0.2, W / 2 - 74], [0, 0, -Math.PI / 2]);
  } else if (look.io === "base") frontIo(kit, spec, [D / 2 + 0.4, -H / 2 + FOOT + 16, 0], [0, 0, -Math.PI / 2]);
  else if (look.io === "front") frontIo(kit, spec, [D / 2 + 0.4, H / 2 - 12, 0], [0, 0, -Math.PI / 2]);
}

function drawTop(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const look = lookOf(spec);
  const paint = M.paint(spec.paint);
  if (spec.shape === "rack" || spec.shape === "console") {
    // Beim Blick ins Innere liegt hier stattdessen eine Glasplatte, siehe drawWindow.
    if (!spec.closed) return;
    kit.box(paint, [D, 2, W], [0, H / 2 - 1, 0], 0.8);
    if (spec.shape === "console") grille(kit, spec.paint, D * 0.42, W * 0.36, [-D * 0.2, H / 2 + 0.6, W * 0.22], LYING);
    return;
  }
  const glass = spec.front === "glass";
  const depth = D - (glass || look.bend ? 0 : frontDepth(spec));
  const x = -D / 2 + depth / 2;
  const top = look.top ?? "mesh";
  kit.at([x, H / 2, 0], LYING, () => {
    const inset = glass && spec.shape === "dual" ? 16 : 14;
    if (top === "part") {
      const [w, h] = [Math.min(depth * 0.44, 170), Math.min(W - 44, 160)];
      frameOf(kit, depth, W, paint, 0, glass ? 1 : 4, [w, h, -depth / 2 + w / 2 + 34, 0]);
      kit.add(M.pierced("square", piercedTone(spec.paint)), new THREE.PlaneGeometry(w + 1, h + 1), [-depth / 2 + w / 2 + 34, 0, -1.6]);
      return;
    }
    if (top === "solid" || top === "wood") {
      kit.plate(top === "wood" ? M.wood(look.timber) : paint, glass ? footprint(spec, look) : roundedRect(depth, W, 4), 3, [0, 0, -3], [0, 0, 0], 0.6);
      return;
    }
    const frame = glass ? footprint(spec, look) : roundedRect(depth, W, 4);
    const inner = glass ? footprint(spec, look, inset) : roundedRect(depth - inset * 2, W - inset * 2, 3);
    frame.holes.push(new THREE.Path(inner.getPoints(8).reverse()));
    kit.plate(paint, frame, 3, [0, 0, -3], [0, 0, 0], 0.6);
    if (top === "slats") drawFill(kit, "slats", depth - inset * 2, W - inset * 2, { paint: spec.paint, pitch: 11 });
    else {
      const material = top === "glass" ? M.glass() : top === "triangle" || top === "square" || top === "slit" || top === "hex" ? M.pierced(top, piercedTone(spec.paint)) : M.perforated(meshTone(spec.paint));
      kit.add(material, new THREE.ShapeGeometry(inner), [0, 0, -1.6]);
    }
  });
  if (!glass && !look.bend && (look.radius ?? 0) < 9) kit.box(paint, [D - depth, 3, W], [D / 2 - (D - depth) / 2, H / 2 - 1.5, 0], 1);
  if (look.handle) {
    // Tragegriff auf dem Deckel.
    const grip = M.plastic(isLight(spec.paint) ? "#d5d9da" : "#1c1f22");
    kit.box(grip, [D * 0.52, 8, 26], [-D * 0.04, H / 2 + 24, 0], 3.6);
    for (const side of [-1, 1]) kit.box(grip, [14, 24, 26], [-D * 0.04 + side * (D * 0.26 - 7), H / 2 + 12, 0], 3);
  }
  const io = look.io ?? "top";
  if (io === "side") kit.at([D / 2 - 92, -H / 2 + FOOT + 24, W / 2 + 0.2], [Math.PI / 2, 0, 0], () => frontIo(kit, spec, [0, 0, 0], [0, Math.PI / 2, 0]));
  if (io === "top") frontIo(kit, spec, [glass ? D / 2 - 11 - corners(spec, look).cut : D / 2 - 14, H / 2 + (glass ? 0.2 : 0.4), spec.shape === "dual" ? -W * 0.18 : W * 0.08], [0, 0, 0]);
}

function drawBody(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const floor = -H / 2 + FOOT;
  const paint = M.paint(spec.paint);
  const look = lookOf(spec);
  const glass = spec.front === "glass";
  const deep = glass ? 10 : frontDepth(spec);
  const inner = D / 2 - deep;
  const { cut, round } = corners(spec, look);
  const corner = cut + round;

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

  if (glass) kit.plate(paint, footprint(spec, look, 2), 2, [0, floor, 0], LYING);
  else kit.box(paint, [D - 4, 2, W - 2], [-2, floor + 1, 0], 0.6);
  if (spec.shape !== "rack") drawFeet(kit, spec, look.feet ?? "pads", Math.max(corner, corners(spec, look).back * 1.3));
  rearPanel(kit, spec);

  if (spec.shape === "rack" || spec.shape === "console") {
    for (const side of [-1, 1]) kit.box(paint, [D - 2, H - FOOT, 1.4], [-1, FOOT / 2, side * (W / 2 - 0.7)], 0.4);
    return;
  }
  /* Rahmen */
  for (const side of [-1, 1]) {
    const short = side > 0 ? corner : corners(spec, look).back;
    kit.box(paint, [D - deep - short, 10, 8], [-(deep + short) / 2, H / 2 - 6, side * (W / 2 - 5)], 1.4);
    if (!glass) kit.box(paint, [10, H - FOOT, 8], [inner - 5, FOOT / 2, side * (W / 2 - 5)], 1.4);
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
  // Neben dem Board sitzen bei Glasfronten die Seitenlüfter, dort ist das Blech offen.
  const [sideX, sideH] = [D / 2 - 74, Math.min(364, H - FOOT - 50)];
  if (glass && sideX - 62 > cutX + 12) {
    slot(tray, sideX - centre, (floor + H / 2) / 2 + 4 - FOOT / 2, 114, sideH);
    kit.add(M.pierced("slit", isLight(spec.paint) ? spec.paint : "#30363b"), new THREE.PlaneGeometry(115, sideH + 1), [sideX, (floor + H / 2) / 2 + 4, trayZ - 0.6]);
  }
  kit.plate(paint, tray, 1.2, [centre, FOOT / 2, trayZ - 1.2]);
  if (look.bar && cutX + 20 < inner) {
    // Steht vor den Kabeln, oben und unten bleibt Platz zum Durchführen.
    const from = floor + (spec.shroud ?? 0) + 2, to = H / 2 - 46;
    const x = Math.min(cutX + 8, inner - 34);
    kit.box(M.paint(look.bar), [54, to - from, 3], [x, (from + to) / 2, trayZ + 26], 1);
    for (const side of [-1, 1]) kit.box(M.paint(look.bar), [3, to - from, 24], [x + side * 25.5, (from + to) / 2, trayZ + 13], 0.8);
    kit.print(lettering(spec.brand.toUpperCase(), isLight(look.bar) ? "#8f989d" : "#3b4247", { ratio: 4, weight: 700 }), 76, 19, [x, (from + to) / 2, trayZ + 27.7], [0, 0, Math.PI / 2]);
  }
  standoffs(kit, spec);
  if (spec.shape === "dual" && look.strip !== "slant") kit.box(paint, [2, H - FOOT - 10, trayZ + W / 2], [D / 2 - 14, FOOT / 2, (trayZ - W / 2) / 2], 0.6);
  if (!spec.shroud || look.bare) return;
  /* Netzteilabdeckung */
  const top = floor + spec.shroud;
  const span = (spec.shroudTo ?? inner - corner) + D / 2 - 8;
  const px = -D / 2 + 4 + span / 2;
  if (glass) {
    // Hinter der Glasfront läuft die Abdeckung um die Ecke und ist auch vorn geschlossen.
    kit.plate(paint, footprint(spec, look, 10), 1.6, [0, top - 0.8, 0], LYING);
    const [y, z] = [floor + spec.shroud / 2, W / 2 - corner - 10];
    kit.box(paint, [1.4, spec.shroud - 2, z - trayZ], [D / 2 - 11, y, (z + trayZ) / 2]);
    if (cut) kit.box(paint, [1.4, spec.shroud - 2, cut * SLOPE], [D / 2 - cut / 2 - 11, y, W / 2 - cut / 2 - 11], 0, [0, -Math.PI / 4, 0]);
    else if (round) kit.add(paint, new THREE.CylinderGeometry(round, round, spec.shroud - 2, 18, 1, true, 0, Math.PI / 2), [D / 2 - round - 11, y, W / 2 - round - 10]);
  } else kit.box(paint, [span, 1.6, W - 8], [px, top, 0], 0.6);
  for (let index = 0; index < 9; index++) kit.box(M.plastic("#050607"), [span * 0.3, 0.4, 3], [px + span * 0.24, top + 0.9, W * 0.1 + index * 7 - 28], 0.2);
  const side = roundedRect(span, spec.shroud - 2, 2);
  if (spec.psu) slot(side, -span / 2 + spec.psu.l / 2 + 18, 0, spec.psu.l + 24, spec.shroud - 34);
  if (spec.cageX !== undefined) slot(side, spec.cageX - px, 0, 116, spec.shroud - 12);
  kit.plate(paint, side, 1.4, [px, floor + spec.shroud / 2, W / 2 - 9], [0, 0, 0]);
  // Der Schriftzug sitzt im freien Stück zwischen Netzteil und Käfig.
  const from = spec.psu ? -D / 2 + spec.psu.l + 50 : -D / 2 + 20;
  const to = spec.cageX !== undefined ? spec.cageX - 64 : px + span / 2 - 10;
  const wide = Math.min(88, to - from);
  if (wide > 40) kit.print(lettering(spec.name, isLight(spec.paint) ? "#4a5258" : "#788187", { ratio: 8, weight: 600 }), wide, wide / 8, [(from + to) / 2, floor + spec.shroud / 2, W / 2 - 7.4]);
}

/** Füße: Blöcke, Querbügel, Kufen oder runde Beine. */
function drawFeet(kit: Kit, spec: CaseSpec, kind: NonNullable<CaseLook["feet"]>, corner: number) {
  const [D, H, W] = spec.outer;
  const y = -H / 2 + FOOT / 2;
  const front = D / 2 - 42 - corner * 0.7;
  if (kind === "rails") for (const side of [-1, 1]) {
    kit.box(M.paint(spec.paint), [D - 30 - corner, FOOT - 3, 18], [-corner / 2, y + 1.5, side * (W / 2 - 22)], 3);
    for (const x of [-D / 2 + 50, front - 8]) kit.box(M.rubber(), [40, 3, 14], [x, -H / 2 + 1.5, side * (W / 2 - 22)], 1);
  } else if (kind === "bars") for (const x of [-D / 2 + 42, front]) {
    kit.box(M.paint(spec.paint), [42, FOOT - 2, W - 8], [x, y + 1, 0], 3);
    kit.box(M.rubber(), [30, 2, W - 24], [x, -H / 2 + 1, 0], 0.8);
  } else for (const x of [-D / 2 + 42, front]) for (const side of [-1, 1]) {
    const z = side * (W / 2 - 24);
    if (kind === "legs") kit.cyl(M.metal("#9aa1a5", 0.35), 9, FOOT, [x, y, z], "y", 20, 11);
    else kit.box(M.plastic("#15181b"), [46, FOOT - 3, 24], [x, y + 1.5, z], 3);
    if (kind !== "legs") kit.box(M.rubber(), [34, 3, 16], [x, -H / 2 + 1.5, z], 1);
  }
}

function standoffs(kit: Kit, spec: CaseSpec) {
  const board = spec.board!;
  const left = -spec.outer[0] / 2 + 6;
  for (const x of [left + 6.5, left + board.depth - 6.5]) for (const y of [board.top - 10, board.top - board.height + 10]) {
    kit.cyl(M.metal("#b08d57", 0.4), 2.6, 7.4, [x, y, board.z - 5.4], "z", 6);
  }
}

/** Seitenwand ohne Glas, gezeichnet auf der Fensterseite oder gespiegelt auf der anderen. */
function drawSide(kit: Kit, spec: CaseSpec, look: CaseLook, depth: number, x: number, side: 1 | -1) {
  const [, H, W] = spec.outer;
  const h = H - FOOT;
  const paint = M.paint(spec.paint);
  const tones = { paint: spec.paint, timber: look.timber };
  const kind = panelOf(look) ?? (spec.shape === "sandwich" ? "mesh" : "solid");
  const dark = M.plastic("#08090a");
  kit.at([x, FOOT / 2, (side * W) / 2], [0, side > 0 ? 0 : Math.PI, 0], () => {
    // Auf der Rückseite läuft x nach hinten, Muster sollen trotzdem zur Front zeigen.
    const sheet = (shape: THREE.Shape, material: THREE.Material) => {
      kit.add(dark, new THREE.ShapeGeometry(shape), [0, 0, 0.15]);
      kit.add(material, new THREE.ShapeGeometry(shape), [0, 0, 0.5]);
    };
    if (kind === "field" || kind === "slit") {
      const open: [number, number, number, number] = kind === "slit" ? [depth * 0.84, h * 0.58, 0, h * 0.1] : [depth * 0.74, h * 0.6, 0, 0];
      frameOf(kit, depth, h, paint, 10, 5, open);
      kit.at([open[2], open[3], 0], [0, 0, 0], () => drawFill(kit, kind === "slit" ? "slit" : "mesh", open[0] + 1, open[1] + 1, tones));
    } else if (kind === "vent" || kind === "crease" || kind === "solid" || kind === "fabric") {
      kit.plate(kind === "fabric" ? M.fabric(spec.paint) : paint, roundedRect(depth, h, 4), 3, [0, 0, -3], [0, 0, 0], 0.8);
      if (kind === "vent") for (const part of [-0.26, 0.26]) sheet(polygon([[-depth * 0.17, -h * 0.07], [depth * 0.17, -h * 0.07], [depth * 0.17, h * 0.07], [-depth * 0.17, h * 0.07]].map(([a, b]) => [a + part * depth, b + h * 0.3])), M.pierced("slit", meshTone(spec.paint)));
      if (kind === "crease") {
        kit.plate(paint, polygon([[-depth * 0.46 * side, h * 0.49], [depth * 0.3 * side, -h * 0.49], [depth * 0.49 * side, -h * 0.49], [depth * 0.49 * side, h * 0.49]]), 2.4, [0, 0, -0.4], [0, 0, 0], 0.8);
        sheet(polygon([[-depth * 0.42 * side, h * 0.34], [-depth * 0.42 * side, -h * 0.2], [-depth * 0.1 * side, -h * 0.36], [depth * 0.12 * side, -h * 0.36]]), M.pierced("triangle", meshTone(spec.paint)));
      }
    } else {
      frameOf(kit, depth, h, paint, 9, 5);
      drawFill(kit, kind, depth - 17, h - 17, tones);
    }
  });
}

function drawWindow(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  const look = lookOf(spec);
  if (spec.shape === "rack" || spec.shape === "console") {
    if (!spec.closed) kit.box(M.glass(), [D - 4, 3, W - 4], [0, H / 2 - 1.5, 0], 1);
    return;
  }
  const glass = spec.front === "glass";
  const { cut, round } = corners(spec, look);
  const depth = D - (glass ? cut + round : frontDepth(spec));
  const x = -D / 2 + depth / 2;
  if (spec.shape === "sandwich") {
    for (const side of [-1, 1] as const) drawSide(kit, spec, look, depth, x, side);
    return;
  }
  if (spec.closed) return drawSide(kit, spec, look, depth, x, 1);
  if (look.side === "window") {
    // Älteres Seitenteil: Blech mit einem Fenster aus Acrylglas.
    const h = H - FOOT;
    const open: [number, number, number, number] = [depth * 0.62, h * 0.56, depth * 0.03, h * 0.1];
    return kit.at([x, FOOT / 2, W / 2], [0, 0, 0], () => {
      frameOf(kit, depth, h, M.paint(spec.paint), 0, 4, open);
      kit.box(M.glass(), [open[0] + 8, open[1] + 8, 2], [open[2], open[3], -5], 1);
    });
  }
  const apron = look.apron ?? 0;
  const skirt = apron || (spec.outside ? look.skirt ?? 0 : 0);
  const [base, cap] = glass ? [look.base ?? 10, look.cap ?? 0] : [skirt, 0];
  if (glass) for (const [at, band] of [[-H / 2 + FOOT + base / 2, base], [H / 2 - 3 - cap / 2, cap]]) if (band) wall(kit, spec, look, M.paint(look.frame ?? spec.paint), "window", at, band, { thick: 5 });
  if (apron) kit.plate(M.paint(spec.paint), roundedRect(depth, apron - 1, 2), 3, [x, -H / 2 + FOOT + apron / 2, W / 2 - 3], [0, 0, 0], 0.8);
  else if (skirt) kit.at([x, -H / 2 + FOOT + skirt / 2, W / 2], [0, 0, 0], () => {
    frameOf(kit, depth, skirt, M.paint(spec.paint), 12, 3);
    drawFill(kit, "mesh", depth - 23, skirt - 23, { paint: spec.paint });
    kit.box(M.plastic("#0a0c0d"), [depth - 20, skirt - 20, 0.6], [0, 0, -5]);
  });
  const h = H - FOOT - base - cap;
  const y = FOOT / 2 + (base - cap) / 2;
  kit.box(M.glass(), [depth, h, 3.4], [x, y, W / 2 - 1.7], 1);
  // Schwarzer Keramikrand, wie er bei Glasseiten die Klebekante verdeckt.
  const rim = M.gloss("#08090a");
  for (const side of [-1, 1]) {
    kit.box(rim, [depth, 8, 0.5], [x, y + side * (h / 2 - 4), W / 2 - 3.6]);
    if (side < 0 || !glass) kit.box(rim, [8, h, 0.5], [x + side * (depth / 2 - 4), y, W / 2 - 3.6]);
  }
}

/** Rückwand: verschlossen für die Außenansicht. */
function drawBack(kit: Kit, spec: CaseSpec) {
  const [D, H, W] = spec.outer;
  if (spec.shape === "open" || spec.shape === "bench" || spec.shape === "sandwich" || spec.shape === "rack") return;
  const look = lookOf(spec);
  const next = random(spec.name);
  const glass = spec.front === "glass";
  const depth = D - (glass ? 4 + corners(spec, look).back : frontDepth(spec));
  if (!glass && panelOf(look)) return drawSide(kit, spec, look, depth, -D / 2 + depth / 2, -1);
  kit.box(M.paint(spec.paint), [depth, H - FOOT, 1.6], [-D / 2 + depth / 2, FOOT / 2, -W / 2 + 0.8], 0.6);
  // Hinter einer Glasfront sitzen die Lüfter seitlich und saugen durch dieses Blech.
  if (spec.shape === "dual" || glass) kit.box(M.perforated(spec.paint), [depth * 0.34, (H - FOOT) * (0.56 + next() * 0.14), 0.6], [Math.min(D / 2 - 74, -D / 2 + depth * 0.82), 0, -W / 2 - 0.2]);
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

