import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { Check, CircleDashed, Info, Minus, OctagonX, Plus, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { eur } from "@/lib/hardware/specs";
import type { Check as Finding } from "@/lib/hardware/types";

export type Severity = Finding["severity"];

/** Karten: auf dem Handy eine Reihe zum Wischen, sonst ein Raster. */
export const CARDS = "scroll-x -mx-3 mt-5 flex snap-x scroll-px-3 gap-3 px-3 *:w-[78%] *:shrink-0 *:snap-start sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:*:w-auto lg:grid-cols-3";
export const STATUS: Record<Severity, { label: string; text: string; icon: typeof Check }> = {
  ok: { label: "Geprüft", text: "text-ok", icon: Check },
  info: { label: "Hinweis", text: "text-open", icon: Info },
  open: { label: "Offen", text: "text-open", icon: CircleDashed },
  warn: { label: "Bedingt passend", text: "text-warn", icon: TriangleAlert },
  block: { label: "Konflikt", text: "text-bad", icon: OctagonX },
};

export function StatusIcon({ severity, className }: { severity: Severity; className?: string }) {
  const { icon: Icon, text, label } = STATUS[severity];
  return <Icon role="img" aria-label={label} className={cn("size-4 shrink-0", text, className)} />;
}

/** Holt die aktive Wahl einer waagrecht scrollenden Zeile ins Bild. */
export function useCentered<T extends HTMLElement>(value: unknown, selector: string) {
  const row = useRef<T>(null);
  useEffect(() => {
    const active = row.current?.querySelector<HTMLElement>(selector);
    if (active) row.current!.scrollLeft = active.offsetLeft - (row.current!.clientWidth - active.clientWidth) / 2;
  }, [value, selector]);
  return row;
}

/** Auswahl aus wenigen Möglichkeiten, eine ist immer aktiv. */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("flex min-h-11 shrink-0 items-center gap-2 px-1 text-xs", checked ? "text-fg" : "text-muted hover:text-fg")}>
      {label}
      <span aria-hidden className={cn("h-5 w-9 rounded-full border p-0.5 transition-colors", checked ? "border-accent bg-accent" : "border-muted")}>
        <span className={cn("block size-3.5 rounded-full transition-transform", checked ? "translate-x-4 bg-ink" : "bg-muted")} />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T | undefined;
  options: readonly { id: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const row = useCentered<HTMLDivElement>(value, "[aria-pressed=true]");
  return (
    <div ref={row} role="group" aria-label={label} className={cn("scroll-x relative inline-flex max-w-full rounded-md border border-line bg-canvas p-0.5", className)}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          disabled={option.disabled}
          onClick={() => onChange(option.id)}
          className={cn("min-h-11 flex-1 shrink-0 rounded-sm px-3.5 text-sm whitespace-nowrap transition-colors disabled:opacity-40", value === option.id ? "bg-fg font-medium text-canvas" : "text-muted hover:text-fg")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Schritte einer Anleitung, der aktive rückt ins Bild. */
export function StepBar<T extends string>({ steps, active, onPick }: { steps: { id: T; label: string; done?: boolean; disabled?: boolean }[]; active: T | undefined; onPick: (id: T) => void }) {
  const bar = useCentered<HTMLElement>(active, "[aria-current=step]");
  return (
    <nav ref={bar} aria-label="Schritte" className="scroll-x relative mt-3 flex gap-1 lg:flex-wrap">
      {steps.map(({ id, label, done, disabled }) => (
        <button key={id} type="button" aria-current={id === active ? "step" : undefined} disabled={disabled} onClick={() => onPick(id)}
          className={cn("flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm disabled:opacity-40", id === active ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}>
          {done && <Check className="size-4 text-ok" />}{label}
        </button>
      ))}
    </nav>
  );
}

/** Reiterleiste, klebt beim Scrollen unter der Kopfzeile. Gehört in ein `Tabs.Root`. */
export function TabList({ tabs, badge }: { tabs: readonly (readonly [id: string, label: string])[]; badge?: { id: string; count: number; severity: "warn" | "block" } }) {
  return (
    <Tabs.List aria-label="Bereiche" className="no-print scroll-x sticky top-16 z-30 -mx-3 flex gap-1 border-b border-line bg-canvas/95 px-3 backdrop-blur sm:mx-0 sm:px-0">
      {tabs.map(([id, label]) => (
        <Tabs.Trigger key={id} value={id} className="min-h-12 shrink-0 border-b-2 border-transparent px-2.5 text-sm text-muted hover:text-fg data-[state=active]:border-accent data-[state=active]:text-fg focus-visible:-outline-offset-2 sm:px-4">
          {label}{badge?.id === id && <span className={cn("ml-1.5", STATUS[badge.severity].text)}>{badge.count}</span>}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}

/** Seitliche Schublade, auf dem Handy bildschirmfüllend. `centered` macht daraus ein Fenster in der Mitte. */
export function Sheet({ open, onClose, title, kicker, wide, centered, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  wide?: boolean;
  centered?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-canvas/75 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn("fixed z-50 flex flex-col border-line bg-canvas outline-none", centered ? "inset-x-3 top-[8dvh] mx-auto max-h-[84dvh] max-w-2xl overflow-hidden rounded-lg border" : "inset-y-0 right-0 w-full sm:border-l", !centered && (wide ? "sm:max-w-5xl" : "sm:max-w-xl"))}
        >
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              {kicker && <p className="text-xs text-muted">{kicker}</p>}
              <Dialog.Title className="truncate text-lg font-medium">{title}</Dialog.Title>
            </div>
            <Dialog.Close className="btn ml-auto w-11 px-0" aria-label="Schließen"><X className="size-4" /></Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const STEP = "grid size-11 place-items-center rounded-md text-muted hover:text-fg disabled:opacity-40";

/** Stückzahl mit weniger und mehr. Bei null bleibt nur das Plus. */
export function Stepper({ name, count, full, onLess, onMore }: { name: string; count: number; full: boolean; onLess: () => void; onMore: () => void }) {
  return (
    <div className="flex shrink-0 items-center" role="group" aria-label={`Anzahl ${name}`}>
      {count > 0 && (
        <>
          <button type="button" className={STEP} aria-label={count > 1 ? "Eins weniger" : `${name} entfernen`} onClick={onLess}>
            {count > 1 ? <Minus className="size-4" /> : <X className="size-4" />}
          </button>
          <span className="w-6 text-center font-mono text-sm">{count}</span>
        </>
      )}
      <button type="button" className={count ? STEP : "btn w-11 px-0"} disabled={full} aria-label={count ? "Eins mehr" : `${name} einsetzen`} onClick={onMore}><Plus className="size-4" /></button>
    </div>
  );
}

/** Füllstand gegen eine Grenze. Werte über 100 % bleiben als voller Balken in Rot lesbar. */
export function Meter({ share, tone, label }: { share: number; tone: "ok" | "warn" | "block" | "info"; label: string }) {
  const color = { ok: "bg-ok", info: "bg-open", warn: "bg-warn", block: "bg-bad" }[tone];
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, share) * 100)} className="h-2 overflow-hidden rounded-full bg-surface-2">
      <div className={cn("h-full rounded-full transition-[width] duration-300", color)} style={{ width: share > 0 ? `${Math.max(2, Math.min(100, share * 100))}%` : 0 }} />
    </div>
  );
}

/** Etwas in die Zwischenablage legen und das Ergebnis danebenschreiben. */
export function useCopy() {
  const [message, setMessage] = useState("");
  const copy = async (work: () => Promise<void>, done: string) => {
    try {
      await work();
      setMessage(done);
    } catch {
      setMessage("Der Browser hat das Kopieren verhindert.");
    }
  };
  return [<p key="kopiert" role="status" className="flex min-h-11 items-center gap-2 text-sm text-ok empty:hidden">{message && <><Check className="size-4 shrink-0" />{message}</>}</p>, copy] as const;
}

export const signed = (value: number, unit: string) => {
  const size = Math.abs(Math.round(value));
  return `${value > 0 ? "+" : value < 0 ? "−" : "±"}${unit === "€" ? eur(size) : `${size.toLocaleString("de")} ${unit}`}`;
};
