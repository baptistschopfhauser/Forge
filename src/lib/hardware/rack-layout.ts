import * as THREE from "three";
import type { Spec } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { cabinetBase, portOf, roofX, stripSpots } from "@/lib/models/rack";
import type { Shell } from "./air-paths";
import { HE, isShut, isWalled, type RackUnit } from "./racks";
import type { Placed, Rack } from "./rack-plan";
import { layoutPart, type Tone } from "./rig-layout";
import type { Check } from "./types";

export type RackPiece = { key: string; unit?: string; name?: string; piece?: "door" | "side"; spec: Spec; matrix: THREE.Matrix4; tone?: Tone };

/** Ein Gerät, die Frontplatte liegt auf x = 0. */
export function layoutUnit(unit: RackUnit): { spec: Spec; matrix: THREE.Matrix4 }[] {
  // Die Haltewinkel der Rackgehäuse sitzen 3 mm hinter der Front.
  if (unit.box) return layoutPart(unit.box).map(({ spec, matrix }) => ({ spec, matrix: new THREE.Matrix4().makeTranslation(3 - unit.box!.outerMm![1] / 2, 0, 0).multiply(matrix) }));
  const { u, paint, rj45, sfp, poe, bays, sockets, brush, brand, cords, name, longMm, fans, roof, vented, rings } = unit;
  return [{ spec: { kind: "unit", type: unit.kind, u, depth: unit.depthMm, paint, rj45, sfp, poe, bays, sockets, brush, brand, cords, label: name, long: longMm, fans, roof, vented, rings }, matrix: new THREE.Matrix4() }];
}

const CORDS = ["#3f7fd6", "#3f7fd6", "#e8eae8", "#3f7fd6", "#e6b15a", "#e8eae8"];

/** Patchkabel vom Patchpanel zum nächsten Switch, solange beide dicht beieinander sitzen. */
function patchCords(units: Placed[]): RackPiece[] {
  return units.filter((unit) => unit.kind === "patch").flatMap((panel) => {
    const target = units.filter((unit) => unit.kind === "switch" && (unit.rj45 ?? 0) > 4 && Math.abs(unit.pos - panel.pos) <= 3).sort((a, b) => Math.abs(a.pos - panel.pos) - Math.abs(b.pos - panel.pos))[0];
    if (!target) return [];
    const at = (unit: Placed, port: V3): V3 => [port[0], port[1] + (unit.pos - 1 + unit.u / 2) * HE, port[2]];
    // Buchse 24 sitzt rechts, dort beginnt auch die Zählung am Switch.
    return Array.from({ length: 10 }, (_, index) => ({
      key: `kabel-${panel.key}-${index}`, matrix: new THREE.Matrix4(),
      spec: { kind: "patch" as const, color: CORDS[index % CORDS.length], from: at(panel, portOf({ type: "patch" }, 23 - index * 2)), to: at(target, portOf({ type: "switch", sfp: target.sfp }, index * 2 + (target.pos > panel.pos ? 1 : 0))) },
    }));
  });
}

/** Eine senkrechte Leiste hängt hinter den hinteren Schienen, die Buchsen zeigen nach hinten. */
function sideSeat({ cabinet }: Rack, strip: Placed, rear: number) {
  const z = (strip.pos === 0 ? 1 : -1) * (cabinet.outerMm[0] / 2 - 34);
  return new THREE.Matrix4().makeTranslation(-rear - 16 - strip.depthMm, (cabinet.units * HE) / 2, z).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
}

/** Netzkabel von den Geräten zu den senkrechten Leisten, der Reihe nach von oben. */
function powerCords(rack: Rack, rear: number): RackPiece[] {
  const strips = rack.units.filter((unit) => !unit.u && unit.sockets && unit.longMm);
  const free = strips.map((strip) => ({ seat: sideSeat(rack, strip, rear), spots: stripSpots({ long: strip.longMm!, sockets: strip.sockets! }).filter((spot) => !spot.big) }));
  if (!free.length) return [];
  return rack.units.filter((unit) => unit.u && unit.cords).flatMap((unit) => Array.from({ length: unit.cords }, (_, index) => {
    const strip = free[index % free.length].spots.length ? free[index % free.length] : free.find((item) => item.spots.length);
    if (!strip) return [];
    const y = (unit.pos - 1 + unit.u / 2) * HE;
    const height = (at: number) => new THREE.Vector3(0, 0, at).applyMatrix4(strip.seat);
    const spot = strip.spots.reduce((best, item) => (Math.abs(height(item.at).y - y) < Math.abs(height(best.at).y - y) ? item : best));
    strip.spots.splice(strip.spots.indexOf(spot), 1);
    const to = height(spot.at);
    return [{ key: `netz-${unit.key}-${index}`, spec: { kind: "patch" as const, power: true, color: "#14171a", from: [-unit.depthMm - 5, y, 171 - index * 62] as V3, to: [to.x - 2, to.y, to.z] as V3 }, matrix: new THREE.Matrix4() }];
  }).flat());
}

export function layoutRackPlan(rack: Rack, checks: Check[], doorOpen: boolean) {
  const { cabinet, units } = rack;
  const [W, D, H] = cabinet.outerMm;
  const [near, far] = cabinet.railsMm;
  const deepest = Math.max(0, ...units.map((unit) => unit.depthMm));
  const open = cabinet.style === "frame" || cabinet.style === "wallframe";
  // Offene Gestelle zieht man auf die Gerätetiefe, im Schrank sitzen die hinteren Schienen üblich bei 740 mm.
  const rear = open ? Math.min(far, Math.max(near, deepest)) : Math.min(far, Math.max(near, cabinet.style === "floor" ? 740 : far));
  const base = { kind: "cabinet" as const, style: cabinet.style, units: cabinet.units, outer: [W, open ? rear : D, H] as [number, number, number], rear, door: cabinet.door, vents: cabinet.vents, paint: cabinet.paint };
  const { front, low } = cabinetBase(base);
  const pieces: RackPiece[] = [{ key: "body", spec: { ...base, piece: "body" }, matrix: new THREE.Matrix4() }];
  if (!open) pieces.push({ key: "side", piece: "side", spec: { ...base, piece: "side" }, matrix: new THREE.Matrix4() });
  if (cabinet.door) {
    pieces.push({ key: "door", piece: "door", spec: { ...base, piece: "door" }, matrix: new THREE.Matrix4().makeTranslation(front - 16, low, -W / 2).multiply(new THREE.Matrix4().makeRotationY(doorOpen ? 2.25 : 0)) });
  }
  for (const unit of units) {
    const bad = checks.filter((check) => check.partIds.includes(unit.key));
    const tone: Tone = bad.some((check) => check.severity === "block") ? "bad" : bad.some((check) => check.severity === "warn") ? "warn" : "ok";
    const seat = unit.roof ? new THREE.Matrix4().makeTranslation(roofX(base), low + H, 0) : !unit.u ? sideSeat(rack, unit, rear) : new THREE.Matrix4().makeTranslation(0, (unit.pos - 1 + unit.u / 2) * HE, 0);
    layoutUnit(unit).forEach(({ spec, matrix }, index) => pieces.push({ key: `${unit.key}-${index}`, unit: unit.key, name: `${unit.brand} ${unit.name}`, spec, matrix: seat.clone().multiply(matrix), tone: index ? "ok" : tone }));
  }
  // Wo die Luft hinein und hinaus kann.
  const x = roofX(base);
  const fans = units.some((unit) => unit.roof);
  const shell: Shell | undefined = open ? undefined : {
    front, back: front - D, low, high: low + H, shut: isShut(cabinet) && !doorOpen, walled: isWalled(cabinet),
    roof: fans || (cabinet.vents && cabinet.style === "wall") ? [[x, -67], [x, 67]] : [],
  };
  return { shell, pieces: [...pieces, ...patchCords(units), ...powerCords(rack, rear)], low, size: [open ? rear : D, H, W] as [number, number, number] };
}
