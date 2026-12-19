import { useMemo } from "react";
import { noise, noiseWord } from "@/lib/hardware/noise";
import type { Load } from "@/lib/hardware/power";
import { isHeadlessProfile } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import type { Build } from "@/lib/hardware/types";

const LOADS: [Load, string][] = [["idle", "Leerlauf"], ["game", "Im Spiel"], ["full", "Volllast"]];

/** Geschätzte Lautstärke des ganzen Rechners und wer am meisten dazu beiträgt. */
export function NoisePanel({ build }: { build: Build }) {
  const level = useMemo(() => noise(resolve(build)), [build]);
  if (!level.rows.length) return null;
  return (
    <section className="panel p-4">
      <h3 className="font-medium">Lautstärke</h3>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
        {LOADS.filter(([id]) => id !== "game" || !isHeadlessProfile(build.profile)).map(([id, label]) => (
          <div key={id}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd><span className="text-2xl font-medium">{level[id] < 20 ? "unter 20" : level[id]} <span className="text-base font-normal">dB(A)</span></span><span className="block text-sm text-muted">{noiseWord(level[id])}</span></dd>
          </div>
        ))}
      </dl>
      <h4 className="mt-5 text-sm text-muted">Unter Volllast am lautesten</h4>
      <ul className="mt-1 divide-y divide-line text-sm">
        {level.rows.slice(0, 4).map((row) => <li key={row.label} className="flex justify-between gap-3 py-2"><span>{row.count > 1 ? `${row.count}× ` : ""}{row.label}</span><span className="font-mono tabular-nums">{Math.round(row.full)} dB(A)</span></li>)}
      </ul>
      <p className="mt-3 text-sm text-muted">Geschätzt in 1 m Abstand aus Lüftergröße, Drehzahl, Abwärme und Messungen ähnlicher Teile. 10 dB mehr klingen doppelt so laut. Flüstern liegt bei 30, ein Gespräch bei 55 dB(A).</p>
    </section>
  );
}
