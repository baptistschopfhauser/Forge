import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Cable, TriangleAlert } from "lucide-react";
import { assemblySteps, type AssemblyStep, type Wire } from "@/lib/hardware/assembly";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { resolve } from "@/lib/hardware/resolve";
import { useActiveBuild } from "@/lib/hardware/store";
import { cn } from "@/lib/cn";
import { StageBoundary } from "./chassis";
import { PartPhoto } from "./part-photo";
import { StepBar } from "./ui";

const Stage = lazy(() => import("@/components/assembly-stage"));

/** Bauanleitung für genau den gewählten Rechner. `at` steht in der Adresse, damit der Schritt ein Neuladen übersteht. */
export function AssemblyView({ at: wanted, onStep }: { at: number; onStep: (at: number) => void }) {
  const build = useActiveBuild();
  const checks = useMemo(() => auditBuild(build), [build]);
  const steps = useMemo(() => assemblySteps(build, checks), [build, checks]);
  const resolved = useMemo(() => resolve(build), [build]);
  const result = verdict(checks);
  const [wire, setWire] = useState<Wire>();
  const top = useRef<HTMLDivElement>(null);
  const at = Math.min(wanted, steps.length - 1);
  const step = steps[at];
  const go = (next: number) => { setWire(undefined); onStep(next); top.current?.scrollIntoView({ block: "start" }); };
  // Neuere Browser geben hier ein Promise zurück, und React hielte es für die Aufräumfunktion.
  useEffect(() => void top.current?.scrollIntoView({ block: "start" }), []);

  const loading = <p role="status" className="stage grid h-72 place-items-center text-sm text-muted sm:h-[34rem]">3D-Modell lädt</p>;
  const broken = <p className="stage grid h-72 place-items-center p-6 text-center text-sm text-muted sm:h-[34rem]">Dein Browser kann die 3D-Ansicht nicht zeigen. Die Anleitung daneben funktioniert trotzdem.</p>;
  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-4 pb-10 sm:px-5">
      {result.severity !== "ok" && (
        <p className="panel mb-4 flex flex-wrap items-center gap-3 p-3 text-sm">
          <TriangleAlert className="size-5 shrink-0 text-warn" />
          <span className="min-w-0 flex-1 basis-56">{result.severity === "open" ? "Diesem PC fehlen noch Teile. Die Anleitung zeigt nur, was schon gewählt ist." : "Forge hat bei diesem PC etwas gefunden. Sieh es dir an, bevor du Teile kaufst oder einbaust."}</span>
          <Link to="/bauen" className="btn">Zum Konfigurator</Link>
        </p>
      )}
      <div ref={top} className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <figure className="panel min-w-0 overflow-hidden lg:sticky lg:top-20">
          <StageBoundary fallback={broken}><Suspense fallback={loading}><Stage resolved={resolved} steps={steps} at={at} wire={wire} /></Suspense></StageBoundary>
        </figure>
        <div className="min-w-0">
          <p className="text-sm text-muted">{`Schritt ${at + 1} von ${steps.length}`}<span aria-hidden> · </span>{build.name}</p>
          <StepBar steps={steps.map(({ id, title }, index) => ({ id, label: title, done: index < at }))} active={step.id} onPick={(id) => go(steps.findIndex((item) => item.id === id))} />
          <Step key={step.id} step={step} wire={wire} onWire={setWire} />
          <div className="mt-5 flex gap-2">
            <button type="button" className="btn" disabled={at === 0} onClick={() => go(at - 1)}><ArrowLeft className="size-4" />Zurück</button>
            {at < steps.length - 1
              ? <button type="button" className="btn btn-primary flex-1" onClick={() => go(at + 1)}>{`Weiter: ${steps[at + 1].title}`}<ArrowRight className="size-4" /></button>
              : <Link to="/bauen" className="btn btn-primary flex-1">Zum Konfigurator</Link>}
          </div>
        </div>
      </div>
    </main>
  );
}

function Step({ step, wire, onWire }: { step: AssemblyStep; wire?: Wire; onWire: (wire?: Wire) => void }) {
  return (
    <section className="mt-5">
      <h1 className="text-2xl font-medium">{step.title}</h1>
      {step.parts.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {[...new Set(step.parts)].map((part) => {
            const count = step.parts.filter((item) => item === part).length;
            return <li key={part.id} className="flex items-center gap-3 text-sm"><PartPhoto part={part} className="size-12 shrink-0 rounded-md" />{count > 1 && `${count} × `}{part.brand} {part.name}</li>;
          })}
        </ul>
      )}
      <ol className="mt-4 space-y-3">
        {step.todo.map((text, index) => (
          <li key={text} className="flex gap-3"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-sm">{index + 1}</span><span className="max-w-prose pt-0.5">{text}</span></li>
        ))}
      </ol>
      {step.cables && (
        <div className="panel mt-4">
          <h2 className="flex items-center gap-2 border-b border-line px-3 py-2 text-sm font-medium"><Cable className="size-4 text-muted" />Welches Kabel wohin</h2>
          <ul className="divide-y divide-line text-sm">
            {step.cables.map(({ name, count = 1, to, wire: own }) => {
              const text = <><span className="w-40 shrink-0 font-medium">{count > 1 && `${count} × `}{name}</span><span className="min-w-0 flex-1 text-muted">{to}</span></>;
              return (
                <li key={name}>
                  {own
                    ? <button type="button" aria-pressed={wire === own} onClick={() => onWire(wire === own ? undefined : own)} className={cn("flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2", wire === own && "bg-surface-2")}>{text}<span className="shrink-0 text-accent">zeigen</span></button>
                    : <div className="flex min-h-11 items-center gap-3 px-3 py-2">{text}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {step.care.map((text) => <p key={text} className="mt-4 flex max-w-prose gap-3 text-sm"><TriangleAlert aria-label="Achtung" className="mt-0.5 size-4 shrink-0 text-warn" />{text}</p>)}
    </section>
  );
}
