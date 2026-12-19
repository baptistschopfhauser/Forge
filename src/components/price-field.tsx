import { useState } from "react";
import { Pencil } from "lucide-react";
import { MAX_PRICE } from "@/lib/hardware/own-prices";
import { eur } from "@/lib/hardware/specs";
import { useForge } from "@/lib/hardware/store";
import { cn } from "@/lib/cn";

/** Versteht 1.299,50 ebenso wie 1,299.50 und 1299.5. */
const parse = (text: string) => Number(text.replace(/[\s€]/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));

/** Preis einer Zeile. Ein Klick trägt den eigenen Stückpreis ein, leer gilt wieder der Richtpreis. */
export function PriceField({ id, name, price, count = 1, muted }: { id: string; name: string; price: number; count?: number; muted?: boolean }) {
  const own = useForge((state) => state.prices[id]);
  const [text, setText] = useState<string>();
  const save = () => {
    const value = parse(text ?? "");
    if (!text?.trim()) useForge.getState().setPrice(id, undefined);
    else if (value >= 0 && value < MAX_PRICE && value !== price) useForge.getState().setPrice(id, value);
    setText(undefined);
  };
  if (text !== undefined) {
    return (
      <input autoFocus inputMode="decimal" value={text} aria-label={`Dein Stückpreis für ${name} in Euro`} placeholder="Richtpreis" maxLength={12}
        className="field w-28 px-3 text-right font-mono" onFocus={(event) => event.target.select()} onChange={(event) => setText(event.target.value)} onBlur={save}
        onKeyDown={(event) => { if (event.key === "Enter") save(); if (event.key === "Escape") setText(undefined); }} />
    );
  }
  return (
    <button type="button" className="group flex min-h-11 w-28 flex-col items-end justify-center text-right" title="Eigenen Preis eintragen" aria-label={`${eur(price * count)}, eigenen Preis für ${name} eintragen`} onClick={() => setText(price.toLocaleString("de", { useGrouping: false, maximumFractionDigits: 2 }))}>
      <span className={cn("flex items-center gap-1.5 font-mono tabular-nums", muted && "text-muted line-through")}><Pencil aria-hidden className="no-print size-3 text-muted opacity-60 group-hover:opacity-100" />{eur(price * count)}</span>
      {own !== undefined && <span className="text-xs text-accent">dein Preis</span>}
    </button>
  );
}
