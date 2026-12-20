import * as THREE from "three";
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

/** Was ein Kubikmeter Luft je Stunde bei einem Grad Erwärmung an Watt mitnimmt. */
export const AIR_WATT = 0.335;
/** Freiblasend schafft ein 120er bei 1500 U/min gut 90 m³/h. Gitter, Filter und Einbauten lassen im Gehäuse etwa die Hälfte übrig. */
const M3H = 1.8e-8;
/** Netzteillüfter und offene Gitter, auch ganz ohne Gehäuselüfter. */
const DRAFT = 30;

/**
 * Luft und Wärme eines Aufbaus, grob geschätzt aus Lüftergröße und Drehzahl. Keine Strömungsrechnung.
 * Mehr Luft rein als raus ergibt Überdruck.
 */
export function airflow(items: RigItem[], watts: number) {
  const spots = airSpots(items);
  const sum = (out: boolean) => spots.reduce((total, spot) => total + (spot.out === out ? spot.volume : 0), 0) * M3H;
  const [input, output] = [sum(false), sum(true)];
  const flow = Math.max(input, output) + DRAFT;
  const balance: "over" | "under" | "even" | "none" = !spots.length ? "none" : input > output * 1.15 ? "over" : output > input * 1.15 ? "under" : "even";
  const out = spots.filter((spot) => spot.out).length;
  return { in: spots.length - out, out, flow, rise: watts / (AIR_WATT * flow), balance };
}
