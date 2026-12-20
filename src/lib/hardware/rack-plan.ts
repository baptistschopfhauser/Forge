import { verdict, type Verdict } from "./compatibility";
import { getPart, PARTS_BY } from "./catalog";
import { totalPrice } from "./estimate";
import { diskLine, rigGrams } from "./facts";
import { addLevels, noise } from "./noise";
import { AIR_WATT, powerDraw, wallWatts } from "./power";
import { CABINETS, hasSides, HE, isShut, RACK_UNITS, ROOF, SIDE_SPOTS, type Cabinet, type RackTemplate, type RackUnit, type UnitKind } from "./racks";
import { resolve } from "./resolve";
import { templateById } from "./templates";
import type { Build, Check, Storage } from "./types";

/**
 * `pos` ist die unterste Höheneinheit, gezählt ab 1 von unten. Senkrechte Leisten sitzen auf `SIDE_SPOTS`, Dachlüfter auf `ROOF`.
 * `ref` ist ein Gerät, `build:<id>` oder `template:<id>`. `disks` sind die Laufwerke in einem fertigen Server oder NAS.
 */
export type RackItem = { key: string; ref: string; pos: number; disks?: { id: string; count: number } };
/** `cabinet` ist leer, solange noch kein Rack gewählt ist. */
export type RackPlan = { name: string; cabinet: string; items: RackItem[] };
export type Placed = RackUnit & { key: string; pos: number; disks?: { part: Storage; count: number } };
export type Rack = { cabinet: Cabinet; units: Placed[]; gone: RackItem[] };

/** Platz für Stecker und Kabel hinter dem Gerät. */
const PLUGS = 60;
/** Ein Ampere an der Steckdose, der Haushaltsstromkreis hat 16 davon. */
const VOLT = 230;
const byId = new Map(RACK_UNITS.map((unit) => [unit.id, unit]));
/** Schweres nach unten, Netzwerk nach oben. Was oben sitzt, steht hier in der Reihenfolge von oben. */
const LOW: UnitKind[] = ["ups", "server", "nas", "console", "shelf"];
const HIGH: UnitKind[] = ["fan", "patch", "switch", "gateway", "pdu", "panel"];

/** Ein selbst gebauter Rechner im Rackgehäuse. Andere Gehäuse passen nicht auf die Schienen. */
export function buildUnit(build: Pick<Build, "name" | "parts"> & Partial<Build>, ref: string): RackUnit | undefined {
  const full = { id: ref, profile: "server", resolution: "1080", updatedAt: 0, ...build } as Build;
  const resolved = resolve(full);
  const { box } = resolved;
  if (box?.style !== "rack" || !box.outerMm) return undefined;
  return {
    id: `rack-${box.id}`, brand: "Eigener Build", name: build.name, kind: "server", box, paint: box.paint ?? "#1a1c1e",
    u: Math.max(1, Math.round(box.outerMm[2] / HE)), depthMm: box.outerMm[1], kg: rigGrams(resolved) / 1000,
    watt: Math.round(wallWatts(powerDraw(resolved).watts, resolved.psu)), price: totalPrice(full), cords: resolved.psu?.modules ?? 1,
    db: noise(resolved).full,
  };
}

export function unitByRef(ref: string, builds: Build[]): RackUnit | undefined {
  const [kind, id] = ref.split(":");
  if (id === undefined) return byId.get(ref);
  const source = kind === "build" ? builds.find((build) => build.id === id) : templateById(id);
  const unit = source && buildUnit(source, ref);
  return unit && kind === "template" ? { ...unit, brand: "Vorlage" } : unit;
}

/** Was in die Schächte passt, je Größe das günstigste Laufwerk, das für Dauerbetrieb gedacht ist. */
export function diskChoices({ small, bays = 1 }: Pick<RackUnit, "small" | "bays">): Storage[] {
  const steady = (drive: Storage) => { const line = diskLine(drive); return !line.desktop && (line.bays ?? Infinity) >= bays; };
  const drives = (PARTS_BY.storage as Storage[]).filter((drive) => (small ? drive.form === "2.5" && !/A400/.test(drive.name) : drive.form === "3.5" && drive.iface === "SATA" && steady(drive)));
  const best = new Map<number, Storage>();
  for (const drive of drives) if (drive.price < (best.get(drive.capacityGb)?.price ?? Infinity)) best.set(drive.capacityGb, drive);
  return [...best.values()].sort((a, b) => a.capacityGb - b.capacityGb);
}

export const cabinetById = (id: string) => CABINETS.find((item) => item.id === id) ?? CABINETS[0];

export function resolveRack(plan: RackPlan, builds: Build[]): Rack {
  const units: Placed[] = [];
  const gone: RackItem[] = [];
  // Ein volles Rack enthält oft dutzendfach denselben Server, gerechnet wird er einmal.
  const known = new Map([...new Set(plan.items.map((item) => item.ref))].map((ref) => [ref, unitByRef(ref, builds)]));
  for (const item of plan.items) {
    const unit = known.get(item.ref);
    const drive = item.disks && getPart(item.disks.id);
    const disks = drive?.category === "storage" && unit?.bays ? { part: drive, count: Math.min(item.disks!.count, unit.bays) } : undefined;
    if (unit) units.push({ ...unit, key: item.key, pos: item.pos, disks });
    else gone.push(item);
  }
  return { cabinet: cabinetById(plan.cabinet), units: units.sort((a, b) => b.pos - a.pos), gone };
}

const overlap = (a: Pick<Placed, "pos" | "u">, b: Pick<Placed, "pos" | "u">) => (a.u && b.u ? a.pos < b.pos + b.u && b.pos < a.pos + a.u : !a.u && !b.u && a.pos === b.pos);
const isFree = ({ cabinet, units }: Rack, pos: number, u: number, except?: string) =>
  (!u || (pos >= 1 && pos + u - 1 <= cabinet.units)) && !units.some((unit) => unit.key !== except && overlap(unit, { pos, u }));
type Seat = Pick<RackUnit, "kind" | "u"> & Partial<Pick<RackUnit, "id" | "roof">>;
/** Plätze ohne Höheneinheit: hinten neben den Schienen oder im Dach. */
const offRails = (cabinet: Cabinet, { id, roof }: Seat) => (roof ? (cabinet.roofs?.includes(id!) ? [ROOF] : []) : hasSides(cabinet) ? SIDE_SPOTS : []);

/** Freier Platz für ein Gerät, Schweres von unten gesucht, Netzwerk von oben. */
export function freeSlot(rack: Rack, unit: Seat, [from, to] = [1, rack.cabinet.units]): number | undefined {
  if (!unit.u) return offRails(rack.cabinet, unit).find((pos) => (to > 0 || (pos >= from && pos <= to)) && isFree(rack, pos, 0));
  const spots = Array.from({ length: Math.max(0, to - from + 2 - unit.u) }, (_, index) => from + index);
  return (HIGH.includes(unit.kind) ? spots.reverse() : spots).find((pos) => isFree(rack, pos, unit.u));
}

/** Nächster freier Platz über oder unter dem Gerät, auch über Nachbarn hinweg. */
export function shiftSlot(rack: Rack, key: string, step: 1 | -1): number | undefined {
  const unit = rack.units.find((item) => item.key === key);
  if (!unit) return undefined;
  if (!unit.u) return offRails(rack.cabinet, unit).find((pos) => isFree(rack, pos, 0, key) && pos !== unit.pos);
  for (let pos = unit.pos + step; pos >= 1 && pos + unit.u - 1 <= rack.cabinet.units; pos += step) if (isFree(rack, pos, unit.u, key)) return pos;
  return undefined;
}

/** Freie Bereiche, von oben nach unten. */
export function gaps(rack: Rack): [from: number, to: number][] {
  const list: [number, number][] = [];
  for (let pos = rack.cabinet.units; pos >= 1; pos--) {
    if (!isFree(rack, pos, 1)) continue;
    const last = list.at(-1);
    if (last && last[0] === pos + 1) last[0] = pos;
    else list.push([pos, pos]);
  }
  return list;
}

/** Ordnet alles neu: USV und Server unten, Patchpanel, Switch und Gateway oben. Was nicht passt, behält seinen Platz. */
export function arrange(rack: Rack): Map<string, number> {
  const rank = (unit: Placed) => (LOW.includes(unit.kind) ? LOW.indexOf(unit.kind) : LOW.length + HIGH.indexOf(unit.kind));
  const order = [...rack.units].sort((a, b) => rank(a) - rank(b) || b.kg - a.kg);
  const next: Rack = { ...rack, units: [] };
  const spots = new Map<string, number>();
  for (const unit of order) {
    const pos = freeSlot(next, unit);
    if (pos === undefined) continue;
    next.units.push({ ...unit, pos });
    spots.set(unit.key, pos);
  }
  return spots;
}

export function fromTemplate(template: RackTemplate, builds: Build[] = []): RackPlan {
  const items = template.refs.map((ref, index) => ({ key: `${template.id}-${index}`, ref, pos: 0 }));
  const spots = arrange(resolveRack({ name: template.name, cabinet: template.cabinet, items }, builds));
  return { name: template.name, cabinet: template.cabinet, items: items.map((item) => ({ ...item, pos: spots.get(item.key) ?? 1 })) };
}

const sum = (units: RackUnit[], read: (unit: RackUnit) => number | undefined) => units.reduce((total, unit) => total + (read(unit) ?? 0), 0);

export type Extra = { id: string; name: string; count: number; price: number };

/** Kleinteile, die erfahrungsgemäß fehlen. Stückzahl und Preise sind Schätzungen. */
export function rackExtras(units: RackUnit[]): Extra[] {
  const level = units.filter((unit) => unit.u);
  // Kaltgerätekabel an C13-Buchsen braucht, was an keine Schuko-Buchse mehr passt. Schuko-Kabel liegen den Geräten bei.
  const schuko = sum(units.filter((unit) => unit.sockets?.type === "Schuko"), (unit) => unit.sockets!.count);
  const c13 = sum(units.filter((unit) => unit.sockets?.type === "C13"), (unit) => unit.sockets!.count);
  const list = [
    { id: "nuts", name: "Käfigmuttern mit Schrauben M6, 50 Stück", count: Math.ceil((level.length * 4) / 50), price: 15 },
    { id: "rails", name: "Gleitschienen für Server und NAS", count: units.filter((unit) => unit.kind === "server" || unit.kind === "nas").length, price: 55 },
    { id: "c14", name: "Kaltgerätekabel C13 auf C14", count: Math.min(c13, Math.max(0, sum(units, (unit) => unit.cords) - schuko)), price: 6 },
    { id: "patch", name: "Patchkabel Cat 6A, kurz", count: units.filter((unit) => ["server", "nas", "gateway", "switch"].includes(unit.kind)).length, price: 4 },
  ];
  return list.filter((extra) => extra.count);
}

export function rackTotals({ cabinet, units }: Rack) {
  const ups = units.filter((unit) => unit.kind === "ups");
  const strips = units.filter((unit) => unit.kind === "pdu");
  // Leisten mit C14-Stecker belegen selbst eine Buchse der USV.
  const behind = ups.length ? strips.filter((unit) => unit.plug === "C14").length : 0;
  return {
    used: sum(units, (unit) => unit.u),
    kg: sum(units, (unit) => unit.kg),
    watt: sum(units, (unit) => unit.watt),
    poe: sum(units, (unit) => unit.poe),
    cords: sum(units, (unit) => unit.cords),
    sockets: sum([...ups, ...strips], (unit) => unit.sockets?.count) - behind,
    supply: sum(ups, (unit) => unit.supply),
    price: cabinet.price + sum(units, (unit) => unit.price) + units.reduce((total, { disks }) => total + (disks ? disks.part.price * disks.count : 0), 0) + rackExtras(units).reduce((total, extra) => total + extra.price * extra.count, 0),
  };
}

/** So viel wärmer als der Raum darf es im geschlossenen Schrank werden. */
const WARMER = 15;
/**
 * Was ein geschlossener Schrank je Grad an Watt abgibt: über die Wände nach IEC TR 60890 mit 5,5 W je m² und K, und über seine Lüfter.
 * Gegen Gitter, Filter und Kabel bleibt von der Herstellerangabe etwa die Hälfte, ein Einschub ohne Öffnung im Dach wälzt nur um.
 */
export function rackCooling({ cabinet, units }: Rack) {
  const [w, d, h] = cabinet.outerMm.map((value) => value / 1000);
  const roof = sum(units.filter((unit) => unit.roof), (unit) => unit.flow);
  const trays = cabinet.vents || roof ? sum(units.filter((unit) => unit.u), (unit) => unit.flow) : 0;
  return { walls: 5.5 * (1.8 * h * (w + d) + 1.4 * w * d), fans: AIR_WATT * 0.5 * Math.max(roof, trays * 0.6) };
}

/** Lautstärke unter Last in 1 m Abstand. Ohne Herstellerangabe nach Bauart geschätzt. */
export function unitNoise({ kind, u, db, watt, poe }: RackUnit): number {
  if (db !== undefined) return db;
  if (kind === "server") return u === 1 ? 58 : 52;
  if (kind === "nas" || kind === "ups") return 45;
  if (kind === "switch" || kind === "gateway") return poe || watt >= 100 ? 42 : watt > 35 ? 35 : 0;
  return 0;
}

/** Laufzeit in Minuten. Zwischen voller und halber Last nach den beiden Messpunkten, darunter flacher. */
export function upsMinutes(unit: RackUnit, watt: number): number | undefined {
  if (!unit.minutes || !unit.supply || watt <= 0 || watt > unit.supply) return undefined;
  const [full, half] = unit.minutes;
  const load = watt / unit.supply;
  // shortcut: Exponent 1,2 unter halber Last ist geschätzt, genauer wären die Laufzeitkurven der Hersteller.
  return load >= 0.5 ? full * load ** -Math.log2(half / full) : half * (0.5 / load) ** 1.2;
}

const title = (unit: RackUnit) => (unit.box ? unit.name : `${unit.brand} ${unit.name}`);
const mm = (value: number) => `${Math.round(value).toLocaleString("de")} mm`;
const kg = (value: number) => `${(value < 10 ? Math.round(value * 10) / 10 : Math.round(value)).toLocaleString("de")} kg`;
const watts = (value: number) => `${Math.round(value).toLocaleString("de")} W`;

/** Alle Vergleiche für ein Rack. `partIds` nennt die betroffenen Geräte. */
export function auditRack(rack: Rack): Check[] {
  const { cabinet, units } = rack;
  const checks: Check[] = [];
  const add = (check: Omit<Check, "slots" | "partIds"> & { keys?: string[] }) => {
    const { keys = [], ...rest } = check;
    checks.push({ ...rest, slots: [], partIds: keys });
  };
  const total = rackTotals(rack);

  if (rack.gone.length) add({ id: "gone", severity: "warn", group: "nutzung", label: "Gelöschte Builds", title: rack.gone.length === 1 ? "Ein Server fehlt" : `${rack.gone.length} Server fehlen`, detail: "Der zugehörige Build wurde gelöscht oder steckt nicht mehr in einem Rackgehäuse." });
  if (!units.length) {
    add({ id: "empty", severity: "open", group: "nutzung", label: "Geräte", title: "Noch kein Gerät eingebaut", detail: "Füge einen Server, einen Switch oder eine USV hinzu." });
    return checks;
  }

  const high = units.filter((unit) => unit.u && (unit.pos < 1 || unit.pos + unit.u - 1 > cabinet.units));
  const clash = units.filter((unit) => unit.u && units.some((other) => other !== unit && overlap(other, unit)));
  const space = { group: "masse" as const, label: "Höheneinheiten", need: `${total.used} HE`, have: `${cabinet.units} HE`, fill: total.used / cabinet.units };
  if (total.used > cabinet.units) add({ id: "units", severity: "block", ...space, title: "Zu wenig Höheneinheiten", detail: "Nimm einen höheren Schrank oder ein Gerät heraus." });
  else if (high.length || clash.length) add({ id: "units", severity: "block", ...space, title: high.length ? "Ein Gerät ragt aus dem Rack" : "Zwei Geräte belegen dieselbe Höhe", detail: "„Automatisch anordnen“ verteilt alles neu.", keys: [...high, ...clash].map((unit) => unit.key) });
  else add({ id: "units", severity: "ok", ...space, title: "Alles findet Platz", detail: "", basis: "norm" });

  const lost = units.filter((unit) => unit.roof && !cabinet.roofs?.includes(unit.id));
  if (lost.length) add({ id: "roof", severity: "block", group: "masse", label: "Dachlüfter", title: `${title(lost[0])} passt nicht auf dieses Dach`, detail: cabinet.roofs?.length ? "Für diesen Schrank gibt es einen eigenen Dachlüfter." : "Das Dach hat keinen vorbereiteten Platz. Nimm einen Lüftereinschub mit 1 HE.", keys: lost.map((unit) => unit.key) });

  const upright = units.filter((unit) => !unit.u && !unit.roof);
  const long = upright.filter((unit) => unit.longMm! > cabinet.units * HE);
  const side = { group: "masse" as const, label: "Senkrechte Leisten", basis: "norm" as const };
  if (upright.length && !hasSides(cabinet)) add({ id: "side", severity: "block", ...side, title: "Kein Platz für senkrechte Leisten", detail: "Im Wandgehäuse hängt hinten nichts neben den Schienen. Nimm eine Leiste mit 1 HE.", keys: upright.map((unit) => unit.key) });
  else if (long.length) add({ id: "side", severity: "block", ...side, title: `${title(long[0])} ist zu lang`, detail: "Die Leiste ragt über die Schienen hinaus.", need: mm(long[0].longMm!), have: mm(cabinet.units * HE), fill: 1, keys: long.map((unit) => unit.key) });
  else if (upright.some((unit) => upright.some((other) => other !== unit && overlap(other, unit)))) add({ id: "side", severity: "block", ...side, title: "Zwei Leisten hängen an derselben Stelle", detail: "„Automatisch anordnen“ verteilt alles neu.", keys: upright.map((unit) => unit.key) });

  const closed = !!cabinet.door;
  const limit = cabinet.railsMm[1];
  // Gleiche Geräte ergeben eine Meldung, sonst steht sie im vollen Rack zwanzigmal da.
  const alike = new Map<string, Placed[]>();
  for (const unit of units) if (!unit.roof) alike.set(title(unit), [...(alike.get(title(unit)) ?? []), unit]);
  for (const same of alike.values()) {
    const unit = same.reduce((a, b) => (b.depthMm > a.depthMm ? b : a));
    // Mit der Anzahl: Ein weiteres zu tiefes Gerät ist ein neuer Befund.
    const id = `depth:${same.length}× ${title(unit)}`;
    const many = same.length > 1 ? ` Betrifft ${same.length} Geräte.` : "";
    const room = { group: "masse" as const, label: "Einbautiefe", need: mm(unit.depthMm), have: mm(limit), fill: unit.depthMm / limit, keys: same.map((item) => item.key), basis: "hersteller" as const };
    if (unit.depthMm > limit && closed) add({ id, severity: "block", ...room, title: `${title(unit)} ist zu tief`, detail: `Es fehlen ${mm(unit.depthMm - limit)}, die Tür geht nicht zu.${many}` });
    else if (unit.depthMm > limit) add({ id, severity: "warn", ...room, title: `${title(unit)} steht hinten über`, detail: `Das offene Gestell endet ${mm(unit.depthMm - limit)} vor dem Gerät.${many}` });
    else if (closed && unit.cords && unit.depthMm + PLUGS > limit) add({ id, severity: "warn", ...room, title: `Wenig Platz hinter ${title(unit)}`, detail: `Es bleiben ${mm(limit - unit.depthMm)} für Stecker und Kabel, üblich sind ${PLUGS} mm. Winkelstecker helfen.${many}` });
  }
  const deepest = units.reduce((a, b) => (b.depthMm > a.depthMm ? b : a));
  if (!checks.some((check) => check.id.startsWith("depth:"))) add({ id: "depth", severity: "ok", group: "masse", label: "Einbautiefe", title: "Tiefe reicht", detail: `Am tiefsten ist ${title(deepest)}.`, need: mm(deepest.depthMm), have: mm(limit), fill: deepest.depthMm / limit, basis: "hersteller" });

  const load = { group: "masse" as const, label: "Gewicht", need: kg(total.kg), have: kg(cabinet.loadKg), fill: total.kg / cabinet.loadKg, basis: "hersteller" as const };
  if (total.kg > cabinet.loadKg) add({ id: "load", severity: "block", ...load, title: "Zu schwer für dieses Rack", detail: `${kg(total.kg - cabinet.loadKg)} über der Traglast.` });
  else add({ id: "load", severity: "ok", ...load, title: "Traglast reicht", detail: "" });

  const wall = cabinet.style === "wall" || cabinet.style === "wallframe";
  if (wall) add({ id: "wall", severity: "info", group: "masse", label: "Wandmontage", title: `Die Wand trägt etwa ${kg(total.kg + cabinet.kg)}`, detail: "Schrank und Geräte zusammen. In Gipskarton brauchst du dafür eine Unterkonstruktion." });
  else if (total.kg > 40) {
    const centre = sum(units, (unit) => unit.kg * (unit.u ? (unit as Placed).pos - 1 + unit.u / 2 : unit.roof ? cabinet.units : unit.longMm! / HE / 2)) / total.kg / cabinet.units;
    const heavy = { group: "masse" as const, label: "Schwerpunkt", need: `${Math.round(centre * 100)} % der Höhe`, have: "bis 50 %", basis: "schaetzung" as const };
    if (centre > 0.5) add({ id: "tilt", severity: "warn", ...heavy, title: "Das Rack ist kopflastig", detail: "Ausgezogene Server können es kippen. Setz USV und Server nach unten." });
    else add({ id: "tilt", severity: "ok", ...heavy, title: "Schwerpunkt liegt unten", detail: "" });
  }

  const ups = units.filter((unit) => unit.kind === "ups");
  const strips = units.filter((unit) => unit.kind === "pdu");
  const worst = total.watt + total.poe;
  const loose = strips.filter((unit) => unit.plug === "C14");
  const direct = strips.filter((unit) => unit.plug !== "C14");
  const cee = strips.filter((unit) => unit.plug?.startsWith("CEE"));
  if (total.cords) {
    const plugs = { group: "anschluss" as const, label: "Steckdosen", need: `${total.cords} Netzkabel`, have: `${total.sockets} Buchsen` };
    if (!total.sockets) add({ id: "sockets", severity: "open", ...plugs, title: "Noch keine Steckdosen im Rack", detail: total.used < cabinet.units ? "Eine Steckdosenleiste oder eine USV fehlt." : hasSides(cabinet) ? "Senkrechte Leisten hinten im Rack brauchen keine Höheneinheit. Du findest sie unter Strom." : "Es ist keine Höheneinheit mehr frei. Nimm ein Gerät heraus." });
    else if (total.sockets < total.cords) add({ id: "sockets", severity: "warn", ...plugs, fill: 1, title: `${total.cords - total.sockets} Netzkabel bleiben übrig`, detail: hasSides(cabinet) && upright.length < SIDE_SPOTS.length ? "Nimm eine weitere Steckdosenleiste dazu. Senkrechte brauchen keine Höheneinheit." : "Nimm eine weitere Steckdosenleiste dazu." });
    else add({ id: "sockets", severity: "ok", ...plugs, fill: total.cords / total.sockets, title: "Genug Steckdosen", detail: ups.length && loose.length ? "Jede Leiste mit C14-Stecker belegt selbst eine Buchse der USV." : "" });
  }
  if (loose.length && !ups.length) add({ id: "c14", severity: "warn", group: "anschluss", label: "Stecker der Leiste", title: "C14-Stecker passt in keine Wandsteckdose", detail: "Die Leiste gehört hinter eine USV. Ohne USV nimm eine mit Schuko-Stecker.", keys: loose.map((unit) => unit.key) });
  if (ups.length && direct.length) add({ id: "schuko", severity: "info", group: "anschluss", label: "Stecker der Leiste", title: direct.length === 1 ? "Eine Leiste läuft ohne USV" : `${direct.length} Leisten laufen ohne USV`, detail: "Ihr Stecker passt nicht in die Buchsen der USV. Geräte daran gehen bei Stromausfall aus.", keys: direct.map((unit) => unit.key) });
  if (cee.length) add({ id: "cee", severity: "info", group: "anschluss", label: "Stecker der Leiste", title: `Braucht eine blaue Steckdose, ${[...new Set(cee.map((unit) => unit.plug))].join(" und ")}`, detail: "In Wohnungen fehlt sie meist. Setzen darf sie nur eine Elektrofachkraft.", keys: cee.map((unit) => unit.key) });

  if (worst) {
    const fuse = cee.some((unit) => unit.plug === "CEE 32 A") ? 32 : 16;
    const limit = fuse * VOLT;
    const circuit = { group: "strom" as const, label: "Stromkreis", need: watts(worst), have: watts(limit), fill: worst / limit, basis: "norm" as const };
    if (worst > limit) add({ id: "circuit", severity: "warn", ...circuit, title: `${Math.ceil(worst / limit)} Stromkreise nötig`, detail: `An einem einzigen löst die ${fuse}-A-Sicherung bei voller Last aus. Verteile die Geräte.` });
    else add({ id: "circuit", severity: "ok", ...circuit, title: "Ein Stromkreis reicht", detail: `Gerechnet mit einer ${fuse}-A-Sicherung und voller Last.` });
    if (ups.length) {
      const backup = { group: "strom" as const, label: "USV-Leistung", need: watts(worst), have: watts(total.supply), fill: worst / total.supply, keys: ups.map((unit) => unit.key), basis: "hersteller" as const };
      if (total.watt > total.supply) add({ id: "ups", severity: "block", ...backup, title: "USV ist überlastet", detail: `Es fehlen ${watts(total.watt - total.supply)}. Bei Stromausfall schaltet sie sofort ab.` });
      else if (worst > total.supply) add({ id: "ups", severity: "warn", ...backup, title: "USV reicht nicht bei vollem PoE", detail: `Ohne PoE-Geräte sind es ${watts(total.watt)}. Schöpfen Kameras und Access Points das Budget aus, ist sie überlastet.` });
      else {
        const minutes = ups.length === 1 ? upsMinutes(ups[0], total.watt) : undefined;
        add({ id: "ups", severity: "ok", ...backup, title: "USV reicht", detail: minutes ? `Bei voller Last der Geräte hält sie etwa ${Math.round(minutes)} Minuten, geschätzt aus den Laufzeiten der Baureihe.` : "Gerechnet, als hingen alle Geräte an der USV." });
      }
    } else if (units.some((unit) => unit.kind === "server" || unit.kind === "nas")) {
      add({ id: "no-ups", severity: "info", group: "strom", label: "USV", title: "Keine USV eingeplant", detail: "Bei Stromausfall gehen Server und NAS ohne Herunterfahren aus. Das kann Daten kosten." });
    }
  }

  if (isShut(cabinet) && total.watt) {
    const { walls, fans } = rackCooling(rack);
    const cool = WARMER * (walls + fans);
    const fit = RACK_UNITS.find((unit) => unit.roof && cabinet.roofs?.includes(unit.id));
    const heat = { group: "kuehlung" as const, label: "Abwärme", need: watts(total.watt), have: watts(cool), fill: total.watt / cool, basis: "schaetzung" as const };
    if (total.watt > cool) add({ id: "heat", severity: "warn", ...heat, title: "Der Schrank wird zu warm", detail: fans ? "Auch mit Lüftern staut sich die Wärme hinter der geschlossenen Tür. Nimm einen Schrank mit gelochter Tür oder lass die Tür offen."
      : `Hinter der geschlossenen Tür staut sich die Luft. ${fit && !units.some((unit) => unit.roof) ? `Setz den Dachlüfter ${title(fit)} ein` : "Setz einen Lüftereinschub ein"} oder lass die Tür offen.` });
    else add({ id: "heat", severity: "ok", ...heat, title: fans ? "Die Lüfter schaffen die Wärme hinaus" : "Wärme geht über die Wände ab", detail: `Gerechnet mit geschlossener Tür, innen ${WARMER} °C über Raumtemperatur.` });
  }

  const loud = Math.round(addLevels(units.map(unitNoise)));
  if (loud) add({ id: "noise", severity: loud >= 45 ? "info" : "ok", group: "nutzung", label: "Lautstärke", title: loud >= 45 ? `Unter Last etwa ${loud} dB(A)` : "Leise genug für ein Arbeitszimmer", detail: `${loud >= 45 ? "Das gehört in einen eigenen Raum. " : `Unter Last etwa ${loud} dB(A). `}Geschätzt in 1 m Abstand, ein Gespräch liegt bei 55 dB(A).`, basis: "schaetzung" });

  const hosts = units.filter((unit) => unit.kind === "server" || unit.kind === "nas" || unit.kind === "gateway");
  const switches = units.filter((unit) => unit.kind === "switch");
  // Ein Gateway hat selbst freie Ports, einer davon führt nach draußen.
  const ports = sum(switches, (unit) => (unit.rj45 ?? 0) + (unit.sfp ?? 0)) + sum(units.filter((unit) => unit.kind === "gateway"), (unit) => (unit.rj45 ?? 1) - 1);
  if (hosts.length > 1) {
    const net = { group: "anschluss" as const, label: "Netzwerkports", need: `${hosts.length} Geräte`, have: `${ports} Ports` };
    if (!ports) add({ id: "network", severity: "info", ...net, title: "Noch kein Switch im Rack", detail: "Die Geräte brauchen eine Verbindung untereinander." });
    else if (ports < hosts.length) add({ id: "network", severity: "warn", ...net, fill: 1, title: "Zu wenig Netzwerkports", detail: "" });
    else add({ id: "network", severity: "ok", ...net, fill: hosts.length / ports, title: "Genug Netzwerkports", detail: "" });
  }
  return checks;
}

export function rackVerdict(checks: Check[]): Verdict {
  const result = verdict(checks);
  if (result.severity === "block") return { ...result, detail: "So lässt sich das Rack nicht aufbauen oder betreiben." };
  if (result.severity === "open") return { ...result, detail: checks.find((check) => check.severity === "open")!.title + "." };
  return result;
}

/** Mit dem Bedarf im Schlüssel: Wer eine Überlast vergrößert, passt nicht, auch wenn sie schon da war. */
const keyOf = (check: Check) => [check.id, check.severity, check.need].join();

export type RackFit = { severity: "ok" | "warn" | "block"; title: string; pos?: number };

/** Was sich ändert, wenn ein Gerät dazukommt. `range` begrenzt auf eine Lücke. */
export function unitFit(rack: Rack, unit: RackUnit, before: Check[], range?: [number, number]): RackFit {
  const pos = freeSlot(rack, unit, range);
  if (pos === undefined) return { severity: "block", title: unit.u ? `Keine ${unit.u} HE am Stück frei` : unit.roof ? (rack.cabinet.roofs?.includes(unit.id) ? "Im Dach sitzt schon ein Lüfter" : "Das Dach ist dafür nicht vorbereitet") : hasSides(rack.cabinet) ? "Hinten hängen schon zwei Leisten" : "Wandgehäuse haben hinten keinen Platz dafür" };
  const known = new Set(before.filter((check) => check.severity !== "ok").map(keyOf));
  const fresh = auditRack({ ...rack, units: [...rack.units, { ...unit, key: "neu", pos }] }).filter((check) => !known.has(keyOf(check)));
  const worst = fresh.find((check) => check.severity === "block") ?? fresh.find((check) => check.severity === "warn");
  return worst ? { severity: worst.severity as "warn" | "block", title: worst.title, pos } : { severity: "ok", title: "Passt ins Rack", pos };
}

/** Freie Plätze für weitere Stücke desselben Geräts, bis Platz, Traglast oder USV am Ende sind. */
export function spotsFor(rack: Rack, unit: RackUnit, before: Check[], range?: [number, number]): number[] {
  const units = [...rack.units];
  const spots: number[] = [];
  for (let pos = freeSlot(rack, unit, range); pos !== undefined; pos = freeSlot({ ...rack, units }, unit, range)) {
    units.push({ ...unit, key: `neu-${pos}`, pos });
    spots.push(pos);
  }
  const known = new Set(before.map(keyOf));
  const fits = (count: number) => !auditRack({ ...rack, units: units.slice(0, rack.units.length + count) }).some((check) => check.severity === "block" && !known.has(keyOf(check)));
  // Mehr vom selben Gerät macht keinen Konflikt kleiner, deshalb reicht Halbieren.
  let low = fits(spots.length) ? spots.length : 0;
  let high = spots.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }
  return spots.slice(0, low);
}
