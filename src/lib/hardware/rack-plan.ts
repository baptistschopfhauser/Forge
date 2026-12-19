import { verdict, type Verdict } from "./compatibility";
import { totalPrice } from "./estimate";
import { rigGrams } from "./facts";
import { powerDraw, wallWatts } from "./power";
import { CABINETS, HE, RACK_UNITS, type Cabinet, type RackTemplate, type RackUnit, type UnitKind } from "./racks";
import { resolve } from "./resolve";
import { templateById } from "./templates";
import type { Build, Check } from "./types";

/** `pos` ist die unterste Höheneinheit, gezählt ab 1 von unten. `ref` ist ein Gerät, `build:<id>` oder `template:<id>`. */
export type RackItem = { key: string; ref: string; pos: number };
export type RackPlan = { name: string; cabinet: string; items: RackItem[] };
export type Placed = RackUnit & { key: string; pos: number };
export type Rack = { cabinet: Cabinet; units: Placed[]; gone: RackItem[] };

/** Platz für Stecker und Kabel hinter dem Gerät. */
const PLUGS = 60;
/** Haushaltsstromkreis: 16 A bei 230 V. */
const CIRCUIT = 3680;
const byId = new Map(RACK_UNITS.map((unit) => [unit.id, unit]));
/** Schweres nach unten, Netzwerk nach oben. Was oben sitzt, steht hier in der Reihenfolge von oben. */
const LOW: UnitKind[] = ["ups", "server", "nas", "shelf"];
const HIGH: UnitKind[] = ["patch", "switch", "gateway", "pdu", "panel"];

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
  };
}

export function unitByRef(ref: string, builds: Build[]): RackUnit | undefined {
  const [kind, id] = ref.split(":");
  if (id === undefined) return byId.get(ref);
  const source = kind === "build" ? builds.find((build) => build.id === id) : templateById(id);
  return source && buildUnit(source, ref);
}

export const cabinetById = (id: string) => CABINETS.find((item) => item.id === id) ?? CABINETS[0];

export function resolveRack(plan: RackPlan, builds: Build[]): Rack {
  const units: Placed[] = [];
  const gone: RackItem[] = [];
  for (const item of plan.items) {
    const unit = unitByRef(item.ref, builds);
    if (unit) units.push({ ...unit, key: item.key, pos: item.pos });
    else gone.push(item);
  }
  return { cabinet: cabinetById(plan.cabinet), units: units.sort((a, b) => b.pos - a.pos), gone };
}

const isFree = ({ cabinet, units }: Rack, pos: number, u: number, except?: string) =>
  pos >= 1 && pos + u - 1 <= cabinet.units && !units.some((unit) => unit.key !== except && pos < unit.pos + unit.u && unit.pos < pos + u);

/** Freier Platz für ein Gerät, Schweres von unten gesucht, Netzwerk von oben. */
export function freeSlot(rack: Rack, unit: Pick<RackUnit, "kind" | "u">, [from, to] = [1, rack.cabinet.units]): number | undefined {
  const spots = Array.from({ length: Math.max(0, to - from + 2 - unit.u) }, (_, index) => from + index);
  return (HIGH.includes(unit.kind) ? spots.reverse() : spots).find((pos) => isFree(rack, pos, unit.u));
}

/** Nächster freier Platz über oder unter dem Gerät, auch über Nachbarn hinweg. */
export function shiftSlot(rack: Rack, key: string, step: 1 | -1): number | undefined {
  const unit = rack.units.find((item) => item.key === key);
  if (!unit) return undefined;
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

export function rackTotals({ cabinet, units }: Rack) {
  const ups = units.filter((unit) => unit.kind === "ups");
  const strips = units.filter((unit) => unit.kind === "pdu");
  // Leisten mit C13-Buchsen haben selbst einen C14-Stecker und belegen eine Buchse der USV.
  const behind = ups.length ? strips.filter((unit) => unit.sockets?.type === "C13").length : 0;
  return {
    used: sum(units, (unit) => unit.u),
    kg: sum(units, (unit) => unit.kg),
    watt: sum(units, (unit) => unit.watt),
    poe: sum(units, (unit) => unit.poe),
    cords: sum(units, (unit) => unit.cords),
    sockets: sum([...ups, ...strips], (unit) => unit.sockets?.count) - behind,
    supply: sum(ups, (unit) => unit.supply),
    price: cabinet.price + sum(units, (unit) => unit.price),
  };
}

/** Laufzeit in Minuten. Zwischen voller und halber Last nach den beiden Messpunkten, darunter flacher. */
export function upsMinutes(unit: RackUnit, watt: number): number | undefined {
  if (!unit.minutes || !unit.supply || watt <= 0 || watt > unit.supply) return undefined;
  const [full, half] = unit.minutes;
  const load = watt / unit.supply;
  // shortcut: Exponent 1,2 unter halber Last ist geschätzt, genauer wären die Laufzeitkurven der Hersteller.
  return load >= 0.5 ? full * load ** -Math.log2(half / full) : half * (0.5 / load) ** 1.2;
}

const title = (unit: RackUnit) => `${unit.brand} ${unit.name}`;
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

  const high = units.filter((unit) => unit.pos < 1 || unit.pos + unit.u - 1 > cabinet.units);
  const clash = units.filter((unit) => units.some((other) => other !== unit && unit.pos < other.pos + other.u && other.pos < unit.pos + unit.u));
  const space = { group: "masse" as const, label: "Höheneinheiten", need: `${total.used} HE`, have: `${cabinet.units} HE`, fill: total.used / cabinet.units };
  if (total.used > cabinet.units) add({ id: "units", severity: "block", ...space, title: "Zu wenig Höheneinheiten", detail: "Nimm einen höheren Schrank oder ein Gerät heraus." });
  else if (high.length || clash.length) add({ id: "units", severity: "block", ...space, title: high.length ? "Ein Gerät ragt aus dem Rack" : "Zwei Geräte belegen dieselbe Höhe", detail: "„Automatisch anordnen“ verteilt alles neu.", keys: [...high, ...clash].map((unit) => unit.key) });
  else add({ id: "units", severity: "ok", ...space, title: "Alles findet Platz", detail: "", basis: "norm" });

  const closed = !!cabinet.door;
  const limit = cabinet.railsMm[1];
  for (const unit of units) {
    const room = { group: "masse" as const, label: "Einbautiefe", need: mm(unit.depthMm), have: mm(limit), fill: unit.depthMm / limit, keys: [unit.key], basis: "hersteller" as const };
    if (unit.depthMm > limit && closed) add({ id: `depth:${unit.key}`, severity: "block", ...room, title: `${title(unit)} ist zu tief`, detail: `Es fehlen ${mm(unit.depthMm - limit)}, die Tür geht nicht zu.` });
    else if (unit.depthMm > limit) add({ id: `depth:${unit.key}`, severity: "warn", ...room, title: `${title(unit)} steht hinten über`, detail: `Das offene Gestell endet ${mm(unit.depthMm - limit)} vor dem Gerät.` });
    else if (closed && unit.cords && unit.depthMm + PLUGS > limit) add({ id: `depth:${unit.key}`, severity: "warn", ...room, title: `Wenig Platz hinter ${title(unit)}`, detail: `Es bleiben ${mm(limit - unit.depthMm)} für Stecker und Kabel, üblich sind ${PLUGS} mm. Winkelstecker helfen.` });
  }
  const deepest = units.reduce((a, b) => (b.depthMm > a.depthMm ? b : a));
  if (!checks.some((check) => check.id.startsWith("depth:"))) add({ id: "depth", severity: "ok", group: "masse", label: "Einbautiefe", title: "Tiefe reicht", detail: `Am tiefsten ist ${title(deepest)}.`, need: mm(deepest.depthMm), have: mm(limit), fill: deepest.depthMm / limit, basis: "hersteller" });

  const load = { group: "masse" as const, label: "Gewicht", need: kg(total.kg), have: kg(cabinet.loadKg), fill: total.kg / cabinet.loadKg, basis: "hersteller" as const };
  if (total.kg > cabinet.loadKg) add({ id: "load", severity: "block", ...load, title: "Zu schwer für dieses Rack", detail: `${kg(total.kg - cabinet.loadKg)} über der Traglast.` });
  else add({ id: "load", severity: "ok", ...load, title: "Traglast reicht", detail: "" });

  const wall = cabinet.style === "wall" || cabinet.style === "wallframe";
  if (wall) add({ id: "wall", severity: "info", group: "masse", label: "Wandmontage", title: `Die Wand trägt etwa ${kg(total.kg + cabinet.kg)}`, detail: "Schrank und Geräte zusammen. In Gipskarton brauchst du dafür eine Unterkonstruktion." });
  else if (total.kg > 40) {
    const centre = sum(units, (unit) => unit.kg * ((unit as Placed).pos - 1 + unit.u / 2)) / total.kg / cabinet.units;
    const heavy = { group: "masse" as const, label: "Schwerpunkt", need: `${Math.round(centre * 100)} % der Höhe`, have: "bis 50 %", basis: "schaetzung" as const };
    if (centre > 0.5) add({ id: "tilt", severity: "warn", ...heavy, title: "Das Rack ist kopflastig", detail: "Ausgezogene Server können es kippen. Setz USV und Server nach unten." });
    else add({ id: "tilt", severity: "ok", ...heavy, title: "Schwerpunkt liegt unten", detail: "" });
  }

  const ups = units.filter((unit) => unit.kind === "ups");
  const strips = units.filter((unit) => unit.kind === "pdu");
  const worst = total.watt + total.poe;
  const loose = strips.filter((unit) => unit.sockets?.type === "C13");
  if (total.cords) {
    const plugs = { group: "anschluss" as const, label: "Steckdosen", need: `${total.cords} Netzkabel`, have: `${total.sockets} Buchsen` };
    if (!total.sockets) add({ id: "sockets", severity: "open", ...plugs, title: "Noch keine Steckdosen im Rack", detail: "Eine Steckdosenleiste oder eine USV fehlt." });
    else if (total.sockets < total.cords) add({ id: "sockets", severity: "warn", ...plugs, fill: 1, title: `${total.cords - total.sockets} Netzkabel bleiben übrig`, detail: "Nimm eine weitere Steckdosenleiste dazu." });
    else add({ id: "sockets", severity: "ok", ...plugs, fill: total.cords / total.sockets, title: "Genug Steckdosen", detail: ups.length && loose.length ? "Jede C13-Leiste belegt selbst eine Buchse der USV." : "" });
  }
  if (loose.length && !ups.length) add({ id: "c14", severity: "warn", group: "anschluss", label: "Stecker der Leiste", title: "C13-Leiste passt in keine Wandsteckdose", detail: "Sie hat einen C14-Stecker und gehört hinter eine USV. Ohne USV nimm die Schuko-Leiste.", keys: loose.map((unit) => unit.key) });
  if (ups.length && strips.length > loose.length) add({ id: "schuko", severity: "info", group: "anschluss", label: "Stecker der Leiste", title: "Schuko-Leiste läuft ohne USV", detail: "Ihr Stecker passt nicht in die C13-Buchsen der USV. Geräte daran gehen bei Stromausfall aus.", keys: strips.filter((unit) => !loose.includes(unit)).map((unit) => unit.key) });

  if (worst) {
    const circuit = { group: "strom" as const, label: "Stromkreis", need: watts(worst), have: watts(CIRCUIT), fill: worst / CIRCUIT, basis: "norm" as const };
    if (worst > CIRCUIT) add({ id: "circuit", severity: "warn", ...circuit, title: "Mehr als ein Stromkreis nötig", detail: "Eine übliche 16-A-Sicherung löst bei voller Last aus. Verteile das Rack auf zwei Stromkreise." });
    else add({ id: "circuit", severity: "ok", ...circuit, title: "Ein Stromkreis reicht", detail: "Gerechnet mit einer 16-A-Sicherung und voller Last." });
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

  if (cabinet.door === "glass" && total.watt) {
    // Abgabe über die Schrankwände nach IEC TR 60890, 5,5 W je m² und K bei 15 K über Raumtemperatur. PoE-Leistung wird anderswo warm.
    const [w, d, h] = cabinet.outerMm.map((value) => value / 1000);
    const cool = 5.5 * 15 * (1.8 * h * (w + d) + 1.4 * w * d);
    const heat = { group: "kuehlung" as const, label: "Abwärme", need: watts(total.watt), have: watts(cool), fill: total.watt / cool, basis: "schaetzung" as const };
    if (total.watt > cool) add({ id: "heat", severity: "warn", ...heat, title: "Der Schrank wird warm", detail: "Hinter der Glastür staut sich die Luft. Plane einen Dachlüfter ein oder lass die Tür offen." });
    else add({ id: "heat", severity: "ok", ...heat, title: "Wärme geht über die Wände ab", detail: "Gerechnet ohne Lüfter, mit 15 °C über Raumtemperatur." });
  }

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

export type RackFit = { severity: "ok" | "warn" | "block"; title: string; pos?: number };

/** Was sich ändert, wenn ein Gerät dazukommt. `range` begrenzt auf eine Lücke. */
export function unitFit(rack: Rack, unit: RackUnit, before: Check[], range?: [number, number]): RackFit {
  const pos = freeSlot(rack, unit, range);
  if (pos === undefined) return { severity: "block", title: `Keine ${unit.u} HE am Stück frei` };
  // Mit dem Bedarf im Schlüssel: Wer eine Überlast vergrößert, passt nicht, auch wenn sie schon da war.
  const keyOf = (check: Check) => [check.id, check.severity, check.need].join();
  const known = new Set(before.filter((check) => check.severity !== "ok").map(keyOf));
  const fresh = auditRack({ ...rack, units: [...rack.units, { ...unit, key: "neu", pos }] }).filter((check) => !known.has(keyOf(check)));
  const worst = fresh.find((check) => check.severity === "block") ?? fresh.find((check) => check.severity === "warn");
  return worst ? { severity: worst.severity as "warn" | "block", title: worst.title, pos } : { severity: "ok", title: "Passt ins Rack", pos };
}
