import { useMemo, useState } from "react";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { getPart } from "@/lib/hardware/catalog";
import { fpsTable, partIds, totalPrice } from "@/lib/hardware/estimate";
import { noise } from "@/lib/hardware/noise";
import { powerDraw, yearlyCost } from "@/lib/hardware/power";
import { PROFILES, SLOT_LABEL } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { Build, SlotKey } from "@/lib/hardware/types";
import { Backup } from "./backup";
import { CompareTable, RivalSelect, SavedList } from "./saved-list";
import { Sheet } from "./ui";

const SLOTS: SlotKey[] = ["cpu", "cooler", "motherboard", "memory", "gpu", "storage", "case", "fans", "psu", "loop", "expansion", "monitor"];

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
  const [rivalId, setRivalId] = useState<string>();
  const others = builds.filter((build) => build.id !== active.id);
  const rival = others.find((build) => build.id === rivalId);

  return (
    <Sheet open={open} onClose={onClose} title="Deine Builds" kicker="Auf diesem Gerät gespeichert">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        <SavedList activeId={active.id} onOpen={(id) => { activate(id); onClose(); }} onRemove={removeBuild}
          items={builds.map((build) => ({ id: build.id, name: build.name, severity: partIds(build).length ? verdict(auditBuild(build)).severity : "open", note: `${PROFILES.find((profile) => profile.id === build.profile)?.label}, ${eur(totalPrice(build))}` }))}
          onCopy={(id) => { const source = builds.find((build) => build.id === id)!; spawnFrom({ ...structuredClone(source), name: `${source.name.slice(0, 51)} (Kopie)` }); }} />
        <button type="button" className="btn w-full" onClick={() => { openFresh(); onClose(); }}>Neuen Build anfangen</button>

        {others.length > 0 && (
          <section>
            <h3 className="font-medium">Vergleichen</h3>
            <RivalSelect name={active.name} noun="Build" others={others} value={rivalId} onChange={setRivalId} />
            {rival && <Compare left={active} right={rival} />}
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

function facts(build: Build, energy: ReturnType<typeof useForge.getState>["energy"]["pc"]) {
  const resolved = resolve(build);
  const draw = powerDraw(resolved);
  const fps = fpsTable(build).rows;
  return { result: verdict(auditBuild(build)), db: noise(resolved).full, price: totalPrice(build), draw, cost: yearlyCost(draw, resolved.psu, energy).eur, fps: fps.length ? Math.round(fps.reduce((sum, row) => sum + row.fps, 0) / fps.length) : undefined };
}

function Compare({ left, right }: { left: Build; right: Build }) {
  const energy = useForge((state) => state.energy.pc);
  // Gleiche Auflösung für beide, sonst vergleicht die Tabelle Monitore statt Rechner.
  const [a, b] = useMemo(() => [facts(left, energy), facts({ ...right, resolution: left.resolution }, energy)], [left, right, energy]);
  const rows: [string, string, string, number?][] = [
    ["Prüfung", a.result.title, b.result.title],
    ["Einkauf", eur(a.price), eur(b.price), b.price - a.price],
    ["Volllast", `${a.draw.watts} W`, `${b.draw.watts} W`, b.draw.watts - a.draw.watts],
    ["Lautstärke, geschätzt", `${a.db} dB(A)`, `${b.db} dB(A)`, b.db - a.db],
    ["Strom im Jahr", eur(a.cost), eur(b.cost), b.cost - a.cost],
    [`FPS im Mittel, ${left.resolution === "4k" ? "4K" : `${left.resolution}p`}`, a.fps ? `${a.fps}` : "offen", b.fps ? `${b.fps}` : "offen", (a.fps ?? 0) - (b.fps ?? 0)],
  ];
  const parts = SLOTS.filter((slot) => contents(left, slot) !== contents(right, slot)).map((slot): [string, string, string] => [SLOT_LABEL[slot], contents(left, slot), contents(right, slot)]);
  return <CompareTable names={[left.name, right.name]} rows={[...rows, ...parts]} />;
}
