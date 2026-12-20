import { useState } from "react";
import { X } from "lucide-react";
import { getPart } from "@/lib/hardware/catalog";
import { gpuFromRenderer } from "@/lib/hardware/detect";
import { partIds } from "@/lib/hardware/estimate";
import { clearSlot, emptyBuild, install, isMulti } from "@/lib/hardware/mutate";
import { isHeadlessProfile, SLOT_LABEL } from "@/lib/hardware/profiles";
import { blurb } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import type { Build, Part } from "@/lib/hardware/types";
import { strength } from "@/lib/hardware/upgrade";
import { PartPhoto } from "./part-photo";
import { PartSearch } from "./part-search";

/** Diese Steckplätze heißen wie ihre Teileart. */
export type MySlot = "cpu" | "motherboard" | "gpu" | "memory" | "storage" | "psu" | "case" | "cooler";
const CORE: MySlot[] = ["cpu", "motherboard", "gpu"];
export const REST: MySlot[] = ["memory", "storage", "psu", "case", "cooler"];
const KINDS = Object.fromEntries([...CORE, ...REST].map((slot) => [slot, [slot]])) as Record<MySlot, Part["category"][]>;
const HINT: Record<MySlot, string> = {
  cpu: "Ryzen 5 3600", motherboard: "B450 Tomahawk", gpu: "RTX 2060", memory: "16 GB DDR4-3200",
  storage: "SSD 1 TB", psu: "550 W", case: "Corsair 4000D", cooler: "Hyper 212",
};
export const slotIds = (build: Build, slot: MySlot) => [build.parts[slot] ?? []].flat();

/** Name der Grafikkarte, so wie ihn der Browser für 3D-Seiten nennt. Er verlässt das Gerät nicht. */
function readRenderer(): string {
  try {
    const gl = document.createElement("canvas").getContext("webgl", { powerPreference: "high-performance" });
    if (!gl) return "";
    return String(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  } catch {
    return "";
  }
}

/** Eintragen, was im eigenen Rechner steckt. Jede Eingabe ist sofort gespeichert. */
export function MyPcParts({ mine, onDone }: { mine?: Build; onDone: () => void }) {
  const setMine = useForge((state) => state.setMine);
  const builds = useForge((state) => state.builds);
  const build = mine ?? emptyBuild("mine", "Mein PC");
  const [found, setFound] = useState(() => gpuFromRenderer(readRenderer()));
  const [more, setMore] = useState(() => REST.some((slot) => slotIds(build, slot).length));
  const [asked, setAsked] = useState(false);
  const ready = strength(build) > 0;
  const saved = builds.filter((item) => !isHeadlessProfile(item.profile) && partIds(item).length > 0);
  const board = getPart(build.parts.motherboard);
  const soldered = board?.category === "motherboard" && !!board.integrated;

  const field = (slot: MySlot) => {
    const ids = slotIds(build, slot);
    return (
      <div key={slot} className="space-y-3 p-4">
        {ids.map((id, index) => {
          const part = getPart(id);
          return part && (
            <div key={`${id}-${index}`} className="flex items-center gap-3">
              <PartPhoto part={part} className="size-14 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1"><p className="text-xs text-muted">{SLOT_LABEL[slot]}</p><p className="font-medium">{part.brand} {part.name}</p><p className="text-sm text-muted">{blurb(part)}</p></div>
              <button type="button" className="btn w-11 shrink-0 px-0" aria-label={`${part.brand} ${part.name} entfernen`} onClick={() => setMine(clearSlot(build, slot, index))}><X className="size-4" /></button>
            </div>
          );
        })}
        {slot === "cpu" && soldered ? <p className="text-sm text-muted">Der Prozessor sitzt fest auf deinem Mainboard.</p>
          : (!ids.length || isMulti(slot)) && <PartSearch label={ids.length ? "Noch eins dazu" : SLOT_LABEL[slot]} kinds={KINDS[slot]} placeholder={`z. B. ${HINT[slot]}`} onPick={(part) => setMine(install(build, slot, part.id))} />}
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-2xl px-3 pt-8 sm:px-5">
      <h1 className="text-3xl font-medium">Was steckt in deinem PC?</h1>
      <p className="mt-2 text-muted">Prozessor, Mainboard und Grafikkarte genügen für den Anfang. Danach siehst du, welches neue Teil am meisten bringt und ob es passt. Alles bleibt in diesem Browser.</p>

      {found && !build.parts.gpu && (
        <section className="panel mt-5 flex flex-wrap items-center gap-3 border-accent/50 p-4">
          <PartPhoto part={found.card} className="size-14 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 basis-40"><p className="text-sm text-accent">Dein Browser meldet</p><p className="font-medium">{found.chip}</p></div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={() => setMine(install(build, "gpu", found.card.id))}>Ja, das ist meine</button>
            <button type="button" className="btn" onClick={() => setFound(undefined)}>Nein</button>
          </div>
        </section>
      )}

      <section className="panel mt-4 divide-y divide-line">
        {CORE.map(field)}
        {more ? REST.map(field) : (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="min-w-0 flex-1 basis-60 text-sm text-muted">Mit Speicher, Laufwerk, Netzteil, Gehäuse und Kühler wird die Prüfung genauer.</p>
            <button type="button" className="btn" onClick={() => setMore(true)}>Weitere Teile eintragen</button>
          </div>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => (ready ? onDone() : setAsked(true))}>Meine Aufrüstungen zeigen</button>
        {partIds(build).length > 0 && <button type="button" className="btn" onClick={() => { setMine(undefined); setAsked(false); }}>Alles leeren</button>}
        <p role="alert" className="text-sm text-warn empty:hidden">{asked && !ready && "Trag zuerst Prozessor und Grafikkarte ein."}</p>
      </div>

      <details className="mt-6 text-sm">
        <summary className="min-h-11 content-center text-muted hover:text-fg">Wie finde ich heraus, was drinsteckt?</summary>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
          <li>Drück unter Windows Strg + Umschalt + Esc und öffne „Leistung“. Dort stehen Prozessor, Arbeitsspeicher, Laufwerke und Grafikkarte.</li>
          <li>Das Mainboard steht in den Systeminformationen. Drück die Windows-Taste und R, tipp msinfo32 ein und such nach „BaseBoard-Produkt“.</li>
          <li>Netzteil, Gehäuse und Kühler kennt Windows nicht. Schau auf die Rechnung oder auf den Aufkleber im Gehäuse.</li>
        </ul>
      </details>

      {saved.length > 0 && (
        <section className="mt-6">
          <h2 className="font-medium">Oder einen gespeicherten Build übernehmen</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {saved.map((item) => <li key={item.id}><button type="button" className="btn" onClick={() => { setMine({ ...structuredClone(item), id: "mine", name: "Mein PC", budget: undefined, owned: undefined }); setMore(true); }}>{item.name}</button></li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
