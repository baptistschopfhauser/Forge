import { useMemo } from "react";
import { radiatorSide, radiatorSides, SIDE_LABEL } from "@/lib/hardware/cases";
import { suggestFixes, type Fix } from "@/lib/hardware/compatibility";
import { BASIS_LABEL } from "@/lib/hardware/facts";
import { isMulti } from "@/lib/hardware/mutate";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { useForge } from "@/lib/hardware/store";
import type { Build, Check, CheckGroup, Finding, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { SwapPreview } from "./part-change";
import { Meter, Segmented, STATUS, StatusIcon } from "./ui";

const GROUPS: [CheckGroup, string][] = [
  ["plattform", "Plattform"], ["speicher", "Arbeitsspeicher"], ["masse", "Maße"], ["kuehlung", "Kühlung"],
  ["strom", "Strom"], ["anschluss", "Anschlüsse"], ["laufwerke", "Laufwerke"], ["nutzung", "Nutzung"],
];
const RANK: Finding["severity"][] = ["block", "warn", "open", "info"];
const TITLE: Record<Finding["severity"], string> = { block: "Konflikte", warn: "Bedingt passend", open: "Noch offen", info: "Gut zu wissen" };
const RADIATOR = new Set(["radiator", "gpu-rad", "gpu-tight"]);

/** Einbauort des Radiators. Nur sichtbar, wenn eine Wasserkühlung und ein Gehäuse gewählt sind. */
export function RadiatorControl({ build }: { build: Build }) {
  const setRadiatorSide = useForge((state) => state.setRadiatorSide);
  const { cooler, box } = resolve(build);
  if (!cooler?.radiatorMm || !box) return null;
  const { sides, known } = radiatorSides(box, cooler.radiatorMm);
  if (!sides.length) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-sm">Radiator einbauen</p>
      <Segmented label="Einbauort des Radiators" value={radiatorSide(box, cooler.radiatorMm, build.radiatorSide)} onChange={setRadiatorSide}
        options={sides.map((side) => ({ id: side, label: SIDE_LABEL[side] }))} />
      {!known && <p className="text-xs text-muted">Für dieses Gehäuse fehlt eine Herstellerangabe je Einbauort, die Plätze sind aus der Bauform abgeleitet.</p>}
    </div>
  );
}

export function CheckPanel({ build, checks, onPick, onShow }: {
  build: Build;
  checks: Check[];
  onPick: (slot: SlotKey, from?: string) => void;
  onShow: (slot: SlotKey) => void;
}) {
  const blocked = checks.some((check) => check.severity === "block");
  const fixes = useMemo(() => (blocked ? suggestFixes(build) : []), [build, blocked]);
  const passed = checks.filter((check) => check.severity === "ok");
  return (
    <div className="space-y-6">
      {RANK.map((severity) => {
        const list = checks.filter((check) => check.severity === severity);
        if (!list.length) return null;
        return (
          <section key={severity}>
            <h3 className="mb-2 text-sm text-muted">{TITLE[severity]}</h3>
            <ul className="space-y-2">
              {list.map((check) => (
                <FindingCard key={check.id} build={build} check={check} fixes={fixes.filter((fix) => fix.findingId === check.id)} onPick={onPick} onShow={onShow} />
              ))}
            </ul>
          </section>
        );
      })}
      {passed.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm text-muted">Bestanden</h3>
          <div className="panel divide-y divide-line overflow-hidden">
            {GROUPS.map(([group, label]) => {
              const list = passed.filter((check) => check.group === group);
              if (!list.length) return null;
              return (
                <details key={group} className="group">
                  <summary className="flex min-h-12 list-none items-center gap-3 px-4 hover:bg-surface-2">
                    <StatusIcon severity="ok" />
                    <span>{label}</span>
                    <span className="ml-auto text-sm text-muted">{list.length} {list.length === 1 ? "Vergleich" : "Vergleiche"}</span>
                  </summary>
                  <ul className="divide-y divide-line border-t border-line bg-canvas">
                    {list.map((check) => (
                      <li key={check.id} className="space-y-2 px-4 py-3 text-sm">
                        <p className="font-medium">{check.label}</p>
                        <Comparison check={check} />
                        {check.detail && <p className="text-muted">{check.detail}</p>}
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export function Comparison({ check }: { check: Check }) {
  if (!check.need && !check.have) return null;
  return (
    <div className="space-y-2">
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2"><dt className="text-muted">Gebraucht</dt><dd>{check.need}</dd></div>
        <div className="flex gap-2"><dt className="text-muted">Verfügbar</dt><dd>{check.have}</dd></div>
        {check.basis && <div className="text-xs leading-5 text-muted">{BASIS_LABEL[check.basis]}</div>}
      </dl>
      {check.fill !== undefined && <Meter share={check.fill} tone={check.severity === "open" ? "info" : check.severity} label={`${check.label}: ${Math.round(check.fill * 100)} % der Grenze`} />}
    </div>
  );
}

function FindingCard({ build, check, fixes, onPick, onShow }: {
  build: Build; check: Check; fixes: Fix[]; onPick: (slot: SlotKey, from?: string) => void; onShow: (slot: SlotKey) => void;
}) {
  const installPart = useForge((state) => state.installPart);
  const missing = check.id.startsWith("missing:");
  const actionable = check.severity === "block" || check.severity === "warn";
  return (
    <li className={cn("panel p-4", check.severity === "block" && "border-bad/60", check.severity === "warn" && "border-warn/50")}>
      <div className="flex gap-3">
        <StatusIcon severity={check.severity} className="mt-1" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <p className="sr-only">{STATUS[check.severity].label}</p>
            <h4 className="font-medium">{check.title}</h4>
            {check.detail && <p className="mt-1 text-sm text-muted">{check.detail}</p>}
          </div>
          <Comparison check={check} />
          {RADIATOR.has(check.id) && <RadiatorControl build={build} />}
          {missing && <button type="button" className="btn" onClick={() => onPick(check.slots[0])}>{`${SLOT_LABEL[check.slots[0]]} wählen`}</button>}
          {actionable && (
            <div className="flex flex-wrap gap-2">
              {check.slots.slice(0, 1).map((slot) => <button key={slot} type="button" className="btn" onClick={() => onShow(slot)}>Im Modell zeigen</button>)}
              {check.slots.map((slot) => {
                // In Mehrfach-Steckplätzen öffnet sich der Tausch für das Teil, um das es geht, sonst kommt eins dazu.
                const from = isMulti(slot) ? build.parts[slot].find((id) => check.partIds.includes(id)) : undefined;
                return <button key={slot} type="button" className="btn" onClick={() => onPick(slot, from)}>{isMulti(slot) && !from ? `${SLOT_LABEL[slot]} ergänzen` : `${SLOT_LABEL[slot]} ändern`}</button>;
              })}
            </div>
          )}
          {fixes.map((fix) => (
            <div key={fix.part.id} className="space-y-3 rounded-md border border-line bg-canvas p-3">
              <p className="text-sm"><span className="text-muted">Vorschlag:</span> {fix.part.brand} {fix.part.name}{fix.from && build.parts.memory.length > 1 ? " statt aller Kits" : ""}{fix.slot === "expansion" ? " dazu" : ""}</p>
              <SwapPreview build={build} slot={fix.slot} part={fix.part} from={fix.from} />
              <button type="button" className="btn btn-primary w-full" onClick={() => installPart(fix.slot, fix.part.id, fix.from)}>Übernehmen</button>
            </div>
          ))}
        </div>
      </div>
    </li>
  );
}
