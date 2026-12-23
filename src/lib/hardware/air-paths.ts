import * as THREE from "three";
import { modelOf } from "@/lib/models";
import { breathesSideways, caseInlets, FOOT } from "@/lib/models/case";
import { blowsDown } from "@/lib/models/coolers";
import { blowsOut, flowThrough } from "@/lib/models/gpu";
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

/** Wie `path`, nur wird die Luft am Punkt `hot` warm. */
function through(points: THREE.Vector3[], hot: number, number: number): Path {
  // Punkte, die in engen Gehäusen an der Wand aufeinanderliegen, gäben Schlaufen.
  const kept: THREE.Vector3[] = [];
  let warm = 0;
  points.forEach((point, index) => {
    if (!kept.length || point.distanceTo(kept.at(-1)!) > 8) kept.push(point);
    if (index === hot) warm = kept.length - 1;
  });
  const run = (end: number) => kept.slice(1, end + 1).reduce((sum, point, index) => sum + point.distanceTo(kept[index]), 0);
  return path(kept, run(warm) / run(kept.length - 1), number);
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

  return [...caseLines(entries, exits, warm, outer, inlets), ...partLines(items, exits, outer)];
}

function caseLines(entries: Spot[], exits: Spot[], warm: THREE.Box3[], outer: V3, inlets: ReturnType<typeof caseInlets>): Path[] {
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

/**
 * Luft durch die Teile mit eigenem Lüfter. Die Grafikkarte zieht von unten an, Wärme geht oben an der Kante, durch die Rückplatte
 * oder hinten durch die Slotblende hinaus. Der Turmkühler bläst von vorn nach hinten, das Netzteil von seinem Lüfter zur Netzbuchse.
 */
function partLines(items: RigItem[], exits: Spot[], [D, H, W]: V3): Path[] {
  const inside = new THREE.Box3(at(-D / 2 + 10, -H / 2 + 10, -W / 2 + 10), at(D / 2 - 10, H / 2 - 10, W / 2 - 10));
  const keep = (point: THREE.Vector3) => inside.clampPoint(point, point);
  const nearest = (list: Spot[], point: THREE.Vector3) => list.reduce((best, spot) => (spot.at.distanceToSquared(point) < best.at.distanceToSquared(point) ? spot : best));
  // Warme Luft zum nächsten Auslass, die Wege daneben treffen ihn nicht alle in der Mitte.
  const leave = (points: THREE.Vector3[], spread: number) => {
    const exit = nearest(exits, points.at(-1)!);
    const side = new THREE.Vector3().crossVectors(exit.to, Math.abs(exit.to.y) > 0.9 ? at(1, 0, 0) : UP).normalize().multiplyScalar(spread * exit.size);
    return [...points, exit.at.clone().add(side).addScaledVector(exit.to, -exit.size * 0.35), exit.at.clone().add(side).addScaledVector(exit.to, exit.size * 1.1)];
  };
  // Bläst ein Teil seine Luft nicht schon zum Gehäuse hinaus, zieht sie weiter zum nächsten Auslass.
  const finish = (points: THREE.Vector3[], spread: number) => (inside.containsPoint(points.at(-1)!) ? leave(points, spread) : points);
  const lines: Path[] = [];
  for (const item of items) {
    if (item.ghost) continue;
    const { spec } = item;
    const place = (x: number, y: number, z: number) => at(x, y, z).applyMatrix4(item.matrix);
    const number = lines.length + 40;
    if (spec.kind === "gpu" && !spec.block) {
      const [L, T, Hc] = spec.size;
      if (blowsOut(spec)) {
        // Walzenlüfter am Ende der Karte, die Luft läuft unter der Haube zur Slotblende.
        for (const z of [-0.2, 0.05, 0.3]) lines.push(through(finish([keep(place(L / 2 - 30, -T / 2 - 70, Hc * z)), place(L / 2 - 36, -T / 2 + 2, Hc * z), place(L / 2 - 60, 0, Hc * z), place(0, 0, Hc * z), place(-L / 2 + 6, 0, Hc * z), place(-L / 2 - 50, 0, Hc * z), place(-L / 2 - 150, 0, Hc * z)], z), 3, lines.length + number));
        continue;
      }
      const count = Math.max(2, spec.fans);
      for (let fan = 0; fan < count; fan++) {
        const x = -L / 2 + (L * (fan + 0.5)) / count;
        const points = [keep(place(x + 40, -T / 2 - 70, 0)), keep(place(x, -T / 2 - 20, 0)), place(x, -T / 2 + 4, 0), place(x, 0, 0)];
        if (fan === count - 1 && flowThrough(spec)) points.push(place(x + 6, T / 2 + 6, 0), keep(place(x + 10, T / 2 + 60, 0)));
        else if (fan === 0) points.push(place(-L / 2 + 8, 0, Hc * 0.1), place(-L / 2 - 50, 0, Hc * 0.1), place(-L / 2 - 150, 0, Hc * 0.1));
        else points.push(place(x - 8, 0, Hc / 2 + 4), keep(place(x - 16, 50, Hc / 2 + 30)));
        lines.push(through(finish(points, fan % 2 ? 0.2 : -0.2), 3, number + fan));
      }
    } else if (spec.kind === "air" && item.slot === "cooler") {
      const { min, max } = modelOf(spec).bounds;
      const [cx, cy, cz] = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
      for (const share of [-0.22, 0.22]) {
        const y = cy + share * (max.y - min.y);
        const points = blowsDown(spec)
          ? [keep(place(cx + share * 60, y, max.z + 70)), place(cx, y, max.z), place(cx, y, min.z + 14), place(cx, y + Math.sign(share) * (max.y - min.y) * 0.7, min.z + 14)]
          : [keep(place(max.x + 80, y, cz)), place(max.x + 2, y, cz), place(cx, y, cz), place(min.x - 2, y, cz), keep(place(min.x - 50, y, cz))];
        lines.push(through(leave(points, share), 2, number + (share > 0 ? 1 : 0)));
      }
    } else if (spec.kind === "psu") {
      const [L, Hp, Wp] = spec.size;
      const down = at(0, -1, 0).transformDirection(item.matrix).y < -0.9;
      for (const share of [-0.18, 0.18]) {
        const z = share * Wp;
        // Steht der Lüfter unten, kommt die Luft zwischen den Füßen herein.
        const start = spec.crps ? [place(L / 2 + 60, 0, z), place(L / 2 - 4, 0, z)] : down ? [at(place(0, 0, z).x, -H / 2 + 4, W / 2 + 110), at(place(share * L, 0, z).x, -H / 2 - FOOT / 2, place(0, 0, z).z), place(share * L, -Hp / 2 - 2, z)] : [keep(place(share * L, -Hp / 2 - 60, z)), place(share * L, -Hp / 2 - 2, z)];
        lines.push(through(finish([...start, place(0, 0, z), place(-L / 2 + 6, 0, z), place(-L / 2 - 40, 0, z), place(-L / 2 - 140, 0, z)], share), start.length, number + (share > 0 ? 1 : 0)));
      }
    }
  }
  return lines;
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
