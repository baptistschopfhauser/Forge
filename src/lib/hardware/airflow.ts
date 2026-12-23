import * as THREE from "three";
import { caseInlets } from "@/lib/models/case";
import { blowsOut } from "@/lib/models/gpu";
import { AIR_WATT } from "./power";
import type { RigItem } from "./rig-layout";

/** Jeder Lüfter eines Radiators zählt einzeln. */
export function airSpots(items: RigItem[]) {
  return items.flatMap((item) => {
    if (!item.air) return [];
    const { spec, matrix, air } = item;
    const radiator = spec.kind === "radiator";
    const count = radiator ? spec.fans : 1;
    const size = radiator ? spec.fan : spec.kind === "fan" ? spec.size : 120;
    const volume = size ** 3 * (spec.kind === "fan" ? spec.rpm : 1500);
    return Array.from({ length: count }, (_, index) => ({ size, volume, radiator, out: air.out, to: new THREE.Vector3(...air.to), at: new THREE.Vector3((index - (count - 1) / 2) * size, 0, 0).applyMatrix4(matrix) }));
  });
}

/** Freiblasend schafft ein 120er bei 1500 U/min gut 90 m³/h. Gitter, Filter und Einbauten lassen im Gehäuse etwa die Hälfte übrig. */
const M3H = 1.8e-8;
/** Netzteillüfter und offene Gitter, auch ganz ohne Gehäuselüfter. */
const DRAFT = 30;
/** shortcut: Schmale Schlitze am Rand kosten Frontlüfter etwa 40 % Luft, aus Vergleichstests mit und ohne Frontblende geschätzt. Genauer ginge es nur mit Messwerten je Gehäuse. */
const SLITS = 0.6;

/**
 * Luft und Wärme eines Aufbaus, grob geschätzt aus Lüftergröße und Drehzahl. Keine Strömungsrechnung.
 * Mehr Luft rein als raus ergibt Überdruck. `front` nennt, wo die Luft bei geschlossener Front hereinkommt.
 * `card`: ob die Grafikkarte ihre Wärme ins Gehäuse gibt oder hinten hinausbläst. Dann zählen von `gpu` Watt nur rund 20 %.
 */
export function airflow(items: RigItem[], watts: number, gpu = 0) {
  const spots = airSpots(items);
  const shell = items.find((item) => item.piece === "body")?.spec;
  const inlets = shell?.kind === "case" ? caseInlets(shell) : [];
  const open = shell?.kind === "case" && (shell.shape === "open" || shell.shape === "bench");
  const front = shell?.kind !== "case" || open || inlets.includes("face") ? undefined : shell.front === "glass" ? ("glass" as const) : inlets;
  const sum = (out: boolean) => spots.reduce((total, spot) => total + (spot.out === out ? spot.volume * (front && spot.to.x < -0.9 && !out ? SLITS : 1) : 0), 0) * M3H;
  const [input, output] = [sum(false), sum(true)];
  const flow = Math.max(input, output) + DRAFT;
  const balance: "over" | "under" | "even" | "none" = !spots.length ? "none" : input > output * 1.15 ? "over" : output > input * 1.15 ? "under" : "even";
  const out = spots.filter((spot) => spot.out).length;
  const chip = items.find((item) => item.slot === "gpu" && !item.ghost)?.spec;
  const card = chip?.kind !== "gpu" || chip.block ? undefined : blowsOut(chip) ? ("out" as const) : ("in" as const);
  return { in: spots.length - out, out, flow, rise: (watts - (card === "out" ? gpu * 0.8 : 0)) / (AIR_WATT * flow), balance, front, open, card };
}
