import { rackExtras, type Rack } from "@/lib/hardware/rack-plan";
import { ROOF, type Cabinet, type RackUnit } from "@/lib/hardware/racks";

export const CABINET_STYLE: Record<Cabinet["style"], string> = { wall: "Wandgehäuse", wallframe: "Wandgestell", frame: "Offenes Rack", floor: "Standschrank" };

export const number = (value: number, digits = 0) => value.toLocaleString("de", { maximumFractionDigits: digits });

/** Belegte Höheneinheiten, gezählt von unten. */
export const levels = ({ pos, u }: { pos: number; u: number }) => (u === 0 ? (pos === ROOF ? "Dach" : pos === 0 ? "links" : "rechts") : u === 1 ? `${pos}` : `${pos}–${pos + u - 1}`);

/** `extra` sind geschätzte Kleinteile, `own` ein selbst gebauter Server, dessen Preis aus seinen Teilen kommt. */
export type ShoppingLine = { id: string; brand: string; name: string; price: number; count: number; guess?: boolean; own?: boolean; extra?: boolean };

/** Was für das Rack zu kaufen ist, gleiche Geräte und Laufwerke zusammengefasst. */
export function shoppingLines(rack: Rack): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  const add = (line: ShoppingLine) => {
    const known = lines.get(line.id);
    if (known) known.count += line.count;
    else lines.set(line.id, line);
  };
  add({ ...rack.cabinet, count: 1, guess: !!rack.cabinet.guess });
  for (const { id, brand, name, price, guess, box } of rack.units) add({ id: box ? `${id}:${name}` : id, brand, name, price, count: 1, guess: guess?.includes("Preis"), own: !!box });
  for (const { disks } of rack.units) if (disks) add({ ...disks.part, count: disks.count });
  for (const extra of rackExtras(rack.units)) add({ ...extra, brand: "", extra: true });
  return [...lines.values()];
}

/** Die Angaben, auf die es beim Einbau ankommt. */
export function unitFacts(unit: RackUnit) {
  return [
    unit.u ? `${unit.u} HE` : unit.roof ? "im Dach" : `senkrecht, ${number(unit.longMm!)} mm lang`,
    unit.u ? `${number(unit.depthMm)} mm tief` : undefined,
    `${number(unit.kg, 1)} kg`,
    unit.supply ? `${unit.kind === "pdu" ? "bis" : "liefert"} ${number(unit.supply)} W` : unit.watt ? `bis ${number(unit.watt)} W` : undefined,
    unit.fans ? `${unit.fans} Lüfter` : undefined,
    unit.flow ? `${number(unit.flow)} m³/h` : undefined,
    unit.poe ? `${number(unit.poe)} W PoE` : undefined,
    unit.sockets ? `${unit.sockets.count}× ${unit.sockets.type}${unit.sockets.c19 ? ` und ${unit.sockets.c19}× C19` : ""}` : undefined,
    unit.plug ? `Stecker ${unit.plug}` : undefined,
    unit.rj45 ? `${unit.rj45}× RJ45` : undefined,
    unit.sfp ? `${unit.sfp}× SFP` : undefined,
    unit.bays ? `${unit.bays} ${unit.bays === 1 ? "Schacht" : "Schächte"}${unit.small ? " für 2,5 Zoll" : ""}` : undefined,
  ].filter(Boolean).join(" · ");
}
