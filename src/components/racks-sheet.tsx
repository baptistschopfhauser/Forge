import { useMemo, useState } from "react";
import { auditRack, cabinetById, rackTotals, rackVerdict, resolveRack, type RackPlan } from "@/lib/hardware/rack-plan";
import { EMPTY_RACK, savedRacks, useRack } from "@/lib/hardware/rack-store";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build } from "@/lib/hardware/types";
import { Backup } from "./backup";
import { number } from "./rack-text";
import { CompareTable, RivalSelect, SavedList } from "./saved-list";
import { Sheet } from "./ui";

function facts(plan: RackPlan, builds: Build[]) {
  const rack = resolveRack(plan, builds);
  return { rack, total: rackTotals(rack), result: rackVerdict(auditRack(rack)) };
}

/** Zusammengezählte Geräte eines Racks, die häufigsten zuerst. */
function contents({ rack: { units } }: ReturnType<typeof facts>) {
  const counts = new Map<string, number>();
  for (const { name } of units) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => (count > 1 ? `${count}× ${name}` : name)).join(", ") || "nichts";
}

/** Gespeicherte Racks verwalten und zwei davon gegenüberstellen. */
export function RacksSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const plan = useRack((state) => state.plan);
  const shelf = useRack((state) => state.shelf);
  const builds = useForge((state) => state.builds);
  const { open: show, remove, put } = useRack.getState();
  const [rivalId, setRivalId] = useState<string>();
  const racks = useMemo(() => (open ? savedRacks({ plan, shelf }).map((item) => ({ plan: item, ...facts(item, builds) })) : []), [open, plan, shelf, builds]);
  const others = racks.filter((item) => item.plan.id !== plan.id);
  const [left] = racks;
  const right = others.find((item) => item.plan.id === rivalId);
  return (
    <Sheet open={open} onClose={onClose} title="Deine Racks" kicker="Auf diesem Gerät gespeichert">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        {racks.length > 0 && (
          <SavedList activeId={plan.id} onOpen={(id) => { show(id); onClose(); }} onRemove={remove}
            items={racks.map(({ plan: { id, name }, total, result, rack }) => ({ id, name, severity: result.severity, note: `${total.used} von ${rack.cabinet.units} HE, ${eur(total.price)}` }))}
            onCopy={(id) => { const { plan: source } = racks.find((item) => item.plan.id === id)!; put({ ...source, name: `${source.name.slice(0, 51)} (Kopie)` }); }} />
        )}
        <button type="button" className="btn w-full" onClick={() => { put(EMPTY_RACK); onClose(); window.scrollTo({ top: 0 }); }}>Neues Rack anfangen</button>
        {plan.cabinet && others.length > 0 && (
          <section>
            <h3 className="font-medium">Vergleichen</h3>
            <RivalSelect name={plan.name} noun="Rack" others={others.map((item) => item.plan)} value={rivalId} onChange={setRivalId} />
            {right && (
              <CompareTable names={[left.plan.name, right.plan.name]} rows={[
                ["Prüfung", left.result.title, right.result.title],
                ["Einkauf", eur(left.total.price), eur(right.total.price), right.total.price - left.total.price],
                ["Rack", cabinetById(left.plan.cabinet).name, cabinetById(right.plan.cabinet).name],
                ["Belegt", `${left.total.used} von ${left.rack.cabinet.units} HE`, `${right.total.used} von ${right.rack.cabinet.units} HE`],
                ["Gewicht", `${number(left.total.kg)} kg`, `${number(right.total.kg)} kg`, right.total.kg - left.total.kg],
                ["Leistung", `${number(left.total.watt)} W`, `${number(right.total.watt)} W`, right.total.watt - left.total.watt],
                ["Geräte", contents(left), contents(right)],
              ]} />
            )}
          </section>
        )}
        <section>
          <h3 className="mb-2 font-medium">Sichern und umziehen</h3>
          <Backup />
        </section>
      </div>
    </Sheet>
  );
}
