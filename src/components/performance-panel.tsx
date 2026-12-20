import { useMemo, useState } from "react";
import { fpsTable, raidTable, typicalFps, workTable, type FpsMode } from "@/lib/hardware/estimate";
import { isHeadlessProfile } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { tb } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build, Resolution, SlotKey } from "@/lib/hardware/types";
import { Segmented } from "./ui";

export const RESOLUTIONS: { id: Resolution; label: string }[] = [{ id: "1080", label: "1080p" }, { id: "1440", label: "1440p" }, { id: "4k", label: "4K" }];

type Pick = (slot: SlotKey) => void;

export function PerformancePanel({ build, onPick }: { build: Build; onPick: Pick }) {
  return isHeadlessProfile(build.profile) ? <ServerOverview build={build} /> : <Games build={build} onPick={onPick} />;
}

function Bars({ rows }: { rows: { id: string; name: string; value: number; note?: string }[] }) {
  const most = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="mt-3 space-y-3 text-sm">
      {rows.map((row) => (
        <li key={row.id} title={`${row.name}: ${row.value}${row.note ? `, ${row.note}` : ""}`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{row.name}</span>
            <span className="shrink-0"><span className="mr-3 text-xs text-muted">{row.note}</span><span className="font-mono tabular-nums">{row.value}</span></span>
          </div>
          <div className="mt-1 h-1.5"><div className="h-full rounded-r-sm bg-accent" style={{ width: `${(row.value / most) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const LIMIT = { cpu: "Prozessor bremst", gpu: "Grafikkarte bremst", cap: "vom Spiel begrenzt" };

/** Übliche Bildraten von Monitoren. */
const RATES = [60, 100, 144, 180, 240, 360, 480];

function Games({ build, onPick }: { build: Build; onPick: Pick }) {
  const setResolution = useForge((state) => state.setResolution);
  const [mode, setMode] = useState<FpsMode>({ rt: false, upscale: "off" });
  const fps = useMemo(() => fpsTable(build, mode), [build, mode]);
  const work = useMemo(() => workTable(build), [build]);
  const usual = useMemo(() => typicalFps(build), [build]);
  const { monitor } = resolve(build);
  const byCpu = fps.rows.filter((row) => row.limit === "cpu").length;
  return (
    <div className="space-y-6">
      <section className="panel p-4">
        <h3 className="font-medium">Bilder pro Sekunde, geschätzt</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <Segmented label="Auflösung" value={build.resolution} onChange={setResolution} options={RESOLUTIONS} />
          <Segmented label="Upscaling" value={mode.upscale} onChange={(upscale) => setMode((state) => ({ ...state, upscale }))}
            options={[{ id: "off", label: "Nativ" }, { id: "qual", label: "Qualität" }, { id: "balance", label: "Balance" }]} />
          <button type="button" aria-pressed={mode.rt} onClick={() => setMode((state) => ({ ...state, rt: !state.rt }))} className={mode.rt ? "btn border-fg" : "btn text-muted"}>
            Raytracing {mode.rt ? "an" : "aus"}
          </button>
        </div>
        {fps.rows.length ? (
          <>
            {([["Große Spiele", false], ["Schnelle Wettkampfspiele", true]] as const).map(([title, fast]) => (
              <div key={title} className="mt-5">
                <h4 className="text-sm text-muted">{title}</h4>
                <Bars rows={fps.rows.filter((row) => !!row.fast === fast).map((row) => ({ id: row.id, name: row.name, value: row.fps, note: LIMIT[row.limit] }))} />
              </div>
            ))}
            <p className="mt-4 text-sm">
              {byCpu > fps.rows.length / 2
                ? "In den meisten Spielen bremst der Prozessor. Eine stärkere Grafikkarte bringt hier wenig."
                : byCpu === 0
                  ? "Überall bremst die Grafikkarte. So soll es bei einem Spiele-PC sein."
                  : "Je nach Spiel bremst mal der Prozessor, mal die Grafikkarte."}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-sm">
              <p className="min-w-0 flex-1 basis-60">
                {monitor
                  ? `Dein Monitor zeigt bis zu ${monitor.hz} Bilder pro Sekunde, im Mittel schafft der PC nativ rund ${usual}.`
                  : `Im Mittel sind es nativ rund ${usual} Bilder pro Sekunde. Dazu passt ein Monitor mit ${RATES.find((rate) => rate >= usual * 0.9) ?? 500} Hz.`}
              </p>
              <button type="button" className="btn" onClick={() => onPick("monitor")}>{monitor ? "Monitor tauschen" : "Monitor wählen"}</button>
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">Wähle Prozessor und Grafikkarte, dann erscheint hier die Schätzung.</p>
        )}
        <p className="mt-2 text-sm text-muted">Modellrechnung{fps.source ? ` für ${fps.source}` : ""}, keine Messung, bei höchsten Details. Raytracing und Upscaling sind feste Faktoren und zählen nur in Spielen, die es können.</p>
      </section>
      {work.length > 0 && (
        <section className="panel p-4">
          <h3 className="font-medium">Arbeit, Punkte im Vergleich</h3>
          <Bars rows={work.map((row) => ({ id: row.id, name: row.name, value: row.score, note: row.note }))} />
        </section>
      )}
    </div>
  );
}

function ServerOverview({ build }: { build: Build }) {
  const { storage, memory, board } = resolve(build);
  const disks = storage.filter((drive) => drive.kind === "HDD");
  const raid = raidTable(disks);
  const total = storage.reduce((sum, drive) => sum + drive.capacityGb, 0);
  const mixed = new Set(disks.map((drive) => drive.capacityGb)).size > 1;
  const facts: [string, string][] = [
    ["Alle Laufwerke zusammen", storage.length ? `${tb(total)} auf ${storage.length}` : "keine gewählt"],
    ["Arbeitsspeicher", memory ? `${memory.sizeGb} GB${memory.ecc ? " mit ECC" : " ohne ECC"}` : "offen"],
    ["Fernwartung", board ? (board.ipmi ? "IPMI am Mainboard" : "kein IPMI") : "offen"],
  ];
  return (
    <div className="space-y-6">
      <section className="panel p-4">
        <h3 className="font-medium">Speicher und Verwaltung</h3>
        <dl className="mt-3 divide-y divide-line text-sm">
          {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted">{label}</dt><dd className="text-right">{value}</dd></div>)}
        </dl>
      </section>
      {raid.length > 0 && (
        <section className="panel p-4">
          <h3 className="font-medium">Was von {disks.length} Festplatten nutzbar bleibt</h3>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr className="[&>th]:pb-2 [&>th]:font-normal"><th>Verbund</th><th>Darf ausfallen</th><th className="text-right">Nutzbar</th></tr></thead>
            <tbody>
              {raid.map((row) => (
                <tr key={row.id} className="border-t border-line"><th scope="row" className="py-2 text-left font-normal">{row.name}</th><td className="py-2 text-muted">{row.loss}</td><td className="py-2 text-right font-mono">{tb(row.usable)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-muted">{mixed ? "Verschieden große Platten zählen im Verbund nur so groß wie die kleinste. " : ""}Vor Abzug von Dateisystem und Reserve. Ein Verbund ersetzt keine Sicherung.</p>
        </section>
      )}
    </div>
  );
}
