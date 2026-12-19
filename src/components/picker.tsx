import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { getPart, PARTS_BY } from "@/lib/hardware/catalog";
import { previewFit, type Fit } from "@/lib/hardware/compatibility";
import { facetGroups, partWatts, passesFacets } from "@/lib/hardware/facets";
import { isMulti } from "@/lib/hardware/mutate";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import { fuzzyAll } from "@/lib/hardware/search-text";
import { blurb, eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { Part, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { PartImage, PartPhoto } from "./part-photo";
import { SpecTable, SwapPreview } from "./part-change";
import { Sheet, StatusIcon } from "./ui";

const slotParts = (slot: SlotKey): Part[] => PARTS_BY[slot === "fans" ? "fan" : slot];
const PAGE = 40;
const NONE: string[] = [];

const SORTS = [["fit", "Passung"], ["asc", "Preis aufsteigend"], ["desc", "Preis absteigend"], ["power", "Leistung"], ["watt", "Verbrauch"], ["name", "Name"]] as const;
type Sort = (typeof SORTS)[number][0];

/** Wonach "Leistung" je Teileart sortiert. */
function strength(part: Part): number {
  switch (part.category) {
    case "cpu": return part.score;
    case "gpu": return part.tier;
    case "memory": return part.sizeGb * 1e5 + part.speed;
    case "storage": return part.capacityGb;
    case "psu": return part.watts;
    case "cooler": return part.tdpRating;
    case "case": return part.maxGpuMm;
    case "motherboard": return { entry: 0, mid: 1, high: 2, extreme: 3 }[part.vrm];
    case "fan": return part.rpm;
    case "expansion": return part.pcie;
  }
}

export function FitLine({ fit }: { fit: Fit }) {
  const severity = fit.open ? "open" : fit.severity;
  return (
    <span className="mt-1 flex items-start gap-1.5 text-sm">
      <StatusIcon severity={severity} className="mt-0.5" />
      <span className={cn(severity === "ok" ? "text-ok" : severity === "block" ? "text-bad" : severity === "warn" ? "text-warn" : "text-open")}>
        {fit.title ?? "Passt zum Build"}
      </span>
    </span>
  );
}

/** `from` nennt in einem Mehrfach-Steckplatz das Teil, das getauscht wird. Ohne kommt das gewählte Teil dazu. */
export function Picker({ slot, from, onClose }: { slot?: SlotKey; from?: string; onClose: () => void }) {
  const old = getPart(from);
  return (
    <Sheet open={!!slot} onClose={onClose} wide kicker={old ? `Statt ${old.name}` : slot && isMulti(slot) ? "Hinzufügen" : "Auswählen"} title={slot ? SLOT_LABEL[slot] : ""}>
      {slot && <Choice key={`${slot}${from}`} slot={slot} from={from} onClose={onClose} />}
    </Sheet>
  );
}

function Choice({ slot, from, onClose }: { slot: SlotKey; from?: string; onClose: () => void }) {
  const build = useActiveBuild();
  const installPart = useForge((state) => state.installPart);
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("alle");
  const [onlyFit, setOnlyFit] = useState(true);
  const [sort, setSort] = useState<Sort>("fit");
  const [facets, setFacets] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(PAGE);
  const [focusId, setFocusId] = useState<string>();
  const [filters, setFilters] = useState(false);
  const [added, setAdded] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const multi = isMulti(slot) && !from;
  const installed = isMulti(slot) ? build.parts[slot] : NONE;
  const current = getPart(isMulti(slot) ? from : build.parts[slot]);
  const term = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    // Auf dem Handy würde die Tastatur sofort die Liste verdecken.
    if (window.matchMedia("(pointer: fine)").matches) search.current?.focus();
  }, []);

  // Die Passform hängt nur am Build, nicht an Suche oder Filter.
  const ranked = useMemo(() => slotParts(slot).map((part) => ({ part, fit: previewFit(build, slot, part.id, from) })), [slot, build, from]);
  const rows = useMemo(() => {
    // Beim Dazukaufen steht vorn, was schon im Build steckt, danach zählt die Anzahl der Einwände. Gebrauchtes kommt zuletzt.
    const score = ({ part, fit }: { part: Part; fit: Fit }) =>
      (fit.severity === "block" ? 100 : multi && installed.includes(part.id) ? -1 : (fit.warnings ?? 0) + (part.gone ? 50 : 0));
    return ranked
      .filter(({ part, fit }) =>
        (!onlyFit || fit.severity !== "block") && (brand === "alle" || part.brand === brand) && passesFacets(part, slot, facets) &&
        (!term || fuzzyAll(`${part.brand} ${part.name} ${part.modelNumber ?? ""} ${blurb(part)}`, term)))
      .sort((a, b) => {
        if (sort === "asc") return a.part.price - b.part.price;
        if (sort === "desc") return b.part.price - a.part.price;
        if (sort === "name") return a.part.name.localeCompare(b.part.name, "de");
        if (sort === "watt") return partWatts(a.part) - partWatts(b.part);
        if (sort === "power") return strength(b.part) - strength(a.part) || a.part.price - b.part.price;
        return score(a) - score(b) || a.part.price - b.part.price;
      });
  }, [ranked, term, brand, onlyFit, sort, facets, slot, multi, installed]);
  const brands = useMemo(() => [...new Set(slotParts(slot).map((part) => part.brand))].sort((a, b) => a.localeCompare(b, "de")), [slot]);
  const groups = facetGroups(slot);
  const active = Number(brand !== "alle") + Object.values(facets).filter((value) => value !== "alle").length;
  const picked = rows.find((row) => row.part.id === focusId) ?? (current && !focusId ? ranked.find((row) => row.part.id === current.id) : undefined);

  const choose = (part: Part) => {
    installPart(slot, part.id, from);
    if (multi) setAdded(`${part.name} hinzugefügt`);
    else onClose();
  };

  return (
    <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="space-y-2 border-b border-line p-3">
          <label className="field flex items-center gap-2 px-3">
            <Search className="size-4 shrink-0 text-muted" />
            <input ref={search} type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }} aria-label="Teile durchsuchen"
              placeholder="Name, Marke, Sockel, GB oder Watt" className="h-11 w-full min-w-0 bg-transparent outline-none" />
          </label>
          <div className="flex gap-2">
            <button type="button" aria-pressed={onlyFit} className={cn("btn px-3", onlyFit && "border-fg")} onClick={() => setOnlyFit((value) => !value)}>
              <StatusIcon severity={onlyFit ? "ok" : "open"} />Nur passende
            </button>
            <button type="button" aria-expanded={filters} className="btn px-3" onClick={() => setFilters((value) => !value)}>
              <SlidersHorizontal className="size-4" />Filter{active ? ` (${active})` : ""}
            </button>
            <select aria-label="Sortierung" value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="field min-w-0 flex-1 px-2">
              {SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          {filters && (
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Marke" value={brand} onChange={(event) => setBrand(event.target.value)} className="field min-w-0 px-2">
                <option value="alle">Alle Marken</option>
                {brands.map((item) => <option key={item}>{item}</option>)}
              </select>
              {groups.map((group) => (
                <select key={group.key} aria-label={group.label} value={facets[group.key] ?? "alle"} className="field min-w-0 px-2"
                  onChange={(event) => setFacets((state) => ({ ...state, [group.key]: event.target.value }))}>
                  <option value="alle">{group.label}</option>
                  {group.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              ))}
            </div>
          )}
          <p role="status" className="text-xs text-muted">{added ? `${added}. ` : ""}{rows.length.toLocaleString("de")} von {ranked.length.toLocaleString("de")} Teilen</p>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {rows.slice(0, shown).map(({ part, fit }) => {
            const open = picked?.part.id === part.id;
            return (
              <li key={part.id} className={cn("border-b border-line", open && "bg-surface")}>
                <div className="flex items-center gap-1 pr-2">
                  <button type="button" aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 text-left hover:bg-surface"
                    onClick={() => setFocusId(open && focusId ? undefined : part.id)}>
                    <PartPhoto part={part} className="size-16 shrink-0 rounded-md" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted">{part.brand}{part.id === current?.id || installed.includes(part.id) ? ", eingebaut" : ""}</span>
                      <span className="block leading-snug">{part.name}</span>
                      <span className="block text-sm text-muted">{blurb(part)}</span>
                      <FitLine fit={fit} />
                    </span>
                    <span className="self-start font-mono text-sm tabular-nums">{eur(part.price)}</span>
                  </button>
                  <button type="button" className="btn w-11 shrink-0 px-0" aria-label={`${part.name} einbauen`} onClick={() => choose(part)}><Plus className="size-4" /></button>
                </div>
                {focusId === part.id && (
                  <div className="space-y-4 border-t border-line bg-canvas p-4 md:hidden">
                    <Details build={build} slot={slot} part={part} from={from} current={current} fit={fit} onChoose={() => choose(part)} multi={multi} />
                  </div>
                )}
              </li>
            );
          })}
          {rows.length === 0 && (
            <li className="space-y-3 p-6 text-sm text-muted">
              <p>{slot === "memory" && multi && build.parts.memory.length > 0 ? "Kein weiteres Kit passt dazu. Tausche das vorhandene in der Teileliste gegen ein größeres." : "Für diese Auswahl gibt es nichts."}</p>
              {onlyFit && <button type="button" className="btn" onClick={() => setOnlyFit(false)}>Auch Unpassendes zeigen</button>}
            </li>
          )}
          {rows.length > shown && (
            <li className="p-3"><button type="button" className="btn w-full" onClick={() => setShown((value) => value + PAGE)}>Weitere {Math.min(PAGE, rows.length - shown)} anzeigen</button></li>
          )}
        </ul>
      </div>
      <aside className="hidden min-h-0 overflow-y-auto border-l border-line p-5 md:block">
        {picked ? (
          <div className="space-y-5">
            <div className="tile h-56 rounded-lg p-4"><PartImage part={picked.part} className="h-full w-full object-contain" /></div>
            <div><p className="text-sm text-muted">{picked.part.brand}</p><h3 className="text-xl font-medium">{picked.part.name}</h3></div>
            <Details build={build} slot={slot} part={picked.part} from={from} current={current} fit={picked.fit} onChoose={() => choose(picked.part)} multi={multi} />
          </div>
        ) : (
          <p className="grid h-full place-items-center text-center text-sm text-muted">Wähle links ein Teil, dann siehst du hier,<br />was es am Build ändert.</p>
        )}
      </aside>
    </div>
  );
}

function Details({ build, slot, part, from, current, fit, multi, onChoose }: {
  build: ReturnType<typeof useActiveBuild>; slot: SlotKey; part: Part; from?: string; current?: Part; fit: Fit; multi: boolean; onChoose: () => void;
}) {
  return (
    <>
      <div><FitLine fit={fit} />{fit.detail && <p className="mt-1 text-sm text-muted">{fit.detail}</p>}</div>
      <SwapPreview build={build} slot={slot} part={part} from={from} />
      {part.id !== current?.id && <button type="button" className="btn btn-primary w-full" onClick={onChoose}>{multi ? "Hinzufügen" : current ? "Tauschen" : "Einbauen"}</button>}
      <SpecTable part={part} against={current} />
    </>
  );
}
