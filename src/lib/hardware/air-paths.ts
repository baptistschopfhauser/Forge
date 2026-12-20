import * as THREE from "three";
import { modelOf } from "@/lib/models";
import { breathesSideways, caseInlets, FOOT } from "@/lib/models/case";
import type { V3 } from "@/lib/models/kit";
import { airSpots } from "./airflow";
import type { RigItem } from "./rig-layout";

/* Wege der Luft für das 3D-Bild, nachempfunden und keine Strömungsrechnung. Sie führen nur durch Öffnungen, die es wirklich gibt. */

export const STEPS = 48;
/** `heat`: ab welchem Anteil des Wegs die Luft warm ist. */
export type Path = { spots: THREE.Vector3[]; heat: number; offset: number; length: number };

type Spot = Omit<ReturnType<typeof airSpots>[number], "volume">;
const UP = new THREE.Vector3(0, 1, 0);
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function path(points: THREE.Vector3[], heat: number, number: number): Path {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  return { spots: curve.getSpacedPoints(STEPS), heat, offset: (number * 0.37) % 1, length: curve.getLength() };
}

/** Von außen bis kurz vor den Lüfter. Hinter einer geschlossenen Front bleibt ein schmaler Spalt, dorthin kommt die Luft von den Rändern. */
function approach(from: THREE.Vector3, { to, size }: Spot, line: number, [D, H, W]: V3, inlets: ReturnType<typeof caseInlets>): THREE.Vector3[] {
  const floor = -H / 2;
  // Unter dem Gehäuse sind nur die Füße hoch Platz, die Luft kommt von der Seite.
  if (to.y > 0.9 && from.y < 0) return [at(from.x, floor + 5, W / 2 + 120), at(from.x, floor + FOOT / 2, from.z + 24)];
  if (to.x > -0.9 || inlets.includes("face")) return [from.clone().addScaledVector(to, -size * 1.1)];
  const ways = inlets.flatMap((inlet) => (inlet === "sides" ? ["left", "right"] : [inlet]));
  const gap = D / 2 - 9;
  switch (ways[line % ways.length]) {
    case "left": return [at(gap, from.y, W / 2 + 120), at(gap, from.y, W / 2)];
    case "right": return [at(gap - 10, from.y, -W / 2 - 120), at(gap - 10, from.y, -W / 2)];
    case "top": return [at(gap, H / 2 + 110, from.z), at(gap, H / 2, from.z)];
    default: return [at(D / 2 + 110, floor + 4, from.z), at(gap, floor + FOOT / 2, from.z)];
  }
}

/** Wege durchs Gehäuse: hinein, an Karte und Prozessor vorbei, hinaus. */
export function airPaths(items: RigItem[], outer: V3): Path[] {
  const spots: Spot[] = airSpots(items);
  const [D, H, W] = outer;
  const center = (item: RigItem) => modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix);
  const warm = items.filter((item) => !item.ghost && (item.slot === "gpu" || (item.slot === "cooler" && (item.spec.kind === "air" || item.spec.kind === "pump")))).map(center);
  const cpu = warm.at(-1)?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  const shell = items.find((item) => item.piece === "body")?.spec;
  const inlets = shell?.kind === "case" ? caseInlets(shell) : (["face"] as const).slice();
  const opening = (x: number, y: number): Spot => ({ size: 120, radiator: false, out: x < 0, to: at(-1, 0, 0), at: at(x, y, cpu.z) });
  const entries = spots.filter((spot) => !spot.out);
  const exits = spots.filter((spot) => spot.out);
  // Ohne Lüfter zieht die Luft durch die Gitter: vorn oder seitlich hinein, über den Slotblenden hinaus.
  if (!entries.length && shell?.kind === "case" && breathesSideways(shell)) entries.push(...[-0.15, 0.05, 0.25].map((share): Spot => ({ size: 120, radiator: false, out: false, to: at(0, 0, -1), at: at(D * share, cpu.y, W / 2) })));
  if (!entries.length) entries.push(...[-0.2, 0.05, 0.3].map((share) => opening(inlets.includes("face") ? D / 2 : D / 2 - 26, H * share)));
  if (!exits.length) exits.push(opening(-D / 2, cpu.y), opening(-D / 2, cpu.y - H * 0.25));

  return entries.flatMap((entry, number) => {
    const side = new THREE.Vector3().crossVectors(entry.to, Math.abs(entry.to.y) > 0.9 ? at(1, 0, 0) : UP).normalize();
    const over = new THREE.Vector3().crossVectors(entry.to, side);
    return [[-0.27, 0.2], [0.27, 0.2], [0, -0.28]].map(([a, b], line) => {
      const exit = exits[(number + line) % exits.length];
      const spread = side.clone().multiplyScalar(a * entry.size).addScaledVector(over, b * entry.size);
      const from = entry.at.clone().add(spread);
      const away = spread.clone().multiplyScalar((exit.size / entry.size) * 0.8);
      const end = exit.at.clone().add(away.addScaledVector(exit.to, -away.dot(exit.to)));
      const points = [...approach(from, entry, number + line, outer, inlets), from, from.clone().addScaledVector(entry.to, entry.size * 0.55)];
      const box = warm[(number + line) % Math.max(1, warm.length)];
      if (box) {
        // Streift das heiße Teil an der Seite, von der die Luft kommt, und geht nicht mitten hindurch.
        const touch = box.clampPoint(points.at(-1)!.clone().lerp(end, 0.45), new THREE.Vector3());
        const out = touch.clone().sub(box.getCenter(new THREE.Vector3()));
        points.push(touch.addScaledVector(out.lengthSq() ? out.normalize() : UP, 16));
      }
      points.push(end.clone().addScaledVector(exit.to, -exit.size * 0.35), end.clone().addScaledVector(exit.to, exit.size * 1.1));
      // Ein Radiator heizt die Luft schon am Eingang oder erst am Ausgang auf.
      return path(points, entry.radiator ? 0.25 : 0.55, number * 3 + line);
    });
  });
}

/** Was vom Schrank für die Luft zählt. Ohne Schrank ist alles offen. */
export type Shell = {
  /** Außenkanten vorn, hinten, unten und oben. */
  front: number; back: number; low: number; high: number;
  /** Glastür zu: Die Luft kommt nur unten hinein. */
  shut: boolean;
  /** Geschlossene Rückwand: Die Luft geht nur durchs Dach hinaus. */
  walled: boolean;
  /** Öffnungen oder Lüfter im Dach. Leer heißt, dass die Luft bei geschlossener Rückwand im Schrank bleibt oder vorn wieder herauskommt. */
  roof: [x: number, z: number][];
};

/** Im Rack geht die Luft von vorn nach hinten durch jedes Gerät. Davor und dahinter sucht sie sich den Weg, den Tür und Rückwand lassen. */
export function rackPaths(devices: THREE.Box3[], shell?: Shell): Path[] {
  return devices.flatMap(({ min, max }, number) => [0.2, 0.5, 0.8].map((share, line) => {
    const y = (min.y + max.y) / 2, z = THREE.MathUtils.lerp(min.z, max.z, share);
    const points = [at(max.x, y, z), at(min.x, y, z)];
    // Steigt hinter dem tiefsten Gerät darüber auf.
    const deep = Math.min(...devices.filter((other) => other.max.y >= max.y).map((other) => other.min.x));
    const behind = Math.max((shell?.back ?? 0) + 14, deep - 30);
    if (shell?.walled && !shell.roof.length) {
      // Hinten und oben geht nichts hinaus: Die warme Luft läuft oben zurück nach vorn, bei offener Tür hinaus und sonst wieder in die Geräte.
      const gap = shell.front * 0.45;
      const roof = shell.high - 40 - line * 8;
      const back = [...points, at(behind, y + 20, z), at(behind, roof, z), at(gap - 50, roof, z)];
      return shell.shut ? path([at(gap, y, z), ...back, at(gap, roof - 50, z), at(gap, y + 6, z)], -1, number * 3 + line) : path([at(max.x + 260, y, z), ...back, at(shell.front + 200, roof + 30, z)], 0.4, number * 3 + line);
    }
    if (!shell?.shut) points.unshift(at(max.x + 260, y, z));
    else {
      const gap = shell.front * 0.45;
      points.unshift(at(shell.front + 90, shell.low - 60, z), at(gap, shell.low + 4, z), at(gap, (shell.low + y) / 2, z));
    }
    // Ein Dachlüfter zieht auch hinter einer Gittertür einen Teil der Luft nach oben.
    if (!shell?.walled && !(shell?.roof.length && line === 1)) points.push(at(Math.min(min.x - 260, (shell?.back ?? 0) - 160), y, z));
    else {
      const [x, side] = shell.roof[(number + line) % shell.roof.length] ?? [shell.back + 40, z];
      points.push(at(behind, y + 20, z), at(behind, (y + shell.high) / 2, (z + side) / 2), at(x, shell.high - 12, side), at(x, shell.high + 170, side));
    }
    return path(points, 0.5, number * 3 + line);
  }));
}
