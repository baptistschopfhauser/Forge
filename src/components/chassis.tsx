import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { Rotate3d } from "lucide-react";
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
/** Solange noch kein 3D da ist: gleich hoch samt der Leiste darunter, damit die Seite nicht springt. */
const WAITING = `stage relative box-content pb-[57px] ${HEIGHT}`;

/**
 * Der zusammengebaute Rechner: innen, außen, Platzreserven und Laufwerksschächte.
 * `poster`: fertiges Bild dieser Vorlage. Es steht sofort da, das Handy lädt das 3D-Modell erst auf Wunsch.
 */
export function Chassis({ build, checks, focus, onFocus, onSwap, poster }: { poster?: string; build: Build; checks: Check[]; focus: RigFocus; onFocus: (focus: RigFocus) => void; onSwap?: (slot: SlotKey, from?: string) => void }) {
  const [view, setView] = useState<View>("inside");
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!poster) return setLive(true);
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const timer = window.setTimeout(() => setLive(true), 300);
    return () => window.clearTimeout(timer);
  }, [poster]);
  useEffect(() => { if (focus !== "all") { setView("inside"); setLive(true); } }, [focus]);
  const resolved = useMemo(() => resolve(build), [build]);
  const findings = useMemo(() => checks.filter((check): check is Finding => check.severity !== "ok"), [checks]);
  const { box } = resolved;
  const views: { id: View; label: string }[] = [
    { id: "inside", label: "Innen" },
    ...(box ? [{ id: "outside" as const, label: "Außen" }, { id: "room" as const, label: "Platz" }] : []),
    ...(box && box.drive35 + box.drive25 > 0 ? [{ id: "bays" as const, label: "Schächte" }] : []),
  ];
  const active = views.some((item) => item.id === view) ? view : "inside";
  const picture = poster && active === "inside" && <img src={`${import.meta.env.BASE_URL}hardware/builds/${poster}.webp`} alt="" width={640} height={400} className="absolute inset-x-0 top-0 h-[calc(100%-57px)] w-full object-contain" />;
  const loading = <div role="status" className={cn("grid place-items-center text-sm text-muted", WAITING)}>{picture}<p className={cn(picture && "absolute bottom-2 left-3 text-xs")}>3D-Modell lädt</p></div>;
  const broken = <p className={cn("stage grid place-items-center p-6 text-center text-sm text-muted", HEIGHT)}>Dein Browser kann die 3D-Ansicht nicht zeigen. Prüfung und Liste funktionieren trotzdem.</p>;

  return (
    <figure className="panel min-w-0 overflow-hidden">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0 pl-1">
          <p className="truncate">{box ? `${box.brand} ${box.name}` : "Noch ohne Gehäuse"}</p>
          {box && <p className="text-sm text-muted">{box.volumeL.toLocaleString("de")} Liter, etwa {Math.round(rigGrams(resolved) / 1000)} kg</p>}
        </div>
        {views.length > 1 && <Segmented label="Ansicht" value={active} options={views} onChange={(id) => { setView(id); setLive(true); }} />}
      </figcaption>
      {active === "bays" && box ? <DriveBays resolved={resolved} /> : active === "room" ? <Room checks={checks} /> : !live ? !poster ? loading : (
        <div className={WAITING}>
          {picture}
          <button type="button" className="btn absolute bottom-3 left-1/2 -translate-x-1/2 pointer-fine:hidden" onClick={() => setLive(true)}><Rotate3d className="size-4" />In 3D ansehen</button>
        </div>
      ) : (
        <StageBoundary key={active} fallback={broken}>
          <Suspense fallback={loading}>
            {active === "outside" && box ? <PartStage key={box.id} part={box} className={HEIGHT} /> : <Stage loading={loading} resolved={resolved} findings={findings} focus={focus} onFocus={onFocus} onSwap={onSwap} />}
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
