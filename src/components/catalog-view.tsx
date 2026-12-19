import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Search } from "lucide-react";
import { CATEGORY_LABEL, CATEGORY_ORDER, getPart, PARTS, PARTS_BY } from "@/lib/hardware/catalog";
import { previewFit } from "@/lib/hardware/compatibility";
import { facetGroups, partWatts, passesFacets } from "@/lib/hardware/facets";
import { PRICE_DATE } from "@/lib/hardware/market";
import { ALL, isMulti } from "@/lib/hardware/mutate";
import { resolve } from "@/lib/hardware/resolve";
import { searchHardware } from "@/lib/hardware/search";
import { fuzzyAll, numbersMatch } from "@/lib/hardware/search-text";
import { blurb, eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { Build, Category, Part, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { SpecTable, SwapPreview } from "./part-change";
import { PartInspector } from "./part-inspector";
import { PartPhoto } from "./part-photo";
import { FitLine } from "./picker";
import { Sheet } from "./ui";

const slotFor = (category: Category): SlotKey => (category === "fan" ? "fans" : category);
const RECENT = "forge-recent-catalog-parts";
const PAGE = 36;

const AREAS = [["alle", "Alle Einsatzbereiche"], ["homeserver", "Homeserver"], ["nas", "NAS"], ["server", "Rackserver"], ["workstation", "Workstation"]] as const;
type Area = (typeof AREAS)[number][0];
const SORTS = [["name", "Name"], ["asc", "Preis aufsteigend"], ["desc", "Preis absteigend"], ["watt", "Verbrauch"]] as const;
type Sort = (typeof SORTS)[number][0];

function readRecent(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string" && !!getPart(id)).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function CatalogView({ selectedId }: { selectedId?: string }) {
  const build = useActiveBuild();
  const navigate = useNavigate();
  const [category, setCategory] = useState<Category | "alle">("alle");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("alle");
  const [area, setArea] = useState<Area>("alle");
  const [sort, setSort] = useState<Sort>("name");
  const [facets, setFacets] = useState<Record<string, string>>({});
  const [onlyFit, setOnlyFit] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [recent, setRecent] = useState(readRecent);
  const [remote, setRemote] = useState<{ query: string; ids: Set<string> }>();
  const runSearch = useServerFn(searchHardware);
  const term = useDeferredValue(query.trim().toLowerCase());
  const slot = category === "alle" ? undefined : slotFor(category);
  const selected = getPart(selectedId);

  const open = (id?: string) => void navigate({ to: "/katalog", search: { teil: id }, resetScroll: false });
  const reset = () => { setBrand("alle"); setFacets({}); setShown(PAGE); };

  useEffect(() => {
    if (!selected) return;
    setRecent((previous) => {
      const next = [selected.id, ...previous.filter((id) => id !== selected.id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT, JSON.stringify(next));
      } catch {
        // Ohne Browserspeicher gilt die Liste nur für diesen Besuch.
      }
      return next;
    });
  }, [selected]);

  useEffect(() => {
    if (!term) return;
    let stop = false;
    runSearch({ data: { q: term } }).then((ids) => { if (!stop) setRemote({ query: term, ids: new Set(ids) }); }, () => undefined);
    return () => { stop = true; };
  }, [term, runSearch]);

  const matched = useMemo(() => {
    const hits = remote?.query === term && remote.ids.size ? remote.ids : undefined;
    const text = (part: Part) => `${part.brand} ${part.name} ${part.modelNumber ?? ""} ${blurb(part)}`;
    const pool = (category === "alle" ? PARTS : PARTS_BY[category]).filter((part) =>
      (!term || (hits ? hits.has(part.id) && numbersMatch(text(part), term) : fuzzyAll(text(part), term))) &&
      (area === "alle" || matchesArea(part, area)) && (brand === "alle" || part.brand === brand) && (!slot || passesFacets(part, slot, facets)));
    return pool.sort((a, b) => {
      if (sort === "asc") return a.price - b.price;
      if (sort === "desc") return b.price - a.price;
      if (sort === "watt") return partWatts(b) - partWatts(a);
      return a.name.localeCompare(b.name, "de");
    });
  }, [category, term, remote, brand, slot, facets, sort, area]);

  const { rows, more } = useMemo(() => {
    const found: { part: Part; fit: ReturnType<typeof previewFit> }[] = [];
    for (const [index, part] of matched.entries()) {
      if (found.length === shown) return { rows: found, more: matched.length - index };
      const fit = previewFit(build, slotFor(part.category), part.id);
      if (!onlyFit || fit.severity !== "block") found.push({ part, fit });
    }
    return { rows: found, more: 0 };
  }, [matched, shown, onlyFit, build]);

  const brands = useMemo(() => [...new Set((category === "alle" ? PARTS : PARTS_BY[category]).map((part) => part.brand))].sort((a, b) => a.localeCompare(b, "de")), [category]);

  return (
    <main className="mx-auto max-w-[96rem] px-3 py-6 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-medium">Katalog</h1>
          <p className="mt-1 text-sm text-muted">Geprüft gegen „{build.name}“. Richtpreise, Stand {PRICE_DATE}.</p>
        </div>
        <p role="status" className="text-sm text-muted">{onlyFit ? `${rows.length.toLocaleString("de")}${more ? "+" : ""} passende Teile` : `${matched.length.toLocaleString("de")} Teile`}</p>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <label className="field flex items-center gap-2 px-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }} aria-label="Katalog durchsuchen" placeholder="Name, Hersteller oder Modellnummer" className="h-11 w-full min-w-0 bg-transparent outline-none" />
        </label>
        <select aria-label="Sortierung" value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="field px-3">
          {SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <label className="btn cursor-pointer justify-start"><input type="checkbox" className="size-5 accent-accent" checked={onlyFit} onChange={(event) => { setOnlyFit(event.target.checked); setShown(PAGE); }} />Nur passende</label>
      </div>
      <div className="scroll-x -mx-3 mt-3 flex gap-1.5 px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Teileart">
        {(["alle", ...CATEGORY_ORDER] as const).map((item) => (
          <button key={item} type="button" aria-pressed={category === item} onClick={() => { setCategory(item); reset(); }}
            className={cn("min-h-11 shrink-0 rounded-full border px-4 text-sm transition-colors", category === item ? "border-fg bg-fg font-medium text-canvas" : "border-line text-muted hover:text-fg")}>
            {item === "alle" ? "Alle" : CATEGORY_LABEL[item]}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <select aria-label="Einsatzbereich" value={area} onChange={(event) => { setArea(event.target.value as Area); setShown(PAGE); }} className="field min-w-0 px-3">
          {AREAS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label="Marke" value={brand} onChange={(event) => { setBrand(event.target.value); setShown(PAGE); }} className="field min-w-0 px-3">
          <option value="alle">Alle Marken</option>
          {brands.map((item) => <option key={item}>{item}</option>)}
        </select>
        {slot && facetGroups(slot).map((group) => (
          <select key={group.key} aria-label={group.label} value={facets[group.key] ?? "alle"} className="field min-w-0 px-3"
            onChange={(event) => { setFacets((state) => ({ ...state, [group.key]: event.target.value })); setShown(PAGE); }}>
            <option value="alle">{group.label}</option>
            {group.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        ))}
      </div>

      {recent.length > 0 && !term && category === "alle" && (
        <div className="scroll-x -mx-3 mt-4 flex items-center gap-2 px-3 sm:mx-0 sm:px-0" role="group" aria-label="Zuletzt angesehen">
          <span className="shrink-0 text-sm text-muted">Zuletzt angesehen</span>
          {recent.map((id) => <button key={id} type="button" className="btn shrink-0" onClick={() => open(id)}>{getPart(id)?.name}</button>)}
        </div>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-6">
        {rows.map(({ part, fit }) => (
          <li key={part.id}>
            <button type="button" className="panel flex h-full w-full flex-col overflow-hidden text-left transition-colors hover:border-muted" onClick={() => open(part.id)}>
              <PartPhoto part={part} className="aspect-[4/3] w-full" />
              <span className="flex flex-1 flex-col p-3">
                <span className="text-xs text-muted">{part.brand}</span>
                <span className="leading-snug">{part.name}</span>
                <span className="mt-1 text-sm text-muted">{blurb(part)}</span>
                <span className="mt-auto pt-2"><FitLine fit={fit} /></span>
                <span className="mt-2 font-mono">{eur(part.price)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="panel mt-5 p-6 text-center text-sm text-muted">Keine Teile für diese Filter. Nimm einen Filter heraus oder such nach einem kürzeren Begriff.</p>}
      {more > 0 && <button type="button" className="btn mt-5 w-full" onClick={() => setShown((value) => value + PAGE)}>Mehr Teile anzeigen</button>}

      <Sheet open={!!selected} onClose={() => open()} wide kicker={selected?.brand} title={selected?.name ?? ""}>
        {selected && <PartSheet key={selected.id} part={selected} build={build} />}
      </Sheet>
    </main>
  );
}

function PartSheet({ part, build }: { part: Part; build: Build }) {
  const installPart = useForge((state) => state.installPart);
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const slot = slotFor(part.category);
  // Ein neues Kit ersetzt die vorhandenen, dazustecken geht als zweite Wahl.
  const held = slot === "memory" ? resolve(build).memory : undefined;
  const from = held && ALL;
  const current = held ?? (isMulti(slot) ? undefined : getPart(build.parts[slot]));
  const fit = useMemo(() => previewFit(build, slot, part.id, from), [build, slot, part.id, from]);
  const add = (id?: string) => { installPart(slot, part.id, id); void navigate({ to: "/bauen" }); };
  const copy = () => navigator.clipboard.writeText(window.location.href).then(() => setMessage("Link kopiert."), () => setMessage("Der Link steht in der Adresszeile."));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PartInspector part={part} />
      <div className="grid gap-6 p-4 sm:p-5 md:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div><FitLine fit={fit} />{fit.detail && <p className="mt-1 text-sm text-muted">{fit.detail}</p>}</div>
            <p className="font-mono text-2xl">{eur(part.price)}</p>
          </div>
          <SwapPreview build={build} slot={slot} part={part} from={from} />
          <div className="flex flex-wrap gap-2">
            {current?.id !== part.id && <button type="button" className="btn btn-primary flex-1" onClick={() => add(from)}>{current ? `Statt ${current.name} einbauen` : "Einbauen"}</button>}
            {held && <button type="button" className="btn" onClick={() => add()}>Als weiteres Kit dazu</button>}
            <button type="button" className="btn" onClick={() => void copy()}><Link2 className="size-4" />Link kopieren</button>
          </div>
          <p role="status" className="text-sm text-muted empty:hidden">{message}</p>
          {part.modelNumber && <p className="text-sm text-muted">Modellnummer <span className="font-mono">{part.modelNumber}</span></p>}
          {part.sourceUrl && <a className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href={part.sourceUrl} target="_blank" rel="noreferrer">Angaben des Herstellers</a>}
        </div>
        <SpecTable part={part} against={current} />
      </div>
    </div>
  );
}

function matchesArea(part: Part, area: Exclude<Area, "alle">) {
  switch (part.category) {
    case "case":
      return area === "server" ? part.style === "rack" :
        area === "nas" ? part.style === "nas" || part.drive35 >= 6 :
        area === "homeserver" ? ["nas", "silent", "sff"].includes(part.style) :
        part.style === "workstation" || part.forms.includes("EATX");
    case "motherboard":
      return area === "workstation" ? part.ecc !== "none" || part.form === "EATX" :
        area === "server" ? part.ipmi : part.ipmi || !!part.integrated || part.sata >= 4;
    case "cpu":
      return area === "homeserver" ? part.tdp <= 80 :
        area === "nas" ? part.tdp <= 105 && part.ecc :
        area === "server" ? /EPYC|Xeon/.test(part.name) :
        part.cores >= 12 || /Xeon W/i.test(part.name);
    case "memory":
      return area === "server" ? part.ecc : area === "workstation" ? part.sizeGb >= 64 : part.ecc || part.dimm === "SO-DIMM";
    case "storage":
      return area === "nas" ? part.kind === "HDD" && part.form === "3.5" :
        area === "server" ? part.kind === "HDD" || part.form === "2.5" :
        area === "workstation" ? part.kind === "SSD" && part.capacityGb >= 2000 : part.iface === "NVMe" || part.kind === "HDD";
    case "psu":
      return area === "server" ? !/^(ATX|SFX)/.test(part.form) : area === "workstation" ? part.watts >= 750 : part.watts <= 650;
    case "cooler":
      return area === "server" ? part.sockets.some((socket) => /^(SP|LGA4)/.test(socket)) :
        area === "workstation" ? part.tdpRating >= 180 : part.kind === "air";
    case "expansion":
      return area === "workstation" || part.kind !== "capture";
    case "gpu":
      return area === "workstation" ? /Ada|RTX Pro|Quadro|Radeon Pro/i.test(part.name) || part.vram >= 20 :
        area === "homeserver" && (/low profile/i.test(part.name) || part.tdp <= 75);
    case "fan":
      return !part.rgb;
  }
}
