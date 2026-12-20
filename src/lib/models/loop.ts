import * as THREE from "three";
import { C, type Kit, lettering, M, roundedRect, type V3 } from "./kit";

/** Teile einer eigenen Wasserkühlung. `tint` ist die Farbe des Kühlmittels. */
type Look = { tone: string; word: string; clear?: boolean; rgb?: boolean; tint?: string };
export type LoopSpec =
  | ({ kind: "cpublock" } & Look)
  | ({ kind: "reservoir"; height: number; flat?: boolean } & Look)
  | { kind: "tubing"; points: V3[]; ends: [V3, V3]; metal: string; hard?: boolean; clear?: boolean; tint?: string }
  | { kind: "coil"; hard?: boolean; clear?: boolean; tint?: string }
  | { kind: "fittings"; count: number; metal: string; hard?: boolean }
  | { kind: "bottle"; word: string; tint?: string };

type Port = { at: V3; out: V3 };
/** Ein- und Auslass, im Raum des jeweiligen Teils. */
export const BLOCK_PORTS: [Port, Port] = [{ at: [-17, 0, 27], out: [0, 0, 1] }, { at: [17, 0, 27], out: [0, 0, 1] }];
export const RESERVOIR_PORTS: [Port, Port] = [{ at: [-18, 44, 37], out: [0, 0, 1] }, { at: [18, 44, 37], out: [0, 0, 1] }];
const FLAT_PORTS: [Port, Port] = [{ at: [-40, 18, 21], out: [0, 0, 1] }, { at: [40, 18, 21], out: [0, 0, 1] }];
export const reservoirPorts = (flat?: boolean) => (flat ? FLAT_PORTS : RESERVOIR_PORTS);

const HOSE = 8;

function shell(tone: string) {
  return /^#[c-f]/.test(tone) ? M.metal(tone, 0.3) : M.paint(tone);
}

/** Gewindebohrung, zeigt nach +z. */
export function threaded(kit: Kit, [x, y, z]: V3) {
  kit.tube(M.metal(C.nickel, 0.3), 10, 6.6, 2, [x, y, z], "z");
  kit.cyl(M.plastic("#0b0d0f"), 6.8, 1, [x, y, z], "z", 24);
}

/** Überwurfmutter mit Griffrillen, steht auf der xy-Ebene und zeigt nach +z. */
function fitting(kit: Kit, metal: string, hard?: boolean) {
  const skin = metal.startsWith("#1") ? M.gloss(metal) : M.metal(metal, 0.2);
  kit.cyl(skin, 9.4, 4, [0, 0, 2], "z", 24);
  kit.tube(skin, 11, 7.8, hard ? 10 : 13, [0, 0, 4 + (hard ? 5 : 6.5)], "z");
  kit.cyl(M.plastic("#0b0d0f"), 7.9, 2, [0, 0, hard ? 11 : 13], "z", 24);
  for (let index = 0; index < 18; index++) {
    const angle = (index / 18) * Math.PI * 2;
    kit.box(M.metal("#3a4045", 0.4), [0.5, 1.3, hard ? 7 : 9], [Math.cos(angle) * 11, Math.sin(angle) * 11, hard ? 9 : 10.5], 0, [0, 0, angle]);
  }
  kit.tube(skin, 9.8, 7.8, 1.6, [0, 0, hard ? 14.6 : 17.6], "z");
}

/** Drehung, mit der +z in Richtung `out` zeigt. */
function toward(out: V3): V3 {
  const { x, y, z } = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...out).normalize()));
  return [x, y, z];
}

/** Schlauch als Bogen, Rohr als gerade Stücke mit Biegungen, innen das Kühlmittel. */
function tubing(kit: Kit, points: V3[], { hard, clear, tint, dry }: { hard?: boolean; clear?: boolean; tint?: string; dry?: boolean }) {
  const line = (material: Parameters<Kit["path"]>[0], radius: number) => (hard ? kit.pipe(material, points, 15, radius) : kit.path(material, points, radius, points.length * 12, 16));
  if (!clear) return line(M.rubber(), HOSE);
  if (!dry) line(M.water(tint), HOSE - 2.2);
  line(M.tubing(), HOSE);
}

function cpuBlock(kit: Kit, spec: Extract<LoopSpec, { kind: "cpublock" }>) {
  kit.box(M.metal(C.copper, 0.22), [52, 52, 3], [0, 0, 1.5], 1.2);
  for (const side of [-1, 1]) {
    kit.box(M.metal("#8a9298", 0.35), [16, 24, 2.4], [0, side * 40, 6], 0.8);
    kit.cyl(M.metal(C.steel), 4.2, 9, [0, side * 45, 10], "z", 18);
  }
  const body = shell(spec.tone);
  const outline = () => roundedRect(72, 72, 9);
  const ink = /^#[c-f]/.test(spec.tone) ? "#2a2f33" : "#e8ebea";
  kit.plate(body, outline(), spec.clear ? 9 : 20, [0, 0, 3], [0, 0, 0], 1.4);
  if (spec.clear) {
    // Unter dem Acryl sieht man die Finnen und das Wasser darüber.
    if (spec.rgb) kit.plate(M.rgb(), roundedRect(70, 70, 8), 2, [0, 0, 11.6]);
    kit.plate(M.metal(C.nickel, 0.24), roundedRect(62, 62, 6), 1.6, [0, 0, 12.6]);
    for (let index = 0; index < 15; index++) kit.box(M.metal(C.copper, 0.3), [1, 28, 2.4], [-14 + index * 2, 0, 15]);
    kit.plate(M.water(spec.tint), roundedRect(48, 32, 14), 7, [0, 0, 14.4]);
    kit.plate(M.acrylic(), outline(), 11.4, [0, 0, 11.8], [0, 0, 0], 1.2);
    for (const x of [-29, 29]) for (const y of [-29, 29]) kit.cyl(M.metal(C.steel), 2.8, 1.4, [x, y, 23.4], "z", 6);
    kit.print(lettering(spec.word, "#eef2f1", { ratio: 5 }), 34, 6.8, [0, -27, 23.4]);
  } else {
    kit.plate(body, roundedRect(60, 60, 7), 2.4, [0, 0, 22.4], [0, 0, 0], 0.8);
    for (const side of [-1, 1]) kit.box(M.metal("#5d656a", 0.4), [44, 0.8, 0.5], [0, side * 22, 24.9]);
    kit.print(lettering(spec.word, ink, { ratio: 5 }), 36, 7.2, [0, -15, 25]);
  }
  for (const { at: [x, y] } of BLOCK_PORTS) threaded(kit, [x, y, 25.4]);
}

/** Pumpe unten, Behälter darüber, steht auf y = 0. */
function reservoir(kit: Kit, spec: Extract<LoopSpec, { kind: "reservoir" }>) {
  const dark = M.paint("#15181b");
  if (spec.flat) {
    // Flacher Behälter aus zwei Acrylplatten, die Pumpe sitzt dahinter.
    const h = spec.height;
    kit.cyl(dark, 30, 40, [0, h * 0.42, -24], "z", 40);
    kit.box(M.acrylic(), [124, h, 22], [0, h / 2, 10], 3);
    kit.box(M.water(spec.tint), [108, h * 0.82, 12], [0, h * 0.46, 10], 4);
    if (spec.rgb) kit.box(M.rgb(), [116, 2, 4], [0, 3, 10], 1);
    kit.tube(M.metal(C.nickel, 0.3), 32, 28, 2, [0, h * 0.42, 21.4], "z");
    for (const { at: [x, y] } of FLAT_PORTS) threaded(kit, [x, y, 21.6]);
    for (const x of [-56, 56]) for (const y of [7, h - 7]) kit.cyl(M.metal(C.steel), 3, 1.4, [x, y, 21.6], "z", 6);
    kit.print(lettering(spec.word, "#eef2f1", { ratio: 5 }), 40, 8, [0, h - 14, 21.3]);
    return;
  }
  const tube = Math.max(20, spec.height - 78);
  kit.plate(dark, roundedRect(76, 76, 8), 5, [0, 0, 0], [-Math.PI / 2, 0, 0], 1);
  kit.cyl(dark, 29, 24, [0, 17, 0], "y", 40);
  for (let index = 0; index < 24; index++) kit.box(M.plastic("#0b0d0f"), [1.2, 18, 1.2], [Math.cos(index * 0.262) * 29, 17, Math.sin(index * 0.262) * 29], 0, [0, -index * 0.262, 0]);
  kit.plate(spec.clear ? M.acrylic() : dark, roundedRect(72, 72, 8), 30, [0, 29, 0], [-Math.PI / 2, 0, 0], 1.4);
  if (spec.clear) kit.cyl(M.water(spec.tint), 25, 22, [0, 44, 0], "y", 36);
  kit.box(shell(spec.tone), [74, 5, 74], [0, 31, 0], 2);
  kit.print(lettering(spec.word, "#e8ebea", { ratio: 6 }), 36, 6, [0, 31, 37.2]);
  if (spec.rgb) kit.tube(M.rgb(), 31, 26, 2.4, [0, 60, 0], "y");
  // Glasrohr, zu vier Fünfteln gefüllt.
  kit.tube(M.acrylic(), 30, 27, tube, [0, 61 + tube / 2, 0], "y");
  kit.cyl(M.water(spec.tint), 26.6, tube * 0.8, [0, 61 + tube * 0.4, 0], "y", 40);
  kit.cyl(M.metal(C.steel, 0.3), 2.4, tube, [0, 61 + tube / 2, 0], "y", 12);
  kit.cyl(shell(spec.tone), 33, 14, [0, 61 + tube + 7, 0], "y", 48);
  for (let index = 0; index < 20; index++) kit.box(M.plastic("#0b0d0f"), [1, 10, 2], [Math.cos(index * 0.314) * 33, 68 + tube, Math.sin(index * 0.314) * 33], 0, [0, -index * 0.314, 0]);
  for (const { at: [x, y, z] } of RESERVOIR_PORTS) threaded(kit, [x, y, z - 0.6]);
}

export function drawLoop(kit: Kit, spec: LoopSpec) {
  switch (spec.kind) {
    case "cpublock": return cpuBlock(kit, spec);
    case "reservoir": return reservoir(kit, spec);
    case "tubing":
      tubing(kit, spec.points, spec);
      for (const [index, at] of [spec.points[0], spec.points.at(-1)!].entries()) kit.at(at, toward(spec.ends[index]), () => fitting(kit, spec.metal, spec.hard));
      return;
    case "coil":
      if (spec.hard) {
        // Vier gerade Stücke, wie sie verkauft werden.
        for (let index = 0; index < 4; index++) kit.at([0, HOSE + (index % 2) * 14, index * 20 - 30], [0, 0, 0], () => tubing(kit, [[-170, 0, 0], [0, 0, 0], [170, 0, 0]], { ...spec, dry: true }));
        return;
      }
      tubing(kit, Array.from({ length: 49 }, (_, index): V3 => { const angle = (index / 48) * Math.PI * 6; return [Math.cos(angle) * 92, 9 + index, Math.sin(angle) * 92]; }), { ...spec, dry: true });
      return;
    case "fittings":
      for (let index = 0; index < spec.count; index++) kit.at([((index % 3) - 1) * 32, 0, (Math.floor(index / 3) - 0.5) * 34], [-Math.PI / 2, 0, 0], () => fitting(kit, spec.metal, spec.hard));
      return;
    case "bottle":
      kit.cyl(M.water(spec.tint), 38, 178, [0, 90, 0], "y", 48);
      kit.cyl(M.acrylic(), 40, 186, [0, 93, 0], "y", 48);
      kit.cyl(M.acrylic(), 40, 22, [0, 197, 0], "y", 48, 16);
      kit.cyl(M.plastic("#15181b"), 17, 24, [0, 218, 0], "y", 32);
      kit.tube(M.plastic("#f1f3f3"), 40.6, 40.2, 92, [0, 88, 0], "y");
      kit.print(lettering(spec.word, "#15181b", { ratio: 5 }), 58, 11.6, [0, 104, 41.2]);
      kit.box(M.gloss(spec.tint ?? "#9fb6c0"), [44, 5, 0.6], [0, 88, 41], 0.2);
  }
}
