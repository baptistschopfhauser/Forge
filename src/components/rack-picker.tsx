import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Search } from "lucide-react";
import { arrange, auditRack, rackVerdict, spotsFor, unitByRef, unitFit, type Rack } from "@/lib/hardware/rack-plan";
import { useRack } from "@/lib/hardware/rack-store";
import { CABINETS, RACK_UNITS, ROOF, type Cabinet, type RackUnit, type UnitKind } from "@/lib/hardware/racks";
import { fuzzyAll } from "@/lib/hardware/search-text";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import { TEMPLATES } from "@/lib/hardware/templates";
import type { Check } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { PartImage } from "./part-photo";
import { CABINET_STYLE, number, unitFacts } from "./rack-text";
import { Segmented, STATUS, StatusIcon, Stepper } from "./ui";

const GROUPS: { id: string; label: string; kinds: UnitKind[] }[] = [
  { id: "server", label: "Server", kinds: ["server"] },
  { id: "nas", label: "Speicher", kinds: ["nas"] },
  { id: "netz", label: "Netzwerk", kinds: ["switch", "gateway", "patch"] },
  { id: "strom", label: "Strom", kinds: ["ups", "pdu"] },
  { id: "luft", label: "Lüftung", kinds: ["fan"] },
  { id: "rest", label: "Zubehör", kinds: ["shelf", "console", "panel"] },
];
const PAGE = 16;
const foreign = (unit: RackUnit, { roofs }: Cabinet) => Number(!!unit.roof && !roofs?.includes(unit.id));
const groupOf = (kind: UnitKind) => GROUPS.findIndex((group) => group.kinds.includes(kind));
const SERVERS = TEMPLATES.filter((template) => template.profile === "server").map((template) => `template:${template.id}`);
/** Wörter, nach denen man sucht, die aber in keinem Produktnamen stehen. */
const KIND_WORDS: Record<UnitKind, string> = {
  server: "Server", nas: "NAS Speicher", switch: "Switch Netzwerk", gateway: "Gateway Router Firewall", patch: "Patchpanel Patchfeld",
  ups: "USV Notstrom Batterie", pdu: "PDU Steckdosenleiste", fan: "Lüfter Lüftung Kühlung Dachlüfter", console: "KVM Konsole Bildschirm Tastatur", shelf: "Fachboden Ablage", panel: "Blende",
};

/** Alle Geräte mit Stückzahl. `range` begrenzt die Suche auf eine Lücke im Rack. */
export function UnitPicker({ rack, checks, range, onAdd, onEdit }: { rack: Rack; checks: Check[]; range?: [number, number]; onAdd: (ref: string, spots: number[]) => void; onEdit: (ref: string) => void }) {
  const builds = useForge((state) => state.builds);
  const items = useRack((state) => state.plan.items);
  const [group, setGroup] = useState("alle");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const term = useDeferredValue(query.trim().toLowerCase());
  const all = useMemo(() => [...builds.map((build) => `build:${build.id}`), ...SERVERS, ...RACK_UNITS.map((unit) => unit.id)]
    .flatMap((ref) => { const unit = unitByRef(ref, builds); return unit ? [{ ref, unit }] : []; })
    // Dachlüfter für andere Schränke stehen hinten.
    .sort((a, b) => groupOf(a.unit.kind) - groupOf(b.unit.kind) || foreign(a.unit, rack.cabinet) - foreign(b.unit, rack.cabinet)), [builds, rack.cabinet]);
  const rows = useMemo(() => {
    const kinds = GROUPS.find((item) => item.id === group)?.kinds;
    return all
      // Senkrechte Leisten gehören nicht in eine Lücke zwischen den Geräten und umgekehrt.
      .filter(({ unit }) => (!range || (!unit.u === range[1] < 1 && !!unit.roof === (range[1] === ROOF))) && (!kinds || kinds.includes(unit.kind)) && (!term || fuzzyAll(`${unit.brand} ${unit.name} ${KIND_WORDS[unit.kind]} ${unitFacts(unit)}`, term)))
      .map((row) => ({ ...row, fit: unitFit(rack, row.unit, checks, range), spots: spotsFor(rack, row.unit, checks, range) }));
  }, [all, group, term, rack, checks, range]);
  return (
    <>
      <div className="space-y-2 border-b border-line p-3">
        <label className="field flex items-center gap-2 px-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }} aria-label="Geräte durchsuchen" placeholder="Name, Marke oder Anschluss" className="h-11 w-full min-w-0 bg-transparent outline-none" />
        </label>
        {!(range && range[1] < 1) && <Segmented label="Art des Geräts" value={group} onChange={(id) => { setGroup(id); setShown(PAGE); }} options={[{ id: "alle", label: "Alle" }, ...GROUPS]} className="flex" />}
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
        {!term && !(range && range[1] < 1) && (group === "alle" || group === "server") && (
          <li className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <p className="min-w-0 flex-1 basis-56 text-muted">Keiner dabei? Stell dir einen Server selbst zusammen, er steht danach hier.</p>
            <Link to="/bauen" search={{ neu: "1", profil: "server" }} className="btn">Eigenen Server bauen</Link>
          </li>
        )}
        {rows.slice(0, shown).map(({ ref, unit, fit, spots }) => {
          const count = items.filter((item) => item.ref === ref).length;
          const tight = !spots.length || fit.severity !== "ok";
          return (
            <li key={ref} className={cn("p-3", count > 0 && "bg-surface-2")}>
              <div className="flex gap-3">
                <span className="tile block w-24 shrink-0 self-start rounded-sm p-1 sm:w-36"><PartImage part={unit} className="aspect-[8/3] w-full object-contain" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">{unit.brand}</p>
                  <p className="leading-snug">{unit.name}</p>
                  <p className="text-sm text-muted">{unitFacts(unit)}</p>
                </div>
                <span className="font-mono text-sm tabular-nums">{eur(unit.price)}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2">
                <p className="min-w-0 flex-1 basis-40 text-sm text-muted">
                  {spots.length > 0 && <span className="block">{count ? "Noch" : "Platz für"} {spots.length}</span>}
                  {tight && <span className="flex items-start gap-1.5"><StatusIcon severity={fit.severity} className="mt-0.5" />{spots.length ? fit.title : `Passt nicht${count ? " mehr" : ""}: ${fit.title}`}</span>}
                </p>
                <div className="ml-auto flex items-center gap-x-2">
                  {unit.box && <button type="button" className="min-h-11 px-2 text-sm text-muted underline underline-offset-4 hover:text-fg" aria-label={`${unit.name} bearbeiten`} onClick={() => onEdit(ref)}>Bearbeiten</button>}
                  {spots.length > 1 && <button type="button" className="min-h-11 px-2 text-sm text-muted underline underline-offset-4 hover:text-fg" aria-label={`Mit ${unit.name} auffüllen, ${spots.length} Stück`} onClick={() => onAdd(ref, spots)}>Auffüllen</button>}
                  <Stepper name={unit.name} count={count} full={fit.pos === undefined} onLess={() => useRack.getState().drop(ref)} onMore={() => onAdd(ref, [fit.pos!])} />
                </div>
              </div>
            </li>
          );
        })}
        {rows.length > shown && <li className="p-3"><button type="button" className="btn w-full" onClick={() => setShown((value) => value + PAGE)}>Weitere {Math.min(PAGE, rows.length - shown)} anzeigen</button></li>}
        {rows.length === 0 && <li className="p-6 text-sm text-muted">Für diese Auswahl gibt es nichts.</li>}
      </ul>
    </>
  );
}

export function CabinetList({ rack, onPick }: { rack: Rack; onPick: (cabinet: Cabinet) => void }) {
  return (
    <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
      {CABINETS.map((cabinet) => {
        const current = cabinet.id === rack.cabinet.id;
        // Wie beim Wechsel selbst: Was oben übersteht, wird neu verteilt.
        const spots = rack.units.some((unit) => unit.pos + unit.u - 1 > cabinet.units) ? arrange({ ...rack, cabinet }) : undefined;
        const result = rackVerdict(auditRack({ ...rack, cabinet, units: rack.units.map((unit) => ({ ...unit, pos: spots?.get(unit.key) ?? unit.pos })) }));
        return (
          <li key={cabinet.id} className={cn("p-4", current && "bg-surface")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted">{cabinet.brand}, {CABINET_STYLE[cabinet.style]}</p>
                <p className="font-medium">{cabinet.name}</p>
              </div>
              <span className="font-mono text-sm tabular-nums">{eur(cabinet.price)}</span>
            </div>
            <p className="mt-1 text-sm text-muted">Einbautiefe bis {number(cabinet.railsMm[1])} mm · trägt {number(cabinet.loadKg)} kg · außen {cabinet.outerMm.map((value) => number(value)).join(" × ")} mm</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              {rack.units.length > 0 && <p className={cn("flex items-center gap-1.5 text-sm", STATUS[result.severity].text)}><StatusIcon severity={result.severity} />{result.title}</p>}
              <div className="ml-auto flex items-center gap-2">
                <a href={cabinet.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 px-2 text-sm text-muted underline underline-offset-4 hover:text-fg">Datenblatt<ExternalLink aria-hidden className="size-3.5" /></a>
                <button type="button" className="btn" disabled={current} onClick={() => onPick(cabinet)}>{current ? "Gewählt" : "Nehmen"}</button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
