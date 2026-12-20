import { useDeferredValue, useId, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { CATEGORY_LABEL, PARTS } from "@/lib/hardware/catalog";
import { compareParts } from "@/lib/hardware/sorting";
import { distance, readSearch } from "@/lib/hardware/search-words";
import { blurb } from "@/lib/hardware/specs";
import type { Part } from "@/lib/hardware/types";

/** Suchfeld, das beim Tippen die passendsten Teile der genannten Arten zeigt. Enter nimmt das erste. */
export function PartSearch({ label, kinds, placeholder, onPick }: { label: string; kinds: Part["category"][]; placeholder: string; onPick: (part: Part) => void }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const term = useDeferredValue(query.trim());
  const found = useMemo(() => {
    if (term.length < 2) return [];
    const asked = readSearch(term);
    return PARTS.filter((part) => kinds.includes(part.category) && asked.test(part)).sort(compareParts(undefined, "popular"))
      .map((part) => ({ part, far: distance(part, term) })).sort((a, b) => a.far - b.far).slice(0, 5).map(({ part }) => part);
  }, [term, kinds]);
  const pick = (part: Part) => { onPick(part); setQuery(""); };
  return (
    <div className="text-sm text-muted">
      <label htmlFor={id}>{label}</label>
      <span className="field mt-1 flex items-center gap-2 px-3">
        <Search aria-hidden className="size-4 shrink-0" />
        <input id={id} type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" placeholder={placeholder} className="h-11 w-full min-w-0 bg-transparent text-base text-fg outline-none"
          onKeyDown={(event) => { if (event.key !== "Enter" || !term) return; event.preventDefault(); if (found[0]) pick(found[0]); }} />
      </span>
      <div role="status">
        {term.length > 1 && (found.length ? (
          <ul className="mt-1 divide-y divide-line rounded-md border border-line">
            {found.map((part) => (
              <li key={part.id}>
                <button type="button" className="flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-surface-2" onClick={() => pick(part)}>
                  <span className="min-w-0 flex-1 text-fg">{part.brand} {part.name}</span>
                  <span className="max-w-[45%] shrink-0 truncate text-xs">{kinds.length > 1 ? CATEGORY_LABEL[part.category] : blurb(part)}</span>
                  <Plus aria-hidden className="size-4 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1">Dazu steht nichts im Katalog. Nimm ein ähnliches Modell.</p>)}
      </div>
    </div>
  );
}
