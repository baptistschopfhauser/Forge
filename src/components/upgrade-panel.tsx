import { useMemo } from "react";
import { Plus } from "lucide-react";
import { getPart } from "@/lib/hardware/catalog";
import { partIds } from "@/lib/hardware/estimate";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build, SlotKey } from "@/lib/hardware/types";
import { applyUpgrade, upgradePlan, type Upgrade } from "@/lib/hardware/upgrade";
import { PartPhoto } from "./part-photo";
import { RESOLUTIONS } from "./performance-panel";

const TITLE: Record<Upgrade["kind"], string> = { gpu: "Neue Grafikkarte", cpu: "Neuer Prozessor, gleiches Board", platform: "Neuer Prozessor mit Board", memory: "Mehr Arbeitsspeicher", ssd: "SSD fürs System" };
const WHY: Record<"memory" | "ssd", string> = {
  memory: "Neue Spiele brauchen gern mehr als 16 GB. Mit 32 GB ruckelt es beim Nachladen weniger.",
  ssd: "Windows und Programme starten von einer SSD um ein Vielfaches schneller als von einer Festplatte.",
};
/** Das genügt für eine Schätzung, der Rest macht die Prüfung genauer. */
const CORE: SlotKey[] = ["cpu", "motherboard", "gpu"];
const REST: SlotKey[] = ["memory", "psu", "case", "cooler", "storage"];
const empty = (build: Build, slot: SlotKey) => ![build.parts[slot] ?? []].flat().length;
const percent = (value: number) => `${Math.round(value)} %`;

/** Was ein vorhandener Rechner durch neue Teile gewinnt. */
export function UpgradePanel({ build, onPick }: { build: Build; onPick: (slot: SlotKey) => void }) {
  const touch = useForge((state) => state.touch);
  const plan = useMemo(() => upgradePlan(build), [build]);
  const unit = build.profile === "creator" ? "Punkte" : "FPS";
  // Ein verlöteter Prozessor steckt schon im Board.
  const board = getPart(build.parts.motherboard);
  const soldered = board?.category === "motherboard" && !!board.integrated;
  const missing = (slots: SlotKey[]) => slots.filter((slot) => empty(build, slot) && !(slot === "cpu" && soldered));
  const buttons = (slots: SlotKey[]) => (
    <div className="mt-3 flex flex-wrap gap-2">
      {missing(slots).map((slot) => <button key={slot} type="button" className="btn px-3" onClick={() => onPick(slot)}><Plus className="size-4" />{SLOT_LABEL[slot]}</button>)}
    </div>
  );

  if (missing(CORE).length && !plan.before) {
    return (
      <section className="panel p-4">
        <h2 className="text-lg font-medium">Was steckt in deinem PC?</h2>
        <p className="mt-1 max-w-prose text-sm text-muted">Trag Prozessor, Mainboard und Grafikkarte ein. Danach siehst du, welches neue Teil am meisten bringt und ob es passt. Findest du dein genaues Modell nicht, nimm ein ähnliches.</p>
        {buttons(CORE)}
      </section>
    );
  }

  const fastest = plan.options.reduce<Upgrade | undefined>((best, item) => (!best || item.gain! / item.cost > best.gain! / best.cost ? item : best), undefined);
  const weak = plan.limit === "cpu" ? "gpu" : "cpu";
  const card = (item: Upgrade) => {
    const [main, ...rest] = item.steps;
    return (
      <li key={main.part.id} className="p-4">
        <div className="flex items-start gap-3">
          <PartPhoto part={main.part} className="size-16 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{TITLE[item.kind]}{item === fastest && plan.options.length > 1 && <span className="ml-2 text-ok">bringt am meisten je Euro</span>}</p>
            <p className="font-medium">{main.part.brand} {main.part.name}</p>
            <p className="text-sm">
              {item.after ? <><span className="font-mono tabular-nums">{Math.round(plan.before)} → {Math.round(item.after)} {unit}</span>, also {percent(item.gain!)} mehr</> : WHY[item.kind as "memory" | "ssd"]}
            </p>
            {rest.length > 0 && <p className="mt-1 text-sm text-muted">Muss mit neu: {rest.map(({ part }) => `${part.brand} ${part.name}`).join(", ")}</p>}
            {item.kind === "cpu" && <p className="mt-1 text-sm text-muted">Vor dem Umbau das BIOS aktualisieren, solange der alte Prozessor noch läuft.</p>}
          </div>
          <p className="shrink-0 text-right"><span className="font-mono tabular-nums">{eur(item.cost)}</span>{item.steps.some(({ part }) => part.priceBasis === "trend") && <span className="block text-xs text-muted">geschätzt</span>}</p>
        </div>
        <button type="button" className="btn mt-3 w-full" onClick={() => touch((current) => applyUpgrade(current, item, partIds(current)))}>{rest.length ? `Alle ${item.steps.length} Teile einbauen` : "Einbauen"}</button>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <section className="panel p-4">
        <h2 className="text-lg font-medium">{Math.round(plan.before)} {unit} im Schnitt{build.profile === "creator" ? "" : ` bei ${RESOLUTIONS.find((item) => item.id === build.resolution)!.label}`}</h2>
        <p className="mt-1 text-sm text-muted">
          {plan.limit === "cpu" ? "In den meisten Spielen bremst der Prozessor." : "Meist bremst die Grafikkarte."}
          {" "}{plan.reach[weak] < 5
            ? `${weak === "cpu" ? "Ein neuer Prozessor" : "Eine neue Grafikkarte"} allein brächte fast nichts.`
            : `${weak === "cpu" ? "Ein neuer Prozessor" : "Eine neue Grafikkarte"} allein brächte höchstens ${percent(plan.reach[weak])}.`}
          {build.budget ? ` Gezeigt wird, was höchstens ${eur(build.budget)} kostet.` : ""}
        </p>
        {missing(REST).length > 0 && <><p className="mt-3 text-sm">Für eine genaue Prüfung fehlt noch:</p>{buttons(REST)}</>}
      </section>
      {plan.options.length > 0
        ? <section className="panel"><h3 className="border-b border-line px-4 py-3 font-medium">Diese Teile lohnen sich und passen</h3><ul className="divide-y divide-line">{plan.options.map(card)}</ul></section>
        : <p className="panel p-4 text-sm">{build.budget ? "In diesem Budget gibt es nichts, das spürbar schneller ist und passt." : "Kein einzelnes neues Teil macht diesen Rechner spürbar schneller."}</p>}
      {plan.extras.length > 0 && <section className="panel"><h3 className="border-b border-line px-4 py-3 font-medium">Bringt keine Bilder, aber weniger Warten</h3><ul className="divide-y divide-line">{plan.extras.map(card)}</ul></section>}
      <p className="text-sm text-muted">Gerechnet mit einem einfachen Modell aus sieben Spielen, nicht gemessen. Beim Einbauen gelten deine jetzigen Teile als vorhanden, unter Einkauf steht dann nur das Neue. Mit „Rückgängig“ kommst du zurück.</p>
    </div>
  );
}
