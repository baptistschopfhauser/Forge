import { useState } from "react";
import { ChevronDown, Droplets, Plus } from "lucide-react";
import { getPart } from "@/lib/hardware/catalog";
import { closerDeals } from "@/lib/hardware/estimate";
import { m2Slots } from "@/lib/hardware/facts";
import { loopState } from "@/lib/hardware/loop";
import { install, isMulti, MAX_MULTI, spare } from "@/lib/hardware/mutate";
import { SLOT_LABEL, slotsOf } from "@/lib/hardware/profiles";
import { resolve } from "@/lib/hardware/resolve";
import { blurb, eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import { completeLoop } from "@/lib/hardware/suggest";
import type { Build, Check, MultiSlot, Part, SingleSlot, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { RadiatorControl } from "./check-panel";
import { SpecTable } from "./part-change";
import { PartPhoto } from "./part-photo";
import { StatusIcon, Stepper, type Severity } from "./ui";

const WORST: Severity[] = ["block", "warn", "open"];
const MORE: Record<MultiSlot, string> = { memory: "Weiteres Kit", storage: "Weiteres Laufwerk", fans: "Weitere Lüfter", loop: "Weiteres Teil", expansion: "Weitere Karte" };
type Pick = (slot: SlotKey, from?: string) => void;

/** Wie voll ein Mehrfach-Steckplatz ist, soweit Board und Gehäuse es verraten. */
function occupancy(build: Build, slot: MultiSlot): { text: string; full: boolean } {
  const { board, box, memory, storage, expansion } = resolve(build);
  if (slot === "memory" && board && memory) return { text: `${memory.sizeGb} GB, ${memory.sticks} von ${board.memorySlots} Plätzen belegt`, full: memory.sticks >= board.memorySlots };
  const count = (test: (drive: (typeof storage)[number]) => boolean) => storage.filter(test).length;
  const m2 = count((drive) => drive.form === "M.2");
  const wired = count((drive) => drive.iface !== "NVMe");
  const disks = count((drive) => drive.form === "3.5");
  const text = slot !== "storage" ? [] : [
    board && m2 > 0 && `${m2} von ${m2Slots(board, expansion)} M.2`,
    board && wired > 0 && !box?.expander && `${wired} von ${board.sata + expansion.reduce((sum, card) => sum + card.extraSata, 0)} Anschlüssen`,
    box && disks > 0 && `${disks} von ${box.drive35} Schächten`,
  ].filter(Boolean);
  return { text: text.length ? `${text.join(", ")} belegt` : "", full: build.parts[slot].length >= MAX_MULTI[slot] };
}

function worst(checks: Check[], slot: SlotKey): Check | undefined {
  const own = checks.filter((check) => check.slots.includes(slot));
  for (const severity of WORST) {
    const hit = own.find((check) => check.severity === severity);
    if (hit) return hit;
  }
  return undefined;
}

export function SlotList({ build, checks, onPick, onShow }: { build: Build; checks: Check[]; onPick: Pick; onShow: (slot: SlotKey) => void }) {
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {slotsOf(build).map((slot) => isMulti(slot)
        ? <MultiRow key={slot} slot={slot} build={build} issue={worst(checks, slot)} onPick={onPick} onShow={onShow} />
        : <SingleRow key={slot} slot={slot} build={build} issue={worst(checks, slot)} onPick={onPick} onShow={onShow} />)}
    </ul>
  );
}

function Issue({ issue, filled }: { issue?: Check; filled: boolean }) {
  if (!issue || (issue.severity === "open" && !filled)) return null;
  return (
    <span className={cn("mt-1 flex items-start gap-1.5 text-sm", issue.severity === "block" ? "text-bad" : issue.severity === "warn" ? "text-warn" : "text-open")}>
      <StatusIcon severity={issue.severity} className="mt-0.5" />{issue.title}
    </span>
  );
}

/** Ein Kreislauf braucht sechs Sorten Teile. Forge kann sie auf einmal zusammenstellen. */
function LoopHelp({ build }: { build: Build }) {
  const touch = useForge((state) => state.touch);
  const [failed, setFailed] = useState<Build>();
  const { gaps, blow } = loopState(resolve(build));
  if (!gaps.length && !blow.length) return null;
  const complete = () => {
    const next = completeLoop(build);
    if (next) touch(() => next);
    else setFailed(build);
  };
  return (
    <div className="px-3 pb-3 sm:px-4">
      <button type="button" className="btn" onClick={complete}><Droplets className="size-4" />{build.parts.loop.length ? "Fehlendes ergänzen" : "Ganzen Kreislauf vorschlagen"}</button>
      <p role="status" className="mt-2 text-sm text-warn empty:hidden">{failed === build && "Mit diesen Teilen geht kein vollständiger Kreislauf auf. Meist fehlt im Gehäuse der Platz für einen Radiator."}</p>
    </div>
  );
}

function EmptyRow({ slot, needed, onPick, children }: { slot: SlotKey; needed: boolean; onPick: Pick; children?: React.ReactNode }) {
  return (
    <li>
      <button type="button" className="flex min-h-16 w-full items-center gap-3 px-3 py-3 text-left hover:bg-surface-2 sm:px-4" onClick={() => onPick(slot)}>
        <span className="grid size-14 shrink-0 place-items-center rounded-md border border-dashed border-line text-muted"><Plus className="size-5" /></span>
        <span><span className="block">{SLOT_LABEL[slot]}</span><span className="block text-sm text-muted">{needed ? "Fehlt noch" : "Nicht nötig, kann dazu"}</span></span>
      </button>
      {children}
    </li>
  );
}

function SingleRow({ slot, build, issue, onPick, onShow }: { slot: SingleSlot; build: Build; issue?: Check; onPick: Pick; onShow: (slot: SlotKey) => void }) {
  const removePart = useForge((state) => state.removePart);
  const [open, setOpen] = useState(false);
  const part = getPart(build.parts[slot]);
  const soldered = slot === "cpu" && !part ? resolve(build).board?.integrated : undefined;
  if (soldered) {
    return (
      <li className="flex min-h-16 items-center gap-3 px-3 py-3 sm:px-4">
        <span className="tile grid size-14 shrink-0 place-items-center rounded-md text-xs text-muted">fest</span>
        <span className="min-w-0">
          <span className="block text-xs text-muted">{SLOT_LABEL[slot]}</span>
          <span className="block">{soldered.name}</span>
          <span className="block text-sm text-muted">Auf dem Mainboard verlötet, {soldered.cores} Kerne, {soldered.tdp} W</span>
        </span>
      </li>
    );
  }
  const bundled = slot === "psu" && !part ? resolve(build).psu : undefined;
  if (bundled) {
    return (
      <li>
        <button type="button" className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-surface-2 sm:px-4" onClick={() => onPick(slot)}>
          <PartPhoto part={bundled} className="size-14 shrink-0 rounded-md" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">{SLOT_LABEL[slot]}</span>
            <span className="block leading-snug">{bundled.brand} {bundled.name}</span>
            <span className="block text-sm text-muted">{blurb(bundled)}</span>
            <Issue issue={issue} filled />
          </span>
          <span className="self-start text-right text-sm text-muted">liegt bei</span>
        </button>
      </li>
    );
  }
  if (!part) return <EmptyRow slot={slot} needed={!!issue} onPick={onPick} />;
  return (
    <li>
      <button type="button" aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-surface-2 sm:px-4" onClick={() => setOpen((value) => !value)}>
        <PartPhoto part={part} className="size-14 shrink-0 rounded-md" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">{SLOT_LABEL[slot]}</span>
          <span className="block leading-snug">{part.brand} {part.name}</span>
          <span className="block text-sm text-muted">{blurb(part)}</span>
          <Issue issue={issue} filled />
        </span>
        <span className="self-start text-right font-mono text-sm tabular-nums">{build.owned?.includes(part.id) ? <span className="text-muted">vorhanden</span> : eur(part.price)}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <PartDetails part={part} slot={slot} build={build}>
          <button type="button" className="btn btn-primary" onClick={() => onPick(slot)}>Tauschen</button>
          {slot !== "monitor" && <button type="button" className="btn" onClick={() => onShow(slot)}>Im Modell zeigen</button>}
          <button type="button" className="btn" onClick={() => removePart(slot)}>Ausbauen</button>
        </PartDetails>
      )}
    </li>
  );
}

function PartDetails({ part, slot, build, children }: { part: Part; slot: SlotKey; build: Build; children: React.ReactNode }) {
  const installPart = useForge((state) => state.installPart);
  const toggleOwned = useForge((state) => state.toggleOwned);
  const deals = isMulti(slot) && slot !== "memory" ? [] : closerDeals(part);
  return (
    <div className="space-y-4 border-t border-line bg-canvas p-4">
      {part.category === "cooler" && <RadiatorControl build={build} />}
      <div className="flex flex-wrap gap-2">{children}</div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 accent-accent" checked={!!build.owned?.includes(part.id)} onChange={() => toggleOwned(part.id)} />
        Habe ich schon, nicht mitrechnen
      </label>
      <SpecTable part={part} />
      {part.sourceUrl && <a className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href={part.sourceUrl} target="_blank" rel="noreferrer">Angaben des Herstellers</a>}
      {deals.length > 0 && (
        <div>
          <p className="text-sm text-muted">Ähnlich und günstiger</p>
          <ul className="mt-1 divide-y divide-line">
            {deals.map((deal) => (
              <li key={deal.id} className="flex items-center justify-between gap-3 py-1 text-sm">
                <span className="min-w-0">{deal.brand} {deal.name}</span>
                <button type="button" className="btn shrink-0 font-mono" onClick={() => installPart(slot, deal.id, part.id)}>−{eur(part.price - deal.price)}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MultiRow({ slot, build, issue, onPick, onShow }: { slot: MultiSlot; build: Build; issue?: Check; onPick: Pick; onShow: (slot: SlotKey) => void }) {
  const installPart = useForge((state) => state.installPart);
  const removePart = useForge((state) => state.removePart);
  const [open, setOpen] = useState<string>();
  const ids = build.parts[slot];
  const help = slot === "loop" && <LoopHelp build={build} />;
  if (!ids.length) return <EmptyRow slot={slot} needed={!!issue} onPick={onPick}>{help}</EmptyRow>;
  const { text, full } = occupancy(build, slot);
  const last = ids.at(-1)!;
  const room = spare(build, last);
  return (
    <li>
      {[...new Set(ids)].map((id, index) => {
        const part = getPart(id);
        if (!part) return null;
        const count = ids.filter((item) => item === id).length;
        return (
          <div key={id} className="border-b border-line last:border-b-0">
            <div className="flex items-center gap-1 pr-2 hover:bg-surface-2 sm:pr-3">
              <button type="button" aria-expanded={open === id} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 text-left sm:pl-4" onClick={() => setOpen(open === id ? undefined : id)}>
                <PartPhoto part={part} className="size-14 shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  {index === 0 && <span className="block text-xs text-muted">{SLOT_LABEL[slot]}</span>}
                  <span className="block leading-snug">{part.brand} {part.name}</span>
                  <span className="block text-sm text-muted">{blurb(part)}</span>
                  {index === 0 && <Issue issue={issue} filled />}
                </span>
                <span className="self-start font-mono text-sm tabular-nums">{build.owned?.includes(id) ? <span className="text-muted">vorhanden</span> : eur(part.price * count)}</span>
              </button>
              <Stepper name={part.name} count={count} full={full} onLess={() => removePart(slot, ids.lastIndexOf(id))} onMore={() => installPart(slot, id)} />
            </div>
            {open === id && (
              <PartDetails part={part} slot={slot} build={build}>
                <button type="button" className="btn btn-primary" onClick={() => onPick(slot, id)}>Tauschen</button>
                <button type="button" className="btn" onClick={() => onShow(slot)}>Im Modell zeigen</button>
              </PartDetails>
            )}
          </div>
        );
      })}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-t border-line px-4 text-sm text-muted">
        <button type="button" disabled={full} className="flex min-h-11 items-center gap-2 hover:text-fg disabled:opacity-40" onClick={() => onPick(slot)}>
          <Plus className="size-4" />{MORE[slot]}
        </button>
        {room > 1 && (
          <button type="button" className="min-h-11 underline underline-offset-4 hover:text-fg" aria-label={`Mit ${getPart(last)?.name} voll bestücken, ${room} Stück`}
            onClick={() => useForge.getState().touch((current) => Array.from({ length: room }).reduce<Build>((next) => install(next, slot, last), current))}>
            Voll bestücken (+{room})
          </button>
        )}
        {text && <span className="py-2">{text}</span>}
      </div>
      {help}
    </li>
  );
}
