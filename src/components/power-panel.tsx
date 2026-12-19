import { useMemo, useState } from "react";
import { advisedPsu, efficiency, powerDraw, psuExcursion, wallWatts, yearlyCost, type Energy, type Load } from "@/lib/hardware/power";
import { isHeadlessProfile } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build } from "@/lib/hardware/types";
import { Meter, Segmented } from "./ui";

const LOADS = [{ id: "idle", label: "Leerlauf" }, { id: "game", label: "Im Spiel" }, { id: "full", label: "Volllast" }] as const satisfies readonly { id: Load; label: string }[];

export function PowerPanel({ build }: { build: Build }) {
  const kind = isHeadlessProfile(build.profile) ? "server" : "pc";
  const energy = useForge((state) => state.energy[kind]);
  const setEnergy = useForge((state) => state.setEnergy);
  const [load, setLoad] = useState<Load>("full");
  const resolved = useMemo(() => resolve(build), [build]);
  const draw = useMemo(() => powerDraw(resolved), [resolved]);
  const { psu, gpu } = resolved;
  const loads = kind === "server" ? LOADS.filter((item) => item.id !== "game") : LOADS;
  const watts = { idle: draw.idle, game: draw.game, full: draw.watts };
  const cost = yearlyCost(draw, psu, energy);
  const limit = psu && psuExcursion(psu);

  // Gleiche Teile zusammenfassen, sonst füllen acht Festplatten die Liste.
  const rows = useMemo(() => {
    const sum = new Map<string, { label: string; watts: number; count: number }>();
    for (const row of draw.rows) {
      const entry = sum.get(row.slot + row.label) ?? { label: row.label, watts: 0, count: 0 };
      sum.set(row.slot + row.label, { label: row.label, watts: entry.watts + row[load], count: entry.count + 1 });
    }
    return [...sum.values()].sort((a, b) => b.watts - a.watts);
  }, [draw, load]);
  const most = Math.max(1, ...rows.map((row) => row.watts));

  if (!draw.rows.length) return <p className="panel p-4 text-sm text-muted">Wähle zuerst Prozessor oder Mainboard, dann rechnet Forge den Verbrauch aus.</p>;

  return (
    <div className="space-y-6">
      <section className="panel overflow-x-auto p-4">
        <h3 className="font-medium">Verbrauch je Lastzustand</h3>
        <table className="mt-3 w-full text-sm">
          <thead className="text-xs text-muted">
            <tr className="[&>th]:pb-2 [&>th]:text-right [&>th]:font-normal">
              <th /><th>Im PC</th><th>Auslastung</th><th className="hidden sm:table-cell">Wirkungsgrad</th><th>Steckdose</th>
            </tr>
          </thead>
          <tbody>
            {loads.map(({ id, label }) => (
              <tr key={id} className="border-t border-line [&>td]:py-2 [&>td]:pl-3 [&>td]:text-right [&>td]:font-mono [&>td]:tabular-nums">
                <th scope="row" className="py-2 text-left font-normal">{label}</th>
                <td>{watts[id]} W</td>
                <td>{psu ? `${Math.round((watts[id] / psu.watts) * 100)} %` : "offen"}</td>
                <td className="hidden sm:table-cell">{psu ? `${Math.round(efficiency(psu, watts[id]) * 100)} %` : "offen"}</td>
                <td>{Math.round(wallWatts(watts[id], psu))} W</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-muted">
          Empfohlen für diese Teile: ab {advisedPsu(draw, gpu)} W{psu ? `. Eingebaut sind ${psu.watts} W.` : "."}
        </p>
      </section>

      {gpu && (
        <section className="panel space-y-4 p-4">
          <div>
            <h3 className="font-medium">Lastspitzen</h3>
            <p className="mt-1 text-sm text-muted">Grafikkarten ziehen für Millisekunden deutlich mehr als ihre Nennleistung. Zu wenig Reserve schaltet den PC mitten im Spiel ab.</p>
          </div>
          {([["10 Millisekunden", draw.peak, limit?.ms10], ["unter 1 Millisekunde", draw.peak1ms, limit?.ms1]] as const).map(([label, need, have]) => (
            <div key={label} className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3"><span>{label}</span><span className="font-mono tabular-nums">{need} W{have ? ` von ${Math.round(have)} W` : ""}</span></div>
              {have && <Meter share={need / have} tone={need > have ? "block" : need > have * 0.9 ? "warn" : "ok"} label={`Lastspitze ${label}`} />}
            </div>
          ))}
        </section>
      )}

      <section className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-medium">Wer wie viel braucht</h3>
          <Segmented label="Lastzustand" value={load} onChange={setLoad} options={loads} />
        </div>
        <ul className="mt-4 space-y-3 text-sm">
          {rows.map((row) => (
            <li key={row.label} title={`${row.label}: ${Math.round(row.watts * 10) / 10} W`}>
              <div className="flex justify-between gap-3">
                <span className="min-w-0 truncate">{row.count > 1 ? `${row.count}× ` : ""}{row.label}</span>
                <span className="shrink-0 font-mono tabular-nums">{Math.round(row.watts * 10) / 10} W</span>
              </div>
              <div className="mt-1 h-1.5"><div className="h-full rounded-r-sm bg-accent" style={{ width: `${Math.max(0.5, (row.watts / most) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel p-4">
        <h3 className="font-medium">Stromkosten im Jahr</h3>
        <p className="mt-2 text-3xl font-medium">{eur(cost.eur)} <span className="text-base font-normal text-muted">bei {cost.kwh.toLocaleString("de")} kWh</span></p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Assumption label="Strompreis, ct/kWh" value={energy.cent} max={200} onChange={(cent) => setEnergy(kind, { cent })} />
          <Assumption label="Leerlauf, h/Tag" value={energy.idleHours} max={24} onChange={(idleHours) => setEnergy(kind, { idleHours })} />
          {kind === "pc" && <Assumption label="Spielen, h/Tag" value={energy.gameHours} max={24} onChange={(gameHours) => setEnergy(kind, { gameHours })} />}
          <Assumption label="Volllast, h/Tag" value={energy.fullHours} max={24} onChange={(fullHours) => setEnergy(kind, { fullHours })} />
        </div>
        {hours(energy) > 24 && <p className="mt-3 text-sm text-warn">Das sind {hours(energy)} Stunden am Tag.</p>}
        <p className="mt-3 text-sm text-muted">37 ct/kWh ist der BDEW-Durchschnitt für Haushalte. Die Verbrauchswerte sind aus Datenblättern und Messreihen hochgerechnet, dein Gerät weicht ab.</p>
      </section>
    </div>
  );
}

const hours = (energy: Energy) => energy.idleHours + energy.gameHours + energy.fullHours;

function Assumption({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="text-xs text-muted">
      {label}
      <input type="number" inputMode="decimal" min={0} max={max} step="any" value={value} className="field mt-1 w-full px-3 font-mono"
        onChange={(event) => onChange(Math.min(max, Math.max(0, Number(event.target.value) || 0)))} />
    </label>
  );
}
