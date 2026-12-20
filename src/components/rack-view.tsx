import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowDownUp, ArrowLeftRight, ArrowUp, Copy, ExternalLink, FolderOpen, Link2, Plus, Printer, Trash2, Undo2, Wrench } from "lucide-react";
import { raidTable } from "@/lib/hardware/estimate";
import { PRICE_DATE } from "@/lib/hardware/market";
import { arrange, auditRack, diskChoices, gaps, rackTotals, rackVerdict, resolveRack, shiftSlot, type Placed, type Rack, type RackItem } from "@/lib/hardware/rack-plan";
import { hasSides, ROOF, SIDE_SPOTS, type Cabinet, type RackUnit } from "@/lib/hardware/racks";
import { savedRacks, useRack } from "@/lib/hardware/rack-store";
import { copyLink, encodeRack } from "@/lib/hardware/share";
import { eur, geizhals, tb } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Check } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { printPage } from "@/lib/print";
import { Comparison } from "./check-panel";
import { CabinetList, UnitPicker } from "./rack-picker";
import { RackStart } from "./rack-start";
import { PartImage } from "./part-photo";
import { PriceField } from "./price-field";
import { RackPrint } from "./rack-print";
import { CABINET_STYLE, levels, number, shoppingLines, unitFacts } from "./rack-text";
import { RacksSheet } from "./racks-sheet";
import { Meter, Sheet, STATUS, StatusIcon, Stepper, TabList, useCopy } from "./ui";

const Stage = lazy(() => import("./rack-stage"));
const TABS = [["geraete", "Geräte"], ["aufbau", "Aufbau"], ["pruefung", "Prüfung"], ["einkauf", "Einkauf"]] as const;
type Tab = (typeof TABS)[number][0];
const RANK = ["block", "warn", "open", "info"] as const;

const loading = <p role="status" className="stage grid h-96 place-items-center text-sm text-muted sm:h-[36rem]">3D-Ansicht lädt</p>;

class StageBoundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <p role="alert" className="stage grid h-96 place-items-center p-6 text-center text-sm text-muted">Die 3D-Ansicht ließ sich nicht starten. Liste und Prüfung funktionieren trotzdem.</p> : this.props.children; }
}

export function RackView() {
  const plan = useRack((state) => state.plan);
  const canUndo = useRack((state) => state.history.length > 0);
  const last = useRack((state) => state.shelf[0]);
  const count = useRack((state) => savedRacks(state).length);
  const { change, add, rename, undo, open } = useRack.getState();
  const navigate = useNavigate();
  const builds = useForge((state) => state.builds);
  const cent = useForge((state) => state.energy.server.cent);
  const [tab, setTab] = useState<Tab>("geraete");
  const [selected, setSelected] = useState<string>();
  const [adding, setAdding] = useState<[number, number]>();
  const [swapping, setSwapping] = useState(false);
  const [showRacks, setShowRacks] = useState(false);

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
    setSwapping(false);
    if (units.some((unit) => unit.pos + unit.u - 1 > next.units)) spread({ ...rack, cabinet: next });
    else change({ cabinet: next.id });
  };
  const insert = (ref: string, spots: number[]) => {
    add(ref, spots);
    setSelected(spots.length === 1 ? useRack.getState().plan.items.at(-1)!.key : undefined);
  };
  const edit = (ref: string) => {
    const [kind, id] = ref.split(":");
    const forge = useForge.getState();
    if (kind === "template") {
      // Aus der Vorlage wird ein eigener Build, im Rack tritt er an ihre Stelle.
      forge.ensureTemplate(id);
      const own = `build:${useForge.getState().activeId}`;
      if (items.some((item) => item.ref === ref)) change({ items: items.map((item) => (item.ref === ref ? { ...item, ref: own } : item)) });
    } else forge.activate(id);
    void navigate({ to: "/bauen" });
  };
  const patch = (key: string, next: Partial<RackItem>) => change({ items: items.map((item) => (item.key === key ? { ...item, ...next } : item)) });
  const remove = (key: string) => change({ items: items.filter((item) => item.key !== key) });
  const select = (key?: string) => {
    setSelected(key);
    if (!key) return;
    setTab("aufbau");
    requestAnimationFrame(() => document.getElementById(`geraet-${key}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  const show = (key: string) => {
    setSelected(key);
    document.getElementById("rack")?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const shelf = <RacksSheet open={showRacks} onClose={() => setShowRacks(false)} />;
  if (!cabinetId) {
    return (
      <>
        <RackStart previous={last?.name} saved={count} onBack={() => open(last.id)} onSaved={() => setShowRacks(true)} onPick={(next) => { change({ cabinet: next.id }); setTab("geraete"); setSelected(undefined); window.scrollTo({ top: 0 }); }} />
        {shelf}
      </>
    );
  }

  const { icon: Icon, text } = STATUS[result.severity];
  const stats: [string, string, string][] = [
    ["Belegt", `${total.used} HE`, `von ${cabinet.units}`],
    ["Gewicht", `${number(total.kg)} kg`, `trägt ${number(cabinet.loadKg)} kg`],
    ["Leistung", `${number(total.watt)} W`, total.poe ? `+ ${number(total.poe)} W PoE` : "bei voller Last"],
    ["Strom", eur(Math.round(yearly)), "im Jahr, halbe Last"],
  ];

  return (
    <>
    <RackPrint name={plan.name} rack={rack} checks={checks} />
    <main className="no-print mx-auto max-w-[96rem] px-3 pt-4 sm:px-5">
      <div className="mb-4 flex flex-wrap items-end gap-x-3 gap-y-3">
        <input value={plan.name} maxLength={60} onChange={(event) => rename(event.target.value)} aria-label="Name des Racks"
          className="min-w-0 flex-1 basis-56 rounded-md bg-transparent py-1.5 text-2xl font-medium outline-none hover:bg-surface focus:bg-surface" />
        <div className="flex gap-2">
          <button type="button" className="btn px-3" onClick={undo} disabled={!canUndo}><Undo2 className="size-4" />Rückgängig</button>
          <button type="button" className="btn px-3" onClick={() => setShowRacks(true)}><FolderOpen className="size-4" />Racks ({count})</button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <figure id="rack" className="panel min-w-0 overflow-hidden lg:sticky lg:top-20">
          <figcaption className="flex items-center gap-3 p-2 pl-3">
            <div className="min-w-0 flex-1">
              <p className="truncate">{cabinet.brand} {cabinet.name}</p>
              <p className="truncate text-sm text-muted">{CABINET_STYLE[cabinet.style]}, bis {number(cabinet.railsMm[1])} mm Einbautiefe</p>
            </div>
            <button type="button" className="btn shrink-0" onClick={() => setSwapping(true)}>Rack wechseln</button>
          </figcaption>
          <StageBoundary>
            <Suspense fallback={loading}>
              <Stage loading={loading} rack={rack} checks={checks} selected={selected} onSelect={select} onMove={(key, pos) => patch(key, { pos })} onRemove={remove} />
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
            <div className="mt-4"><Meter share={total.used / cabinet.units} tone={total.used > cabinet.units ? "block" : "ok"} label="Belegte Höheneinheiten" /></div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              {stats.map(([label, value, note]) => (
                <div key={label}><dt className="text-xs text-muted">{label}</dt><dd><span className="font-mono tabular-nums">{value}</span><span className="block text-xs text-muted">{note}</span></dd></div>
              ))}
            </dl>
            {problems > 0 && tab !== "pruefung" && <button type="button" className={cn("btn mt-4", result.counts.block > 0 && "btn-primary")} onClick={() => setTab("pruefung")}>{result.counts.block ? "Konflikt ansehen" : "Hinweise ansehen"}</button>}
          </section>

          <Tabs.Root value={tab} onValueChange={(value) => setTab(value as Tab)}>
            <TabList tabs={TABS} badge={problems > 0 ? { id: "pruefung", count: problems, severity: result.counts.block ? "block" : "warn" } : undefined} />
            <Tabs.Content value="geraete" className="pt-4 outline-none">
              <div className="panel overflow-hidden"><UnitPicker rack={rack} checks={checks} onAdd={insert} onEdit={edit} /></div>
            </Tabs.Content>
            <Tabs.Content value="aufbau" className="space-y-3 pt-4 outline-none">
              <div className="flex">
                <button type="button" className="btn flex-1" disabled={units.length < 2} onClick={() => spread(rack)}><ArrowDownUp className="size-4" />Automatisch anordnen</button>
              </div>
              <Elevation rack={rack} checks={checks} selected={selected} onSelect={setSelected} onAdd={setAdding}
                onEdit={(key) => edit(items.find((item) => item.key === key)!.ref)}
                onPatch={patch} onRemove={remove} />
            </Tabs.Content>
            <Tabs.Content value="pruefung" className="pt-4 outline-none">
              <Checks rack={rack} checks={checks} onShow={show} onDropGone={() => change({ items: items.filter((item) => !rack.gone.includes(item)) })} />
            </Tabs.Content>
            <Tabs.Content value="einkauf" className="pt-4 outline-none"><Shopping name={plan.name} rack={rack} total={total.price} verdict={`${result.title}. ${result.detail}`} link={() => `?r=${encodeRack(plan, builds)}`} /></Tabs.Content>
          </Tabs.Root>
        </div>
      </div>

      <Sheet open={!!adding} onClose={() => setAdding(undefined)} kicker={adding && (adding[1] < 1 ? `Hinten ${levels({ pos: adding[0], u: 0 })}` : `Höheneinheit ${levels({ pos: adding[0], u: adding[1] - adding[0] + 1 })}`)} title={adding && adding[1] < 1 ? "Senkrechte Leiste einhängen" : "Gerät einsetzen"}>
        {adding && <UnitPicker rack={rack} checks={checks} range={adding} onAdd={insert} onEdit={edit} />}
      </Sheet>
      <Sheet open={swapping} onClose={() => setSwapping(false)} kicker="Deine Geräte bleiben eingebaut" title="Rack wählen">
        <CabinetList rack={rack} onPick={pickCabinet} />
      </Sheet>
    </main>
    {shelf}
    </>
  );
}

type RowActions = { onSelect: (key?: string) => void; onAdd: (range: [number, number]) => void; onEdit: (key: string) => void; onPatch: (key: string, patch: Partial<RackItem>) => void; onRemove: (key: string) => void };

/** Das Rack von oben nach unten, freie Höheneinheiten zusammengefasst. Darunter die senkrechten Leisten. */
function Elevation({ rack, checks, selected, ...actions }: { rack: Rack; checks: Check[]; selected?: string } & RowActions) {
  const { cabinet, units } = rack;
  const rows = [...units.filter((unit) => unit.u).map((unit) => ({ top: unit.pos + unit.u - 1, unit })), ...gaps(rack).map((gap) => ({ top: gap[1], gap }))].sort((a, b) => b.top - a.top);
  const row = (unit: Placed) => <UnitRow key={unit.key} rack={rack} unit={unit} checks={checks} open={unit.key === selected} {...actions} />;
  const strips = units.filter((unit) => !unit.u && !unit.roof);
  const onTop = units.filter((unit) => unit.roof);
  return (
    <>
      {(!!cabinet.roofs?.length || onTop.length > 0) && (
        <ul className="panel mb-2 divide-y divide-line overflow-hidden" aria-label="Im Dach">
          {onTop.map(row)}
          {!onTop.length && <FreeRow label={levels({ pos: ROOF, u: 0 })} text="Platz für einen Dachlüfter" onAdd={() => actions.onAdd([ROOF, ROOF])} />}
        </ul>
      )}
      <ol className="panel divide-y divide-line overflow-hidden" aria-label="Höheneinheiten von oben nach unten">
        {rows.map((item) => ("unit" in item ? row(item.unit) : <FreeRow key={`frei-${item.gap[0]}`} label={levels({ pos: item.gap[0], u: item.gap[1] - item.gap[0] + 1 })} text={`${item.gap[1] - item.gap[0] + 1} HE frei`} onAdd={() => actions.onAdd(item.gap)} />))}
      </ol>
      {(hasSides(cabinet) || strips.length > 0) && (
        <section>
          <h2 className="mb-2 text-sm text-muted">Hinten neben den Schienen, ohne Höheneinheit</h2>
          <ul className="panel divide-y divide-line overflow-hidden">
            {strips.map(row)}
            {hasSides(cabinet) && SIDE_SPOTS.filter((pos) => !strips.some((unit) => unit.pos === pos)).map((pos) => <FreeRow key={pos} label={levels({ pos, u: 0 })} text="Platz für eine senkrechte Steckdosenleiste" onAdd={() => actions.onAdd([pos, pos])} />)}
          </ul>
        </section>
      )}
    </>
  );
}

function FreeRow({ label, text, onAdd }: { label: string; text: string; onAdd: () => void }) {
  return (
    <li>
      <button type="button" className="flex min-h-11 w-full items-center gap-3 bg-canvas px-3 text-left text-sm text-muted hover:text-fg" onClick={onAdd}>
        <span className="w-14 shrink-0 font-mono text-xs">{label}</span>
        <span className="flex-1">{text}</span>
        <Plus aria-hidden className="size-4" /><span className="sr-only">Gerät hier einsetzen</span>
      </button>
    </li>
  );
}

function UnitRow({ rack, unit, checks, open, onSelect, onEdit, onPatch, onRemove }: { rack: Rack; unit: Placed; checks: Check[]; open: boolean } & RowActions) {
  const worst = RANK.find((severity) => severity !== "info" && checks.some((check) => check.severity === severity && check.partIds.includes(unit.key)));
  const up = open ? shiftSlot(rack, unit.key, 1) : undefined;
  const down = open ? shiftSlot(rack, unit.key, -1) : undefined;
  return (
    <li id={`geraet-${unit.key}`} className={cn("scroll-mt-32", open && "bg-surface-2")}>
      <button type="button" aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2" onClick={() => onSelect(open ? undefined : unit.key)}>
        <span className="w-14 shrink-0 font-mono text-xs text-muted">{levels(unit)}</span>
        <span className="tile block w-20 shrink-0 rounded-sm p-1 sm:w-32"><PartImage part={unit} className="aspect-[8/3] w-full object-contain" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">{unit.brand}{unit.disks && `, ${unit.disks.count}× ${tb(unit.disks.part.capacityGb)}`}</span>
          <span className="block truncate">{unit.name}</span>
        </span>
        {worst && <StatusIcon severity={worst} />}
      </button>
      {open && (
        <div className="space-y-3 px-3 pb-3">
          <p className="text-sm text-muted">{unitFacts(unit)}</p>
          <Origin unit={unit} />
          {!unit.box && !!unit.bays && <Disks unit={unit} onChange={(disks) => onPatch(unit.key, { disks })} />}
          <div className="flex flex-wrap gap-2">
            {unit.box && <button type="button" className="btn px-3" onClick={() => onEdit(unit.key)}><Wrench className="size-4" />Server bearbeiten</button>}
            {unit.u ? (
              <>
                <button type="button" className="btn px-3" disabled={up === undefined} onClick={() => onPatch(unit.key, { pos: up })}><ArrowUp className="size-4" />Höher</button>
                <button type="button" className="btn px-3" disabled={down === undefined} onClick={() => onPatch(unit.key, { pos: down })}><ArrowDown className="size-4" />Tiefer</button>
              </>
            ) : !unit.roof && <button type="button" className="btn px-3" disabled={up === undefined} onClick={() => onPatch(unit.key, { pos: up })}><ArrowLeftRight className="size-4" />Andere Seite</button>}
            <button type="button" className="btn px-3" onClick={() => onRemove(unit.key)}><Trash2 className="size-4" />Entfernen</button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Laufwerke für fertige Server und NAS. Sie zählen in Preis und Einkaufsliste mit. */
function Disks({ unit, onChange }: { unit: Placed; onChange: (disks: RackItem["disks"]) => void }) {
  const { disks, bays = 0 } = unit;
  const choices = useMemo(() => diskChoices(unit), [unit]);
  const list = disks && !choices.includes(disks.part) ? [disks.part, ...choices] : choices;
  const raid = disks ? raidTable(Array.from({ length: disks.count }, () => disks.part)) : [];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 basis-56 text-sm text-muted">
          Laufwerke, {bays} {bays === 1 ? "Schacht" : "Schächte"}
          <select className="field mt-1 w-full px-3" value={disks?.part.id ?? ""} onChange={(event) => onChange(event.target.value ? { id: event.target.value, count: disks?.count ?? bays } : undefined)}>
            <option value="">Noch keine, Preis ohne Laufwerke</option>
            {list.map((drive) => <option key={drive.id} value={drive.id}>{tb(drive.capacityGb)}, {drive.brand} {drive.name}, {eur(drive.price)}</option>)}
          </select>
        </label>
        {disks && <Stepper name={disks.part.name} count={disks.count} full={disks.count >= bays} onLess={() => onChange(disks.count > 1 ? { id: disks.part.id, count: disks.count - 1 } : undefined)} onMore={() => onChange({ id: disks.part.id, count: disks.count + 1 })} />}
      </div>
      {raid.length > 0 && <p className="text-sm text-muted">Nutzbar: {raid.map((row) => `${tb(row.usable)} als ${row.name}`).join(", ")}</p>}
    </div>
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

function Shopping({ name, rack, total, verdict, link }: { name: string; rack: Rack; total: number; verdict: string; link: () => string }) {
  const [message, copy] = useCopy();
  const lines = shoppingLines(rack);
  const bare = [...new Set(rack.units.filter((unit) => !unit.box && !unit.disks && (unit.kind === "nas" || unit.kind === "server")).map((unit) => unit.name))];
  const text = () => [name, "", ...lines.map((line) => `${line.count}× ${line.brand} ${line.name}, ${eur(line.price * line.count)}`.replace(/\s+/g, " ")), "", `Summe: ${eur(total)} (Richtpreise, ${PRICE_DATE})`, `Prüfung: ${verdict}`].join("\n");
  const row = ({ id, brand, name: label, price, count, guess, own, extra }: (typeof lines)[number]) => (
    <li key={id} className="flex items-center gap-3 px-4 py-2 text-sm">
      <div className="min-w-0 flex-1 py-1"><p className="text-xs text-muted empty:hidden">{[brand, guess && "Preis geschätzt"].filter(Boolean).join(", ")}</p><p>{count > 1 ? `${count}× ` : ""}{label}</p></div>
      {!own && !extra && (
        <a className="btn w-11 shrink-0 px-0" href={geizhals({ brand, name: label })} target="_blank" rel="noreferrer" aria-label={`Preise für ${label} bei Geizhals suchen`} title="Preise bei Geizhals suchen"><ExternalLink className="size-4" /></a>
      )}
      {own || extra ? <span className="w-28 shrink-0 text-right font-mono tabular-nums">{eur(price * count)}</span> : <PriceField id={id} name={label} price={price} count={count} />}
    </li>
  );
  const extras = lines.filter((line) => line.extra);
  return (
    <div className="space-y-4">
      <div className="panel">
        <ul className="divide-y divide-line">{lines.filter((line) => !line.extra).map(row)}</ul>
        {extras.length > 0 && (
          <>
            <h2 className="border-t border-line bg-canvas px-4 py-2 text-sm text-muted">Kleinteile, Menge und Preis geschätzt</h2>
            <ul className="divide-y divide-line">{extras.map(row)}</ul>
          </>
        )}
        <p className="flex items-baseline justify-between border-t border-line px-4 py-3"><span>Summe</span><span className="font-mono text-xl tabular-nums">{eur(total)}</span></p>
      </div>
      {bare.length > 0 && <p className="text-sm text-muted">Noch ohne Laufwerke gerechnet: {bare.join(", ")}. Du wählst sie unter „Aufbau“ beim Gerät.</p>}
      <p className="text-sm text-muted">Richtpreise mit Mehrwertsteuer, Stand {PRICE_DATE}. Findest du etwas günstiger, tipp auf den Preis und trag deinen ein.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => void copy(() => copyLink("/rack", link()), "Link kopiert. Eigene Server sind darin enthalten.")}><Link2 className="size-4" />Link kopieren</button>
        <button type="button" className="btn" onClick={() => void copy(() => navigator.clipboard.writeText(text()), "Stückliste kopiert.")}><Copy className="size-4" />Stückliste kopieren</button>
        <button type="button" className="btn" onClick={() => printPage(name || "Rack")}><Printer className="size-4" />Drucken</button>
        {message}
      </div>
    </div>
  );
}
