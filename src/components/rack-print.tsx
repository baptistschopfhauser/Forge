import { PRICE_DATE } from "@/lib/hardware/market";
import { rackTotals, rackVerdict, type Rack } from "@/lib/hardware/rack-plan";
import { eur } from "@/lib/hardware/specs";
import type { Check } from "@/lib/hardware/types";
import { CABINET_STYLE, levels, number, shoppingLines, unitFacts } from "./rack-text";

const CELL = "border border-line px-2 py-1 text-left align-top";

/** Das Rack auf Papier: Belegung, offene Punkte und Einkaufsliste. Auf dem Bildschirm unsichtbar. */
export function RackPrint({ name, rack, checks }: { name: string; rack: Rack; checks: Check[] }) {
  const { cabinet, units } = rack;
  const total = rackTotals(rack);
  const result = rackVerdict(checks);
  const open = checks.filter((check) => check.severity !== "ok");
  return (
    <div className="hidden text-sm print:block">
      <h1 className="text-2xl font-medium">{name || "Rack"}</h1>
      <p>{cabinet.brand} {cabinet.name}, {CABINET_STYLE[cabinet.style]}, außen {cabinet.outerMm.map((value) => number(value)).join(" × ")} mm</p>
      <p className="mt-1">{total.used} von {cabinet.units} HE belegt, {number(total.kg)} kg, bis {number(total.watt)} W{total.poe ? ` und ${number(total.poe)} W PoE` : ""}. {result.title}.</p>

      <table className="mt-4 w-full border-collapse">
        <thead><tr><th className={CELL}>HE</th><th className={CELL}>Gerät</th><th className={CELL}>Angaben</th></tr></thead>
        <tbody>
          {Array.from({ length: cabinet.units }, (_, index) => cabinet.units - index).map((level) => {
            const unit = units.find((item) => item.u && item.pos + item.u - 1 === level);
            const covered = !unit && units.some((item) => item.u && item.pos <= level && level < item.pos + item.u);
            return (
              <tr key={level}>
                <td className={`${CELL} w-10 font-mono`}>{level}</td>
                {unit && <td rowSpan={unit.u} className={CELL}>{unit.brand} {unit.name}{unit.disks && `, ${unit.disks.count}× ${unit.disks.part.name}`}</td>}
                {unit && <td rowSpan={unit.u} className={CELL}>{unitFacts(unit)}</td>}
                {!unit && !covered && <td colSpan={2} className={CELL}> </td>}
              </tr>
            );
          })}
          {units.filter((unit) => !unit.u).map((unit) => <tr key={unit.key}><td className={CELL}>{unit.roof ? "" : "hinten "}{levels(unit)}</td><td className={CELL}>{unit.brand} {unit.name}</td><td className={CELL}>{unitFacts(unit)}</td></tr>)}
        </tbody>
      </table>

      {open.length > 0 && <section className="mt-4"><h2 className="text-lg font-medium">Hinweise</h2><ul className="list-disc pl-5">{open.map((check) => <li key={check.id}>{check.title}. {check.detail}</li>)}</ul></section>}

      <section className="mt-4">
        <h2 className="text-lg font-medium">Einkauf</h2>
        <table className="mt-1 w-full border-collapse">
          <tbody>
            {shoppingLines(rack).map((line) => <tr key={line.id}><td className={CELL}>{line.count}×</td><td className={CELL}>{line.brand} {line.name}</td><td className={`${CELL} text-right font-mono`}>{eur(line.price * line.count)}</td></tr>)}
            <tr><td className={CELL} /><td className={`${CELL} font-medium`}>Summe</td><td className={`${CELL} text-right font-mono font-medium`}>{eur(total.price)}</td></tr>
          </tbody>
        </table>
        <p className="mt-1">Richtpreise mit Mehrwertsteuer, Stand {PRICE_DATE}. Geplant mit Forge am {new Date().toLocaleDateString("de")}.</p>
      </section>
    </div>
  );
}
