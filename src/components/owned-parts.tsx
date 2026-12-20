import { useDeferredValue, useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { CATEGORY_LABEL, getPart, PARTS } from "@/lib/hardware/catalog";
import { compareParts } from "@/lib/hardware/sorting";
import { readSearch } from "@/lib/hardware/search-words";
import type { Part } from "@/lib/hardware/types";

const KINDS: Part["category"][] = ["cpu", "gpu", "motherboard", "memory", "storage", "case", "cooler", "psu"];

/** Teile, die schon da sind. Je Teileart eines, ein zweites ersetzt das erste. */
export function OwnedParts({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [query, setQuery] = useState("");
  const term = useDeferredValue(query.trim());
  const found = useMemo(() => {
    if (term.length < 2) return [];
    const asked = readSearch(term);
    return PARTS.filter((part) => KINDS.includes(part.category) && asked.test(part)).sort(compareParts(undefined, "popular")).slice(0, 5);
  }, [term]);
  const add = (part: Part) => { onChange([...ids.filter((id) => getPart(id)?.category !== part.category), part.id]); setQuery(""); };
  return (
    <div className="text-sm text-muted">
      <label htmlFor="owned">Das habe ich schon</label>
      {ids.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-2">
          {ids.map(getPart).map((part) => part && (
            <li key={part.id}>
              <button type="button" className="btn min-h-11 text-left text-sm" aria-label={`${part.brand} ${part.name} entfernen`} onClick={() => onChange(ids.filter((id) => id !== part.id))}>
                {part.brand} {part.name}<X aria-hidden className="size-4 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <span className="field mt-1 flex items-center gap-2 px-3">
        <Search aria-hidden className="size-4 shrink-0" />
        <input id="owned" type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" placeholder="z. B. RTX 4070 oder 990 Pro 2 TB" className="h-11 w-full min-w-0 bg-transparent text-base text-fg outline-none"
          onKeyDown={(event) => { if (event.key !== "Enter" || !term) return; event.preventDefault(); if (found[0]) add(found[0]); }} />
      </span>
      <div role="status">
        {term.length > 1 && (found.length ? (
          <ul className="mt-1 divide-y divide-line rounded-md border border-line">
            {found.map((part) => (
              <li key={part.id}>
                <button type="button" className="flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-surface-2" onClick={() => add(part)}>
                  <span className="min-w-0 flex-1 text-fg">{part.brand} {part.name}</span>
                  <span className="shrink-0 text-xs">{CATEGORY_LABEL[part.category]}</span>
                  <Plus aria-hidden className="size-4 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1">Dazu steht nichts im Katalog.</p>)}
      </div>
    </div>
  );
}
