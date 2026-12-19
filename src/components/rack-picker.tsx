import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Plus, Search } from "lucide-react";
import { arrange, auditRack, buildUnit, rackVerdict, unitFit, type Rack } from "@/lib/hardware/rack-plan";
import { CABINETS, RACK_UNITS, type Cabinet, type UnitKind } from "@/lib/hardware/racks";
import { fuzzyAll } from "@/lib/hardware/search-text";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Check } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { PartImage } from "./part-photo";
import { CABINET_STYLE, number, unitFacts } from "./rack-text";
import { Segmented, STATUS, StatusIcon } from "./ui";

const GROUPS: { id: string; label: string; kinds: UnitKind[] }[] = [
  { id: "server", label: "Server", kinds: ["server"] },
  { id: "nas", label: "Speicher", kinds: ["nas"] },
  { id: "netz", label: "Netzwerk", kinds: ["switch", "gateway", "patch"] },
  { id: "strom", label: "Strom", kinds: ["ups", "pdu"] },
  { id: "rest", label: "Zubehör", kinds: ["shelf", "panel"] },
];
/** Wörter, nach denen man sucht, die aber in keinem Produktnamen stehen. */
const KIND_WORDS: Record<UnitKind, string> = {
  server: "Server", nas: "NAS Speicher", switch: "Switch Netzwerk", gateway: "Gateway Router Firewall", patch: "Patchpanel Patchfeld",
  ups: "USV Notstrom Batterie", pdu: "PDU Steckdosenleiste", shelf: "Fachboden Ablage", panel: "Blende",
};

/** `range` begrenzt die Suche auf eine Lücke im Rack. */
export function UnitPicker({ rack, checks, range, onPick }: { rack: Rack; checks: Check[]; range?: [number, number]; onPick: (ref: string, pos: number) => void }) {
  const builds = useForge((state) => state.builds);
  const [group, setGroup] = useState("alle");
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState("");
  const term = useDeferredValue(query.trim().toLowerCase());
  const all = useMemo(() => [
    ...builds.flatMap((build) => { const ref = `build:${build.id}`; const unit = buildUnit(build, ref); return unit ? [{ ref, unit }] : []; }),
    ...RACK_UNITS.map((unit) => ({ ref: unit.id, unit })),
  ], [builds]);
  const own = all.some(({ unit }) => unit.box);
  const kinds = GROUPS.find((item) => item.id === group)?.kinds;
  const rows = all
    .filter(({ unit }) => (!kinds || kinds.includes(unit.kind)) && (!term || fuzzyAll(`${unit.brand} ${unit.name} ${KIND_WORDS[unit.kind]} ${unitFacts(unit)}`, term)))
    .map((row) => ({ ...row, fit: unitFit(rack, row.unit, checks, range) }));
  return (
    <>
      <div className="space-y-2 border-b border-line p-3">
        <label className="field flex items-center gap-2 px-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Geräte durchsuchen" placeholder="Name, Marke oder Anschluss" className="h-11 w-full min-w-0 bg-transparent outline-none" />
        </label>
        <Segmented label="Art des Geräts" value={group} onChange={setGroup} options={[{ id: "alle", label: "Alle" }, ...GROUPS]} className="flex" />
        <p role="status" className="text-xs text-muted">{added ? `${added} eingebaut. ` : ""}{rows.length} Geräte</p>
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
        {!own && !term && (group === "alle" || group === "server") && (
          <li className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <p className="min-w-0 flex-1 basis-56 text-muted">Dein eigener Server erscheint hier, sobald ein Build in einem Rackgehäuse steckt.</p>
            <Link to="/bauen" search={{ vorlage: "epyc-rack" }} className="btn">Server bauen</Link>
          </li>
        )}
        {rows.map(({ ref, unit, fit }) => (
          <li key={ref} className="flex items-center gap-3 p-3">
            <span className="tile block w-24 shrink-0 rounded-sm p-1 sm:w-36"><PartImage part={unit} className="aspect-[8/3] w-full object-contain" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">{unit.brand}</p>
              <p className="leading-snug">{unit.name}</p>
              <p className="text-sm text-muted">{unitFacts(unit)}</p>
              <p className={cn("mt-1 flex items-start gap-1.5 text-sm", STATUS[fit.severity].text)}><StatusIcon severity={fit.severity} className="mt-0.5" />{fit.title}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className="font-mono text-sm tabular-nums">{eur(unit.price)}</span>
              <button type="button" className="btn w-11 px-0" disabled={fit.pos === undefined} aria-label={`${unit.name} einsetzen`} onClick={() => { onPick(ref, fit.pos!); setAdded(unit.name); }}><Plus className="size-4" /></button>
            </div>
          </li>
        ))}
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
