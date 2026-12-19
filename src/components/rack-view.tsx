import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowDown, ArrowDownUp, ArrowUp, ExternalLink, LayoutTemplate, Plus, Trash2, Undo2 } from "lucide-react";
import { PRICE_DATE } from "@/lib/hardware/market";
import { arrange, auditRack, cabinetById, fromTemplate, gaps, rackTotals, rackVerdict, resolveRack, shiftSlot, type Rack } from "@/lib/hardware/rack-plan";
import { RACK_TEMPLATES, type Cabinet, type RackUnit } from "@/lib/hardware/racks";
import { useRack } from "@/lib/hardware/rack-store";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Check } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { Comparison } from "./check-panel";
import { CabinetList, UnitPicker } from "./rack-picker";
import { PartImage } from "./part-photo";
import { CABINET_STYLE, levels, number, unitFacts } from "./rack-text";
import { Sheet, STATUS, StatusIcon, TabList } from "./ui";

const Stage = lazy(() => import("./rack-stage"));
const TABS = [["aufbau", "Aufbau"], ["pruefung", "Prüfung"], ["einkauf", "Einkauf"]] as const;
type Tab = (typeof TABS)[number][0];
const RANK = ["block", "warn", "open", "info"] as const;

class StageBoundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <p role="alert" className="stage grid h-96 place-items-center p-6 text-center text-sm text-muted">Die 3D-Ansicht ließ sich nicht starten. Liste und Prüfung funktionieren trotzdem.</p> : this.props.children; }
}

export function RackView() {
  const plan = useRack((state) => state.plan);
  const canUndo = useRack((state) => state.history.length > 0);
  const { change, rename, undo } = useRack.getState();
  const builds = useForge((state) => state.builds);
  const cent = useForge((state) => state.energy.server.cent);
  const [tab, setTab] = useState<Tab>("aufbau");
  const [selected, setSelected] = useState<string>();
  const [adding, setAdding] = useState<[number, number] | "any">();
  const [sheet, setSheet] = useState<"cabinet" | "templates">();

  const { items, cabinet: cabinetId } = plan;
  const rack = useMemo(() => resolveRack({ name: "", cabinet: cabinetId, items }, builds), [cabinetId, items, builds]);
  const checks = useMemo(() => auditRack(rack), [rack]);
  const result = useMemo(() => rackVerdict(checks), [checks]);
  const total = useMemo(() => rackTotals(rack), [rack]);
  const { cabinet, units } = rack;
  const problems = result.counts.block + result.counts.warn;
  // Geräte laufen im Alltag weit unter ihrer Höchstleistung, hier pauschal bei der Hälfte.
  const yearly = (total.watt * 0.5 * 8.76 * cent) / 100;

  const spread = (target: Rack) => {
    const spots = arrange(target);
    change({ cabinet: target.cabinet.id, items: items.map((item) => ({ ...item, pos: spots.get(item.key) ?? item.pos })) });
  };
  const pickCabinet = (next: Cabinet) => {
    setSheet(undefined);
    if (units.some((unit) => unit.pos + unit.u - 1 > next.units)) spread({ ...rack, cabinet: next });
    else change({ cabinet: next.id });
  };
  const insert = (ref: string, pos: number) => {
    const key = `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    change({ items: [...items, { key, ref, pos }] });
    setSelected(key);
  };
  const open = (next: Parameters<typeof change>[0]) => {
    change(next);
    setSelected(undefined);
    setSheet(undefined);
  };
  const select = (key: string) => {
    setTab("aufbau");
    setSelected(key);
    requestAnimationFrame(() => document.getElementById(`geraet-${key}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  const show = (key: string) => {
    setSelected(key);
    document.getElementById("rack")?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const { icon: Icon, text } = STATUS[result.severity];
  const stats: [string, string, string][] = [
    ["Belegt", `${total.used} HE`, `von ${cabinet.units}`],
    ["Gewicht", `${number(total.kg)} kg`, `trägt ${number(cabinet.loadKg)} kg`],
    ["Leistung", `${number(total.watt)} W`, total.poe ? `+ ${number(total.poe)} W PoE` : "bei voller Last"],
    ["Strom", eur(Math.round(yearly)), "im Jahr, halbe Last"],
  ];

  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-4 sm:px-5">
      <div className="no-print mb-4 flex flex-wrap items-end gap-x-3 gap-y-3">
        <input value={plan.name} maxLength={60} onChange={(event) => rename(event.target.value)} aria-label="Name des Racks"
          className="min-w-0 flex-1 basis-56 rounded-md bg-transparent py-1.5 text-2xl font-medium outline-none hover:bg-surface focus:bg-surface" />
        <div className="flex gap-2">
          <button type="button" className="btn px-3" onClick={undo} disabled={!canUndo}><Undo2 className="size-4" />Rückgängig</button>
          <button type="button" className="btn px-3" onClick={() => setSheet("templates")}><LayoutTemplate className="size-4" />Vorlagen</button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <figure id="rack" className="no-print panel min-w-0 overflow-hidden lg:sticky lg:top-20">
          <figcaption className="flex items-center gap-3 p-2 pl-3">
            <div className="min-w-0 flex-1">
              <p className="truncate">{cabinet.brand} {cabinet.name}</p>
              <p className="truncate text-sm text-muted">{CABINET_STYLE[cabinet.style]}, bis {number(cabinet.railsMm[1])} mm Einbautiefe</p>
            </div>
            <button type="button" className="btn shrink-0" onClick={() => setSheet("cabinet")}>Rack wechseln</button>
          </figcaption>
          <StageBoundary>
            <Suspense fallback={<p role="status" className="stage grid h-96 place-items-center text-sm text-muted sm:h-[36rem]">3D-Ansicht lädt</p>}>
              <Stage rack={rack} checks={checks} selected={selected} onSelect={select} />
            </Suspense>
          </StageBoundary>
        </figure>

        <div className="min-w-0 space-y-4">
          <section aria-live="polite" className={cn("panel p-4", result.severity === "block" && "border-bad/60", result.severity === "warn" && "border-warn/50")}>
            <div className="flex items-start gap-3">
              <Icon aria-hidden className={cn("mt-1 size-6 shrink-0", text)} />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-medium">{result.title}</h1>
                <p className="text-sm text-muted">{result.detail}</p>
              </div>
              <p className="shrink-0 font-mono text-xl tabular-nums">{eur(total.price)}</p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 sm:grid-cols-4">
              {stats.map(([label, value, note]) => (
                <div key={label}><dt className="text-xs text-muted">{label}</dt><dd><span className="font-mono tabular-nums">{value}</span><span className="block text-xs text-muted">{note}</span></dd></div>
              ))}
            </dl>
            {problems > 0 && tab !== "pruefung" && <button type="button" className={cn("btn no-print mt-4", result.counts.block > 0 && "btn-primary")} onClick={() => setTab("pruefung")}>{result.counts.block ? "Konflikt ansehen" : "Hinweise ansehen"}</button>}
          </section>

          <Tabs.Root value={tab} onValueChange={(value) => setTab(value as Tab)}>
            <TabList tabs={TABS} badge={problems > 0 ? { id: "pruefung", count: problems, severity: result.counts.block ? "block" : "warn" } : undefined} />
            <Tabs.Content value="aufbau" className="space-y-3 pt-4 outline-none">
              <div className="flex flex-wrap gap-2">
                <button type="button" className={cn("btn flex-1", !result.counts.block && "btn-primary")} onClick={() => setAdding("any")}><Plus className="size-4" />Gerät hinzufügen</button>
                <button type="button" className="btn flex-1" disabled={units.length < 2} onClick={() => spread(rack)}><ArrowDownUp className="size-4" />Automatisch anordnen</button>
              </div>
              <Elevation rack={rack} checks={checks} selected={selected} onSelect={setSelected} onAdd={setAdding}
                onMove={(key, pos) => change({ items: items.map((item) => (item.key === key ? { ...item, pos } : item)) })}
                onRemove={(key) => change({ items: items.filter((item) => item.key !== key) })} />
            </Tabs.Content>
            <Tabs.Content value="pruefung" className="pt-4 outline-none">
              <Checks rack={rack} checks={checks} onShow={show} onDropGone={() => change({ items: items.filter((item) => !rack.gone.includes(item)) })} />
            </Tabs.Content>
            <Tabs.Content value="einkauf" className="pt-4 outline-none"><Shopping rack={rack} total={total.price} /></Tabs.Content>
          </Tabs.Root>
        </div>
      </div>

      <Sheet open={!!adding} onClose={() => setAdding(undefined)} kicker={adding && adding !== "any" ? `Höheneinheit ${levels({ pos: adding[0], u: adding[1] - adding[0] + 1 })}` : "Forge sucht den passenden Platz"} title="Gerät hinzufügen">
        {adding && <UnitPicker rack={rack} checks={checks} range={adding === "any" ? undefined : adding} onPick={insert} />}
      </Sheet>
      <Sheet open={sheet === "cabinet"} onClose={() => setSheet(undefined)} kicker="Deine Geräte bleiben eingebaut" title="Rack wählen">
        <CabinetList rack={rack} onPick={pickCabinet} />
      </Sheet>
      <Sheet open={sheet === "templates"} onClose={() => setSheet(undefined)} kicker="Ersetzt dein Rack, mit Rückgängig kommt es wieder" title="Vorlagen">
        <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {RACK_TEMPLATES.map((template) => (
            <li key={template.id}>
              <button type="button" className="panel w-full p-4 text-left hover:border-muted" onClick={() => open(fromTemplate(template))}>
                <span className="block text-lg font-medium">{template.name}</span>
                <span className="block text-sm text-muted">{template.blurb}</span>
                <span className="mt-1 block text-sm text-muted">{cabinetById(template.cabinet).brand} {cabinetById(template.cabinet).name}, {eur(rackTotals(resolveRack(fromTemplate(template), [])).price)}</span>
              </button>
            </li>
          ))}
          <li><button type="button" className="btn w-full" onClick={() => open({ name: "Neues Rack", items: [] })}>Leer anfangen</button></li>
        </ul>
      </Sheet>
    </main>
  );
}

/** Das Rack von oben nach unten, freie Höheneinheiten zusammengefasst. */
function Elevation({ rack, checks, selected, onSelect, onAdd, onMove, onRemove }: {
  rack: Rack; checks: Check[]; selected?: string; onSelect: (key?: string) => void; onAdd: (range: [number, number]) => void; onMove: (key: string, pos: number) => void; onRemove: (key: string) => void;
}) {
  const rows = [...rack.units.map((unit) => ({ top: unit.pos + unit.u - 1, unit })), ...gaps(rack).map((gap) => ({ top: gap[1], gap }))].sort((a, b) => b.top - a.top);
  return (
    <ol className="panel divide-y divide-line overflow-hidden" aria-label="Höheneinheiten von oben nach unten">
      {rows.map((row) => {
        if ("gap" in row) {
          const [from, to] = row.gap;
          const free = to - from + 1;
          return (
            <li key={`frei-${from}`}>
              <button type="button" className="flex min-h-11 w-full items-center gap-3 bg-canvas px-3 text-left text-sm text-muted hover:text-fg" onClick={() => onAdd(row.gap)}>
                <span className="w-14 shrink-0 font-mono text-xs">{levels({ pos: from, u: free })}</span>
                <span className="flex-1">{free} HE frei</span>
                <Plus aria-hidden className="size-4" /><span className="sr-only">Gerät hier einsetzen</span>
              </button>
            </li>
          );
        }
        const { unit } = row;
        const open = unit.key === selected;
        const worst = RANK.find((severity) => severity !== "info" && checks.some((check) => check.severity === severity && check.partIds.includes(unit.key)));
        const up = open ? shiftSlot(rack, unit.key, 1) : undefined;
        const down = open ? shiftSlot(rack, unit.key, -1) : undefined;
        return (
          <li key={unit.key} id={`geraet-${unit.key}`} className={cn("scroll-mt-32", open && "bg-surface-2")}>
            <button type="button" aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2" onClick={() => onSelect(open ? undefined : unit.key)}>
              <span className="w-14 shrink-0 font-mono text-xs text-muted">{levels(unit)}</span>
              <span className="tile block w-20 shrink-0 rounded-sm p-1 sm:w-32"><PartImage part={unit} className="aspect-[8/3] w-full object-contain" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">{unit.brand}</span>
                <span className="block truncate">{unit.name}</span>
              </span>
              {worst && <StatusIcon severity={worst} />}
            </button>
            {open && (
              <div className="space-y-3 px-3 pb-3">
                <p className="text-sm text-muted">{unitFacts(unit)}</p>
                <Origin unit={unit} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn px-3" disabled={up === undefined} onClick={() => onMove(unit.key, up!)}><ArrowUp className="size-4" />Höher</button>
                  <button type="button" className="btn px-3" disabled={down === undefined} onClick={() => onMove(unit.key, down!)}><ArrowDown className="size-4" />Tiefer</button>
                  <button type="button" className="btn px-3" onClick={() => onRemove(unit.key)}><Trash2 className="size-4" />Entfernen</button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Woher die Angaben stammen und was geschätzt ist. */
function Origin({ unit }: { unit: RackUnit }) {
  if (unit.box) return <p className="text-sm text-muted">Maße und Leistung kommen aus dem Build, das Gewicht ist daraus geschätzt.</p>;
  return (
    <p className="text-sm text-muted">
      {unit.guess && <>Geschätzt: {unit.guess}. </>}
      {unit.sourceUrl && <a href={unit.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-fg underline underline-offset-4">Herstellerseite<ExternalLink aria-hidden className="size-3.5" /></a>}
    </p>
  );
}

function Checks({ rack, checks, onShow, onDropGone }: { rack: Rack; checks: Check[]; onShow: (key: string) => void; onDropGone: () => void }) {
  const passed = checks.filter((check) => check.severity === "ok");
  return (
    <div className="space-y-6">
      <ul className="space-y-2 empty:hidden">
        {RANK.flatMap((severity) => checks.filter((check) => check.severity === severity)).map((check) => (
          <li key={check.id} className={cn("panel flex gap-3 p-4", check.severity === "block" && "border-bad/60", check.severity === "warn" && "border-warn/50")}>
            <StatusIcon severity={check.severity} className="mt-1" />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div><h2 className="font-medium">{check.title}</h2>{check.detail && <p className="mt-1 text-sm text-muted">{check.detail}</p>}</div>
              <Comparison check={check} />
              {check.severity !== "info" && check.partIds.length > 0 && <button type="button" className="btn" onClick={() => onShow(check.partIds[0])}>Im Rack zeigen</button>}
              {check.id === "gone" && <button type="button" className="btn" onClick={onDropGone}>{rack.gone.length === 1 ? "Eintrag entfernen" : "Einträge entfernen"}</button>}
            </div>
          </li>
        ))}
      </ul>
      {passed.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm text-muted">Bestanden</h2>
          <ul className="panel divide-y divide-line">
            {passed.map((check) => (
              <li key={check.id} className="flex gap-3 p-4">
                <StatusIcon severity="ok" className="mt-1" />
                <div className="min-w-0 flex-1 space-y-2"><p>{check.title}</p><Comparison check={check} />{check.detail && <p className="text-sm text-muted">{check.detail}</p>}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Shopping({ rack, total }: { rack: Rack; total: number }) {
  const lines = new Map<string, { item: Pick<RackUnit, "brand" | "name" | "price" | "guess" | "box">; count: number }>([["rack", { item: rack.cabinet, count: 1 }]]);
  for (const unit of rack.units) {
    const id = unit.id + unit.name;
    const line = lines.get(id);
    if (line) line.count += 1;
    else lines.set(id, { item: unit, count: 1 });
  }
  return (
    <div className="space-y-3">
      <ul className="panel divide-y divide-line">
        {[...lines].map(([id, { item, count }]) => (
          <li key={id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1"><p className="text-xs text-muted">{item.brand}{item.guess?.includes("Preis") ? ", Preis geschätzt" : ""}</p><p>{count > 1 ? `${count}× ` : ""}{item.name}</p></div>
            {!item.box && (
              <a className="no-print btn w-11 px-0" href={`https://geizhals.eu/?fs=${encodeURIComponent(`${item.brand} ${item.name}`)}`} target="_blank" rel="noreferrer" aria-label={`Preise für ${item.name} bei Geizhals suchen`} title="Preise bei Geizhals suchen"><ExternalLink className="size-4" /></a>
            )}
            <span className="w-20 text-right font-mono tabular-nums">{eur(item.price * count)}</span>
          </li>
        ))}
        <li className="flex justify-between px-4 py-3 font-medium"><span>Summe</span><span className="font-mono tabular-nums">{eur(total)}</span></li>
      </ul>
      <p className="text-sm text-muted">Richtpreise mit Mehrwertsteuer, Stand {PRICE_DATE}. Die Server und NAS von der Stange sind ohne Festplatten gerechnet, außerdem fehlen Schienen, Käfigmuttern und Kabel.</p>
    </div>
  );
}
