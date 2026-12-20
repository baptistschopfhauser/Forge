import { X } from "lucide-react";
import { getPart } from "@/lib/hardware/catalog";
import type { Part } from "@/lib/hardware/types";
import { PartSearch } from "./part-search";

const KINDS: Part["category"][] = ["cpu", "gpu", "motherboard", "memory", "storage", "case", "cooler", "psu"];

/** Teile, die schon da sind. Je Teileart eines, ein zweites ersetzt das erste. */
export function OwnedParts({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  return (
    <div>
      <PartSearch label="Das habe ich schon" kinds={KINDS} placeholder="z. B. RTX 4070 oder 990 Pro 2 TB" onPick={(part) => onChange([...ids.filter((id) => getPart(id)?.category !== part.category), part.id])} />
      {ids.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {ids.map(getPart).map((part) => part && (
            <li key={part.id}>
              <button type="button" className="btn min-h-11 text-left text-sm" aria-label={`${part.brand} ${part.name} entfernen`} onClick={() => onChange(ids.filter((id) => id !== part.id))}>
                {part.brand} {part.name}<X aria-hidden className="size-4 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
