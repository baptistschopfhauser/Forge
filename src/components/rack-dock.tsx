import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { auditRack, buildUnit, rackTotals, resolveRack, spotsFor, unitFit } from "@/lib/hardware/rack-plan";
import { useRack } from "@/lib/hardware/rack-store";
import { useForge } from "@/lib/hardware/store";
import type { Build } from "@/lib/hardware/types";
import { useRackReady } from "./hydrate";
import { Stepper } from "./ui";

/** Verbindet den Server im Konfigurator mit dem Rack, in das er soll. */
export function RackDock({ build }: { build: Build }) {
  const ready = useRackReady();
  const plan = useRack((state) => state.plan);
  const { add, drop } = useRack.getState();
  const builds = useForge((state) => state.builds);
  const ref = `build:${build.id}`;
  const rack = useMemo(() => resolveRack(plan, builds), [plan, builds]);
  const unit = useMemo(() => buildUnit(build, ref), [build, ref]);
  const [room, pos] = useMemo(() => {
    if (!unit) return [0, undefined];
    const checks = auditRack(rack);
    return [spotsFor(rack, unit, checks).length, unitFit(rack, unit, checks).pos];
  }, [rack, unit]);
  const count = plan.items.filter((item) => item.ref === ref).length;
  const { cabinet } = rack;

  if (!ready) return null;
  return (
    <section aria-label="Rack" className="no-print panel mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
      {!plan.cabinet ? (
        <p className="min-w-0 flex-1 basis-64">Für diesen Server ist noch kein Rack gewählt.</p>
      ) : (
        <>
          <div className="min-w-0 flex-1 basis-64">
            <p>{cabinet.brand} {cabinet.name}</p>
            <p className="text-sm text-muted">{rackTotals(rack).used} von {cabinet.units} HE belegt</p>
          </div>
          {unit ? (
            <div className="flex items-center gap-3 text-sm">
              <span>Dieser Server im Rack<span className="block text-muted">{room ? `noch ${room} möglich` : count ? "mehr passen nicht" : "passt so nicht hinein"}</span></span>
              <Stepper name={build.name} count={count} full={pos === undefined} onLess={() => drop(ref)} onMore={() => add(ref, [pos!])} />
            </div>
          ) : (
            <p className="text-sm text-muted">Wähl ein Rackgehäuse, dann lässt er sich einsetzen.</p>
          )}
        </>
      )}
      <Link to="/rack" className={plan.cabinet ? "btn" : "btn btn-primary"}>{plan.cabinet ? "Zum Rack" : "Rack wählen"}</Link>
    </section>
  );
}
