import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Link2, Scale, Search, Star, X } from "lucide-react";
import { CATEGORY_LABEL, CATEGORY_ORDER, getPart, PARTS, PARTS_BY } from "@/lib/hardware/catalog";
import { previewFit } from "@/lib/hardware/compatibility";
import { facetGroups, facetTest } from "@/lib/hardware/facets";
import { PRICE_DATE } from "@/lib/hardware/market";
import { ALL, isMulti } from "@/lib/hardware/mutate";
import { resolve } from "@/lib/hardware/resolve";
import { searchHardware } from "@/lib/hardware/search";
import { fuzzyAll, numbersMatch } from "@/lib/hardware/search-text";
import { compareParts, sortsFor } from "@/lib/hardware/sorting";
import { blurb, eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { Build, Category, Part, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { CompareTable, SpecTable, SwapPreview } from "./part-change";
import { PartInspector } from "./part-inspector";
import { FavoriteButton } from "./part-marks";
import { PartPhoto } from "./part-photo";
import { FitLine } from "./picker";
import { Sheet } from "./ui";

const slotFor = (category: Category): SlotKey => (category === "fan" ? "fans" : category);
const PAGE = 36;
const MOST = 4;

const AREAS = [["alle", "Alle Einsatzbereiche"], ["homeserver", "Homeserver"], ["nas", "NAS"], ["server", "Rackserver"], ["workstation", "Workstation"]] as const;
type Area = (typeof AREAS)[number][0];

export function CatalogView({ selectedId }: { selectedId?: string }) {
  const build = useActiveBuild();
  const navigate = useNavigate();
  const [category, setCategory] = useState<Category | "alle">("alle");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("alle");
  const [area, setArea] = useState<Area>("alle");
  const [sort, setSort] = useState("popular");
  const [facets, setFacets] = useState<Record<string, string>>({});
  const [onlyFit, setOnlyFit] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [compared, setCompared] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const favorites = useForge((state) => state.favorites);
  const recent = useForge((state) => state.recent).filter((id) => getPart(id)).slice(0, 6);
  const look = useForge((state) => state.look);
  const [remote, setRemote] = useState<{ query: string; ids: Set<string> }>();
  const runSearch = useServerFn(searchHardware);
  const term = useDeferredValue(query.trim().toLowerCase());
  const slot = category === "alle" ? undefined : slotFor(category);
  const selected = getPart(selectedId);

  const open = (id?: string) => void navigate({ to: "/katalog", search: { teil: id }, resetScroll: false });
  const compare = (part: Part) => setCompared((ids) => {
    if (ids.includes(part.id)) return ids.filter((id) => id !== part.id);
    // Verglichen wird nur innerhalb einer Teileart, ein fremdes Teil fängt neu an.
    return getPart(ids[0])?.category === part.category ? [...ids, part.id].slice(-MOST) : [part.id];
  });
  const reset = () => { setBrand("alle"); setFacets({}); setShown(PAGE); };

  useEffect(() => {
    if (selected) look(selected.id);
  }, [selected, look]);

  useEffect(() => {
    if (!term) return;
    let stop = false;
    runSearch({ data: { q: term } }).then((ids) => { if (!stop) setRemote({ query: term, ids: new Set(ids) }); }, () => undefined);
    return () => { stop = true; };
  }, [term, runSearch]);

  const matched = useMemo(() => {
    const hits = remote?.query === term && remote.ids.size ? remote.ids : undefined;
    const text = (part: Part) => `${part.brand} ${part.name} ${part.modelNumber ?? ""} ${blurb(part)}`;
    const passes = facetTest(slot, facets);
    const pool = (category === "alle" ? PARTS : PARTS_BY[category]).filter((part) =>
      (!term || (hits ? hits.has(part.id) && numbersMatch(text(part), term) : fuzzyAll(text(part), term))) &&
      (area === "alle" || matchesArea(part, area)) && (brand === "alle" || part.brand === brand) && passes(part) && (!onlyFavorites || favorites.includes(part.id)));
    return pool.sort(compareParts(slot, sort));
  }, [category, term, remote, brand, slot, facets, sort, area, onlyFavorites, favorites]);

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

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="field col-span-2 flex items-center gap-2 px-3 sm:col-span-1">
          <Search className="size-4 shrink-0 text-muted" />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }} aria-label="Katalog durchsuchen" placeholder="Name, Hersteller oder Modellnummer" className="h-11 w-full min-w-0 bg-transparent outline-none" />
        </label>
        <select aria-label="Sortierung" value={sort} onChange={(event) => { setSort(event.target.value); setShown(PAGE); }} className="field col-span-2 px-3 sm:col-span-1">
          {sortsFor(slot).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
        <label className="btn cursor-pointer justify-start"><input type="checkbox" className="size-5 accent-accent" checked={onlyFit} onChange={(event) => { setOnlyFit(event.target.checked); setShown(PAGE); }} />Nur passende</label>
        <button type="button" aria-pressed={onlyFavorites} className={cn("btn justify-start", onlyFavorites && "border-fg")} onClick={() => { setOnlyFavorites((value) => !value); setShown(PAGE); }}>
          <Star className={cn("size-4", onlyFavorites && "fill-accent text-accent")} />Favoriten{favorites.length ? ` (${favorites.length})` : ""}
        </button>
      </div>
      <div className="scroll-x -mx-3 mt-3 flex gap-1.5 px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Teileart">
        {(["alle", ...CATEGORY_ORDER] as const).map((item) => (
          <button key={item} type="button" aria-pressed={category === item} onClick={() => { setCategory(item); reset(); setSort("popular"); }}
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
        {facetGroups(slot).map((group) => (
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
          <li key={part.id} className="relative">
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
            <button type="button" aria-pressed={compared.includes(part.id)} aria-label={`${part.name} vergleichen`} title="Vergleichen" className="mark absolute top-1 left-1" onClick={() => compare(part)}>
              {compared.includes(part.id) ? <Check className="size-5 text-accent" /> : <Scale className="size-5" />}
            </button>
            <FavoriteButton part={part} className="absolute top-1 right-1" />
          </li>
        ))}
      </ul>
      {!rows.length && <p className="panel mt-5 p-6 text-center text-sm text-muted">{onlyFavorites && !favorites.length ? "Noch nichts gemerkt. Der Stern an jedem Teil legt es hier ab." : "Keine Teile für diese Filter. Nimm einen Filter heraus oder such nach einem kürzeren Begriff."}</p>}
      {more > 0 && <button type="button" className="btn mt-5 w-full" onClick={() => setShown((value) => value + PAGE)}>Mehr Teile anzeigen</button>}

      {compared.length > 0 && (
        <div className="panel fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl items-center gap-2 p-2 pl-4 shadow-lg">
          <p role="status" className="min-w-0 flex-1 truncate text-sm">{compared.length === 1 ? "Wähle noch ein Teil zum Vergleichen" : `${compared.length} Teile gewählt`}</p>
          <button type="button" className="btn btn-primary" disabled={compared.length < 2} onClick={() => setComparing(true)}><Scale className="size-4" />Vergleichen</button>
          <button type="button" className="btn w-11 px-0" aria-label="Vergleich leeren" onClick={() => setCompared([])}><X className="size-4" /></button>
        </div>
      )}
      <Sheet open={comparing && compared.length > 1} onClose={() => setComparing(false)} wide title="Vergleich" kicker={CATEGORY_LABEL[getPart(compared[0])?.category ?? "cpu"]}>
        <CompareTable parts={compared.flatMap((id) => getPart(id) ?? [])} onOpen={(id) => { setComparing(false); open(id); }} onDrop={(id) => setCompared((ids) => ids.filter((item) => item !== id))} />
      </Sheet>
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
            <FavoriteButton part={part} className="border border-line" />
          </div>
          <p role="status" className="text-sm text-muted empty:hidden">{message}</p>
          {part.modelNumber && <p className="text-sm text-muted">Modellnummer <span className="font-mono">{part.modelNumber}</span></p>}
          {part.sourceUrl && <a className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href={part.sourceUrl} target="_blank" rel="noreferrer">Quelle der Angaben</a>}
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
    case "loop":
      return false;
    case "expansion":
      return area === "workstation" || !["capture", "sound", "wifi"].includes(part.kind);
    case "monitor":
      return area === "workstation" && (part.px[1] >= 2160 || part.px[0] > 3000);
    case "gpu":
      return area === "workstation" ? /Ada|RTX Pro|Quadro|Radeon Pro/i.test(part.name) || part.vram >= 20 :
        area === "homeserver" && (/low profile/i.test(part.name) || part.tdp <= 75);
    case "fan":
      return !part.rgb;
  }
}
