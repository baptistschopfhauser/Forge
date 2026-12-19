import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, CircleDashed, Info, OctagonX, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Check as Finding } from "@/lib/hardware/types";

export type Severity = Finding["severity"];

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

/** Auswahl aus wenigen Möglichkeiten, eine ist immer aktiv. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T | undefined;
  options: readonly { id: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("scroll-x inline-flex max-w-full rounded-md border border-line bg-canvas p-0.5", className)}>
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

/** Seitliche Schublade, auf dem Handy bildschirmfüllend. */
export function Sheet({ open, onClose, title, kicker, wide, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-canvas/75 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn("fixed inset-y-0 right-0 z-50 flex w-full flex-col border-line bg-canvas outline-none sm:border-l", wide ? "sm:max-w-5xl" : "sm:max-w-xl")}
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

/** Füllstand gegen eine Grenze. Werte über 100 % bleiben als voller Balken in Rot lesbar. */
export function Meter({ share, tone, label }: { share: number; tone: "ok" | "warn" | "block" | "info"; label: string }) {
  const color = { ok: "bg-ok", info: "bg-open", warn: "bg-warn", block: "bg-bad" }[tone];
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, share) * 100)} className="h-2 overflow-hidden rounded-full bg-surface-2">
      <div className={cn("h-full rounded-full transition-[width] duration-300", color)} style={{ width: `${Math.max(2, Math.min(100, share * 100))}%` }} />
    </div>
  );
}

export const signed = (value: number, unit: string) => `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(Math.round(value)).toLocaleString("de")} ${unit}`;
