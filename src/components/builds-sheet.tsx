import { useMemo, useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { getPart } from "@/lib/hardware/catalog";
import { fpsTable, partIds, totalPrice } from "@/lib/hardware/estimate";
import { powerDraw, yearlyCost } from "@/lib/hardware/power";
import { PROFILES, SLOT_LABEL } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { Build, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { Sheet, StatusIcon } from "./ui";

const SLOTS: SlotKey[] = ["cpu", "cooler", "motherboard", "memory", "gpu", "storage", "case", "fans", "psu", "expansion"];

function contents(build: Build, slot: SlotKey) {
  const ids = [build.parts[slot] ?? []].flat();
  return [...new Set(ids)].map((id) => {
    const count = ids.filter((item) => item === id).length;
    return `${count > 1 ? `${count}× ` : ""}${getPart(id)?.name ?? "unbekannt"}`;
  }).join(", ") || "nichts";
}

/** Gespeicherte Builds verwalten und zwei davon gegenüberstellen. */
export function BuildsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const builds = useForge((state) => state.builds);
  const active = useActiveBuild();
  const activate = useForge((state) => state.activate);
  const removeBuild = useForge((state) => state.removeBuild);
  const spawnFrom = useForge((state) => state.spawnFrom);
  const openFresh = useForge((state) => state.openFresh);
  const [doomed, setDoomed] = useState<string>();
  const [rivalId, setRivalId] = useState<string>();
  const others = builds.filter((build) => build.id !== active.id);
  const rival = others.find((build) => build.id === rivalId);

  return (
    <Sheet open={open} onClose={onClose} title="Deine Builds" kicker="Auf diesem Gerät gespeichert">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        <ul className="panel divide-y divide-line overflow-hidden">
          {builds.map((build) => (
            <li key={build.id} className={cn("flex items-center gap-1 pr-2", build.id === active.id && "bg-surface-2")}>
              <button type="button" className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left" onClick={() => { activate(build.id); onClose(); }}>
                <StatusIcon severity={partIds(build).length ? verdict(auditBuild(build)).severity : "open"} />
                <span className="min-w-0">
                  <span className="block truncate">{build.name}</span>
                  <span className="block text-sm text-muted">{PROFILES.find((profile) => profile.id === build.profile)?.label}, {eur(totalPrice(build))}</span>
                </span>
              </button>
              {doomed === build.id ? (
                <button type="button" className="btn border-bad text-bad" onBlur={() => setDoomed(undefined)} autoFocus onClick={() => { removeBuild(build.id); setDoomed(undefined); }}>Endgültig löschen</button>
              ) : (
                <>
                  <button type="button" className="grid size-11 place-items-center text-muted hover:text-fg" aria-label={`${build.name} kopieren`} onClick={() => spawnFrom({ ...structuredClone(build), name: `${build.name} (Kopie)` })}><Copy className="size-4" /></button>
                  <button type="button" className="grid size-11 place-items-center text-muted hover:text-fg" aria-label={`${build.name} löschen`} onClick={() => setDoomed(build.id)}><Trash2 className="size-4" /></button>
                </>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="btn w-full" onClick={() => { openFresh(); onClose(); }}>Neuen Build anfangen</button>

        {others.length > 0 && (
          <section>
            <h3 className="font-medium">Vergleichen</h3>
            <label className="mt-2 block text-sm text-muted">
              „{active.name}“ gegen
              <select className="field mt-1 w-full px-3" value={rivalId ?? ""} onChange={(event) => setRivalId(event.target.value || undefined)}>
                <option value="">Build wählen</option>
                {others.map((build) => <option key={build.id} value={build.id}>{build.name}</option>)}
              </select>
            </label>
            {rival && <Compare left={active} right={rival} />}
          </section>
        )}
      </div>
    </Sheet>
  );
}

function facts(build: Build, energy: ReturnType<typeof useForge.getState>["energy"]["pc"]) {
  const resolved = resolve(build);
  const draw = powerDraw(resolved);
  const fps = fpsTable(build).rows;
  return { result: verdict(auditBuild(build)), price: totalPrice(build), draw, cost: yearlyCost(draw, resolved.psu, energy).eur, fps: fps.length ? Math.round(fps.reduce((sum, row) => sum + row.fps, 0) / fps.length) : undefined };
}

function Compare({ left, right }: { left: Build; right: Build }) {
  const energy = useForge((state) => state.energy.pc);
  // Gleiche Auflösung für beide, sonst vergleicht die Tabelle Monitore statt Rechner.
  const [a, b] = useMemo(() => [facts(left, energy), facts({ ...right, resolution: left.resolution }, energy)], [left, right, energy]);
  const rows: [string, string, string, number?][] = [
    ["Prüfung", a.result.title, b.result.title],
    ["Einkauf", eur(a.price), eur(b.price), b.price - a.price],
    ["Volllast", `${a.draw.watts} W`, `${b.draw.watts} W`, b.draw.watts - a.draw.watts],
    ["Strom im Jahr", eur(a.cost), eur(b.cost), b.cost - a.cost],
    [`FPS im Mittel, ${left.resolution === "4k" ? "4K" : `${left.resolution}p`}`, a.fps ? `${a.fps}` : "offen", b.fps ? `${b.fps}` : "offen", (a.fps ?? 0) - (b.fps ?? 0)],
  ];
  return (
    <table className="mt-4 w-full text-sm">
      <thead className="text-left align-bottom"><tr className="[&>th]:pr-3 [&>th]:pb-2 [&>th]:font-medium"><th /><th>{left.name}</th><th>{right.name}</th></tr></thead>
      <tbody>
        {rows.map(([label, x, y, lead]) => (
          <tr key={label} className="border-t border-line align-top [&>td]:py-2 [&>td]:pr-3">
            <th scope="row" className="w-1/3 py-2 pr-3 text-left font-normal text-muted">{label}</th>
            <td className={lead && lead > 0 ? "text-ok" : undefined}>{x}</td><td className={lead && lead < 0 ? "text-ok" : undefined}>{y}</td>
          </tr>
        ))}
        {SLOTS.filter((slot) => contents(left, slot) !== contents(right, slot)).map((slot) => (
          <tr key={slot} className="border-t border-line align-top [&>td]:py-2 [&>td]:pr-3">
            <th scope="row" className="py-2 pr-3 text-left font-normal text-muted">{SLOT_LABEL[slot]}</th>
            <td>{contents(left, slot)}</td><td>{contents(right, slot)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
