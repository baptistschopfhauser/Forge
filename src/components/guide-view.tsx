import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, List } from "lucide-react";
import { getPart } from "@/lib/hardware/catalog";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { totalPrice, typicalFps } from "@/lib/hardware/estimate";
import { ABOUT, guideChoices, guideSteps, planOf, takeStep, type Kind, type Plan } from "@/lib/hardware/guide";
import { PROFILES, profileOf, SLOT_LABEL } from "@/lib/hardware/profiles";
import type { RigFocus } from "@/lib/hardware/rig-layout";
import { blurb, eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import { suggestBuild, SUGGESTABLE } from "@/lib/hardware/suggest";
import type { Build, ProfileId, Resolution, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { FOCUS } from "./builder-view";
import { Chassis } from "./chassis";
import { PartPhoto } from "./part-photo";
import { RESOLUTIONS } from "./performance-panel";
import { Picker } from "./picker";
import { Meter, Segmented, StatusIcon, StepBar } from "./ui";

const KIND: Record<Kind, string> = { cheap: "Günstig", balanced: "Ausgewogen", best: "Am besten" };
const held = (build: Build, slot: SlotKey) => [build.parts[slot] ?? []].flat()[0];

/** Baut mit Einsteigern einen PC, ein Teil nach dem anderen. */
export function GuideView({ profile, resolution, budget }: { profile?: ProfileId; resolution?: Resolution; budget?: number }) {
  const build = useActiveBuild();
  const openFresh = useForge((state) => state.openFresh);
  const [plan, setPlan] = useState<Plan>();
  const [message, setMessage] = useState("");

  const begin = (want: { profile: ProfileId; resolution: Resolution; budget: number }) => {
    const ideal = suggestBuild(want);
    if (!ideal) return setMessage(`Für ${eur(want.budget)} gibt es derzeit keinen vollständigen Rechner mit neuen Teilen. Mit etwas mehr Budget geht es.`);
    openFresh({ ...want, name: `${profileOf(want.profile).label} bis ${eur(want.budget)}` });
    setPlan(planOf(ideal.parts));
  };
  if (plan) return <Steps build={build} plan={plan} onRestart={() => setPlan(undefined)} />;
  return <Begin profile={profile ?? "gaming"} resolution={resolution ?? "1440"} budget={budget ?? 1500} message={message} onBegin={begin} />;
}

function Begin({ message, onBegin, ...start }: { profile: ProfileId; resolution: Resolution; budget: number; message: string; onBegin: (want: { profile: ProfileId; resolution: Resolution; budget: number }) => void }) {
  const [profile, setProfile] = useState(SUGGESTABLE.includes(start.profile) ? start.profile : "gaming");
  const [resolution, setResolution] = useState(start.resolution);
  const [budget, setBudget] = useState(String(start.budget));
  const submit = (event: FormEvent) => { event.preventDefault(); if (Number(budget)) onBegin({ profile, resolution, budget: Number(budget) }); };
  return (
    <main className="mx-auto max-w-2xl px-3 py-8 sm:px-5 sm:py-12">
      <h1 className="text-3xl font-medium sm:text-4xl">Dein PC, ein Teil nach dem anderen</h1>
      <p className="mt-3 text-lg text-muted">Forge fragt dich durch acht bis zehn Teile. Zu jedem gibt es drei Vorschläge, die sicher zu deiner bisherigen Wahl passen, und einen Satz dazu, was du für das Geld bekommst.</p>
      <form onSubmit={submit} className="panel mt-7 space-y-5 p-4 sm:p-6">
        <fieldset>
          <legend className="font-medium">Was soll es werden?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PROFILES.filter((item) => SUGGESTABLE.includes(item.id)).map((item) => (
              <button key={item.id} type="button" aria-pressed={profile === item.id} onClick={() => setProfile(item.id)} className={cn("rounded-md border p-3 text-left transition-colors", profile === item.id ? "border-accent bg-surface-2" : "border-line hover:border-muted")}>
                <span className="block font-medium">{item.label}</span><span className="mt-0.5 block text-sm text-muted">{item.text}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div><p className="font-medium">Welche Auflösung hat dein Monitor?</p><p className="text-sm text-muted">1080p ist Full HD. Weißt du es nicht, nimm 1440p.</p><Segmented label="Auflösung" value={resolution} onChange={setResolution} options={RESOLUTIONS} className="mt-2 flex" /></div>
        <label className="block font-medium">
          Was darf der PC kosten?
          <span className="block text-sm font-normal text-muted">Ohne Monitor, Tastatur und Windows.</span>
          <span className="mt-2 flex items-center gap-2"><input inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value.replace(/\D/g, "").slice(0, 5))} className="field w-36 px-3 font-mono text-base font-normal" />€</span>
        </label>
        <button type="submit" className="btn btn-primary w-full" disabled={!Number(budget)}>Los geht’s<ArrowRight className="size-4" /></button>
        {message && <p role="alert" className="text-sm text-warn">{message}</p>}
      </form>
    </main>
  );
}

function Steps({ build, plan, onRestart }: { build: Build; plan: Plan; onRestart: () => void }) {
  const touch = useForge((state) => state.touch);
  const steps = guideSteps(build);
  const [slot, setSlot] = useState<SlotKey | "done">(steps[0]);
  const [focus, setFocus] = useState<RigFocus>("all");
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  // Neuere Browser geben hier ein Promise zurück, und React hielte es für die Aufräumfunktion.
  useEffect(() => void top.current?.scrollIntoView({ block: "start" }), []);
  const checks = useMemo(() => auditBuild(build), [build]);
  const screen = getPart(build.parts.monitor)?.price ?? 0;
  const price = totalPrice(build) - screen;
  const budget = build.budget ?? 0;
  const at = slot === "done" ? steps.length : steps.indexOf(slot);

  const go = (next: SlotKey | "done") => {
    setSlot(next);
    setFocus("all");
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const take = (id: string) => {
    if (slot === "done") return;
    touch((current) => takeStep(current, slot, id));
    setFocus(FOCUS[slot]);
  };

  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-4 pb-10 sm:px-5">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 lg:sticky lg:top-20"><Chassis build={build} checks={checks} focus={focus} onFocus={setFocus} /></div>
        <div ref={top} className="min-w-0 scroll-mt-20">
          <div className="flex items-end justify-between gap-4 text-sm">
            <p className="text-muted">{slot === "done" ? "Fertig" : `Schritt ${at + 1} von ${steps.length}`}</p>
            <p><span className="font-mono">{eur(price)}</span> <span className="text-muted">von {eur(budget)}{screen ? `, Monitor ${eur(screen)} extra` : ""}</span></p>
          </div>
          <div className="mt-2"><Meter label="Verbrauchtes Budget" share={price / budget} tone={price > budget * 1.02 ? "warn" : "ok"} /></div>
          <StepBar steps={steps.map((id, index) => ({ id, label: SLOT_LABEL[id], done: !!held(build, id), disabled: !held(build, id) && index > 0 && !held(build, steps[index - 1]) }))} active={slot === "done" ? undefined : slot} onPick={go} />
          {slot === "done"
            ? <Done build={build} onBack={() => go(steps[steps.length - 1])} onRestart={onRestart} />
            : <Step key={slot} build={build} slot={slot} plan={plan} onTake={take} onAll={() => setAll(true)} onBack={at > 0 ? () => go(steps[at - 1]) : onRestart} onNext={() => go(guideSteps(build)[at + 1] ?? "done")} />}
        </div>
      </div>
      {/* Laufwerk und Speicher werden getauscht, nicht dazugesteckt. */}
      <Picker slot={all && slot !== "done" ? slot : undefined} from={slot === "memory" || slot === "storage" || slot === "fans" ? held(build, slot) : undefined} onClose={() => setAll(false)} />
    </main>
  );
}

function Step({ build, slot, plan, onTake, onAll, onBack, onNext }: { build: Build; slot: SlotKey; plan: Plan; onTake: (id: string) => void; onAll: () => void; onBack: () => void; onNext: () => void }) {
  const choices = useMemo(() => guideChoices(build, slot, plan), [build, slot, plan]);
  const id = held(build, slot);
  const own = choices.some((choice) => choice.part.id === id) ? undefined : getPart(id);
  return (
    <section className="mt-5">
      <h1 className="text-2xl font-medium">{SLOT_LABEL[slot]}</h1>
      <p className="mt-1 max-w-prose text-muted">{ABOUT[slot]}</p>
      <ul className="mt-4 space-y-3">
        {own && (
          <li className="flex items-center gap-4 rounded-lg border border-accent bg-surface-2 p-3">
            <PartPhoto part={own} className="size-20 shrink-0 rounded-md" />
            <span className="min-w-0 flex-1"><span className="block text-sm text-muted">Selbst gewählt</span><span className="block font-medium">{own.brand} {own.name}</span><span className="block text-sm text-muted">{blurb(own)}</span></span>
            <span className="self-start font-mono">{eur(own.price)}</span>
          </li>
        )}
        {choices.map(({ kind, part, why, advised }) => {
          const on = part.id === id;
          return (
            <li key={part.id}>
              <button type="button" aria-pressed={on} onClick={() => onTake(part.id)} className={cn("flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors sm:gap-4", on ? "border-accent bg-surface-2" : "border-line bg-surface hover:border-muted")}>
                <PartPhoto part={part} className="size-20 shrink-0 rounded-md sm:size-28" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-sm"><span className="font-medium">{KIND[kind]}</span>{advised && <span className="text-accent">passt zum Budget</span>}</span>
                  <span className="mt-0.5 block leading-snug">{part.brand} {part.name}</span>
                  <span className="mt-1 block text-sm text-muted">{why}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-2"><span className="font-mono">{eur(part.price)}</span>{on && <Check role="img" aria-label="gewählt" className="size-5 text-accent" />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!choices.length && <p className="panel mt-4 p-4 text-sm text-muted">Zu deiner bisherigen Wahl passt hier kein neues Teil. Geh einen Schritt zurück oder sieh alle Teile durch.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={onBack}><ArrowLeft className="size-4" />Zurück</button>
        <button type="button" className="btn" onClick={onAll}><List className="size-4" />Alle ansehen</button>
        <button type="button" className={cn("btn flex-1", id && "btn-primary")} disabled={!id && slot !== "monitor"} onClick={onNext}>{slot === "monitor" && !id ? "Ohne Monitor weiter" : "Weiter"}<ArrowRight className="size-4" /></button>
      </div>
    </section>
  );
}

function Done({ build, onBack, onRestart }: { build: Build; onBack: () => void; onRestart: () => void }) {
  const result = verdict(auditBuild(build));
  const fps = typicalFps(build);
  return (
    <section className="mt-5">
      <h1 className="flex items-center gap-2 text-2xl font-medium"><StatusIcon severity={result.severity} className="size-6" />{result.title}</h1>
      <p className="mt-1 text-muted">{result.detail} {fps ? `Im Mittel rund ${fps} Bilder pro Sekunde bei höchsten Details.` : ""}</p>
      <ul className="panel mt-4 divide-y divide-line">
        {guideSteps(build).map((slot) => {
          const part = getPart(held(build, slot));
          return part && (
            <li key={slot} className="flex items-center gap-3 p-3">
              <PartPhoto part={part} className="size-12 shrink-0 rounded-md" />
              <span className="min-w-0 flex-1"><span className="block text-xs text-muted">{SLOT_LABEL[slot]}</span><span className="block leading-snug">{part.brand} {part.name}</span></span>
              <span className="font-mono text-sm">{eur(part.price)}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/bauen" className="btn btn-primary flex-1">Im Konfigurator öffnen</Link>
        <Link to="/aufbau" className="btn">Bauanleitung</Link>
        <button type="button" className="btn" onClick={onBack}><ArrowLeft className="size-4" />Zurück</button>
        <button type="button" className="btn" onClick={onRestart}>Neu anfangen</button>
      </div>
    </section>
  );
}
