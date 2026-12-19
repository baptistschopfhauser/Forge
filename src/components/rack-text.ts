import type { Cabinet, RackUnit } from "@/lib/hardware/racks";

export const CABINET_STYLE: Record<Cabinet["style"], string> = { wall: "Wandgehäuse", wallframe: "Wandgestell", frame: "Offenes Rack", floor: "Standschrank" };

export const number = (value: number, digits = 0) => value.toLocaleString("de", { maximumFractionDigits: digits });

/** Belegte Höheneinheiten, gezählt von unten. */
export const levels = ({ pos, u }: { pos: number; u: number }) => (u === 1 ? `${pos}` : `${pos}–${pos + u - 1}`);

/** Die Angaben, auf die es beim Einbau ankommt. */
export function unitFacts(unit: RackUnit) {
  return [
    `${unit.u} HE`,
    `${number(unit.depthMm)} mm tief`,
    `${number(unit.kg, 1)} kg`,
    unit.supply ? `liefert ${number(unit.supply)} W` : unit.watt ? `bis ${number(unit.watt)} W` : undefined,
    unit.poe ? `${number(unit.poe)} W PoE` : undefined,
    unit.sockets ? `${unit.sockets.count}× ${unit.sockets.type}` : undefined,
    unit.rj45 ? `${unit.rj45}× RJ45` : undefined,
    unit.sfp ? `${unit.sfp}× SFP` : undefined,
    unit.bays ? `${unit.bays} ${unit.bays === 1 ? "Schacht" : "Schächte"}` : undefined,
  ].filter(Boolean).join(" · ");
}
