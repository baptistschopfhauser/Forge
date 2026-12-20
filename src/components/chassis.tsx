import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { rigGrams } from "@/lib/hardware/facts";
import { rackGrid } from "@/lib/hardware/rack";
import { resolve } from "@/lib/hardware/resolve";
import type { RigFocus } from "@/lib/hardware/rig-layout";
import { tb } from "@/lib/hardware/specs";
import type { Build, Check, Finding, SlotKey, Storage } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { Meter, Segmented } from "./ui";

const Stage = lazy(() => import("@/components/chassis-stage"));
const PartStage = lazy(() => import("@/components/part-stage"));

type View = "inside" | "outside" | "room" | "bays";
const HEIGHT = "h-80 sm:h-[30rem]";

/** Der zusammengebaute Rechner: innen, außen, Platzreserven und Laufwerksschächte. */
export function Chassis({ build, checks, focus, onFocus, onSwap }: { build: Build; checks: Check[]; focus: RigFocus; onFocus: (focus: RigFocus) => void; onSwap?: (slot: SlotKey, from?: string) => void }) {
  const [view, setView] = useState<View>("inside");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (focus !== "all") setView("inside"); }, [focus]);
  const resolved = useMemo(() => resolve(build), [build]);
  const findings = useMemo(() => checks.filter((check): check is Finding => check.severity !== "ok"), [checks]);
  const { box } = resolved;
  const views: { id: View; label: string }[] = [
    { id: "inside", label: "Innen" },
    ...(box ? [{ id: "outside" as const, label: "Außen" }, { id: "room" as const, label: "Platz" }] : []),
    ...(box && box.drive35 + box.drive25 > 0 ? [{ id: "bays" as const, label: "Schächte" }] : []),
  ];
  const active = views.some((item) => item.id === view) ? view : "inside";
  const loading = <p role="status" className={cn("stage grid place-items-center text-sm text-muted", HEIGHT)}>3D-Modell lädt</p>;
  const broken = <p className={cn("stage grid place-items-center p-6 text-center text-sm text-muted", HEIGHT)}>Dein Browser kann die 3D-Ansicht nicht zeigen. Prüfung und Liste funktionieren trotzdem.</p>;

  return (
    <figure className="panel min-w-0 overflow-hidden">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0 pl-1">
          <p className="truncate">{box ? `${box.brand} ${box.name}` : "Noch ohne Gehäuse"}</p>
          {box && <p className="text-sm text-muted">{box.volumeL.toLocaleString("de")} Liter, etwa {Math.round(rigGrams(resolved) / 1000)} kg</p>}
        </div>
        {views.length > 1 && <Segmented label="Ansicht" value={active} options={views} onChange={setView} />}
      </figcaption>
      {active === "bays" && box ? <DriveBays resolved={resolved} /> : active === "room" ? <Room checks={checks} /> : !mounted ? loading : (
        <StageBoundary key={active} fallback={broken}>
          <Suspense fallback={loading}>
            {active === "outside" && box ? <PartStage key={box.id} part={box} className={HEIGHT} /> : <Stage resolved={resolved} findings={findings} focus={focus} onFocus={onFocus} onSwap={onSwap} />}
          </Suspense>
        </StageBoundary>
      )}
    </figure>
  );
}

/** Wie nah die Teile an ihren Grenzen liegen, das Engste zuerst. */
function Room({ checks }: { checks: Check[] }) {
  const rows = checks.filter((check) => check.fill !== undefined && check.group !== "strom").sort((a, b) => b.fill! - a.fill!);
  if (!rows.length) return <p className="p-6 text-sm text-muted">Sobald Teile im Gehäuse stecken, zeigt diese Ansicht, wie viel Platz bleibt.</p>;
  return (
    <ul className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2">
      {rows.map((check) => (
        <li key={check.id} className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><span>{check.label}</span><span className="text-right text-muted">{check.need} / {check.have}</span></div>
          <Meter share={check.fill!} tone={check.severity === "open" ? "info" : check.severity} label={check.label} />
        </li>
      ))}
    </ul>
  );
}

function DriveBays({ resolved: { box, storage } }: { resolved: ReturnType<typeof resolve> }) {
  if (!box) return null;
  const ssds = storage.filter((drive) => drive.form === "2.5");
  const big = [...storage.filter((drive) => drive.form === "3.5"), ...ssds.slice(box.drive25)];
  const columns = box.style === "rack" && box.outerMm ? rackGrid(box.drive35, box.outerMm[2], box.outerMm[0]).columns : Math.min(6, Math.max(3, box.drive35));
  return (
    <div className="space-y-6 p-4">
      {box.drive35 > 0 && <Bays title="3,5 Zoll" total={box.drive35} drives={big} columns={columns} />}
      {box.drive25 > 0 && <Bays title="2,5 Zoll" total={box.drive25} drives={ssds.slice(0, box.drive25)} columns={Math.min(6, Math.max(3, box.drive25))} />}
      {big.length > box.drive35 && <p className="text-sm text-bad">{big.length - box.drive35 === 1 ? "Ein Laufwerk findet" : `${big.length - box.drive35} Laufwerke finden`} keinen Schacht.</p>}
      <p className="text-sm text-muted">M.2-Module stecken auf dem Mainboard und brauchen keinen Schacht.</p>
    </div>
  );
}

function Bays({ title, total, drives, columns }: { title: string; total: number; drives: Storage[]; columns: number }) {
  return (
    <section>
      <h3 className="text-sm">{title}<span className="text-muted">, {Math.min(drives.length, total)} von {total} belegt</span></h3>
      <ol className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, index) => {
          const drive = drives[index];
          return (
            <li key={index} title={drive ? `${drive.brand} ${drive.name}` : "Frei"} className={cn("min-w-0 rounded-sm border p-2 text-xs", drive ? "border-muted bg-surface-2" : "border-dashed border-line text-muted")}>
              <span className="block truncate text-muted"><span className="font-mono">{index + 1}</span>{drive ? ` ${drive.brand}` : ""}</span>
              <span className="block truncate">{drive ? tb(drive.capacityGb) : "frei"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export class StageBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
