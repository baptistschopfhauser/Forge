import { useDeferredValue, useLayoutEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, Pencil, Plus, TriangleAlert } from "lucide-react";
import { auditBuild } from "@/lib/hardware/compatibility";
import { getPart } from "@/lib/hardware/catalog";
import { fpsTable, partIds, workTable } from "@/lib/hardware/estimate";
import { retarget } from "@/lib/hardware/mutate";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import type { RigFocus } from "@/lib/hardware/rig-layout";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build } from "@/lib/hardware/types";
import { spend, strength, upgradePlan, upgradeStages, type Stage, type Upgrade } from "@/lib/hardware/upgrade";
import { cn } from "@/lib/cn";
import { Chassis } from "./chassis";
import { MyPcParts, REST, slotIds, type MySlot } from "./my-pc-parts";
import { PartPhoto } from "./part-photo";
import { RESOLUTIONS } from "./performance-panel";
import { Segmented } from "./ui";

/** Was am ehesten bremst, steht oben. */
const ORDER: MySlot[] = ["gpu", "cpu", "memory", "storage", "motherboard", "psu", "cooler", "case"];
const USES = [{ id: "play", label: "Spielen" }, { id: "work", label: "Arbeiten" }] as const;
const VIEWS = [{ id: "now", label: "Heute" }, { id: "then", label: "Danach" }] as const;
/** So viele Spiele sind ohne Aufklappen zu sehen. */
const SHOWN = 8;

export function MyPcView() {
  const mine = useForge((state) => state.mine);
  const [editing, setEditing] = useState(() => !mine || !strength(mine));
  const turn = (edit: boolean) => { setEditing(edit); window.scrollTo(0, 0); };
  return mine && !editing ? <Overview mine={mine} onEdit={() => turn(true)} /> : <MyPcParts mine={mine} onDone={() => turn(false)} />;
}

/** Die Stufen kommen nach und nach, damit die Seite beim Rechnen bedienbar bleibt. */
function useStages(mine: Build, options: Upgrade[]) {
  const [stages, setStages] = useState<Stage[]>([]);
  useLayoutEffect(() => {
    const work = upgradeStages(mine, options);
    let timer = 0;
    const turn = () => {
      const { value, done } = work.next();
      if (done) return;
      setStages(value);
      timer = window.setTimeout(turn, 50);
    };
    turn();
    return () => window.clearTimeout(timer);
  }, [mine, options]);
  return stages;
}

function Overview({ mine, onEdit }: { mine: Build; onEdit: () => void }) {
  const { setMine, spawnFrom } = useForge.getState();
  const navigate = useNavigate();
  const [focus, setFocus] = useState<RigFocus>("all");
  const [view, setView] = useState<"now" | "then">("now");
  const [wish, setWish] = useState<number>();
  const plan = useMemo(() => upgradePlan({ ...mine, budget: undefined }), [mine]);
  const stages = useStages(mine, plan.options);

  const low = Math.min(...[...stages, ...plan.extras].map((item) => item.cost));
  const high = (stages.at(-1)?.cost ?? 0) + plan.extras.reduce((sum, item) => sum + item.cost, 0);
  const value = plan.options.reduce<Upgrade | undefined>((best, item) => (!best || item.gain! / item.cost > best.gain! / best.cost ? item : best), undefined);
  const budget = Math.min(high, wish ?? value?.cost ?? high);
  const money = useDeferredValue(budget);
  const next = useMemo(() => spend(mine, stages, plan.extras, money), [mine, stages, plan.extras, money]);
  const after = strength(next.build);
  const gain = Math.round((after / plan.before - 1) * 100);
  const shown = view === "then" ? next.build : mine;
  const checks = useMemo(() => auditBuild(shown), [shown]);
  const clashes = useMemo(() => auditBuild(mine).filter((check) => check.severity === "block"), [mine]);
  const pickBudget = (euros: number) => { setWish(euros); setView("then"); };

  const work = mine.profile === "creator";
  const unit = work ? "Punkte" : "FPS";
  const goals = [{ id: "low", label: "Kleinster Schritt", cost: stages[0]?.cost }, { id: "value", label: "Meiste Leistung je Euro", cost: value?.cost }, { id: "high", label: "Schnellster", cost: stages.at(-1)?.cost }]
    .filter((goal, index, all) => goal.cost && all.findIndex((item) => item.cost === goal.cost) === index);
  // Gleiche Wege auf dem Regler für gleiche Verhältnisse: Sonst drängen sich bei teuren Karten alle Stufen am Anfang.
  const place = (euros: number) => Math.min(1, Math.max(0, Math.log(euros / low) / Math.log(high / low)));
  // Auf ganze Zehner in Zugrichtung, sonst kämen die Pfeiltasten nicht vom Fleck.
  const steer = (share: number) => {
    const euros = low * (high / low) ** share;
    pickBudget(Math.min(high, Math.max(low, (euros < budget ? Math.floor : Math.ceil)(euros / 10) * 10)));
  };

  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-6 sm:px-5">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-56"><h1 className="text-3xl font-medium">Mein PC</h1><p className="text-sm text-muted">Nur in diesem Browser gespeichert</p></div>
        <Segmented label="Wofür" value={work ? "work" : "play"} options={USES} onChange={(id) => setMine(retarget(mine, { profile: id === "work" ? "creator" : "gaming" }))} />
        {!work && <Segmented label="Auflösung" value={mine.resolution} options={RESOLUTIONS} onChange={(resolution) => setMine(retarget(mine, { resolution }))} />}
        <button type="button" className="btn" onClick={onEdit}><Pencil className="size-4" />Teile ändern</button>
      </div>

      {clashes.length > 0 && (
        <section role="alert" className="panel mb-5 flex flex-wrap items-center gap-3 border-bad/60 p-4">
          <TriangleAlert aria-hidden className="size-5 shrink-0 text-bad" />
          <p className="min-w-0 flex-1 basis-60 text-sm">Diese Angaben passen nicht zusammen: {clashes.map((check) => check.title).join(", ")}. Hast du dich vielleicht vertippt?</p>
          <button type="button" className="btn" onClick={onEdit}>Teile prüfen</button>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section className="panel min-w-0 p-4 sm:p-5 lg:col-start-2">
          <div aria-live="polite">
            <p className="text-sm text-muted">{work ? "Leistung im Schnitt" : `Bilder pro Sekunde im Schnitt bei ${RESOLUTIONS.find((item) => item.id === mine.resolution)!.label}`}</p>
            <p className="flex flex-wrap items-baseline gap-x-3 text-3xl">
              <span className="font-mono tabular-nums">{Math.round(plan.before)}{gain > 0 && <><ArrowRight aria-label="auf" className="mx-2 inline size-6 text-accent" />{Math.round(after)}</>} {unit}</span>
              {gain > 0 && <span className="text-lg text-ok">+{gain} %</span>}
            </p>
          </div>
          {high > 0 ? (
            <>
              <div className="mt-5 flex items-baseline justify-between gap-3"><label htmlFor="spend" className="font-medium">So viel möchte ich höchstens ausgeben</label><output htmlFor="spend" className="font-mono text-xl tabular-nums">{eur(budget)}</output></div>
              {high > low && (
                <div className="relative">
                  <input id="spend" type="range" min={0} max={1000} value={Math.round(place(budget) * 1000)} aria-valuetext={eur(budget)} className="block h-11 w-full accent-accent"
                    onChange={(event) => steer(Number(event.target.value) / 1000)} />
                  {stages.map(({ cost }) => <i key={cost} aria-hidden className={cn("absolute bottom-0 h-1.5 w-0.5 rounded-full", cost <= budget ? "bg-accent" : "bg-muted")} style={{ left: `calc(${place(cost) * 100}% + ${(0.5 - place(cost)) * 16}px)` }} />)}
                </div>
              )}
              {goals.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {goals.map((goal) => <button key={goal.id} type="button" aria-pressed={goal.cost === budget} className={cn("min-h-11 rounded-md border px-3 text-sm transition-colors", goal.cost === budget ? "border-fg text-fg" : "border-line text-muted hover:text-fg")} onClick={() => pickBudget(goal.cost!)}>{goal.label} <span className="font-mono">{eur(goal.cost!)}</span></button>)}
                </div>
              )}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-sm">{next.steps.length ? <>Zu kaufen: <span className="font-mono text-base">{eur(next.cost)}</span></> : "Dafür gibt es nichts, das spürbar hilft und passt."}</p>
                {next.steps.length > 0 && (
                  <button type="button" className="btn btn-primary" onClick={() => { spawnFrom({ ...next.build, name: "Mein PC, aufgerüstet", owned: [...new Set(partIds(mine))] }); void navigate({ to: "/bauen" }); }}>Im Konfigurator planen</button>
                )}
              </div>
            </>
          ) : <p className="mt-3">Kein neues Teil macht diesen Rechner spürbar schneller. Du kannst dir das Geld sparen.</p>}
        </section>

        <div className="min-w-0 space-y-3 lg:sticky lg:top-20 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {next.steps.length > 0 && <Segmented label="Ansicht" className="flex" value={view} options={VIEWS} onChange={setView} />}
          <Chassis build={shown} checks={checks} focus={focus} onFocus={setFocus} />
        </div>

        <div className="min-w-0 space-y-5 lg:col-start-2">
          <Parts mine={mine} reach={plan.reach} steps={next.steps} onEdit={onEdit} />
          <Gains now={mine} then={next.build} work={work} />
          <p className="text-sm text-muted">Geschätzt mit einem einfachen Modell, nicht gemessen. Die Preise sind Richtpreise. Dein PC bleibt gespeichert, wie er ist, auch wenn du im Konfigurator weiterplanst.</p>
        </div>
      </div>
    </main>
  );
}

/** Jedes vorhandene Teil: bleibt es, oder was kommt stattdessen? */
function Parts({ mine, reach, steps, onEdit }: { mine: Build; reach: Record<"cpu" | "gpu", number>; steps: Stage["steps"]; onEdit: () => void }) {
  const { memory, storage } = resolve(mine);
  const speed = (kind: "cpu" | "gpu") => {
    const most = Math.round(reach[kind]);
    if (most >= 8) return { weak: true, text: `Bremst. Ein neues Teil bringt allein bis zu ${most} %.` };
    return { weak: false, text: most > 0 ? `Schnell genug. Ein neues Teil allein bringt höchstens ${most} %.` : "Schnell genug." };
  };
  const stays = { weak: false, text: "Kann bleiben." };
  const rating: Record<MySlot, { weak: boolean; text: string }> = {
    gpu: speed("gpu"),
    cpu: speed("cpu"),
    memory: memory && memory.sizeGb < 32 ? { weak: true, text: "Etwas knapp. Neue Spiele und große Projekte brauchen gern mehr als 16 GB." } : stays,
    storage: storage.some((drive) => drive.kind === "SSD") ? stays : { weak: true, text: "Von einer SSD startet Windows um ein Vielfaches schneller." },
    motherboard: stays, psu: stays, cooler: stays, case: stays,
  };
  const missing = REST.filter((slot) => !slotIds(mine, slot).length);
  return (
    <section className="panel">
      <h2 className="border-b border-line px-4 py-3 text-lg font-medium">Was bleibt, was kommt neu</h2>
      <ul className="divide-y divide-line">
        {ORDER.map((slot) => {
          const own = [...new Set(slotIds(mine, slot))].map(getPart).filter((part) => !!part);
          const fresh = steps.find((step) => step.slot === slot);
          if (!own.length && !fresh) return null;
          const { weak, text } = rating[slot];
          // Ohne `from` kommt ein Speicherkit oder Laufwerk dazu, das alte bleibt.
          const added = fresh && (slot === "memory" || slot === "storage") && !fresh.from;
          const gone = fresh && !added;
          return (
            <li key={slot} className="space-y-3 p-4">
              {own.map((part) => (
                <div key={part.id} className="flex items-center gap-3">
                  <PartPhoto part={part} className={cn("size-12 shrink-0 rounded-md", gone && "opacity-50")} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">{SLOT_LABEL[slot]}</p>
                    <p className={cn(gone && "text-muted line-through decoration-1")}>{part.brand} {part.name}</p>
                    {!fresh && <p className="flex items-start gap-1.5 text-sm text-muted">{weak ? <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" /> : <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" />}{text}</p>}
                  </div>
                </div>
              ))}
              {fresh && (
                <div className="flex items-center gap-3">
                  <PartPhoto part={fresh.part} className="size-12 shrink-0 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 text-xs text-accent">{added ? <Plus aria-hidden className="size-3.5" /> : <ArrowRight aria-hidden className="size-3.5" />}{added ? "Kommt dazu" : own.length ? "Neu" : `Neu: ${SLOT_LABEL[slot]}`}</p>
                    <p className="font-medium">{fresh.part.brand} {fresh.part.name}</p>
                    {slot === "cpu" && !steps.some((step) => step.slot === "motherboard") && <p className="text-sm text-muted">Vor dem Umbau das BIOS aktualisieren, solange der alte Prozessor noch läuft.</p>}
                    {slot === "psu" && own.length > 0 && <p className="text-sm text-muted">Das alte reicht für die neuen Teile nicht.</p>}
                  </div>
                  <span className="shrink-0 font-mono tabular-nums">{eur(fresh.part.price)}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
          <p className="min-w-0 flex-1 basis-48 text-sm text-muted">Für eine genaue Prüfung fehlt noch: {missing.map((slot) => SLOT_LABEL[slot]).join(", ")}</p>
          <button type="button" className="btn" onClick={onEdit}>Eintragen</button>
        </div>
      )}
    </section>
  );
}

/** Vorher und nachher je Spiel, für die Arbeit je Aufgabe. */
function Gains({ now, then, work }: { now: Build; then: Build; work: boolean }) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const read = (build: Build) => (work ? workTable(build).map(({ id, name, score }) => ({ id, name, value: score })) : fpsTable(build).rows.map(({ id, name, fps }) => ({ id, name, value: fps })));
    const later = new Map(read(then).map((row) => [row.id, row.value]));
    return read(now).map((row) => ({ ...row, later: later.get(row.id) ?? row.value }));
  }, [now, then, work]);
  const most = Math.max(1, ...rows.map((row) => Math.max(row.value, row.later)));
  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="text-lg font-medium">{work ? "In deinen Programmen" : "In deinen Spielen"}</h2>
      <ul className="mt-3 space-y-3 text-sm">
        {rows.slice(0, all ? undefined : SHOWN).map((row) => (
          <li key={row.id}>
            <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{row.name}</span><span className="shrink-0 font-mono tabular-nums">{row.value}{row.later !== row.value && <> → {row.later}</>}</span></div>
            <div className="relative mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width]" style={{ width: `${(row.later / most) * 100}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-muted" style={{ width: `${(Math.min(row.value, row.later) / most) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {rows.length > SHOWN && <button type="button" className="btn mt-4 w-full" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Weniger anzeigen" : `Alle ${rows.length} Spiele anzeigen`}</button>}
    </section>
  );
}
