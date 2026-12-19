import { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Link2, Printer } from "lucide-react";
import { verdict, type Verdict } from "@/lib/hardware/compatibility";
import { getPart } from "@/lib/hardware/catalog";
import { partIds, squeezePlan, totalPrice } from "@/lib/hardware/estimate";
import { PRICE_DATE } from "@/lib/hardware/market";
import { PROFILES, SLOT_LABEL } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { encodeBuild } from "@/lib/hardware/share";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build, Category, Check as Finding, Part } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";

const CATEGORY_SLOT: Record<Category, keyof typeof SLOT_LABEL> = {
  cpu: "cpu", motherboard: "motherboard", memory: "memory", gpu: "gpu", storage: "storage",
  cooler: "cooler", case: "case", psu: "psu", fan: "fans", expansion: "expansion",
};

type Line = { part: Part; count: number; owned: boolean };

function shoppingList(build: Build): Line[] {
  const lines = new Map<string, Line>();
  for (const id of partIds(build)) {
    const part = getPart(id);
    if (!part) continue;
    const line = lines.get(id);
    if (line) line.count += 1;
    else lines.set(id, { part, count: 1, owned: !!build.owned?.includes(id) });
  }
  return [...lines.values()];
}

/** Netzteil, das mit dem Gehäuse kommt und deshalb nichts extra kostet. */
const bundledPsu = (build: Build) => build.parts.psu ? undefined : resolve(build).psu;

function asText(build: Build, lines: Line[], result: Verdict, checks: Finding[]) {
  const chip = resolve(build).board?.integrated;
  const psu = bundledPsu(build);
  const text = [`${build.name} (${PROFILES.find((profile) => profile.id === build.profile)?.label})`, ""];
  if (chip) text.push(`Prozessor: ${chip.name}, auf dem Mainboard verlötet`);
  for (const { part, count, owned } of lines) {
    text.push(`${SLOT_LABEL[CATEGORY_SLOT[part.category]]}: ${count > 1 ? `${count}× ` : ""}${part.brand} ${part.name}, ${owned ? "vorhanden" : eur(part.price * count)}`);
  }
  if (psu) text.push(`Netzteil: ${psu.brand} ${psu.name}, liegt dem Gehäuse bei`);
  text.push("", `Summe: ${eur(totalPrice(build))} (Richtpreise, ${PRICE_DATE})`, `Prüfung: ${result.title}. ${result.detail}`);
  for (const check of checks) if (check.severity === "block" || check.severity === "warn" || check.severity === "open") text.push(`- ${check.title}. ${check.detail}`);
  return text.join("\n");
}

export async function copyShareLink(build: Build) {
  const url = new URL(window.location.href);
  url.search = `?b=${encodeURIComponent(encodeBuild(build))}`;
  await navigator.clipboard.writeText(url.toString());
}

export function ShoppingPanel({ build, checks }: { build: Build; checks: Finding[] }) {
  const toggleOwned = useForge((state) => state.toggleOwned);
  const applySwaps = useForge((state) => state.applySwaps);
  const [message, setMessage] = useState("");
  const lines = useMemo(() => shoppingList(build), [build]);
  const squeeze = useMemo(() => squeezePlan(build), [build]);
  const total = totalPrice(build);
  const psu = bundledPsu(build);
  const owned = lines.reduce((sum, line) => sum + (line.owned ? line.part.price * line.count : 0), 0);
  const trend = lines.some((line) => line.part.priceBasis !== "beleg");

  const copy = async (work: () => Promise<void>, done: string) => {
    try {
      await work();
      setMessage(done);
    } catch {
      setMessage("Der Browser hat das Kopieren verhindert.");
    }
  };

  if (!lines.length) return <p className="panel p-4 text-sm text-muted">Noch keine Teile gewählt. Sobald etwas im Build steckt, entsteht hier die Einkaufsliste.</p>;

  return (
    <div className="space-y-6">
      <section className="panel">
        <ul className="divide-y divide-line">
          {lines.map(({ part, count, owned: has }) => (
            <li key={part.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-full sm:basis-40">
                <p className="text-xs text-muted">{SLOT_LABEL[CATEGORY_SLOT[part.category]]}</p>
                <p>{count > 1 ? `${count}× ` : ""}{part.brand} {part.name}</p>
              </div>
              <label className="no-print flex min-h-11 items-center gap-2 text-muted">
                <input type="checkbox" className="size-5 accent-accent" checked={has} onChange={() => toggleOwned(part.id)} />
                Vorhanden
              </label>
              <a className="no-print btn w-11 px-0" href={`https://geizhals.eu/?fs=${encodeURIComponent(`${part.brand} ${part.name}`)}`} target="_blank" rel="noreferrer" aria-label={`Preise für ${part.name} bei Geizhals suchen`} title="Preise bei Geizhals suchen">
                <ExternalLink className="size-4" />
              </a>
              <span className={cn("ml-auto w-20 text-right font-mono tabular-nums", has && "text-muted line-through")}>{eur(part.price * count)}</span>
            </li>
          ))}
          {psu && (
            <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-40"><p className="text-xs text-muted">Netzteil</p><p>{psu.brand} {psu.name}</p></div>
              <span className="text-muted">liegt dem Gehäuse bei</span>
            </li>
          )}
        </ul>
        <dl className="space-y-1 border-t border-line px-4 py-4 text-sm">
          {owned > 0 && <div className="flex justify-between gap-3 text-muted"><dt>Schon vorhanden</dt><dd className="font-mono">{eur(owned)}</dd></div>}
          <div className="flex items-baseline justify-between gap-3"><dt className="text-base">Noch zu kaufen</dt><dd className="font-mono text-xl tabular-nums">{eur(total)}</dd></div>
          {build.budget && (
            <div className={cn("flex justify-between gap-3", total > build.budget ? "text-bad" : "text-ok")}>
              <dt>{total > build.budget ? "Über dem Budget" : "Vom Budget übrig"}</dt><dd className="font-mono">{eur(Math.abs(build.budget - total))}</dd>
            </div>
          )}
        </dl>
        <p className="border-t border-line px-4 py-3 text-xs text-muted">Richtpreise, Stand {PRICE_DATE}.{trend ? " Ein Teil davon ist geschätzt oder mit dem Markt hochgerechnet, nicht einzeln nachgeschlagen." : ""} Händler weichen ab.</p>
      </section>

      <div className="no-print flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => void copy(() => copyShareLink(build), "Link kopiert. Er enthält Teile, Budget und Einbauort.")}><Link2 className="size-4" />Link kopieren</button>
        <button type="button" className="btn" onClick={() => void copy(() => navigator.clipboard.writeText(asText(build, lines, verdict(checks), checks)), "Stückliste kopiert.")}><Copy className="size-4" />Stückliste kopieren</button>
        <button type="button" className="btn" onClick={() => window.print()}><Printer className="size-4" />Drucken</button>
        <p role="status" className="flex min-h-11 items-center gap-2 text-sm text-ok">{message && <><Check className="size-4" />{message}</>}</p>
      </div>

      {squeeze.saved > 0 && (
        <section className="no-print panel p-4">
          <h3 className="font-medium">{eur(squeeze.saved)} sparen, ohne neuen Hinweis</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {squeeze.swaps.map((swap) => (
              <li key={swap.from.id} className="flex justify-between gap-3">
                <span className="min-w-0"><span className="text-muted">{swap.count > 1 ? `${swap.count}× ` : ""}{swap.from.name} →</span> {swap.to.brand} {swap.to.name}</span>
                <span className="shrink-0 font-mono text-ok">−{eur((swap.from.price - swap.to.price) * swap.count)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-4" onClick={() => applySwaps(squeeze.swaps.map((swap) => ({ slot: swap.slot, id: swap.to.id, from: swap.from.id })))}>Alle tauschen</button>
        </section>
      )}
    </div>
  );
}
